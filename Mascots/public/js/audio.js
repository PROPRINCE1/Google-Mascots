/**
 * Procedural Web Audio API arcade sound & background music synthesizer.
 * Zero external audio files needed — works instantly offline and on mobile.
 */

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 4-bar (64-step) cheerful C -> G -> Am -> F arcade groove (0 = rest)
const BASS_PATTERN = [
  // Bar 1: C3
  48, 0, 48, 0, 60, 0, 48, 0, 48, 0, 55, 0, 60, 0, 55, 0,
  // Bar 2: G2
  43, 0, 43, 0, 55, 0, 43, 0, 43, 0, 50, 0, 55, 0, 50, 0,
  // Bar 3: A2
  45, 0, 45, 0, 57, 0, 45, 0, 45, 0, 52, 0, 57, 0, 52, 0,
  // Bar 4: F2 -> G2 turnaround
  41, 0, 41, 0, 53, 0, 41, 0, 43, 0, 55, 0, 50, 0, 55, 0
];

const LEAD_PATTERN = [
  // Bar 1
  72, 0, 76, 0, 79, 0, 76, 0, 84, 0, 79, 0, 76, 79, 0, 0,
  // Bar 2
  71, 0, 74, 0, 79, 0, 74, 0, 83, 0, 79, 0, 74, 79, 0, 0,
  // Bar 3
  72, 0, 76, 0, 81, 0, 76, 0, 84, 0, 81, 0, 79, 76, 0, 0,
  // Bar 4
  69, 0, 72, 0, 77, 0, 81, 0, 79, 0, 76, 0, 74, 0, 79, 0
];

