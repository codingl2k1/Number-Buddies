import test from "node:test";
import assert from "node:assert/strict";
import {ProfileSyncClient} from "../resources/storage/profile-client.js";

function jsonResponse(status, body, headers = {}) {
  const map = new Map(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: {get: key => map.get(key.toLowerCase()) ?? null},
    async json() { return body; },
  };
}

test("same-turn rewards and practice deltas coalesce into one non-blocking PATCH", async () => {
  const requests = [];
  const client = new ProfileSyncClient({
    channelName: null,
    defaultCoalesceMs: 15,
    fetchImpl: async (url, init) => {
      requests.push({url, method: init.method, body: JSON.parse(init.body)});
      return jsonResponse(200, {id: "default", revision: requests.length, practiceRevision: 0});
    },
  });

  client.queuePatch("default", {
    rewards: {version: 5, tracks: {zh: {stars: 4, stats: {}}}, stickers: {unlocked: [], placed: []}},
  });
  client.queuePatch("default", {
    practice: {
      op: "record",
      basePracticeRevision: 0,
      facts: {"+:2:3": {seen: 1, firstTryCorrect: 1}},
      appendAttempts: [{factKey: "+:2:3", correct: true}],
      appendQuestions: [{id: "round:1", language: "en", factKey: "+:2:3", at: 1}],
    },
  });

  const ok = await client.flush("default", {timeoutMs: 1000});
  assert.equal(ok, true);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].method, "PATCH");
  assert.equal(requests[0].body.rewards.tracks.zh.stars, 4);
  assert.equal(requests[0].body.practice.facts["+:2:3"].seen, 1);
  assert.equal(requests[0].body.practice.appendAttempts.length, 1);
  assert.equal(requests[0].body.practice.appendQuestions[0].id, "round:1");
  client.close();
});

test("single-flight sender serializes writes and merges failed patches under newer mutations on retry", async () => {
  const sentBodies = [];
  let attempt = 0;
  const states = [];
  const client = new ProfileSyncClient({
    channelName: null,
    backoffBaseMs: 20,
    backoffMaxMs: 60,
    onSyncStateChange: event => states.push(event.status),
    fetchImpl: async (_url, init) => {
      attempt++;
      const parsed = JSON.parse(init.body);
      sentBodies.push(parsed);
      if (attempt === 1) {
        throw new Error("Simulated offline");
      }
      return jsonResponse(200, {id: "default", revision: attempt, practiceRevision: 0});
    },
  });

  client.queuePatch("default", {
    rewards: {version: 5, tracks: {zh: {stars: 2, stats: {}}}, stickers: {unlocked: [], placed: []}},
    practice: {
      op: "record",
      basePracticeRevision: 0,
      facts: {"+:1:1": {seen: 1}},
      appendAttempts: [{factKey: "+:1:1", question: 1}],
      appendQuestions: [{id: "round:1", language: "en", at: 1}],
    },
  }, {immediate: true});

  await new Promise(resolve => setTimeout(resolve, 5));
  // Queue a second answer while first retry is waiting: newer rewards should win,
  // and both attempts should stay ordered [question 1, question 2]!
  client.queuePatch("default", {
    rewards: {version: 5, tracks: {zh: {stars: 6, stats: {}}}, stickers: {unlocked: ["rainbow"], placed: []}},
    practice: {
      op: "record",
      basePracticeRevision: 0,
      facts: {"+:1:2": {seen: 1}},
      appendAttempts: [{factKey: "+:1:2", question: 2}],
      appendQuestions: [{id: "round:2", language: "en", at: 2}],
    },
  }, {immediate: true});

  const ok = await client.flush("default", {timeoutMs: 1000});
  assert.equal(ok, true);
  assert.equal(sentBodies.length, 2);
  assert.equal(sentBodies[1].rewards.tracks.zh.stars, 6);
  assert.deepEqual(sentBodies[1].practice.appendAttempts.map(item => item.question), [1, 2]);
  assert.deepEqual(sentBodies[1].practice.appendQuestions.map(item => item.id), ["round:1", "round:2"]);
  assert.ok(sentBodies[1].practice.facts["+:1:1"]);
  assert.ok(sentBodies[1].practice.facts["+:1:2"]);
  assert.ok(states.includes("retrying"));
  assert.equal(states.at(-1), "synced");
  client.close();
});

