// Non-blocking server profile API client with state-coalescing dirty-patch queue,
// single-flight ordering, exponential backoff retry, and keepalive exit flush.

import {mergeRecentQuestions, RECENT_ATTEMPT_LIMIT} from "../practice.js";

const DEFAULT_TIMEOUT_MS = 5000;
const DEFAULT_ANSWER_COALESCE_MS = 50;
const DEFAULT_BACKOFF_BASE_MS = 1000;
const DEFAULT_BACKOFF_MAX_MS = 15000;

function cloneValue(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function createEmptyPatch() {
  return {
    profile: null,
    rewards: null,
    practiceClear: false,
    basePracticeRevision: null,
    practiceFacts: new Map(),
    practiceAttempts: [],
    practiceQuestions: {en: [], zh: []},
    practiceReplace: null,
    extensions: null,
  };
}

function isPatchEmpty(patch) {
  return !patch || (
    patch.profile === null &&
    patch.rewards === null &&
    !patch.practiceClear &&
    patch.practiceReplace === null &&
    patch.practiceFacts.size === 0 &&
    patch.practiceAttempts.length === 0 &&
    patch.practiceQuestions.en.length === 0 && patch.practiceQuestions.zh.length === 0 &&
    patch.extensions === null
  );
}

function applyDeltaToPatch(target, delta) {
  if (!delta || typeof delta !== "object") return;
  if (delta.profile && typeof delta.profile === "object") {
    target.profile = {...(target.profile ?? {}), ...cloneValue(delta.profile)};
  }
  if (delta.rewards && typeof delta.rewards === "object") {
    target.rewards = cloneValue(delta.rewards);
  }
  if (delta.extensions && typeof delta.extensions === "object") {
    target.extensions = {...(target.extensions ?? {}), ...cloneValue(delta.extensions)};
  }
  if (delta.practice && typeof delta.practice === "object") {
    const p = delta.practice;
    if (p.op === "clear") {
      target.practiceClear = true;
      target.practiceReplace = null;
      target.practiceFacts.clear();
      target.practiceAttempts = [];
      target.practiceQuestions = {en: [], zh: []};
      if (Number.isSafeInteger(p.basePracticeRevision)) {
        target.basePracticeRevision = p.basePracticeRevision;
      }
    } else if (p.op === "replace") {
      target.practiceClear = false;
      target.practiceFacts.clear();
      target.practiceAttempts = [];
      target.practiceQuestions = {en: [], zh: []};
      target.practiceReplace = cloneValue(p.data);
    } else if (p.op === "record") {
      if (target.practiceClear) {
        // A new record after a pending clear will apply on the next clear+record boundary;
        // preserve the clear and accumulate subsequent records only if revision matched.
      }
      if (target.basePracticeRevision === null && Number.isSafeInteger(p.basePracticeRevision)) {
        target.basePracticeRevision = p.basePracticeRevision;
      }
      if (p.facts && typeof p.facts === "object") {
        for (const [key, fact] of Object.entries(p.facts)) {
          target.practiceFacts.set(key, cloneValue(fact));
        }
      }
      if (Array.isArray(p.appendAttempts) && p.appendAttempts.length) {
        target.practiceAttempts.push(...cloneValue(p.appendAttempts));
        target.practiceAttempts = target.practiceAttempts.slice(-RECENT_ATTEMPT_LIMIT);
      }
      if (Array.isArray(p.appendQuestions) && p.appendQuestions.length) {
        mergeRecentQuestions(target.practiceQuestions, cloneValue(p.appendQuestions));
      }
    }
  }
}

function mergeFailedPatchUnderPending(failed, pending) {
  // Re-apply newer pending changes on top of the failed patch so nothing is lost and newer state wins.
  const merged = createEmptyPatch();
  if (failed.profile) merged.profile = {...failed.profile};
  if (pending.profile) merged.profile = {...(merged.profile ?? {}), ...pending.profile};

  merged.rewards = pending.rewards ?? failed.rewards;

  if (failed.extensions) merged.extensions = {...failed.extensions};
  if (pending.extensions) merged.extensions = {...(merged.extensions ?? {}), ...pending.extensions};

  if (pending.practiceClear) {
    merged.practiceClear = true;
    merged.basePracticeRevision = pending.basePracticeRevision ?? failed.basePracticeRevision;
  } else if (pending.practiceReplace) {
    merged.practiceReplace = pending.practiceReplace;
  } else {
    merged.practiceClear = failed.practiceClear;
    merged.practiceReplace = failed.practiceReplace;
    merged.basePracticeRevision = failed.basePracticeRevision ?? pending.basePracticeRevision;
    for (const [key, fact] of failed.practiceFacts.entries()) {
      merged.practiceFacts.set(key, fact);
    }
    for (const [key, fact] of pending.practiceFacts.entries()) {
      merged.practiceFacts.set(key, fact);
    }
    merged.practiceAttempts = [...failed.practiceAttempts, ...pending.practiceAttempts].slice(-RECENT_ATTEMPT_LIMIT);
    mergeRecentQuestions(merged.practiceQuestions, [...failed.practiceQuestions.en, ...failed.practiceQuestions.zh,
      ...pending.practiceQuestions.en, ...pending.practiceQuestions.zh]);
  }
  return merged;
}

function serializePatchPayload(patch) {
  const body = {};
  if (patch.profile) body.profile = patch.profile;
  if (patch.rewards) body.rewards = patch.rewards;
  if (patch.extensions) body.extensions = patch.extensions;
  if (patch.practiceClear) {
    body.practice = {
      op: "clear",
      ...(patch.basePracticeRevision !== null ? {basePracticeRevision: patch.basePracticeRevision} : {}),
    };
  } else if (patch.practiceReplace) {
    body.practice = {op: "replace", data: patch.practiceReplace};
  } else if (patch.practiceFacts.size > 0 || patch.practiceAttempts.length > 0 ||
      patch.practiceQuestions.en.length > 0 || patch.practiceQuestions.zh.length > 0) {
    body.practice = {
      op: "record",
      ...(patch.basePracticeRevision !== null ? {basePracticeRevision: patch.basePracticeRevision} : {}),
      facts: Object.fromEntries(patch.practiceFacts.entries()),
      appendAttempts: patch.practiceAttempts,
      appendQuestions: [...patch.practiceQuestions.en, ...patch.practiceQuestions.zh],
    };
  }
  return body;
}

export class ApiError extends Error {
  constructor(message, {status = 0, payload = null} = {}) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

export class ProfileSyncClient {
  constructor({
    fetchImpl = (...args) => globalThis.fetch(...args),
    baseUrl = "",
    requestTimeoutMs = DEFAULT_TIMEOUT_MS,
    defaultCoalesceMs = DEFAULT_ANSWER_COALESCE_MS,
    backoffBaseMs = DEFAULT_BACKOFF_BASE_MS,
    backoffMaxMs = DEFAULT_BACKOFF_MAX_MS,
    channelName = "number-buddies.profiles",
    onSyncStateChange = null,
    onRemoteEvent = null,
  } = {}) {
    this.fetchImpl = fetchImpl;
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.requestTimeoutMs = requestTimeoutMs;
    this.defaultCoalesceMs = defaultCoalesceMs;
    this.backoffBaseMs = backoffBaseMs;
    this.backoffMaxMs = backoffMaxMs;
    this.onSyncStateChange = onSyncStateChange;
    this.onRemoteEvent = onRemoteEvent;

    this.queues = new Map();
    this.channel = null;
    if (channelName && typeof globalThis.BroadcastChannel === "function") {
      try {
        this.channel = new globalThis.BroadcastChannel(channelName);
        this.channel.addEventListener("message", event => {
          this.onRemoteEvent?.(event.data);
        });
      } catch {
        this.channel = null;
      }
    }
  }

  close() {
    for (const slot of this.queues.values()) {
      clearTimeout(slot.timer);
      clearTimeout(slot.retryTimer);
    }
    this.channel?.close();
    this.channel = null;
  }

  url(path) {
    return `${this.baseUrl}${path}`;
  }

  notifyTabs(event) {
    try {
      this.channel?.postMessage(event);
    } catch {
      // BroadcastChannel is best-effort.
    }
  }

  async requestJson(path, {method = "GET", body = undefined, headers = {}, timeoutMs = this.requestTimeoutMs, keepalive = false} = {}) {
    const controller = typeof AbortController === "function" && !keepalive && timeoutMs > 0
      ? new AbortController()
      : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    const reqHeaders = {...headers};
    let serialized;
    if (body !== undefined) {
      reqHeaders["Content-Type"] = "application/json; charset=utf-8";
      serialized = JSON.stringify(body);
    }
    try {
      const response = await this.fetchImpl(this.url(path), {
        method,
        headers: reqHeaders,
        body: serialized,
        cache: "no-store",
        ...(keepalive ? {keepalive: true} : {}),
        ...(controller ? {signal: controller.signal} : {}),
      });
      if (response.status === 304) {
        return {status: 304, data: null, headers: response.headers};
      }
      if (response.status === 204) {
        return {status: 204, data: null, headers: response.headers};
      }
      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }
      if (!response.ok) {
        throw new ApiError(data?.error || `HTTP ${response.status}`, {
          status: response.status,
          payload: data,
        });
      }
      return {status: response.status, data, headers: response.headers};
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(error?.message || "Network error", {status: 0});
    } finally {
      if (timer !== null) clearTimeout(timer);
    }
  }

  async listProfiles() {
    const {data} = await this.requestJson("/api/profiles");
    return data;
  }

  async getProfile(profileId, {etag = null} = {}) {
    const headers = etag ? {"If-None-Match": etag} : {};
    const {status, data, headers: resHeaders} = await this.requestJson(
      `/api/profiles/${encodeURIComponent(profileId)}`,
      {headers},
    );
    const nextEtag = resHeaders?.get?.("etag") ?? (data?.meta?.revision !== undefined ? `"${data.meta.revision}"` : etag);
    return {
      status,
      profile: data,
      etag: nextEtag,
      existsOnDisk: resHeaders?.get?.("x-profile-exists") !== "0",
    };
  }

  async createProfile({id = undefined, name, avatar}) {
    const {data} = await this.requestJson("/api/profiles", {
      method: "POST",
      body: id ? {id, name, avatar} : {name, avatar},
    });
    if (data?.id) this.notifyTabs({type: "created", id: data.id});
    return data;
  }

  async deleteProfile(profileId) {
    this.discardPending(profileId);
    await this.requestJson(`/api/profiles/${encodeURIComponent(profileId)}`, {method: "DELETE"});
    this.queues.delete(profileId);
    this.notifyTabs({type: "deleted", id: profileId});
  }

  async patchNow(profileId, delta, {broadcastType = "updated"} = {}) {
    await this.flush(profileId, {timeoutMs: this.requestTimeoutMs});
    const {data} = await this.requestJson(`/api/profiles/${encodeURIComponent(profileId)}`, {
      method: "PATCH",
      body: delta,
    });
    if (broadcastType) {
      this.notifyTabs({
        type: broadcastType,
        id: profileId,
        revision: data?.revision,
        profileChanged: Boolean(delta?.profile),
      });
    }
    return data;
  }

  _slot(profileId) {
    let slot = this.queues.get(profileId);
    if (!slot) {
      slot = {
        pending: createEmptyPatch(),
        inFlight: false,
        generation: 0,
        timer: null,
        retryTimer: null,
        backoffMs: this.backoffBaseMs,
        status: "synced",
        waiters: [],
      };
      this.queues.set(profileId, slot);
    }
    return slot;
  }

  _emitState(profileId, status, error = null) {
    const slot = this._slot(profileId);
    if (slot.status === status && !error) return;
    slot.status = status;
    this.onSyncStateChange?.({profileId, status, error, hasUnsaved: this.hasUnsaved(profileId)});
  }

  _resolveWaiters(slot) {
    if (!slot.waiters.length) return;
    const waiters = slot.waiters.splice(0);
    for (const resolve of waiters) resolve();
  }

  hasUnsaved(profileId) {
    const slot = this.queues.get(profileId);
    if (!slot) return false;
    return slot.inFlight || !isPatchEmpty(slot.pending);
  }

  discardPending(profileId) {
    const slot = this.queues.get(profileId);
    if (!slot) return;
    slot.generation++;
    clearTimeout(slot.timer);
    clearTimeout(slot.retryTimer);
    slot.timer = null;
    slot.retryTimer = null;
    slot.pending = createEmptyPatch();
    slot.inFlight = false;
    this._emitState(profileId, "synced");
    this._resolveWaiters(slot);
  }

  queuePatch(profileId, delta, {delayMs = this.defaultCoalesceMs, immediate = false, defer = false} = {}) {
    const slot = this._slot(profileId);
    applyDeltaToPatch(slot.pending, delta);
    if (isPatchEmpty(slot.pending)) return;

    if (defer && !immediate) {
      return;
    }

    clearTimeout(slot.retryTimer);
    slot.retryTimer = null;

    if (immediate || delayMs <= 0) {
      clearTimeout(slot.timer);
      slot.timer = null;
      this._drain(profileId);
      return;
    }

    if (slot.timer !== null) clearTimeout(slot.timer);
    slot.timer = setTimeout(() => {
      slot.timer = null;
      this._drain(profileId);
    }, delayMs);
  }

  async _drain(profileId) {
    const slot = this._slot(profileId);
    if (slot.inFlight) return;
    if (isPatchEmpty(slot.pending)) {
      this._emitState(profileId, "synced");
      this._resolveWaiters(slot);
      return;
    }

    clearTimeout(slot.timer);
    clearTimeout(slot.retryTimer);
    slot.timer = null;
    slot.retryTimer = null;

    const sending = slot.pending;
    const generation = slot.generation;
    slot.pending = createEmptyPatch();
    slot.inFlight = true;
    this._emitState(profileId, "saving");

    const payload = serializePatchPayload(sending);
    try {
      const {data} = await this.requestJson(`/api/profiles/${encodeURIComponent(profileId)}`, {
        method: "PATCH",
        body: payload,
      });
      if (this.queues.get(profileId) !== slot || slot.generation !== generation) return;
      slot.inFlight = false;
      slot.backoffMs = this.backoffBaseMs;
      this.notifyTabs({
        type: "updated",
        id: profileId,
        revision: data?.revision,
        profileChanged: Boolean(sending.profile),
      });

      if (!isPatchEmpty(slot.pending)) {
        this._drain(profileId);
      } else {
        this._emitState(profileId, "synced");
        this._resolveWaiters(slot);
      }
    } catch (error) {
      if (this.queues.get(profileId) !== slot || slot.generation !== generation) return;
      slot.inFlight = false;

      if (error instanceof ApiError && error.status === 409) {
        // Stale practice revision (e.g., cleared in another tab): drop stale practice delta
        // but preserve any rewards/profile/extensions delta so it still saves cleanly.
        const salvage = createEmptyPatch();
        salvage.profile = sending.profile;
        salvage.rewards = sending.rewards;
        salvage.extensions = sending.extensions;
        if (!isPatchEmpty(salvage)) {
          slot.pending = mergeFailedPatchUnderPending(salvage, slot.pending);
        }
        this.onRemoteEvent?.({type: "conflict", id: profileId, payload: error.payload});
        if (!isPatchEmpty(slot.pending)) {
          this._drain(profileId);
        } else {
          this._emitState(profileId, "synced");
          this._resolveWaiters(slot);
        }
        return;
      }

      if (error instanceof ApiError && error.status === 404) {
        // Profile was deleted on the server.
        slot.pending = createEmptyPatch();
        this.onRemoteEvent?.({type: "deleted", id: profileId});
        this._emitState(profileId, "synced");
        this._resolveWaiters(slot);
        return;
      }

      // Transient network error, timeout, or 5xx: merge failed patch under newer edits and retry with backoff.
      slot.pending = mergeFailedPatchUnderPending(sending, slot.pending);
      const waitMs = slot.backoffMs;
      slot.backoffMs = Math.min(this.backoffMaxMs, slot.backoffMs * 2);
      this._emitState(profileId, "retrying", error);
      this._resolveWaiters(slot);
      slot.retryTimer = setTimeout(() => {
        slot.retryTimer = null;
        this._drain(profileId);
      }, waitMs);
    }
  }

  flush(profileId, {timeoutMs = 1500} = {}) {
    const slot = this.queues.get(profileId);
    if (!slot || (!slot.inFlight && isPatchEmpty(slot.pending))) {
      return Promise.resolve(true);
    }
    clearTimeout(slot.timer);
    clearTimeout(slot.retryTimer);
    slot.timer = null;
    slot.retryTimer = null;
    if (!slot.inFlight) {
      this._drain(profileId);
    }
    return new Promise(resolve => {
      let settled = false;
      const done = ok => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(ok);
      };
      const timer = setTimeout(() => done(!this.hasUnsaved(profileId)), timeoutMs);
      slot.waiters.push(() => done(!this.hasUnsaved(profileId)));
    });
  }

  flushKeepalive(profileId) {
    const slot = this.queues.get(profileId);
    if (!slot) return false;
    clearTimeout(slot.timer);
    clearTimeout(slot.retryTimer);
    slot.timer = null;
    slot.retryTimer = null;
    if (isPatchEmpty(slot.pending)) return false;

    const patch = slot.pending;
    const generation = slot.generation;
    slot.pending = createEmptyPatch();
    const payload = serializePatchPayload(patch);
    const body = JSON.stringify(payload);
    const keepalive = new TextEncoder().encode(body).length <= 60_000;
    try {
      const promise = this.fetchImpl(this.url(`/api/profiles/${encodeURIComponent(profileId)}`), {
        method: "PATCH",
        headers: {"Content-Type": "application/json; charset=utf-8"},
        body,
        ...(keepalive ? {keepalive: true} : {}),
        cache: "no-store",
      });
      promise?.catch?.(() => {
        if (this.queues.get(profileId) !== slot || slot.generation !== generation) return;
        // If page stays alive (e.g. visibilitychange) and keepalive fails, merge back for retry.
        slot.pending = mergeFailedPatchUnderPending(patch, slot.pending);
      });
      return true;
    } catch {
      if (this.queues.get(profileId) === slot && slot.generation === generation) {
        slot.pending = mergeFailedPatchUnderPending(patch, slot.pending);
      }
      return false;
    }
  }

  retryAll() {
    for (const [profileId, slot] of this.queues.entries()) {
      if (!slot.inFlight && !isPatchEmpty(slot.pending)) {
        this._drain(profileId);
      }
    }
  }
}
