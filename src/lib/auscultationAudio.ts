// Case files describe the finding. Both exam views use the patient's respiratory rate.
export function lungPreset(file: string, rr: string) {
  const rate = parseInt(rr, 10);
  return file.startsWith('synth:') && rate > 0 && rate <= 100 ? file + '@' + rate : file;
}

class AuscultationSynth {
  private ctx: AudioContext | null = null;
  private stopFns: (() => void)[] = [];
  private activePreset: string | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public stop(): void {
    for (const fn of this.stopFns) {
      try {
        fn();
      } catch {
        // Ignore teardown errors
      }
    }
    this.stopFns = [];
    this.activePreset = null;
  }

  public getActivePreset(): string | null {
    return this.activePreset;
  }

  public play(preset: string, onStop?: () => void): boolean {
    if (this.activePreset === preset) {
      this.stop();
      onStop?.();
      return false;
    }

    this.stop();
    const ctx = this.ensureContext();
    if (!ctx) return false;

    this.activePreset = preset;

    if (preset === 'synth:bowel') {
      // Short irregular, downward-sweeping bubbles for the simulated bowel exam.
      for (const offset of [0, 0.13, 0.24, 1.95, 2.1, 4.7, 4.82, 4.96, 5.05]) {
        const t = ctx.currentTime + offset;
        const osc = ctx.createOscillator(),
          env = ctx.createGain();
        osc.frequency.setValueAtTime(235 + Math.random() * 170, t);
        osc.frequency.exponentialRampToValueAtTime(78, t + 0.13);
        env.gain.setValueAtTime(0, t);
        env.gain.linearRampToValueAtTime(0.075, t + 0.018);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        osc.connect(env).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.18);
        this.stopFns.push(() => {
          osc.disconnect();
          env.disconnect();
        });
      }
    } else if (/^synth:(vesicular_normal|vesicular_baseline|wheeze(_soft)?|crackles_right_base)(@\d+)?$/.test(preset)) {
      const [pattern, rate] = preset.split('@');
      this.startBreathLoop(ctx, rate ? 60 / Number(rate) : 3.4, pattern);
    } else if (/^synth:heart_[0-9]{2,3}bpm(_baseline)?$/.test(preset)) {
      const bpm = Number(preset.match(/[0-9]+/)![0]);
      this.startHeartLoop(ctx, bpm);
    } else {
      this.stop();
      return false;
    }

    // Auto-stop after 16 seconds so audio never loops forever if forgotten
    const timeoutId = window.setTimeout(() => {
      if (this.activePreset === preset) {
        this.stop();
        onStop?.();
      }
    }, 16000);
    this.stopFns.push(() => window.clearTimeout(timeoutId));
    return true;
  }

  private startBreathLoop(ctx: AudioContext, cycle: number, pattern: string): void {
    // Render several cycles once. Audio-clock looping keeps the findings in phase
    // with breathing even when the 3D renderer is busy.
    const hz = ctx.sampleRate;
    const frames = Math.round(cycle * hz);
    const buffer = ctx.createBuffer(1, frames * 3, hz);
    const samples = buffer.getChannelData(0);
    const soft = pattern === 'synth:wheeze_soft';
    const wheeze = soft || pattern === 'synth:wheeze';
    const inhale = soft ? 0.42 : wheeze ? 0.32 : 0.5;
    const exhale = soft ? 0.46 : wheeze ? 0.62 : 0.32;
    const tau = Math.PI * 2;
    let low = 0, high = 0, phase = 0, overtone = 0;
    for (let i = 0; i < samples.length; i++) {
      const t = (i % frames) / frames;
      const u = (t - inhale) / exhale;
      const air = 2 * Math.random() - 1;
      low += (air - low) * (1 - Math.exp(-tau * 850 / hz));
      high += (air - high) * (1 - Math.exp(-tau * 170 / hz));
      const envelope = t < inhale ? 0.42 * Math.sin(Math.PI * t / inhale)
        : u < 1 ? 0.24 * Math.sin(Math.PI * u) : 0;
      samples[i] = (low - high) * envelope;
      if (wheeze && u > 0 && u < 1) {
        phase += tau * (410 + 95 * u + 9 * Math.sin(31 * u)) / hz;
        overtone += tau * (665 - 48 * u + 6 * Math.sin(24 * u)) / hz;
        samples[i] += (soft ? .22 : 1) * Math.sin(Math.PI * u) * (0.085 * Math.sin(phase) + 0.035 * Math.sin(overtone));
      }
    }
    if (pattern === 'synth:crackles_right_base') {
      // Brief damped impulses clustered in the latter part of inspiration.
      for (let breath = 0; breath < 3; breath++) {
        for (const offset of [0.24, 0.29, 0.31, 0.37, 0.4, 0.42, 0.46]) {
          const start = Math.floor((breath + offset + Math.random() * 0.012) * frames);
          const frequency = 440 + Math.random() * 550;
          for (let j = 0; j < hz * 0.018; j++) {
            const seconds = j / hz;
            samples[start + j] += 0.55 * Math.exp(-seconds * 270) * Math.sin(tau * frequency * seconds);
          }
        }
      }
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(ctx.destination);
    source.start();
    this.stopFns.push(() => {
      source.stop();
      source.disconnect();
    });
  }

  private startHeartLoop(ctx: AudioContext, bpm: number): void {
    const beatMs = (60 / bpm) * 1000;
    const output = ctx.createGain();
    output.connect(ctx.destination);
    this.stopFns.push(() => output.disconnect());

    const triggerThump = (startTime: number, freq: number, volume: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.52, startTime + duration);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(gain);
      gain.connect(output);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    };

    const scheduleBeat = () => {
      const now = ctx.currentTime;
      // S1 ("lub")
      triggerThump(now, 66, 0.34, 0.11);
      // S2 ("dub")
      triggerThump(now + 0.22, 86, 0.24, 0.085);
    };

    scheduleBeat();
    const intervalId = window.setInterval(scheduleBeat, beatMs);
    this.stopFns.push(() => window.clearInterval(intervalId));
  }
}

export const auscultationSynth = new AuscultationSynth();
