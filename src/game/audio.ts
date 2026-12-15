const MELODY = [523, 587, 659, 784, 880, 784, 659, 587, 523, 587, 659, 587, 523, 0, 392, 0];
const CRASH_AUDIO_URLS = {
  impact: '/assets/audio/nga_xe.mp3',
  scream: '/assets/audio/meo_tom.mp3',
} as const;

export class GameAudio {
  private ac: AudioContext | null = null;
  public soundOn = true;
  public musicOn = false;
  public volume = 0.8;
  private isPausedCheck: () => boolean = () => false;
  private isRainCheck: () => boolean = () => false;

  private musicTimer: number | null = null;
  private musicStep = 0;
  private rainNoise: { src: AudioBufferSourceNode; gn: GainNode } | null = null;
  private crashBuffers: Partial<Record<keyof typeof CRASH_AUDIO_URLS, AudioBuffer>> = {};
  private crashLoadStarted = false;
  private activeCrashNodes = new Set<AudioBufferSourceNode>();
  private activeCrashElements = new Set<HTMLAudioElement>();
  private crashDelayedTimer: number | null = null;

  public bindStateChecks(isPaused: () => boolean, isRain: () => boolean): void {
    this.isPausedCheck = isPaused;
    this.isRainCheck = isRain;
  }

  public unlock(): AudioContext | null {
    if (!this.ac) {
      try {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (Ctx) this.ac = new Ctx();
      } catch {
        this.ac = null;
      }
    }
    if (this.ac && this.ac.state === 'suspended') {
      void this.ac.resume();
    }
    if (this.ac && !this.crashLoadStarted) {
      this.preloadCrashClips(this.ac);
    }
    return this.ac;
  }

