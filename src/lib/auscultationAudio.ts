/**
 * Synthesizes gentle, realistic bedside auscultation loops via Web Audio API
 * so lung vesicular sounds and pediatric S1/S2 heartbeats work offline with
 * zero external audio dependencies and include a clean Normal Baseline toggle.
 */

export type AuscultationPreset =
  | 'synth:vesicular_normal'
  | 'synth:vesicular_baseline'
  | 'synth:heart_78bpm'
  | 'synth:heart_108bpm'
  | 'synth:heart_85bpm_baseline';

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
    } else if (preset === 'synth:vesicular_normal' || preset === 'synth:vesicular_baseline') {
      const cycleSec = preset === 'synth:vesicular_normal' ? 3.0 : 3.4; // 20/min vs ~17.5/min baseline
      this.startBreathLoop(ctx, cycleSec);
    } else if (/^synth:heart_[0-9]{2,3}bpm(_baseline)?$/.test(preset)) {
      const bpm = Number(preset.match(/[0-9]+/)![0]);
      this.startHeartLoop(ctx, bpm);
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

  private startBreathLoop(ctx: AudioContext, cycleSec: number): void {
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      // Soft pink-ish filtered breath texture
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = lastOut * 2.4;
    }

    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.9;

    const gain = ctx.createGain();
    gain.gain.value = 0.001;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();

    const scheduleBreath = () => {
      const now = ctx.currentTime;
      const inhaleDur = cycleSec * 0.48;
      const exhaleDur = cycleSec * 0.24;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(0.002, now);
      gain.gain.linearRampToValueAtTime(0.22, now + inhaleDur * 0.72);
      gain.gain.linearRampToValueAtTime(0.05, now + inhaleDur);
      gain.gain.linearRampToValueAtTime(0.11, now + inhaleDur + exhaleDur * 0.45);
      gain.gain.exponentialRampToValueAtTime(0.002, now + inhaleDur + exhaleDur);
    };

    scheduleBreath();
    const intervalId = window.setInterval(scheduleBreath, cycleSec * 1000);

    this.stopFns.push(() => {
      window.clearInterval(intervalId);
      try {
        source.stop();
        source.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch {
        // Ignore already stopped
      }
    });
  }

  private startHeartLoop(ctx: AudioContext, bpm: number): void {
    const beatMs = (60 / bpm) * 1000;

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
      gain.connect(ctx.destination);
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
