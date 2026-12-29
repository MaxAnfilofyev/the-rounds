import hannah from '../data/cases/pcp_005_uti.json';
import { useEffect, useRef, useState } from 'react';
import type { Object3D, Mesh } from 'three/webgpu';

export function animatePatient(scene: Object3D, level: { current: number }, rate = 1.49, tired = false) {
  const targets: [number[], number, string][] = [];
  scene.traverse((o) => {
    const m = o as Mesh;
    if (m.morphTargetInfluences)
      for (const [key, index] of Object.entries(m.morphTargetDictionary || {}))
        targets.push([m.morphTargetInfluences, index, key]);
  });
  let next = 0,
    open = 0,
    lastTime = 0;
  return (t: number, pain = 0, phase = rate * t, calm=false) => {
    if (t > next + 0.23) next = t + 2.4 + Math.random() * 2;
    const blink = Math.sin(Math.PI * Math.max(0, Math.min(1, (t - next) / 0.23))) ** 1.4;
    // The simplified rig has stationary teeth. Limit jaw travel and articulate
    // with the corners and lip rounding inside the safe opening range.
    const dt = Math.min(0.1, Math.max(0, t - lastTime));
    lastTime = t;
    const energy = Math.min(1, Math.max(0, (level.current - 0.035) / 0.965));
    const target = Math.sqrt(energy);
    open += (target - open) * (1 - Math.exp(-dt / (target > open ? 0.045 : 0.078)));
    const round = 0.5 + 0.32 * Math.cos(t * 13) + 0.18 * Math.sin(t * 7);
    const values: Record<string, number> = {
      breath: (1 - Math.cos(phase)) * 0.5,
      browDownLeft: pain * 0.65,
      browDownRight: pain * 0.65,
      eyeBlinkLeft: Math.max(blink, pain * 0.36, tired ? 0.18 : 0),
      eyeBlinkRight: Math.max(blink, pain * 0.36, tired ? 0.18 : 0),
      jawOpen: open * (0.235 - 0.045 * round),
      mouthFunnel: open * round * 0.135,
      mouthSmileLeft: (calm ? .11 : 0) + (1 - pain) * open * (1 - round) * 0.125,
      mouthSmileRight: (calm ? .11 : 0) + (1 - pain) * open * (1 - round) * 0.125,
    };
    for (const [a, i, key] of targets) a[i] = values[key] || 0;
  };
}