  private preloadCrashClips(ac: AudioContext): void {
    this.crashLoadStarted = true;
    (Object.keys(CRASH_AUDIO_URLS) as Array<keyof typeof CRASH_AUDIO_URLS>).forEach((key) => {
      void fetch(CRASH_AUDIO_URLS[key])
        .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error('Audio fetch failed'))))
        .then((buf) => ac.decodeAudioData(buf))
        .then((decoded) => {
          this.crashBuffers[key] = decoded;
        })
        .catch(() => {
          // Fallback to HTMLAudioElement on demand
        });
    });
  }

  private playCrashClip(
    key: keyof typeof CRASH_AUDIO_URLS,
    delaySec: number,
    gainScale: number,
    ac: AudioContext | null,
  ): void {
    const buffer = this.crashBuffers[key];
    const effectiveGain = Math.max(0.05, Math.min(1, gainScale * Math.max(this.volume, 0.35)));
    if (ac && buffer && ac.state === 'running') {
      try {
        const src = ac.createBufferSource();
        src.buffer = buffer;
        const gn = ac.createGain();
        gn.gain.setValueAtTime(effectiveGain, ac.currentTime + delaySec);
        src.connect(gn);
        gn.connect(ac.destination);
        this.activeCrashNodes.add(src);
        src.onended = () => {
          this.activeCrashNodes.delete(src);
          try {
            src.disconnect();
            gn.disconnect();
          } catch {
            // ignore
          }
        };
        src.start(ac.currentTime + delaySec);
        return;
      } catch {
        // Fallback below
      }
    }

    const startElement = () => {
      if (!this.soundOn) return;
      try {
        const el = new Audio(CRASH_AUDIO_URLS[key]);
        el.volume = effectiveGain;
        this.activeCrashElements.add(el);
        const cleanup = () => {
          this.activeCrashElements.delete(el);
        };
        el.addEventListener('ended', cleanup, { once: true });
        el.addEventListener('error', cleanup, { once: true });
        void el.play().catch(cleanup);
      } catch {
        // ignore
      }
    };

    if (delaySec > 0) {
      this.crashDelayedTimer = window.setTimeout(() => {
        this.crashDelayedTimer = null;
        startElement();
      }, Math.round(delaySec * 1000));
    } else {
      startElement();
    }
  }

  public stopVehicleHitSfx(): void {
    if (this.crashDelayedTimer !== null) {
      window.clearTimeout(this.crashDelayedTimer);
      this.crashDelayedTimer = null;
    }
    this.activeCrashNodes.forEach((src) => {
      try {
        src.stop();
      } catch {
        // ignore
      }
      try {
        src.disconnect();
      } catch {
        // ignore
      }
    });
    this.activeCrashNodes.clear();

    this.activeCrashElements.forEach((el) => {
      try {
        el.pause();
        el.currentTime = 0;
      } catch {
        // ignore
      }
    });
    this.activeCrashElements.clear();
  }

  public playVehicleHitSfx(): void {
    if (!this.soundOn) return;
    this.stopVehicleHitSfx();
    const ac = this.unlock();
    this.playCrashClip('impact', 0, 0.95, ac);
    this.playCrashClip('scream', 0.28, 0.9, ac);
  }

  public beep(
    freq: number,
    dur: number,
    type: OscillatorType = 'sine',
    vol = 0.15,
    when = 0,
    floorVol = 0,
  ): void {
    if (!this.soundOn) return;
    const ac = this.unlock();
    if (!ac) return;
    const t = ac.currentTime + when;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    const effVol = floorVol ? Math.max(this.volume, floorVol) : this.volume;
    g.gain.setValueAtTime(Math.max(0.001, vol * effVol), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  /** Còi công trình: 2 hợp âm 392+311 Hz cách 0.30s với sàn âm lượng 0.5 */
  public sndHorn(): void {
    this.beep(392, 0.3, 'square', 0.2, 0, 0.5);
    this.beep(311, 0.3, 'square', 0.2, 0, 0.5);
    this.beep(392, 0.3, 'square', 0.2, 0.6, 0.5);
    this.beep(311, 0.3, 'square', 0.2, 0.6, 0.5);
  }

  /** Âm nguy hiểm trầm riêng: 196 -> 147 -> 110 Hz */
  public sndDanger(): void {
    this.beep(196, 0.28, 'sawtooth', 0.18, 0);
    this.beep(147, 0.28, 'sawtooth', 0.18, 0.27);
    this.beep(110, 0.32, 'sawtooth', 0.18, 0.54);
  }

  /** Âm trả lời sai đố vui riêng: 220 -> 165 Hz */
  public sndQuizWrong(): void {
    this.beep(220, 0.25, 'sine', 0.14, 0);
    this.beep(165, 0.3, 'sine', 0.14, 0.25);
  }

  /** Còi xe kẹt: 262 Hz (C4), tách biệt hoàn toàn khỏi còi công trình 311 Hz */
  public sndCarHornJam(): void {
    this.beep(262, 0.15, 'square', 0.05, 0);
  }

  public sndThunder(): void {
    if (!this.soundOn) return;
    const ac = this.unlock();
    if (!ac) return;
    try {
      const len = Math.floor(ac.sampleRate * 1.4);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.03 * w) / 1.03;
        d[i] = last * 3.2 * (1 - i / len);
      }
      const src = ac.createBufferSource();
      src.buffer = buf;
      const flt = ac.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = 120;
      const gn = ac.createGain();
      gn.gain.value = 0.15 * this.volume;
      src.connect(flt);
      flt.connect(gn);
      gn.connect(ac.destination);
      src.start();
    } catch {
      // ignore
    }
  }

  public sndGood(): void {
    this.beep(523, 0.14, 'sine', 0.16, 0);
    this.beep(659, 0.14, 'sine', 0.16, 0.13);
    this.beep(784, 0.3, 'sine', 0.16, 0.26);
  }

  public sndFanfare(): void {
    [523, 659, 784, 1047].forEach((f, i) => {
      this.beep(f, 0.32, 'triangle', 0.17, i * 0.15);
    });
    this.beep(1319, 0.5, 'triangle', 0.15, 0.62);
  }

  public sndStep(): void {
    const pitch = 130 + Math.random() * 70 - (this.isRainCheck() ? 20 : 0);
    this.beep(pitch, 0.05, 'triangle', 0.06, 0);
  }

  public sndWhoosh(): void {
    if (!this.soundOn) return;
    const ac = this.unlock();
    if (!ac) return;
    try {
      const len = Math.floor(ac.sampleRate * 0.4);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / len);
      }
      const src = ac.createBufferSource();
      src.buffer = buf;
      const flt = ac.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = 400;
      flt.Q.value = 0.8;
      const gn = ac.createGain();
      gn.gain.value = 0.04 * this.volume;
      src.connect(flt);
      flt.connect(gn);
      gn.connect(ac.destination);
      src.start();
    } catch {
      // ignore
    }
  }

  public sndSplash(): void {
    if (!this.soundOn) return;
    const ac = this.unlock();
    if (!ac) return;
    try {
      const len = Math.floor(ac.sampleRate * 0.08);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = ac.createBufferSource();
      src.buffer = buf;
      const flt = ac.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = 800;
      const gn = ac.createGain();
      gn.gain.value = 0.06 * this.volume;
      src.connect(flt);
      flt.connect(gn);
      gn.connect(ac.destination);
      src.start();
    } catch {
      // ignore
    }
  }

  public sndCoin(): void {
    this.beep(988, 0.09, 'square', 0.08, 0);
    this.beep(1319, 0.22, 'square', 0.08, 0.08);
  }

  private musicTick = (): void => {
    if (!this.musicOn || this.isPausedCheck()) return;
    const f = MELODY[this.musicStep % MELODY.length];
    this.musicStep++;
    if (f) this.beep(f, 0.22, 'triangle', 0.05, 0);
    if (this.musicStep % 2 === 0) {
      const bass = MELODY[(this.musicStep + 4) % MELODY.length] / 2 || 262;
      this.beep(bass, 0.3, 'sine', 0.025, 0);
    }
  };

  public setMusic(on: boolean): boolean {
    if (on && !this.soundOn) {
      this.musicOn = false;
      return false;
    }
    this.musicOn = on;
    if (on && this.musicTimer === null) {
      this.unlock();
      this.musicTimer = window.setInterval(this.musicTick, 300);
    }
    if (!on && this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    return this.musicOn;
  }

  public isRainActive(): boolean {
    return this.rainNoise !== null;
  }

  public setRainNoise(on: boolean): void {
    if (on && !this.rainNoise && this.soundOn) {
      const ac = this.unlock();
      if (!ac) return;
      try {
        const len = Math.floor(ac.sampleRate * 1.2);
        const buf = ac.createBuffer(1, len, ac.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          d[i] = (Math.random() * 2 - 1) * 0.5;
        }
        const src = ac.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const flt = ac.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.value = 900;
        const gn = ac.createGain();
        gn.gain.value = 0.07 * this.volume;
        src.connect(flt);
        flt.connect(gn);
        gn.connect(ac.destination);
        src.start();
        this.rainNoise = { src, gn };
      } catch {
        this.rainNoise = null;
      }
    }
    if (!on && this.rainNoise) {
      try {
        this.rainNoise.src.stop();
      } catch {
        // ignore
      }
      this.rainNoise = null;
    }
  }

  public syncVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.rainNoise) {
      this.rainNoise.gn.gain.value = 0.07 * this.volume;
    }
  }

  public dispose(): void {
    this.stopVehicleHitSfx();
    this.setMusic(false);
    this.setRainNoise(false);
    if (this.ac) {
      try {
        void this.ac.close();
      } catch {
        // ignore
      }
      this.ac = null;
    }
  }
}
