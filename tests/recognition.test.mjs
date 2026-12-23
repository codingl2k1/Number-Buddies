import test from "node:test";
import assert from "node:assert/strict";
import {
  OVERLAP_LEAD_IN_SECONDS,
  QUIET_EMPTY_RMS,
  STRONG_OVERLAP_RMS,
  TARGET_PRE_SPEECH_SECONDS,
  classifyOverlapResult,
  computeLeadInPadFrames,
  shouldSuppressQuietEmpty,
  voiceAnswerSubmission,
  voiceThresholds,
} from "../resources/audio/recognition.js";

test("voiceThresholds separates broadcast overlap and quiet post-broadcast thresholds with hysteresis", () => {
  const broadcastWithMusic = voiceThresholds({ambient: .002, broadcastAudio: true, musicLevel: .18});
  assert.ok(broadcastWithMusic.onset > .04, "broadcast onset stays above TTS + BGM bleed");
  assert.ok(broadcastWithMusic.hold < broadcastWithMusic.onset * .6, "hold drops to preserve syllable tails");

  const broadcastQuietMusic = voiceThresholds({ambient: .002, broadcastAudio: true, musicLevel: 0});
  assert.equal(broadcastQuietMusic.onset, .024);
  assert.ok(broadcastQuietMusic.hold < broadcastQuietMusic.onset);

  // After broadcast finishes, BGM is ducked so quiet listening thresholds apply regardless of musicLevel.
  const postBroadcast = voiceThresholds({ambient: .001, broadcastAudio: false, musicLevel: .18});
  assert.equal(postBroadcast.onset, .0065);
  assert.equal(postBroadcast.hold, .0035);
  assert.ok(postBroadcast.hold < postBroadcast.onset);
});

test("shouldSuppressQuietEmpty ignores faint hands-free empty clips but surfaces loud or manual ones", () => {
  assert.equal(
    shouldSuppressQuietEmpty({automatic: true, wasTest: false, modal: false, transcript: "", peakRms: .008}),
    true,
  );
  assert.equal(
    shouldSuppressQuietEmpty({automatic: true, wasTest: false, modal: false, transcript: "", peakRms: QUIET_EMPTY_RMS}),
    false,
  );
  assert.equal(
    shouldSuppressQuietEmpty({automatic: true, wasTest: false, modal: false, transcript: "hello", peakRms: .008}),
    false,
  );
  assert.equal(
    shouldSuppressQuietEmpty({automatic: false, wasTest: false, modal: false, transcript: "", peakRms: .008}),
    false,
  );
  assert.equal(
    shouldSuppressQuietEmpty({automatic: true, wasTest: true, modal: false, transcript: "", peakRms: .008}),
    false,
  );
});

test("computeLeadInPadFrames pads short overlap or early-start buffers without exceeding maxFrames", () => {
  const rate = 48000;
  // 2 pre-speech blocks + 2 hot blocks at 48 kHz (4096 buffered, 2048 voiced -> 2048 pre-speech)
  const pad = computeLeadInPadFrames({bufferedFrames: 4096, voicedFrames: 2048, rate, maxFrames: rate * 5});
  assert.equal(pad, Math.round(rate * TARGET_PRE_SPEECH_SECONDS) - 2048);

  // Full 300ms quiet lead-in needs no extra zero-padding.
  const quietPad = computeLeadInPadFrames({bufferedFrames: 15360, voicedFrames: 1024, rate, maxFrames: rate * 5});
  assert.equal(quietPad, 0);

  // Never exceeds maxFrames headroom.
  const capped = computeLeadInPadFrames({bufferedFrames: 4096, voicedFrames: 2048, rate, maxFrames: 4596});
  assert.equal(capped, 500);

  assert.ok(OVERLAP_LEAD_IN_SECONDS.zh < .08 && OVERLAP_LEAD_IN_SECONDS.en < .08);
});

