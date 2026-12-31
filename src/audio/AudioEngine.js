import { SCENES } from '../state/journeyStore';

/**
 * Rich, multi-phrase 16-step harmonic arrangements with clear concert piano,
 * warm cello bass, crystal celesta/bells, and acoustic guitar fingerpicking.
 */
const TRACK_CONFIGS = {
  welcome: {
    tempoMs: 560,
    instrument: 'celestaPiano',
    padGain: 0.055,
    filterHz: 4600,
    chords: [
      [146.83, 293.66, 369.99, 440.0, 554.37], // Dmaj7
      [110.0, 220.0, 277.18, 329.63, 440.0], // A
      [123.47, 246.94, 293.66, 369.99, 440.0], // Bm7
      [98.0, 196.0, 246.94, 293.66, 369.99], // Gmaj7
    ],
    melody: [
      587.33, 659.25, 739.99, 880.0, 739.99, 659.25, 587.33, 554.37,
      659.25, 739.99, 880.0, 1108.73, 987.77, 880.0, 739.99, 659.25,
    ],
  },
  journey: {
    tempoMs: 490,
    instrument: 'grandPiano',
    padGain: 0.07,
    filterHz: 4200,
    chords: [
      [174.61, 220.0, 261.63, 329.63, 349.23], // Fmaj7
      [130.81, 196.0, 261.63, 329.63, 392.0], // C
      [146.83, 220.0, 261.63, 349.23, 440.0], // Dm7
      [116.54, 174.61, 220.0, 293.66, 349.23], // Bbmaj7
    ],
    melody: [
      523.25, 587.33, 659.25, 698.46, 659.25, 587.33, 523.25, 440.0,
      587.33, 659.25, 698.46, 880.0, 783.99, 698.46, 659.25, 587.33,
    ],
  },
  lake: {
    tempoMs: 550,
    instrument: 'harpPiano',
    padGain: 0.075,
    filterHz: 3900,
    chords: [
      [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
      [98.0, 196.0, 246.94, 293.66, 392.0], // G
      [110.0, 220.0, 261.63, 329.63, 392.0], // Am7
      [87.31, 174.61, 220.0, 261.63, 329.63], // Fmaj7
    ],
    melody: [
      523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 493.88, 392.0,
      659.25, 783.99, 987.77, 880.0, 783.99, 659.25, 587.33, 523.25,
    ],
  },
  dinner: {
    tempoMs: 470,
    instrument: 'acousticGuitar',
    padGain: 0.06,
    filterHz: 3800,
    chords: [
      [98.0, 196.0, 246.94, 293.66, 369.99], // Gmaj7
      [82.41, 164.81, 246.94, 293.66, 369.99], // Em9
      [130.81, 196.0, 246.94, 329.63, 392.0], // Cmaj7
      [146.83, 220.0, 293.66, 369.99, 440.0], // Dmaj7
    ],
    melody: [
      587.33, 659.25, 739.99, 783.99, 739.99, 659.25, 587.33, 493.88,
      783.99, 739.99, 659.25, 587.33, 659.25, 739.99, 880.0, 739.99,
    ],
  },
  proposal: {
    tempoMs: 580,
    instrument: 'emotionalPiano',
    padGain: 0.09,
    filterHz: 4400,
    chords: [
      [155.56, 233.08, 293.66, 392.0, 466.16], // Ebmaj7
      [116.54, 174.61, 233.08, 293.66, 349.23], // Bb
      [130.81, 196.0, 233.08, 311.13, 392.0], // Cm7
      [103.83, 155.56, 207.65, 261.63, 311.13], // Abmaj7
    ],
    melody: [
      622.25, 587.33, 523.25, 466.16, 523.25, 587.33, 622.25, 783.99,
      932.33, 880.0, 783.99, 698.46, 783.99, 622.25, 587.33, 622.25,
    ],
  },
  newyear: {
    tempoMs: 390,
    instrument: 'celebration',
    padGain: 0.085,
    filterHz: 5200,
    chords: [
      [110.0, 220.0, 277.18, 329.63, 415.3], // Amaj7
      [82.41, 164.81, 246.94, 329.63, 415.3], // E
      [92.5, 185.0, 277.18, 329.63, 440.0], // F#m7
      [146.83, 220.0, 277.18, 369.99, 440.0], // Dmaj7
    ],
    melody: [
      554.37, 659.25, 739.99, 880.0, 830.61, 880.0, 987.77, 880.0,
      1108.73, 987.77, 880.0, 739.99, 830.61, 880.0, 1108.73, 1318.51,
    ],
  },
};

class RomanticAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.ambienceGain = null;
    this.sfxGain = null;
    this.compressor = null;
    this.reverbNode = null;
    this.reverbSend = null;
    this.enabled = false;
    this.initialized = false;
    this.volume = 0.78;
    this.currentScene = 'welcome';
    this.stepIndex = 0;
    this.schedulerTimer = null;
    this.natureTimer = null;
    this.padOscillators = [];
    this.padGainNode = null;
    this.ambientNodes = null;
    this.footstepBuffer = null;
    this.htmlTracks = {};
    this.customTrackAvailability = {};
    this.probingTracks = false;
  }

  async probeCustomAudioFiles() {
    if (this.probingTracks) return;
    this.probingTracks = true;
    try {
      const res = await fetch('/audio/manifest.json');
      if (!res.ok) return;
      const data = await res.json();
      const tracks = data?.tracks || {};
      SCENES.forEach((scene) => {
        if (tracks[scene.id]) {
          this.customTrackAvailability[scene.id] = `/audio/${tracks[scene.id]}`;
        }
      });
    } catch {}
  }

  ensureContext() {
    if (this.initialized && this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();

    // Clean mastering dynamics compressor so piano/chimes sparkle without clipping
    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 3.2;
    this.compressor.attack.value = 0.008;
    this.compressor.release.value = 0.22;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.compressor.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.92;
    this.musicGain.connect(this.compressor);

    // Keep environmental sound subtle so music stays crystal clear
    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.value = 0.14;
    this.ambienceGain.connect(this.compressor);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.62;
    this.sfxGain.connect(this.compressor);

    this.reverbNode = this.createImpulseReverb(2.6, 2.6);
    this.reverbSend = this.ctx.createGain();
    this.reverbSend.gain.value = 0.34;
    this.reverbSend.connect(this.reverbNode);
    this.reverbNode.connect(this.musicGain);

    const stepLen = Math.floor(this.ctx.sampleRate * 0.09);
    const stepBuf = this.ctx.createBuffer(1, stepLen, this.ctx.sampleRate);
    const stepData = stepBuf.getChannelData(0);
    for (let i = 0; i < stepLen; i++) {
      stepData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / stepLen, 2.5);
    }
    this.footstepBuffer = stepBuf;

    this.initialized = true;
    this.probeCustomAudioFiles();
  }

  createImpulseReverb(durationSec, decay) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * durationSec);
    const impulse = this.ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.42;
      }
    }
    const convolver = this.ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  async start() {
    this.ensureContext();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    this.enabled = true;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.volume, now, 0.3);

    this.startAmbience();
    this.updateSceneTrack(this.currentScene, true);
    this.startScheduler();
  }

  stop() {
    this.enabled = false;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);

    Object.values(this.htmlTracks).forEach((track) => {
      if (track && !track.paused) {
        track.volume = 0;
        track.pause();
      }
    });
    if (this.schedulerTimer) {
      clearTimeout(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  toggle() {
    if (this.enabled) {
      this.stop();
      return false;
    }
    this.start();
    return true;
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.ctx && this.masterGain && this.enabled) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
    Object.entries(this.htmlTracks).forEach(([id, audio]) => {
      if (audio && id === this.currentScene && this.enabled) {
        audio.volume = this.volume * 0.85;
      }
    });
  }

  setScene(sceneId) {
    if (this.currentScene === sceneId) return;
    this.currentScene = sceneId;
    if (this.enabled) {
      this.updateSceneTrack(sceneId, false);
      this.updateAmbienceTone(sceneId);
    }
  }

  updateSceneTrack(sceneId, immediate) {
    const customUrl = this.customTrackAvailability[sceneId];
    Object.entries(this.htmlTracks).forEach(([id, audio]) => {
      if (id !== sceneId && audio && !audio.paused) {
        this.fadeOutHtmlAudio(audio);
      }
    });

    if (customUrl) {
      let audio = this.htmlTracks[sceneId];
      if (!audio) {
        audio = new Audio(customUrl);
        audio.loop = true;
        audio.crossOrigin = 'anonymous';
        audio.volume = 0;
        this.htmlTracks[sceneId] = audio;
      }
      audio.play().catch(() => {});
      this.fadeInHtmlAudio(audio, this.volume * 0.85);
      if (this.padGainNode && this.ctx) {
        this.padGainNode.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.4);
      }
      return;
    }

    this.refreshPad(sceneId, immediate);
  }

  fadeInHtmlAudio(audio, targetVol) {
    const step = () => {
      if (!this.enabled) return;
      if (audio.volume < targetVol - 0.02) {
        audio.volume = Math.min(targetVol, audio.volume + 0.04);
        requestAnimationFrame(step);
      } else {
        audio.volume = targetVol;
      }
    };
    requestAnimationFrame(step);
  }

  fadeOutHtmlAudio(audio) {
    const step = () => {
      if (audio.volume > 0.03) {
        audio.volume = Math.max(0, audio.volume - 0.04);
        requestAnimationFrame(step);
      } else {
        audio.volume = 0;
        audio.pause();
      }
    };
    requestAnimationFrame(step);
  }

  startAmbience() {
    if (!this.ctx || this.ambientNodes) return;
    const rate = this.ctx.sampleRate;
    const len = rate * 4;
    const buf = this.ctx.createBuffer(1, len, rate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.015 * white) / 1.015;
      data[i] = last * 1.1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 310;
    filter.Q.value = 0.8;

    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 95;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const ambLevel = this.ctx.createGain();
    ambLevel.gain.value = 0.16;

    noise.connect(filter);
    filter.connect(ambLevel);
    ambLevel.connect(this.ambienceGain);

    noise.start();
    lfo.start();
    this.ambientNodes = { noise, filter, lfo, ambLevel };
    this.startNatureSoundsLoop();
  }

  startNatureSoundsLoop() {
    if (this.natureTimer) clearInterval(this.natureTimer);
    this.natureTimer = setInterval(() => {
      if (!this.enabled || !this.ctx) return;
      const sc = this.currentScene;
      if ((sc === 'welcome' || sc === 'journey' || sc === 'lake') && Math.random() > 0.45) {
        this.playCricketChirp(Math.random() * 1.2 - 0.6);
      }
      if ((sc === 'welcome' || sc === 'journey') && Math.random() > 0.82) {
        this.playDistantBirdCall(Math.random() * 1.1 - 0.55);
      }
    }, 2200);
  }

  playCricketChirp(pan = 0) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 4200 + Math.random() * 300;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    for (let p = 0; p < 3; p++) {
      const t0 = now + p * 0.055;
      g.gain.linearRampToValueAtTime(0.018, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.04);
    }
    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    osc.connect(g);
    if (panner) {
      panner.pan.value = pan;
      g.connect(panner);
      panner.connect(this.ambienceGain);
    } else {
      g.connect(this.ambienceGain);
    }
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playDistantBirdCall(pan = 0) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(740, now + 0.28);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.024, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    osc.connect(g);
    if (panner) {
      panner.pan.value = pan;
      g.connect(panner);
      if (this.reverbNode) panner.connect(this.reverbNode);
      panner.connect(this.ambienceGain);
    } else {
      g.connect(this.ambienceGain);
    }
    osc.start(now);
    osc.stop(now + 0.5);
  }

  playFootstep(surface = 'earth') {
    if (!this.ctx || !this.enabled || !this.footstepBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.footstepBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = surface === 'wood' ? 320 : surface === 'stone' ? 680 : 480;
    filter.Q.value = surface === 'wood' ? 3.5 : 1.4;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(surface === 'wood' ? 0.038 : 0.025, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.ambienceGain);
    src.start(now);
  }

  updateAmbienceTone(sceneId) {
    if (!this.ambientNodes || !this.ctx) return;
    const now = this.ctx.currentTime;
    const targetFreq = sceneId === 'lake' ? 420 : sceneId === 'welcome' ? 300 : 250;
    const targetGain = sceneId === 'lake' ? 0.22 : sceneId === 'welcome' || sceneId === 'journey' ? 0.16 : 0.08;
    this.ambientNodes.filter.frequency.setTargetAtTime(targetFreq, now, 1.0);
    this.ambientNodes.ambLevel.gain.setTargetAtTime(targetGain, now, 1.0);
  }

  refreshPad(sceneId) {
    if (!this.ctx) return;
    const cfg = TRACK_CONFIGS[sceneId] || TRACK_CONFIGS.welcome;
    const now = this.ctx.currentTime;
    const chord = cfg.chords[0];

    if (this.padGainNode) {
      const oldPad = this.padGainNode;
      const oldOscs = this.padOscillators;
      oldPad.gain.setTargetAtTime(0.0001, now, 0.45);
      setTimeout(() => {
        oldOscs.forEach((o) => {
          try {
            o.stop();
          } catch {}
        });
      }, 1500);
    }

    const padGroup = this.ctx.createGain();
    padGroup.gain.setValueAtTime(0.0001, now);
    padGroup.gain.setTargetAtTime(cfg.padGain, now, 0.9);

    const padFilter = this.ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 780;
    padGroup.connect(padFilter);
    padFilter.connect(this.musicGain);
    padFilter.connect(this.reverbSend);

    const oscs = [];
    chord.slice(0, 3).forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = (idx - 1) * 5;
      osc.connect(padGroup);
      osc.start(now);
      oscs.push(osc);
    });

    this.padGainNode = padGroup;
    this.padOscillators = oscs;
  }

  startScheduler() {
    if (this.schedulerTimer) clearTimeout(this.schedulerTimer);
    const tick = () => {
      if (!this.enabled || !this.ctx) return;
      const sceneId = this.currentScene;
      const cfg = TRACK_CONFIGS[sceneId] || TRACK_CONFIGS.welcome;

      if (!this.customTrackAvailability[sceneId]) {
        const chordIdx = Math.floor(this.stepIndex / 4) % cfg.chords.length;
        const chord = cfg.chords[chordIdx];
        const noteInBar = this.stepIndex % 4;

        // Warm deep cello root bass on downbeat
        if (noteInBar === 0) {
          this.playBassNote(chord[0], 2.2);
          if (this.padOscillators.length >= 3) {
            const now = this.ctx.currentTime;
            this.padOscillators[0].frequency.setTargetAtTime(chord[0], now, 0.25);
            this.padOscillators[1].frequency.setTargetAtTime(chord[1], now, 0.25);
            this.padOscillators[2].frequency.setTargetAtTime(chord[2], now, 0.25);
          }
        }

        // Stereo-panned lyrical accompaniment arpeggio
        const arpNote = chord[1 + (noteInBar % (chord.length - 1))];
        const arpPan = noteInBar % 2 === 0 ? -0.35 : 0.35;
        this.playClearVoice(arpNote, cfg.instrument, 0.14, 2.0, cfg.filterHz, arpPan);

        // Expressive sparkling lead melody across 16-step phrase
        const melStep = this.stepIndex % cfg.melody.length;
        if (noteInBar === 0 || noteInBar === 2 || (melStep % 4 === 3 && sceneId !== 'proposal')) {
          const leadNote = cfg.melody[melStep];
          this.playClearVoice(leadNote, cfg.instrument, 0.16, 2.5, cfg.filterHz + 800, 0.08);
        }

        // Delicate crystal overtone chime in Welcome & New Year
        if ((sceneId === 'welcome' || sceneId === 'newyear') && noteInBar === 2) {
          this.playClearVoice(chord[chord.length - 1] * 2, 'celestaPiano', 0.075, 2.2, 5600, -0.22);
        }
      }

      this.stepIndex++;
      this.schedulerTimer = setTimeout(tick, cfg.tempoMs);
    };

    tick();
  }

  playBassNote(freq, duration) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 380;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.045);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(lp);
    lp.connect(g);
    g.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + duration + 0.1);
  }

  playClearVoice(freq, style, gainAmount, duration, cutoffHz, pan = 0) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    const noteGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(700, cutoffHz * 0.45), now + duration);

    // Three harmonic partials (1x fundamental + 2x octave warmth + 3x bell clarity)
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const osc3 = this.ctx.createOscillator();

    osc1.frequency.value = freq;
    osc2.frequency.value = freq * 2;
    osc3.frequency.value = freq * 3;

    if (style === 'celestaPiano' || style === 'harpPiano') {
      osc1.type = 'sine';
      osc2.type = 'sine';
      osc3.type = 'sine';
      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(gainAmount, now + 0.01);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    } else if (style === 'acousticGuitar') {
      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc3.type = 'triangle';
      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(gainAmount * 1.1, now + 0.006);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.72);
    } else {
      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc3.type = 'sine';
      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(gainAmount, now + 0.014);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    }

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.28;
    const g3 = this.ctx.createGain();
    g3.gain.value = style === 'celestaPiano' ? 0.14 : 0.08;

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    osc3.connect(g3);
    g3.connect(filter);

    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    filter.connect(noteGain);
    if (panner) {
      panner.pan.value = Math.max(-0.8, Math.min(0.8, pan));
      noteGain.connect(panner);
      panner.connect(this.musicGain);
      panner.connect(this.reverbSend);
    } else {
      noteGain.connect(this.musicGain);
      noteGain.connect(this.reverbSend);
    }

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);
    osc1.stop(now + duration + 0.15);
    osc2.stop(now + duration + 0.15);
    osc3.stop(now + duration + 0.15);
  }

  playProposalSparkle() {
    if (!this.ctx || !this.enabled) return;
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98];
    notes.forEach((f, idx) => {
      setTimeout(() => {
        this.playClearVoice(f, 'celestaPiano', 0.18, 2.5, 5200, (idx - 3) * 0.18);
      }, idx * 80);
    });
  }

  playFireworkLaunch(pan = 0) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const dur = 0.45;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 5.5;
    bp.frequency.setValueAtTime(340, now);
    bp.frequency.exponentialRampToValueAtTime(1450, now + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    src.connect(bp);
    bp.connect(g);
    if (panner) {
      panner.pan.value = Math.max(-0.9, Math.min(0.9, pan));
      g.connect(panner);
      panner.connect(this.sfxGain);
    } else {
      g.connect(this.sfxGain);
    }
    src.start(now);
  }

  playFireworkBurst(intensity = 1, pan = 0) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = Math.max(-0.9, Math.min(0.9, pan));
      panner.connect(this.sfxGain);
    }
    const targetOut = panner || this.sfxGain;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.45);

    const boomGain = this.ctx.createGain();
    boomGain.gain.setValueAtTime(0.28 * intensity, now);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

    osc.connect(boomGain);
    boomGain.connect(targetOut);
    osc.start(now);
    osc.stop(now + 0.6);

    const dur = 0.85;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 2.2);
      const crackle = Math.random() > 0.93 ? 1.5 : 0.45;
      data[i] = (Math.random() * 2 - 1) * env * crackle;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 1800;
    hp.Q.value = 0.8;

    const tailGain = this.ctx.createGain();
    tailGain.gain.setValueAtTime(0.16 * intensity, now);
    tailGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    noise.connect(hp);
    hp.connect(tailGain);
    tailGain.connect(targetOut);
    if (this.reverbNode) tailGain.connect(this.reverbNode);
    noise.start(now);
  }
}

export const audioEngine = new RomanticAudioEngine();