test("deferred round updates trigger zero HTTP calls during play and flush in one PATCH on round finish", async () => {
  const requests = [];
  const client = new ProfileSyncClient({
    channelName: null,
    defaultCoalesceMs: 10,
    fetchImpl: async (url, init) => {
      requests.push({url, method: init.method, body: JSON.parse(init.body)});
      return jsonResponse(200, {id: "default", revision: requests.length, practiceRevision: 0});
    },
  });

  // Simulate 3 answers during a round (all deferred).
  for (let i = 1; i <= 3; i++) {
    client.queuePatch("default", {
      rewards: {version: 5, tracks: {zh: {stars: i * 2, stats: {totalSolved: i}}}, stickers: {unlocked: [], placed: []}},
    }, {defer: true});
    client.queuePatch("default", {
      practice: {
        op: "record",
        basePracticeRevision: 0,
        facts: {[`+:1:${i}`]: {seen: 1, firstTryCorrect: 1}},
        appendAttempts: [{factKey: `+:1:${i}`, question: i, correct: true}],
        appendQuestions: [{id: `round:${i}`, language: "en", at: i}],
      },
    }, {defer: true});
  }

  await new Promise(resolve => setTimeout(resolve, 30));
  assert.equal(requests.length, 0);
  assert.equal(client.hasUnsaved("default"), true);

  // Round finishes: immediate flush sends everything in a single PATCH.
  const ok = await client.flush("default", {timeoutMs: 1000});
  assert.equal(ok, true);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].body.rewards.tracks.zh.stars, 6);
  assert.equal(Object.keys(requests[0].body.practice.facts).length, 3);
  assert.deepEqual(requests[0].body.practice.appendAttempts.map(a => a.question), [1, 2, 3]);
  assert.deepEqual(requests[0].body.practice.appendQuestions.map(q => q.id), ["round:1", "round:2", "round:3"]);
  client.close();
});

test("flushKeepalive fires a keepalive PATCH immediately without awaiting", () => {
  const calls = [];
  const client = new ProfileSyncClient({
    channelName: null,
    defaultCoalesceMs: 500,
    fetchImpl: (url, init) => {
      calls.push({url, init});
      return Promise.resolve(jsonResponse(200, {id: "default", revision: 1}));
    },
  });

  client.queuePatch("default", {
    practice: {op: "record", basePracticeRevision: 0, facts: {"+:3:4": {ended: 1}}, appendAttempts: []},
  });
  assert.equal(client.flushKeepalive("default"), true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].init.keepalive, true);
  assert.equal(calls[0].init.method, "PATCH");
  assert.equal(client.hasUnsaved("default"), false);
  client.close();
});

test("deleteProfile cancels in-flight PATCH retries and removes queued state", async () => {
  const id = "1".repeat(32);
  let rejectPatch;
  const calls = [];
  const remoteEvents = [];
  const client = new ProfileSyncClient({
    channelName: null,
    backoffBaseMs: 10,
    backoffMaxMs: 20,
    onRemoteEvent: event => remoteEvents.push(event),
    fetchImpl: (url, init) => {
      calls.push({url, method: init.method});
      if (init.method === "PATCH") {
        return new Promise((_resolve, reject) => {
          rejectPatch = reject;
        });
      }
      if (init.method === "DELETE") {
        return Promise.resolve(jsonResponse(204, null));
      }
      throw new Error(`Unexpected method ${init.method}`);
    },
  });

  client.queuePatch(id, {
    rewards: {version: 5, tracks: {zh: {stars: 5, stats: {}}}, stickers: {unlocked: [], placed: []}},
  }, {immediate: true});
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, "PATCH");

  await client.deleteProfile(id);
  // Late failure of the pre-delete PATCH must NOT resurrect retries or emit events.
  rejectPatch(new Error("Connection aborted"));
  await new Promise(resolve => setTimeout(resolve, 40));

  assert.equal(calls.length, 2);
  assert.equal(calls[1].method, "DELETE");
  assert.equal(client.hasUnsaved(id), false);
  assert.equal(remoteEvents.length, 0);
  client.close();
});

test("patchNow broadcasts profileChanged when editing profile metadata", async () => {
  const posted = [];
  const client = new ProfileSyncClient({
    channelName: null,
    fetchImpl: async (_url, init) => {
      const body = JSON.parse(init.body);
      return jsonResponse(200, {
        id: "default",
        revision: 2,
        updatedAt: "2026-12-16T15:30:00Z",
        practiceRevision: 0,
        profile: body.profile,
        fileName: "default.json",
      });
    },
  });
  client.notifyTabs = event => posted.push(event);

  const res = await client.patchNow("default", {profile: {name: "Alex", avatar: "cat"}});
  assert.equal(res.revision, 2);
  assert.equal(res.profile.name, "Alex");
  assert.equal(posted.length, 1);
  assert.deepEqual(posted[0], {type: "updated", id: "default", revision: 2, profileChanged: true});
  client.close();
});