test("classifyOverlapResult accepts quick answers on identity questions like 6-0=6", () => {
  const question = {a: 6, b: 0, op: "-", answer: 6};

  // User quickly answers "6" during broadcast (strong speech even within 200ms).
  assert.equal(
    classifyOverlapResult({
      transcript: "六",
      number: 6,
      question,
      endedDuringBroadcast: true,
      startedAt: 1200,
      endedAt: 1700,
      broadcastStartedAt: 1000,
      peakRms: STRONG_OVERLAP_RMS + .08,
    }),
    null,
  );

  // User answers "6" at 400ms after broadcast start even at moderate volume.
  assert.equal(
    classifyOverlapResult({
      transcript: "六",
      number: 6,
      question,
      endedDuringBroadcast: true,
      startedAt: 1400,
      endedAt: 1850,
      broadcastStartedAt: 1000,
      peakRms: .05,
    }),
    null,
  );

  // Faint TTS bleed of "6" right at broadcast start (< 320ms, low RMS) is still blocked as overlap-early.
  assert.equal(
    classifyOverlapResult({
      transcript: "六",
      number: 6,
      question,
      endedDuringBroadcast: true,
      startedAt: 1120,
      endedAt: 1600,
      broadcastStartedAt: 1000,
      peakRms: .04,
    }),
    "overlap-early",
  );
});

test("classifyOverlapResult surfaces loud empty/unrecognized speech while ignoring faint bleed", () => {
  const question = {a: 6, b: 0, op: "-", answer: 6};

  // Faint residual bleed returning empty is silently absorbed.
  assert.equal(
    classifyOverlapResult({
      transcript: "",
      number: null,
      question,
      peakRms: .035,
    }),
    "overlap-empty",
  );

  // Loud user speech returning empty (e.g. peak=32542) is NOT silently swallowed.
  assert.equal(
    classifyOverlapResult({
      transcript: "",
      number: null,
      question,
      peakRms: .35,
    }),
    null,
  );

  // Spoken wrong operand bleed while broadcast is playing is ignored as overlap-operand.
  assert.equal(
    classifyOverlapResult({
      transcript: "一",
      number: 1,
      question: {a: 6, b: 1, op: "-", answer: 5},
      endedDuringBroadcast: true,
      broadcastStartedAt: 1000,
      startedAt: 1200,
      endedAt: 1650,
      peakRms: .04,
    }),
    "overlap-operand",
  );

  // Wrong answer spoken after broadcast already ended (> 180ms later) is NOT dropped as bleed.
  assert.equal(
    classifyOverlapResult({
      transcript: "一",
      number: 1,
      question: {a: 6, b: 1, op: "-", answer: 5},
      endedDuringBroadcast: false,
      broadcastStartedAt: 1000,
      startedAt: 2200,
      endedAt: 2700,
      lastBroadcastEndedAt: 2100,
      peakRms: .05,
    }),
    null,
  );
});

test("a repeated wrong spoken number confirms the original answer", () => {
  const question = {answer: 12, wrong: 0, pendingVoiceAnswer: null};
  const firstDecoder = {practiceSample: {activeMs: 1200}};
  const retryDecoder = {practiceSample: {activeMs: 3400}};
  assert.equal(voiceAnswerSubmission({question, number: 11, decoder: firstDecoder}), null);
  question.pendingVoiceAnswer = {number: 11, decoder: firstDecoder};
  assert.equal(voiceAnswerSubmission({question, number: 10, decoder: retryDecoder}), null);
  assert.deepEqual(voiceAnswerSubmission({question, number: 11, decoder: retryDecoder}), {
    confirmed: true, decoder: firstDecoder,
  });
  assert.deepEqual(voiceAnswerSubmission({question, number: 12, decoder: retryDecoder}), {
    confirmed: false, decoder: retryDecoder,
  });
  assert.deepEqual(voiceAnswerSubmission({question, number: 10, decoder: retryDecoder, deadline: true}), {
    confirmed: false, decoder: retryDecoder,
  });
  question.wrong = 1;
  question.pendingVoiceAnswer = null;
  assert.deepEqual(voiceAnswerSubmission({question, number: 10, decoder: retryDecoder}), {
    confirmed: false, decoder: retryDecoder,
  });
});
