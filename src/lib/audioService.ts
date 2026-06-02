// Web Audio API Synthesizer and Sequencer for Neon Snake Beat
import { Track } from '../types';

export const TRACKS: Track[] = [
  {
    id: 'neon-cruiser',
    title: 'Neon Cruiser',
    artist: 'AI Gen • Retrowave Synth',
    genre: 'Synthwave',
    bpm: 120,
    duration: '02:40',
    color: '#00f0ff', // Cyan
    description: 'A classic 120 BPM energetic synthwave cruise with heavy retro bass rhythm and cosmic melody lead sweeps.'
  },
  {
    id: 'cyberpunk-sunset',
    title: 'Cyberpunk Sunset',
    artist: 'AI Gen • Dark Ambient',
    genre: 'Cyberpunk Dystopia',
    bpm: 96,
    duration: '03:20',
    color: '#ff007f', // Neon Pink
    description: 'A slow-burning, moody 96 BPM dark cybernetic drone featuring warm pad chords and floating minor plucks.'
  },
  {
    id: 'glitch-hop-grid',
    title: 'Glitch Hop Grid',
    artist: 'AI Gen • 8-Bit Electro',
    genre: 'Chiptune / Glitch',
    bpm: 140,
    duration: '02:08',
    color: '#39ff14', // Neon Green
    description: 'A fast-paced 140 BPM arcade-saturated glitches and bleeps track driven by high-speed computerized square-waves.'
  }
];

class NeonSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  public analyser: AnalyserNode | null = null;
  
  // Sequencer state
  private activeTrack: Track = TRACKS[0];
  private isPlaying: boolean = false;
  private currentStep: number = 0;
  private nextStepTime: number = 0.0;
  private stepDuration: number = 0.0; // dynamic based on BPM
  private schedulerTimerId: number | null = null;
  private elapsedSeconds: number = 0;
  private elapsedTimeIntervalId: number | null = null;
  private onTimeUpdateCallback: ((time: number) => void) | null = null;

  constructor() {
    this.updateStepDuration();
  }

  private updateStepDuration() {
    // 4 steps per beat (16th notes)
    // Quarter note duration = 60 / BPM
    // 16th note duration = 15 / BPM
    this.stepDuration = 15 / this.activeTrack.bpm;
  }

  public init() {
    if (this.ctx) return;
    
    // Create audio context safely
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.3, this.ctx.currentTime); // Standard comfortable volume

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 128; // Compact size for highly responsive visual grids
    
    // Connect nodes
    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
  }

  public start(trackId: string, onTimeUpdate: (time: number) => void) {
    this.init();
    
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    if (this.isPlaying) {
      if (this.activeTrack.id === trackId) return; // Already playing this track
      this.stop();
    }

    const foundTrack = TRACKS.find(t => t.id === trackId);
    if (foundTrack) {
      this.activeTrack = foundTrack;
      this.updateStepDuration();
    }

    this.onTimeUpdateCallback = onTimeUpdate;
    this.isPlaying = true;
    this.currentStep = 0;
    
    if (this.ctx) {
      this.nextStepTime = this.ctx.currentTime + 0.05;
    }
    
    // Start timing loop
    this.schedulerTimerId = window.setInterval(() => this.scheduler(), 25);
    
    // Keep track of track time progress (loops when completed)
    this.elapsedTimeIntervalId = window.setInterval(() => {
      if (this.isPlaying) {
        this.elapsedSeconds += 1;
        // Mock track wrapping (Neon Cruiser = 160s, Cyberpunk = 200s, Glitch = 128s)
        const durParts = this.activeTrack.duration.split(':');
        const totalDur = parseInt(durParts[0], 10) * 60 + parseInt(durParts[1], 10);
        if (this.elapsedSeconds >= totalDur) {
          this.elapsedSeconds = 0;
        }
        if (this.onTimeUpdateCallback) {
          this.onTimeUpdateCallback(this.elapsedSeconds);
        }
      }
    }, 1000);
  }

  public stop() {
    this.isPlaying = false;
    if (this.schedulerTimerId !== null) {
      clearInterval(this.schedulerTimerId);
      this.schedulerTimerId = null;
    }
    if (this.elapsedTimeIntervalId !== null) {
      clearInterval(this.elapsedTimeIntervalId);
      this.elapsedTimeIntervalId = null;
    }
  }

  public setVolume(val: number) {
    this.init();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(val * 0.5, this.ctx.currentTime);
    }
  }

  public getAnalyserData(): Uint8Array {
    if (!this.analyser) return new Uint8Array(64);
    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    this.analyser.getByteFrequencyData(dataArray);
    return dataArray;
  }

  public resetTrackTimer() {
    this.elapsedSeconds = 0;
    if (this.onTimeUpdateCallback) {
      this.onTimeUpdateCallback(0);
    }
  }

  // --- Synth FX section ---
  
  // Game FX: Eat Sound
  public playEatSound() {
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    
    // Short neon chirp arpeggio
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const fxGain = this.ctx.createGain();
    
    osc1.type = 'triangle';
    osc2.type = 'sine';
    
    osc1.frequency.setValueAtTime(440, now); // A4
    osc1.frequency.setValueAtTime(554.37, now + 0.04); // C#5
    osc1.frequency.setValueAtTime(659.25, now + 0.08); // E5
    osc1.frequency.setValueAtTime(880, now + 0.12); // A5

    osc2.frequency.setValueAtTime(220, now);
    osc2.frequency.setValueAtTime(277.18, now + 0.04);
    osc2.frequency.setValueAtTime(329.63, now + 0.08);
    osc2.frequency.setValueAtTime(440, now + 0.12);
    
    fxGain.gain.setValueAtTime(0.0, now);
    fxGain.gain.linearRampToValueAtTime(0.18, now + 0.02);
    fxGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    
    osc1.connect(fxGain);
    osc2.connect(fxGain);
    fxGain.connect(this.masterGain);
    
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.25);
    osc2.stop(now + 0.25);
  }

  // Game FX: Game Over Explode Sound
  public playGameOverSound() {
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    
    // Deep dynamic explosive pitch drop
    const osc = this.ctx.createOscillator();
    const noiseOsc = this.ctx.createOscillator();
    const fxGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.8);

    noiseOsc.type = 'triangle';
    noiseOsc.frequency.setValueAtTime(80, now);
    noiseOsc.frequency.linearRampToValueAtTime(20, now + 0.5);
    
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, now);
    filter.frequency.exponentialRampToValueAtTime(40, now + 0.7);
    
    fxGain.gain.setValueAtTime(0.0, now);
    fxGain.gain.linearRampToValueAtTime(0.25, now + 0.05);
    fxGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    
    osc.connect(filter);
    noiseOsc.connect(filter);
    filter.connect(fxGain);
    fxGain.connect(this.masterGain);
    
    osc.start(now);
    noiseOsc.start(now);
    osc.stop(now + 1.2);
    noiseOsc.stop(now + 1.2);
  }

  // --- Procedural Sequencer & Synth Voices ---
  
  private scheduler() {
    if (!this.ctx) return;
    
    while (this.nextStepTime < this.ctx.currentTime + 0.1) {
      this.scheduleStep(this.currentStep, this.nextStepTime);
      this.advanceStep();
    }
  }

  private advanceStep() {
    this.currentStep = (this.currentStep + 1) % 16;
    if (this.ctx) {
      this.nextStepTime += this.stepDuration;
    }
  }

  private scheduleStep(step: number, time: number) {
    if (!this.ctx || !this.masterGain) return;

    // Trigger synthesizers based on current track logic and current step index
    switch (this.activeTrack.id) {
      case 'neon-cruiser':
        this.renderNeonCruiser(step, time);
        break;
      case 'cyberpunk-sunset':
        this.renderCyberpunkSunset(step, time);
        break;
      case 'glitch-hop-grid':
        this.renderGlitchHopGrid(step, time);
        break;
    }
  }

  // --- Track 1: NEON CRUISER Synth Design ---
  private renderNeonCruiser(step: number, time: number) {
    if (!this.ctx || !this.masterGain) return;

    // A minor beat sequence. Four chords, each 16 steps long:
    // Chords: Am (Steps 0-15), F (Steps 16-31), C (Steps 32-47), G (Steps 48-63)
    // We can compute the chord based on overall loops
    const bar = Math.floor(this.elapsedSeconds / 4) % 4; // switches chords every 4 seconds
    
    // Bass note frequencies
    // Am -> A1 (55Hz), F -> F1 (43.6Hz), C -> C2 (65.4Hz), G -> G1 (49.0Hz)
    const baseFreqs = [55.0, 43.65, 65.41, 49.0];
    const rootFreq = baseFreqs[bar];

    // 1. Kick Drum: 4/4 rhythm (triggered on step 0, 4, 8, 12)
    if (step % 4 === 0) {
      this.synthesizePercussionKick(time);
    }

    // 2. Snare Drum: Backbeat (step 4, 12)
    if (step % 8 === 4) {
      this.synthesizeSnare(time);
    }

    // 3. Hi-Hat: offbeats (step 2, 6, 10, 14)
    if (step % 4 === 2) {
      this.synthesizeHihat(time);
    }

    // 4. Bassline: pumping synth groove (bass on every alternative step)
    if (step % 2 === 0) {
      // Pumping synthwave offbeat bass: 
      // Play root on step, play high octave on next offbeat
      const freq = step % 4 === 0 ? rootFreq : rootFreq * 2;
      this.synthesizeOscillator(freq, 'sawtooth', 0.12, time, 0.12, 'bass');
    }

    // 5. Lead Melody: Play catchy arpeggiated retro lead
    // Let's make an active melodic pattern
    const melodySteps = [
      rootFreq * 4,     // Root (octave 3/4)
      rootFreq * 4.8,   // minor third (C) / third
      rootFreq * 6,     // fifth (E)
      rootFreq * 8,     // octave double
      rootFreq * 6,     // fifth
      rootFreq * 4.8,   
      rootFreq * 6,
      rootFreq * 7.2    // minor 7th
    ];
    
    // Play lead melody intermittently on steps 0, 3, 6, 8, 11, 14
    const leadRhythm = [0, 3, 6, 8, 11, 14];
    if (leadRhythm.includes(step)) {
      const scaleDegree = step % melodySteps.length;
      let pitch = melodySteps[scaleDegree];
      
      // Let's make the lead high and shining
      if (pitch < 200) pitch *= 4; 
      
      this.synthesizeOscillator(pitch, 'sawtooth', 0.05, time, 0.22, 'lead');
    }
  }

  // --- Track 2: CYBERPUNK SUNSET Synth Design ---
  private renderCyberpunkSunset(step: number, time: number) {
    if (!this.ctx || !this.masterGain) return;

    // Slower, dark cyberpunk ambiance. Key: D minor
    // Chords: Dm (D1 36.7Hz), Bb (Bb0 29.1Hz), Gm (G1 49.0Hz), Am (A1 55.0Hz)
    const bar = Math.floor(this.elapsedSeconds / 6) % 4; // slow transition (every 6 seconds)
    const baseFreqs = [36.71, 29.14, 49.0, 55.0];
    const rootFreq = baseFreqs[bar];

    // 1. Heavy Ambient Kick: deep booming rumble (every step 0, 8)
    if (step % 8 === 0) {
      this.synthesizeBoomKick(time);
    }

    // 2. Soft Hi-Hat / cyber clicks (steps 2, 6, 10, 14)
    if (step % 4 === 2) {
      this.synthesizeChirp(time);
    }

    // 3. Drone Bass Pad (triggered on step 0, sustained)
    if (step === 0) {
      this.synthesizeAmbientPad(rootFreq, time);
    }

    // 4. Floating Plucks: Melodic bell plucks on steps 3, 7, 11, 13
    const leadRhythm = [3, 7, 11, 13];
    if (leadRhythm.includes(step)) {
      // D minor pentatonic: D, F, G, A, C
      const intervals = [1, 1.2, 1.33, 1.5, 1.8]; // ratios
      const scalar = intervals[step % intervals.length];
      const frequency = rootFreq * 8 * scalar; // Octave 4 plucks
      
      this.synthesizeOscillator(frequency, 'sine', 0.07, time, 0.45, 'pluck');
    }
  }

  // --- Track 3: GLITCH HOP GRID Synth Design ---
  private renderGlitchHopGrid(step: number, time: number) {
    if (!this.ctx || !this.masterGain) return;

    // Fast-paced 140 BPM computer game glitch feel. Key: E minor
    // Key: Em (41.2Hz), G (49Hz), D (36.7Hz), B (30.86Hz)
    const bar = Math.floor(this.elapsedSeconds / 3) % 4;
    const baseFreqs = [41.2, 49.0, 36.71, 30.86];
    const rootFreq = baseFreqs[bar];

    // 1. Cyber Kick: fast response (on steps 0, 6, 10)
    if ([0, 6, 10].includes(step)) {
      this.synthesizeCompactKick(time);
    }

    // 2. Noise Snare: Digital snare clap (on step 4, 12, with visual static sound)
    if (step === 4 || step === 12) {
      this.synthesizeSnare(time, true); // true for extra glitch
    }

    // 3. Glitching Bass: Fast 16th-note pulsing square wave
    // Plucks or high/low alternations
    const bassNote = step % 3 === 0 ? rootFreq : (step % 5 === 2 ? rootFreq * 1.5 : rootFreq * 2);
    this.synthesizeOscillator(bassNote, 'sawtooth', 0.1, time, 0.08, 'glitch-bass');

    // 4. Glitchy Square Arpeggiator (very gameboy style)
    if (step % 2 === 1) {
      // Glitch bleep pitch selection based on step mathematics
      const scaleFreqs = [1, 1.2, 1.5, 1.66, 1.87, 2.0, 2.4, 3.0];
      const pitchOffset = scaleFreqs[(step + bar) % scaleFreqs.length];
      const glitFreq = rootFreq * 16 * pitchOffset; // High register
      
      this.synthesizeOscillator(glitFreq, 'square', 0.04, time, 0.06, 'glitch');
    }
  }

  // --- Synthesizer Primitive Units ---

  private synthesizeOscillator(
    freq: number, 
    type: OscillatorType, 
    volume: number, 
    startTime: number, 
    duration: number,
    role: 'bass' | 'lead' | 'pluck' | 'glitch' | 'glitch-bass'
  ) {
    if (!this.ctx || !this.masterGain) return;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    // Apply retro vibrato dynamic to lead/pluck
    if (role === 'lead') {
      osc.frequency.linearRampToValueAtTime(freq + 5, startTime + duration * 0.5);
      osc.frequency.linearRampToValueAtTime(freq - 5, startTime + duration);
    }

    // Setup filter to maintain retro cyber sound bounds (prevent harsh highs)
    filter.type = 'lowpass';
    if (role === 'bass' || role === 'glitch-bass') {
      filter.frequency.setValueAtTime(250, startTime);
      filter.Q.setValueAtTime(1, startTime);
    } else if (role === 'pluck') {
      filter.frequency.setValueAtTime(1000, startTime);
      filter.frequency.exponentialRampToValueAtTime(250, startTime + duration);
      filter.Q.setValueAtTime(3, startTime);
    } else if (role === 'glitch') {
      filter.frequency.setValueAtTime(1800, startTime);
      filter.Q.setValueAtTime(1, startTime);
    } else {
      filter.frequency.setValueAtTime(2200, startTime);
      filter.Q.setValueAtTime(2, startTime);
    }

    // Envelopes
    gainNode.gain.setValueAtTime(0, startTime);
    
    if (role === 'bass' || role === 'glitch-bass') {
      gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    } else if (role === 'pluck') {
      gainNode.gain.setValueAtTime(volume, startTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    } else if (role === 'glitch') {
      gainNode.gain.setValueAtTime(volume, startTime);
      gainNode.gain.setValueAtTime(volume * 0.5, startTime + duration * 0.5);
      gainNode.gain.setValueAtTime(0.001, startTime + duration);
    } else {
      // standard lead
      gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.04);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    }

    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  // Deep retro Kick Drum Synth
  private synthesizePercussionKick(time: number) {
    if (!this.ctx || !this.masterGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    // Deep downward pitch sweep: 150Hz -> 45Hz
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(45, time + 0.12);

    // Fast decay envelope
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.24, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + 0.2);
  }

  // Deep Booming Ambient Kick (Cyberpunk Sunset)
  private synthesizeBoomKick(time: number) {
    if (!this.ctx || !this.masterGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(90, time);
    osc.frequency.exponentialRampToValueAtTime(35, time + 0.2);

    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.28, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.4);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + 0.45);
  }

  // Compact punchy game kick
  private synthesizeCompactKick(time: number) {
    if (!this.ctx || !this.masterGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, time);
    osc.frequency.exponentialRampToValueAtTime(50, time + 0.06);

    gain.gain.setValueAtTime(0.18, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + 0.1);
  }

  // Snare Synth using White / Pink Noise emulation
  private synthesizeSnare(time: number, isGlitch: boolean = false) {
    if (!this.ctx || !this.masterGain) return;

    const noiseBuffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.25, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseBuffer.length; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const whiteNoise = this.ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = isGlitch ? 'bandpass' : 'highpass';
    filter.frequency.setValueAtTime(isGlitch ? 800 : 1000, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0, time);
    gain.gain.linearRampToValueAtTime(isGlitch ? 0.09 : 0.07, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + (isGlitch ? 0.12 : 0.2));

    // Support snare pitch core tone
    const toneOsc = this.ctx.createOscillator();
    const toneGain = this.ctx.createGain();
    toneOsc.type = 'triangle';
    toneOsc.frequency.setValueAtTime(180, time);
    
    toneGain.gain.setValueAtTime(0.0, time);
    toneGain.gain.linearRampToValueAtTime(0.05, time + 0.01);
    toneGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);

    whiteNoise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    toneOsc.connect(toneGain);
    toneGain.connect(this.masterGain);

    whiteNoise.start(time);
    toneOsc.start(time);
    
    whiteNoise.stop(time + 0.25);
    toneOsc.stop(time + 0.25);
  }

  // Metallic Hi-Hat Synthesis
  private synthesizeHihat(time: number) {
    if (!this.ctx || !this.masterGain) return;

    // Use a high-frequency sine/square combo filtered to reproduce retro metallic tick
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(10000, time);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(8000, time);
    filter.Q.setValueAtTime(6, time);

    gain.gain.setValueAtTime(0.0, time);
    gain.gain.linearRampToValueAtTime(0.03, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + 0.05);
  }

  // Synthesized bird-like retro game chirps
  private synthesizeChirp(time: number) {
    if (!this.ctx || !this.masterGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(6000, time);
    osc.frequency.exponentialRampToValueAtTime(3000, time + 0.05);

    gain.gain.setValueAtTime(0.03, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + 0.06);
  }

  // Suspended Ambient Pad chord synthesizer
  private synthesizeAmbientPad(rootFreq: number, time: number) {
    if (!this.ctx || !this.masterGain) return;

    // Triad harmonies in higher registers Dm chord (D3, F3, A3)
    const pitches = [rootFreq * 2, rootFreq * 2.4, rootFreq * 3.0, rootFreq * 4.0];
    
    pitches.forEach((f) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(400, time);

      // Pad chord slow fade in/out duration (6 seconds)
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(0.04, time + 1.2);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 5.8);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(time);
      osc.stop(time + 6.0);
    });
  }
}

export const audioService = new NeonSynthEngine();
