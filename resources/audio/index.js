import {countPitches, cueMap, takeAwayPitches} from "./effects.js";
import {musicTracks} from "./music.js";

const oscillatorTail = .01;

export class GameAudio {
  constructor(settings) {
    this.settings = settings;
    this.context = null;
    this.effects = new Set();
    this.track = null;
    this.playback = null;
    this.recordings = new Map();
    this.ducked = false;
    this.capturing = false;
    this.speech = null;
    this.speechVolume = .94;
  }

  async unlock() {
    if (!this.context) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      this.context = new Context();
      this.music = this.context.createGain();
      this.sfx = this.context.createGain();
      this.voiceOut = this.context.createGain();
      this.filter = this.context.createBiquadFilter();
      this.filter.type = "lowpass";
      this.filter.frequency.value = 1850;
      this.filter.connect(this.music).connect(this.context.destination);
      this.sfx.connect(this.context.destination);
      this.voiceOut.connect(this.context.destination);
      this.music.gain.value = 0;
      this.sfx.gain.value = 0;
      this.voiceOut.gain.value = this.speechVolume;
      this.update();
    }
    if (this.context.state !== "running") await this.context.resume();
    this.startMusic();
  }

  ramp(gain, value, seconds) {
    const now = this.context.currentTime;
    if (typeof gain.cancelAndHoldAtTime === "function") gain.cancelAndHoldAtTime(now);
    else {
      const current = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(current, now);
    }
    gain.linearRampToValueAtTime(value, now + seconds);
  }

  update(fade = .06) {
    if (!this.context) return;
    const {settings} = this;
    this.ramp(this.music.gain, settings.musicEnabled && !this.ducked ? settings.music : 0, fade);
    this.ramp(this.sfx.gain, settings.sfxEnabled && !this.capturing ? settings.sfx : 0, .035);
  }

  duck(active) {
    if (this.ducked === active) return;
    this.ducked = active;
    this.update(active ? .12 : .24);
    if (!active && this.playback?.paused && this.context?.state === "running") {
      this.queueMusic(this.playback);
    }
  }

  capture(active) {
    if (this.capturing === active) return;
    this.capturing = active;
    if (active) this.cutEffects();
    this.update(this.ducked ? .01 : .4);
  }

  notes(notes, output, time, scale = 1, effect = false) {
    const context = this.context;
    if (!context || context.state !== "running") return;
    for (const [pitch, delay, duration, volume, endPitch] of notes) {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      const start = time + delay * scale;
      const end = start + duration * scale;
      oscillator.type = pitch < 72 ? "sine" : "triangle";
      oscillator.frequency.setValueAtTime(440 * 2 ** ((pitch - 69) / 12), start);
      if (endPitch) oscillator.frequency.exponentialRampToValueAtTime(440 * 2 ** ((endPitch - 69) / 12), end);
      envelope.gain.setValueAtTime(.0001, start);
      envelope.gain.exponentialRampToValueAtTime(volume, start + .009);
      envelope.gain.exponentialRampToValueAtTime(.0001, end);
      oscillator.connect(envelope).connect(output);
      if (effect) this.effects.add(oscillator);
      oscillator.onended = () => {
        this.effects.delete(oscillator);
        oscillator.disconnect();
        envelope.disconnect();
      };
      oscillator.start(start);
      oscillator.stop(end + oscillatorTail);
    }
  }

  cue(name, scale = 1) {
    if (this.capturing || !this.settings.sfxEnabled || !this.context) return;
    this.notes(cueMap[name], this.sfx, this.context.currentTime, scale, true);
  }

  cueDuration(name, scale = 1) {
    if (!this.settings.sfxEnabled || !this.settings.sfx) return 0;
    const end = Math.max(...cueMap[name].map(([, delay, duration]) => delay + duration));
    return (end * scale + oscillatorTail) * 1000;
  }

  count(index) {
    if (this.capturing || !this.settings.sfxEnabled || !this.context) return;
    this.notes([[countPitches[index % countPitches.length], 0, .14, .16]], this.sfx, this.context.currentTime, 1, true);
  }

  takeAway(index) {
    if (this.capturing || !this.settings.sfxEnabled || !this.context) return;
    const pitch = takeAwayPitches[Math.min(index, takeAwayPitches.length - 1)];
    this.notes([[pitch, 0, .12, .14]], this.sfx, this.context.currentTime, 1, true);
  }

  cutEffects() {
    if (!this.context) return;
    for (const oscillator of this.effects) oscillator.stop(this.context.currentTime);
    this.effects.clear();
  }

  stopSpeech() {
    const active = this.speech;
    if (!active) return;
    this.speech = null;
    active.finish(false);
    try {
      active.source.onended = null;
      active.source.stop();
    } catch { /* Source may already have ended. */ }
    try {
      active.source.disconnect();
    } catch { /* Ignore disconnect errors. */ }
  }

  async playSpeechBuffer(wavBuffer, {decoded = null, signal = null} = {}) {
    if (signal?.aborted) return {played: false, audioBuffer: decoded};
    await this.unlock();
    if (!this.context || this.context.state !== "running" || signal?.aborted) {
      return {played: false, audioBuffer: decoded};
    }
    const audioBuffer = decoded ?? await this.context.decodeAudioData(wavBuffer.slice(0));
    if (signal?.aborted) return {played: false, audioBuffer};
    this.stopSpeech();
    return new Promise(resolve => {
      const source = this.context.createBufferSource();
      source.buffer = audioBuffer;
      // Route voice directly to destination so it mixes cleanly on top of the active BGM.
      source.connect(this.voiceOut);
      let settled = false;
      const finish = played => {
        if (settled) return;
        settled = true;
        signal?.removeEventListener("abort", onAbort);
        if (this.speech?.source === source) this.speech = null;
        try { source.disconnect(); } catch { /* Ignore disconnect errors. */ }
        resolve({played, audioBuffer});
      };
      const onAbort = () => this.stopSpeech();
      signal?.addEventListener("abort", onAbort, {once: true});
      source.onended = () => finish(true);
      this.speech = {source, finish};
      source.start();
    });
  }

  playMusic(name) {
    const track = musicTracks[name] ?? null;
    if (this.track === track) return;
    this.track = track;

    if (this.playback?.gain) {
      const {gain, timer, source} = this.playback;
      clearInterval(timer);
      this.ramp(gain.gain, 0, .25);
      source?.stop(this.context.currentTime + .25);
      setTimeout(() => {
        source?.disconnect();
        gain.disconnect();
      }, 300);
    }
    this.playback = null;
    this.startMusic(.35);
  }

  startMusic(fadeIn = .06) {
    if (!this.track || this.playback || this.context?.state !== "running") return;
    if (this.track.url) {
      this.startRecording(this.track, fadeIn);
      return;
    }
    this.startSynthesizedMusic(this.track, fadeIn);
  }

  async startRecording(track, fadeIn) {
    const playback = {track};
    this.playback = playback;
    try {
      let recording = this.recordings.get(track.url);
      if (!recording) {
        recording = fetch(track.url).then(response => {
          if (!response.ok) throw new Error(`Music request failed (${response.status})`);
          return response.arrayBuffer();
        }).then(data => this.context.decodeAudioData(data)).catch(error => {
          this.recordings.delete(track.url);
          throw error;
        });
        this.recordings.set(track.url, recording);
      }
      const buffer = await recording;
      if (this.playback !== playback) return;
      const source = this.context.createBufferSource();
      const gain = this.context.createGain();
      gain.gain.value = 0;
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain).connect(this.music);
      this.ramp(gain.gain, 1, fadeIn);
      source.start();
      Object.assign(playback, {source, gain});
    } catch (error) {
      if (this.playback !== playback) return;
      console.warn("Could not load the scene's login music", error);
      this.startSynthesizedMusic(musicTracks.setup, fadeIn);
    }
  }

  startSynthesizedMusic(track, fadeIn) {
    const gain = this.context.createGain();
    gain.gain.value = 0;
    gain.connect(this.filter);
    this.ramp(gain.gain, 1, fadeIn);
    const {bpm, introBeats = 0} = track;
    const nextBeat = this.context.currentTime + .04 + introBeats * 60 / bpm;
    const playback = {track, gain, beat: 0, nextBeat, paused: false};
    playback.timer = setInterval(() => this.queueMusic(playback), 90);
    this.playback = playback;
    this.queueMusic(playback);
  }

  queueMusic(playback) {
    if (this.context.state !== "running") return;
    if (this.ducked) {
      playback.paused = true;
      return;
    }
    const {track, gain} = playback;
    const now = this.context.currentTime;
    const beatSeconds = 60 / track.bpm;
    if (playback.paused) {
      playback.paused = false;
      if (now >= playback.nextBeat - .04) {
        // Resume cleanly on the next 4-beat bar boundary so music enters on a downbeat.
        playback.beat = Math.ceil(playback.beat / 4) * 4;
        playback.nextBeat = now + .03;
      }
    }
    if (playback.nextBeat < now - .15) playback.nextBeat = now + .015;
    while (playback.nextBeat < now + .18) {
      const notes = track.beats[playback.beat % track.beats.length];
      this.notes(notes, gain, playback.nextBeat, beatSeconds);
      playback.beat++;
      playback.nextBeat += beatSeconds;
    }
  }
}