const ARP_PATTERN = [
  72, 76, 79, 84, 72, 76, 79, 84, 72, 76, 79, 84, 79, 76, 74, 72,
  71, 74, 79, 83, 71, 74, 79, 83, 71, 74, 79, 83, 79, 74, 71, 74,
  72, 76, 81, 84, 72, 76, 81, 84, 72, 76, 81, 84, 81, 76, 79, 76,
  69, 72, 77, 81, 69, 72, 77, 81, 71, 74, 79, 83, 79, 74, 76, 79
];

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.musicGain = null;
    this.noiseBuffer = null;

    this.muted = false;
    this.musicEnabled = true;
    this.musicMode = 'idle'; // 'idle' | 'playing' | 'fever' | 'paused'

    this._musicTimer = null;
    this._step = 0;
    this._nextNoteTime = 0;

    try {
      this.muted = localStorage.getItem('mascots_muted') === '1';
      const musicPref = localStorage.getItem('mascots_music_on');
      this.musicEnabled = musicPref === null ? true : musicPref === '1';
    } catch {
      this.muted = false;
      this.musicEnabled = true;
    }
  }

  /** Lazily create and resume AudioContext on first user interaction. */
  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this._targetMusicGain();
        this.musicGain.connect(this.ctx.destination);
        this._buildNoiseBuffer();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.musicEnabled && this.ctx) {
      this._startMusicScheduler();
    }
  }

  _buildNoiseBuffer() {
    if (!this.ctx || this.noiseBuffer) return;
    const len = Math.floor(this.ctx.sampleRate * 0.08);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  _targetMusicGain() {
    if (!this.musicEnabled) return 0;
    if (this.musicMode === 'fever') return 0.36;
    if (this.musicMode === 'playing') return 0.28;
    if (this.musicMode === 'paused') return 0.1;
    return 0.16;
  }

  setMusicMode(mode) {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    if (this.ctx && this.musicGain) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(this._targetMusicGain(), now, 0.12);
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    try {
      localStorage.setItem('mascots_muted', this.muted ? '1' : '0');
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.unlock();
      this.playClick();
    }
    return this.muted;
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = Boolean(enabled);
    try {
      localStorage.setItem('mascots_music_on', this.musicEnabled ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
    if (!this.musicEnabled) {
      this._stopMusicScheduler();
      if (this.ctx && this.musicGain) {
        this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      }
    } else {
      this.unlock();
      if (this.ctx && this.musicGain) {
        this.musicGain.gain.setTargetAtTime(this._targetMusicGain(), this.ctx.currentTime, 0.08);
      }
      this._startMusicScheduler();
    }
    return this.musicEnabled;
  }

  toggleMusic() {
    const next = this.setMusicEnabled(!this.musicEnabled);
    if (next && !this.muted) {
      this.playClick();
    }
    return next;
  }

  setTabHidden(hidden) {
    if (hidden) {
      this._stopMusicScheduler();
    } else if (this.musicEnabled && this.ctx) {
      this._startMusicScheduler();
    }
  }

  _startMusicScheduler() {
    if (this._musicTimer || !this.ctx || !this.musicEnabled) return;
    this._nextNoteTime = Math.max(this.ctx.currentTime + 0.04, this._nextNoteTime);
    this._musicTimer = window.setInterval(() => this._scheduleLoop(), 35);
  }

  _stopMusicScheduler() {
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
  }

  _scheduleLoop() {
    if (!this.ctx || !this.musicEnabled || this.ctx.state !== 'running') return;
    const lookahead = 0.14;
    if (this._nextNoteTime < this.ctx.currentTime - 0.25) {
      this._nextNoteTime = this.ctx.currentTime + 0.03;
    }

    while (this._nextNoteTime < this.ctx.currentTime + lookahead) {
      this._scheduleStep(this._step, this._nextNoteTime);
      const bpm = this.musicMode === 'fever' ? 150 : this.musicMode === 'playing' ? 128 : 118;
      const stepDur = 60 / bpm / 4; // 16th note
      this._nextNoteTime += stepDur;
      this._step = (this._step + 1) % 64;
    }
  }

  _scheduleStep(step, when) {
    if (!this.musicGain) return;

    const bassMidi = BASS_PATTERN[step];
    if (bassMidi) {
      this._musicVoice({
        type: 'triangle',
        freq: midiToFreq(bassMidi),
        when,
        dur: 0.13,
        vol: 0.22
      });
    }

    const leadMidi = this.musicMode === 'fever' ? ARP_PATTERN[step] : LEAD_PATTERN[step];
    if (leadMidi) {
      this._musicVoice({
        type: this.musicMode === 'fever' ? 'square' : 'triangle',
        freq: midiToFreq(leadMidi),
        when,
        dur: this.musicMode === 'fever' ? 0.09 : 0.14,
        vol: this.musicMode === 'fever' ? 0.085 : 0.13
      });
    }

    // Light kick on beats (every 4 steps)
    if (step % 4 === 0 && this.musicMode !== 'paused') {
      this._musicKick(when);
    }

    // Crisp off-beat hi-hat on step % 4 === 2
    if (step % 4 === 2 && this.musicMode !== 'idle' && this.musicMode !== 'paused') {
      this._musicHat(when);
    }
  }

  _musicVoice({ type, freq, when, dur, vol }) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);

    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(when);
    osc.stop(when + dur + 0.02);
  }

  _musicKick(when) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(130, when);
    osc.frequency.exponentialRampToValueAtTime(42, when + 0.08);

    g.gain.setValueAtTime(0.24, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.09);

    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(when);
    osc.stop(when + 0.1);
  }

  _musicHat(when) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6500, when);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.075, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.04);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.musicGain);
    src.start(when);
    src.stop(when + 0.05);
  }

  _ready() {
    if (this.muted) return false;
    if (!this.ctx) this.unlock();
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  _tone({
    type = 'sine',
    freqStart = 440,
    freqEnd = 440,
    duration = 0.12,
    gainStart = 0.12,
    delay = 0
  }) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainStart, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this._tone({ type: 'triangle', freqStart: 520, freqEnd: 740, duration: 0.06, gainStart: 0.08 });
  }

  playJump(jumpIndex = 1) {
    const base = 290 + (jumpIndex - 1) * 110;
    this._tone({
      type: 'triangle',
      freqStart: base,
      freqEnd: base * 1.85,
      duration: 0.12,
      gainStart: 0.12
    });
  }

  playSlam() {
    this._tone({
      type: 'sawtooth',
      freqStart: 420,
      freqEnd: 110,
      duration: 0.14,
      gainStart: 0.09
    });
  }

  playSpark(combo = 1) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const note = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];
    this._tone({ type: 'sine', freqStart: note, freqEnd: note * 1.04, duration: 0.11, gainStart: 0.11 });
    this._tone({
      type: 'triangle',
      freqStart: note * 1.5,
      freqEnd: note * 1.5,
      duration: 0.08,
      gainStart: 0.05,
      delay: 0.02
    });
  }

  playPowerup() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._tone({
        type: 'triangle',
        freqStart: n,
        freqEnd: n * 1.02,
        duration: 0.11,
        gainStart: 0.1,
        delay: idx * 0.045
      });
    });
  }

  playFeverStart() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((n, idx) => {
      this._tone({
        type: 'sawtooth',
        freqStart: n,
        freqEnd: n * 1.03,
        duration: 0.22,
        gainStart: 0.075,
        delay: idx * 0.05
      });
    });
  }

  playSmash() {
    this._tone({ type: 'square', freqStart: 220, freqEnd: 85, duration: 0.13, gainStart: 0.1 });
    this._tone({ type: 'triangle', freqStart: 880, freqEnd: 1240, duration: 0.1, gainStart: 0.07, delay: 0.02 });
  }

  playShieldBreak() {
    this._tone({ type: 'sine', freqStart: 920, freqEnd: 260, duration: 0.24, gainStart: 0.14 });
    this._tone({ type: 'triangle', freqStart: 620, freqEnd: 180, duration: 0.2, gainStart: 0.09, delay: 0.04 });
  }

  playCrash() {
    this._tone({ type: 'sawtooth', freqStart: 190, freqEnd: 48, duration: 0.32, gainStart: 0.15 });
    this._tone({ type: 'square', freqStart: 140, freqEnd: 40, duration: 0.26, gainStart: 0.1, delay: 0.03 });
  }

  playUnlock() {
    const notes = [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((n, idx) => {
      this._tone({
        type: 'triangle',
        freqStart: n,
        freqEnd: n,
        duration: 0.16,
        gainStart: 0.11,
        delay: idx * 0.06
      });
    });
  }
}

export const sound = new SoundEngine();