export function usePatientVoice(
  active: boolean,
  reply: { id: string; text: string } | undefined,
  playbackRate = 1,
) {
  const level = useRef(0);
  const [label, setLabel] = useState('Replay');
  const [repeat, setRepeat] = useState(0);
  // Chat and examination replies share the voice. Remember both across panel switches.
  const spoken = useRef(new Set<string>());
  const manual = useRef(0);
  const cancel = useRef(() => {});
  useEffect(() => {
    if (!active || !reply) return;
    if (spoken.current.has(reply.id) && manual.current === repeat) return;
    manual.current = repeat;
    spoken.current.add(reply.id);
    const abort = new AbortController();
    const audio = new Audio();
    let url = '',
      frame = 0,
      context: AudioContext | undefined;
    let utterance: SpeechSynthesisUtterance | undefined;
    const stop = () => {
      if (utterance) {
        utterance.onend = null;
        utterance.onerror = null;
        window.speechSynthesis.cancel();
        utterance = undefined;
      }
      abort.abort();
      audio.pause();
      cancelAnimationFrame(frame);
      level.current = 0;
      if (url) URL.revokeObjectURL(url);
      void context?.close();
      context = undefined;
      setLabel('Replay');
    };
    cancel.current = stop;
    setLabel('Stop');
    // Local noncommercial preview. Review Phonon 6.8M licensing before commercial distribution.
    const voice = new URLSearchParams(location.search).get('voice') || 'phonon';
    async function play() {
      if (voice === 'phonon') {
        context = new AudioContext();
        await context.resume();
        const { streamPhonon } = await import('./phonon');
        await streamPhonon(reply!.text, context, abort.signal, level, playbackRate);
        if (!abort.signal.aborted) stop();
        return;
      }
      const h = hannah.contacts[0];
      const lines = [
        h.greeting,
        h.fallback_reply,
        ...(h.suggested_prompts ?? []).map((p) => p.response),
      ];
      const i = lines.indexOf(reply!.text);
      const text = reply!.text.trim();
      const useKokoro = voice !== 'zira';
      const chunks = useKokoro ? text.split(/(?<=[.!?])\s+(?=[A-Z])/).filter(Boolean) : [text];
      const load = async (line: string) => {
        if (useKokoro) {
          const local = await fetch('http://127.0.0.1:8081/speak', {
            method: 'POST',
            body: line,
            signal: abort.signal,
          }).catch(() => null);
          if (local?.ok || abort.signal.aborted) return local;
        }
        if (i >= 0 && chunks.length === 1)
          return fetch('/adult.local/hannah-' + i + '.wav', { signal: abort.signal });
        return fetch('/api/adult-speech', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: line }),
          signal: abort.signal,
        }).catch(() => null);
      };
      const res = await load(chunks[0]);
      if (abort.signal.aborted) return;
      if (!res?.ok) {
        utterance = new SpeechSynthesisUtterance(reply!.text);
        utterance.lang = 'en-US';
        utterance.onend = stop;
        utterance.onerror = () => {
          stop();
          setLabel(voice === 'phonon' ? 'Retry Phonon' : 'Retry voice');
        };
        utterance.onstart = () => {
          const pulse = (t: number) => {
            if (abort.signal.aborted) return;
            level.current = 0.46 + 0.32 * Math.sin(t * 0.027);
            frame = requestAnimationFrame(pulse);
          };
          frame = requestAnimationFrame(pulse);
        };
        window.speechSynthesis.speak(utterance);
        return;
      }

      const blob = await res.blob();
      if (abort.signal.aborted) return;
      url = URL.createObjectURL(blob);
      audio.src = url;
      context = new AudioContext();
      const meter = context.createAnalyser();
      meter.fftSize = 1024;
      context.createMediaElementSource(audio).connect(meter).connect(context.destination);
      const data = new Float32Array(meter.fftSize);
      let index = 1;
      let next = index < chunks.length ? load(chunks[index]) : null;
      audio.onended = async () => {
        if (!next) {
          stop();
          return;
        }
        try {
          const part = await next;
          if (!part?.ok) throw Error('No audio');
          const data = await part.blob();
          if (abort.signal.aborted) return;
          URL.revokeObjectURL(url);
          audio.src = url = URL.createObjectURL(data);
          index++;
          next = index < chunks.length ? load(chunks[index]) : null;
          await audio.play();
        } catch {
          if (!abort.signal.aborted) {
            stop();
            setLabel(voice === 'phonon' ? 'Retry Phonon' : 'Retry voice');
          }
        }
      };
      await context.resume();
      await audio.play();
      function sample() {
        if (abort.signal.aborted) return;
        meter.getFloatTimeDomainData(data);
        let sum = 0;
        for (const v of data) sum += v * v;
        level.current = Math.min(1, 9 * Math.sqrt(sum / data.length));
        frame = requestAnimationFrame(sample);
      }
      sample();
    }
    play().catch(() => {
      if (!abort.signal.aborted) {
        stop();
        setLabel(voice === 'phonon' ? 'Retry Phonon' : 'Retry voice');
      }
    });
    window.addEventListener('rounds:listen', stop);
    return () => {
      window.removeEventListener('rounds:listen', stop);
      stop();
    };
  }, [active, reply?.id, repeat, playbackRate]);
  return { level, label, toggle: () => (label === 'Stop' ? cancel.current() : setRepeat((n) => n + 1)) };
}
