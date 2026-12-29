import { careFor } from '../lib/patientState';
import { auscultationSynth } from '../lib/auscultationAudio';
import { ListeningChallenge } from './ListeningChallenge';
import { caseWords, meanings } from '../lib/learning';
import { Coach } from './Coach';
import { defaultGuidance, visitLessons, type Guidance } from './visitLessons';
import type { SoapDraft } from '../types/rounds';
import { lazy, Suspense } from 'react';
const UrinaryTract = lazy(() => import('./UrinaryTract'));
import { kit } from './cart';
import type { Region } from './regions';
import { useEffect, useRef, useState } from 'react';
import * as T from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { type Listening, bedside, poses, arms, angles, tools } from './bedside';
import { usePatientVoice } from './patientVoice';
import { furnish, dispose, type Action } from './scene';
import { Menu, Tablet, X } from 'lucide-react';
import './room.css';
import { VisitToolbar } from './VisitToolbar';
import { FirstVisit } from './FirstVisit';

import type { CaseFile } from '../types/rounds';
type Props = {
  coaching?: { guided: string[]; practiced: Set<string>; familiar: Set<string>; learned: (concept: string) => void; markCoached: (id: string) => void; draft: SoapDraft; asked: boolean; paused: boolean };
  sideExam?: boolean;
  practice?: (complete: boolean) => void;
  caseFile: CaseFile;
  inspect: (area: string) => void;
  adult: boolean;
  record: (id: string, summary?: string) => void;
  reply?: { id: string; text: string };
  act: (
    id:
      | Action
      | 'otoscope'
      | 'close'
      | 'notes'
      | 'checks'
      | 'possibilities'
      | 'plan'
      | 'journal' | 'tablet' | 'timeline' | 'anatomy'
      | 'catalog'
      | 'lungScience'
      | 'rooms'
      | 'finish'
      | 'science'
      | 'noor'
      | 'room',
    side?: 'left' | 'right',
  ) => void;
  leave: (reason?: string) => void;
  panel: string;
  findings: readonly { toolId: string; label: string; summary: string; measuredAtMin: number }[];
  minutes: number;
  speaker: string;
};
const views = {
  Room: [0.16, 1.61, 3.14, 0.16, 1.26, 0, 1.7],
  Maya: [-0.1, 1.72, 1.5, 0, 1.53, 0, 0.64],
  Raj: [0.48, 1.61, 1.67, 1.2, 1.39, 0.18, 0.63],
  Tray: [-0.85, 1.65, 1.52, -0.87, 0.87, 1.04, 0.46],
  Feet: [0, 0.94, 1.51, 0, 0.58, 0.46, 0.48],
};
type View = keyof typeof views;
const menus = {
  Talk: { maya: 'Maya', raj: 'Raj · Dad', chen: 'Dr. Chen', noor: 'Dr. Noor' },
  Examine: {
    throat: 'Penlight · Throat',
    neck: 'Neck nodes',
    vitals_temp: 'Thermometer',
    vitals_bp: 'BP cuff',
    stethoscope: 'Stethoscope',
    feet: 'Feet',
    hands: 'Hands',
  },
  Orders: {
    rapid_strep: 'Rapid strep',
  },
};
const labels: Partial<Record<Action, string>> = {
  maya: 'Maya',
  raj: 'Raj',
  throat: 'Penlight',
  vitals_temp: 'Temperature',
  stethoscope: 'Listen',
  vitals_bp: 'BP cuff',
};

export default function Clinic({
  coaching,
  sideExam,
  practice,
  act,
  inspect,
  leave,
  panel,
  minutes,
  speaker,
  findings,
  adult,
  caseFile,
  reply,
  record,
}: Props) {
  const patient = caseFile.patient.name.split(' ')[0];
  const companion = caseFile.contacts.find((c) => c.id === 'mom_elena');
  const uti = caseFile.case_id === 'pcp_005_uti';
  const throat = caseFile.case_id === 'pcp_002_strep';
  const ear = caseFile.case_id === 'pcp_001_otitis';
  const [guidance, setGuidance] = useState<Guidance>(() => defaultGuidance(caseFile.case_id));
  const [skipped, setSkipped] = useState<string[]>([]);
  const lessons = coaching ? visitLessons(caseFile, coaching.draft, findings, coaching.asked) : [];
  const pending = lessons.filter(step => !step.done && !skipped.includes(step.id));
  const missing = pending.find(step => (['listen','shin','temp','urine','abdomen','eyes'].includes(step.id) || step.id.startsWith('exam-')));
  const early = !!missing && !!coaching?.draft.differentials.some(d => d.status === 'active');
  const [repeat, setRepeat] = useState('');
  const [lost, setLost] = useState(false);
  const navigation = useRef<string[]>([]);
  const later = !ear && !throat;
  const lesson = (later && early ? missing : undefined) ?? pending[0];
  const mastered = !!lesson && coaching?.practiced.has(lesson.id);
  const quietStep = guidance === 'Check in' || (guidance === 'Supervised' && mastered);
  const independent = lessons.find(step => step.done && ['listen','shin','abdomen','eyes'].includes(step.id)
    && !coaching?.guided.includes(step.id));
  const alert = early ? 'Before settling on a diagnosis, check the missing evidence.' :
    lost ? 'Looking for a control? Show a hint to jump to the next step.' :
    independent && lesson?.id === 'possibility' ? 'You gathered that evidence without a walkthrough. Which clue matters most?' : '';
  useEffect(() => {
    navigation.current = [];
    setLost(false);
  }, [lesson?.id, findings.length]);
  const words = caseWords[caseFile.case_id] ?? [];
  const word = words.find(w => !coaching?.familiar.has(w) && lesson?.hint.toLowerCase().includes(w))
    ?? words.find(w =>
    !coaching?.familiar.has(w) && (w !== 'wheezes' && w !== 'crackles' || findings.some(f => f.toolId === 'stethoscope')));

  const highlight = lesson && guidance === 'Walkthrough'
    ? lesson.action === 'maya' ? 'Talk' : ['temperature','otoscope','throat','stethoscope','touch'].includes(lesson.action) ? 'Tools'
      : ['case_exam','legs','eyes'].includes(lesson.action) ? 'Examine' : 'Tablet'
    : undefined;
  const exam = useRef<ReturnType<typeof bedside> | null>(null);
  const [region, setRegion] = useState<Region>();
  const [detail, setDetail] = useState('');
  const [leftEar, setLeftEar] = useState(false);
  function closeUp(area: string, left = false) {
    setLeftEar(left);
    setDetail(area);
    setTip('');
    exam.current?.facialDetail(area, left);
  }
  const [listening, setListening] = useState<Listening>();
  const [tip, setTip] = useState('');
  const [reaction, setReaction] = useState<{ id: string; text: string }>();
  const [raised, setRaised] = useState(false);
  const [pose, setPose] = useState('Sit');
  const [atCart, setAtCart] = useState(false);
  const [activeTool, setTool] = useState('');
  const inRoom = !sideExam;
  const talking = panel === 'talk' && speaker === 'patient_leo';
  const voice = usePatientVoice(
    adult && (talking || (inRoom && !!reaction)),
    talking ? reply : reaction,
    caseFile.patient.voice_rate ?? 1,
  );
  const [treatment, showTreatment] = useState(false);
  const care = practice ? undefined : careFor(caseFile);
  const given = findings.some(f=>f.toolId===care?.given);
  const improved = findings.some(f=>f.toolId===care?.checked);
  function select(id: string) {
    showTreatment(false);
    setRepeat('');
    setDetail('');
    dismissRegion();
    if (id === 'Legs') id = 'legs';
    setMenu(null);
    setReaction(undefined);
    setAtCart(id === 'Instrument cart');
    exam.current?.choose(id);
    setTool(tools[id] && exam.current?.sites().length ? id : '');
    if (poses.includes(id)) setPose(id);
    if (arms.includes(id)) setRaised(id === 'Raise arms');
  }
  useEffect(() => {
    if (!adult) return;
    const change = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (poses.includes(id) || arms.includes(id)) select(id);
    };
    window.addEventListener('rounds:pose', change);
    return () => window.removeEventListener('rounds:pose', change);
  }, [adult]);
  function regionActions(r: Region) {
    const actions: [string, () => void][] = [];
    const add = (label: string, run: () => void) => actions.push([label, run]);
    const { area } = r;
    const zoom = () => {
      setDetail(area === 'head' ? 'eyes' : area);
      exam.current?.zoom(r);
    };
    if (area === 'head') {
      add('Eyes', () => closeUp('eyes'));
      add('Ears', () => closeUp('outer ear'));
      if (ear)
        add('Otoscope', () => {
          closeUp('outer ear');
          act('otoscope', 'right');
        });
      add('Nose', () => closeUp('nose'));
      add('Mouth', () => closeUp('mouth'));
      add('Throat', () => closeUp('throat'));
      add('Penlight', () => select('penlight'));
      add('Take temperature', () => select('vitals_temp'));
    } else {
      add('Inspect', () => {
        if (area === 'legs') select('legs');
        else {
          zoom();
          setTip('Inspect the ' + r.label.toLowerCase() + '. Drag to change the viewing angle.');
        }
      });
      if (area !== 'abdomen') add('Palpate', () => exam.current?.palpate(r));
      if (area === 'abdomen') {
        add('Palpate', () => select('touch'));
        add('Auscultate', () => exam.current?.abdominal('listen'));
        add('Percuss', () => exam.current?.abdominal('percuss'));
      }
      if (area === 'back' && uti) add('Check flanks', () => select('back'));
      if (area === 'chest' || area === 'back') add('Auscultate', () => select('stethoscope'));
      if (area === 'neck' && throat) add('Check lymph nodes', () => inspect('neck'));
      if (area === 'hands') add('Pulse oximeter', () => select('oxygen'));
      if (area === 'knees') add('Reflex hammer', () => select('hammer'));
      if (r.label.endsWith('upper arm')) add('Measure blood pressure', () => select('vitals_bp'));
      if (caseFile.delivery?.exam.area === area) add('Focused exam', () => select('case_exam'));
    }
    if (ear && area === 'head') add('Compare ear diagrams', () => act('science'));
    if (caseFile.case_id === 'pcp_004_cellulitis' && area === 'legs')
      add('Compare skin diagrams', () => act('science'));
    add('Zoom closer', zoom);
    if (area !== 'head')
      add('Clinical photo', () => {
        zoom();
        inspect(area);
      });
    return actions;
  }
  const options: Record<keyof typeof menus, Record<string, string>> = adult
    ? {
        Talk: {
          maya: patient,
          ...(companion ? { raj: companion.name } : {}),
          chen: 'Dr. Chen',
          noor: 'Dr. Noor',
        },
        Examine: uti
          ? Object.fromEntries(Object.entries(tools).filter(([k]) => k !== 'case_exam'))
          : {
              ...(caseFile.delivery ? { case_exam: 'Examine ' + caseFile.delivery.exam.area } : {}),
              ...(throat ? { throat: 'Penlight · Throat', neck: 'Neck nodes' } : {}),
              ...(ear ? { otoscope: 'Otoscope' } : {}),
              ...(caseFile.delivery?.exam.area === 'legs' ? {} : { legs: tools.legs }),
              ...kit,
            },
        Orders: {
          ...(uti ? { urine_dipstick: 'Urine tests' } : throat ? { rapid_strep: 'Rapid strep' } : {}),
        },
      }
    : menus;
  const mount = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>('Room');
  const room = (caseFile.title + ' ' + caseFile.subtitle).match(/Room \d+/i)?.[0] ?? 'Exam room';
  type MenuName = 'Room' | 'Talk' | 'Examine' | 'Tools' | 'Views' | 'Position' | 'Timeline' | 'Tablet';
  const [menu, setMenu] = useState<MenuName | null>(null);
  function openSection(action: Parameters<Props['act']>[0]) {
    setMenu(null);
    act(action);
  }
  const instruments = ['throat', 'otoscope', ...Object.keys(kit)];
  function dismissRegion() {
    exam.current?.hideHighlight();
    setRegion(undefined);
  }
  function toggleMenu(name: MenuName) {
    if (name !== menu && name !== 'Tablet') {
      navigation.current = [...navigation.current.slice(-5),name];
      if (navigation.current.length >= 5 && new Set(navigation.current).size >= 2) setLost(true);
    }
    if (name === 'Tablet') {
      openSection('tablet');
      return;
    }
    if (adult && name === 'Tools') {
      select(atCart ? 'Room' : 'Instrument cart');
      return;
    }
    if (atCart) select('Room');
    dismissRegion();
    if (activeTool) {
      exam.current?.clear();
      setTool('');
    }
    setReaction(undefined);
    setTip('');
    setMenu(menu === name ? null : name);
  }
  useEffect(() => {
    if (!menu && !region && !atCart && !activeTool && !detail) return;
    const dismiss = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
        if (atCart || activeTool || (detail && inRoom)) select('Room');
        setMenu(null);
        dismissRegion();
      }
    };
    window.addEventListener('keydown', dismiss);
    return () => window.removeEventListener('keydown', dismiss);
  }, [menu, region, atCart, activeTool, detail, panel]);
  useEffect(() => {
    if (!tip || activeTool) return;
    const timer = window.setTimeout(() => setTip(''), 4000);
    return () => window.clearTimeout(timer);
  }, [tip, activeTool]);
  const [attempt, retry] = useState(0);
  const [interrupted, interrupt] = useState(false);
  const [ready, setReady] = useState(false);
  const [hints, setHints] = useState(false);
  const latest = useRef({ act, leave, record, findings });
  const position = useRef<(v: View) => void>(() => {});
  useEffect(() => {
    latest.current = { act, leave, record, findings };
  });
  useEffect(() => {
    const host = mount.current!;
    let dead = false,
      remove = () => {};
    let failed = false;
    const fail = (reason?: unknown) => {
      if (dead || failed) return;
      failed = true;
      console.warn('Room renderer interrupted', reason);
      setReady(false);
      setTool('');
      setListening(undefined);
      if (attempt < 2) retry(n => n + 1);
      else interrupt(true);
    };
    async function start() {
      const renderer = new T.WebGPURenderer({
        antialias: true,
        forceWebGL: attempt > 0 || new URLSearchParams(location.search).has('webgl2'),
      });
      try {
        await renderer.init();
      } catch (error) {
        fail(error);
        return;
      }
      if (dead) {
        renderer.dispose();
        return;
      }
      remove = () => renderer.dispose();
      const canvas = renderer.domElement;
      canvas.setAttribute('aria-label', 'Exam room. Use the menu buttons to interact without aiming.');
      canvas.dataset.backend = 'isWebGPUBackend' in renderer.backend ? 'webgpu' : 'webgl2';
      renderer.onDeviceLost = fail;
      host.prepend(canvas);
      const world = new T.Scene(),
        camera = new T.PerspectiveCamera(47, 1, 0.05, 30);
      let raf = 0;
      let tick: ((t: number) => void) | undefined;
      const draw = () => {
        if (dead || failed || document.hidden || raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          if (dead || failed) return;
          try {
            if (tick) tick(performance.now() / 1000);
            renderer.render(world, camera);
            if (tick) draw();
            if (!adult || tick) setReady(true);
          } catch (error) {
            console.error(error);
            fail();
          }
        });
      };
      const targets = furnish(world, draw, () => !dead, adult);
      if (adult) {
        new GLTFLoader().load(
          '/adult.local/rig.glb',
          ({ scene }) => {
            if (dead) {
              dispose(scene);
              return;
            }
            scene.userData.action = 'maya';
            world.add(scene);
            exam.current = bedside(
              scene,
              camera,
              canvas,
              voice.level,
              (msg, line) => {
                setTip(msg.startsWith('Drag to orbit') ? '' : msg);
                setReaction(line ? { id: crypto.randomUUID(), text: line } : undefined);
              },
              (id, summary) => {
                const prior = latest.current.findings.find(f => f.toolId === id);
                const post = care?.effect === 'inhaler' && latest.current.findings.some(f=>f.toolId===care.checked);
                setRepeat(prior && (!post || prior.label.startsWith('Recheck')) && !['stethoscope','inspection_general'].includes(id) ?
                  'Already recorded. Check Findings before repeating the same measurement.' : '');
                latest.current.record(id, summary);
              },
              caseFile,
              (area) => {
                setMenu(null);
                setTip('');
                setRegion(area);
              },
              practice ? () => {} : select,
              setListening,
              !!practice,
            );
            tick = exam.current.tick;
            position.current = (v) => exam.current?.choose(v === 'Maya' ? 'Maya' : 'Room');
            draw();
          },
          undefined,
          fail,
        );
      }
      let selected: View = 'Room',
        offset = 0,
        forward = 0;
      function frame() {
        const w = host.clientWidth,
          h = host.clientHeight;
        if (!w || !h) return;
        const [x, y, z, tx, ty, tz, r] =
          adult && selected === 'Maya' ? [0, 1.67, 1.1, 0, 1.52, 0, 0.37] : views[selected];
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        if (adult) {
          exam.current?.resize();
          draw();
          return;
        }
        const portrait = selected === 'Room' && camera.aspect < 0.85;
        const distance = Math.max(
          z - tz,
          (portrait ? 1.45 : r) / (camera.aspect * Math.tan((camera.fov * Math.PI) / 360)),
        );
        camera.position.set(x + offset, portrait ? 2.35 : y, tz + distance - forward);
        camera.lookAt(tx + offset, portrait ? 1.08 : ty, tz);
        camera.updateMatrixWorld();
        targets.forEach((point, key) => {
          const label = host.querySelector<HTMLElement>('[data-item="' + key + '"]');
          if (!label) return;
          const v = point.clone().project(camera);
          label.style.left = Math.min(w - 51, Math.max(51, ((1 + v.x) * w) / 2)) + 'px';
          label.style.marginTop =
            ((
              { throat: 42, vitals_temp: -8, stethoscope: -51, maya: -16, raj: -16 } as Partial<
                Record<Action, number>
              >
            )[key] ?? 0) + 'px';
          label.style.top = (1 - v.y) * 50 + '%';
          label.hidden = v.z > 1 || Math.abs(v.x) > 0.91 || Math.abs(v.y) > 0.85;
        });
        draw();
      }
      position.current = (v) => {
        selected = v;
        offset = forward = 0;
        frame();
      };
      const resize = new ResizeObserver(() => {
        renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
        renderer.setSize(host.clientWidth, host.clientHeight, false);
        frame();
      });
      resize.observe(host);
      const ray = new T.Raycaster();
      let origin = [0, 0],
        startX = 0,
        startZ = 0;
      canvas.onpointerdown = (e) => {
        canvas.setPointerCapture(e.pointerId);
        origin = [e.clientX, e.clientY];
        startX = offset;
        startZ = forward;
      };
      const walk = (x: number, z: number) => {
        offset = T.MathUtils.clamp(x, -1.15, 1.2);
        forward = T.MathUtils.clamp(z, -0.6, 1.35);
        frame();
      };
      canvas.onpointermove = (e) => {
        if (!canvas.hasPointerCapture(e.pointerId) || selected !== 'Room') return;
        walk(startX + (origin[0] - e.clientX) * 0.004, startZ + (origin[1] - e.clientY) * 0.005);
      };
      canvas.onpointerup = (e) => {
        if (Math.hypot(origin[0] - e.clientX, origin[1] - e.clientY) > 7) return;
        const b = canvas.getBoundingClientRect();
        ray.setFromCamera(
          new T.Vector2(
            (2 * (e.clientX - b.left)) / b.width - 1,
            1 - (2 * (e.clientY - b.top)) / b.height,
          ),
          camera,
        );
        let hit: T.Object3D | null = ray.intersectObjects(world.children, true)[0]?.object ?? null;
        while (hit && !hit.userData.action) hit = hit.parent;
        if (hit)
          latest.current.act(
            adult && hit.userData.action === 'throat' ? 'inspection_general' : hit.userData.action,
          );
      };
      const keys = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
          setMenu(null);
          if (adult) select('Room');
        }
        if (
          selected !== 'Room' ||
          document.querySelector('dialog[open]') ||
          (e.target !== document.body &&
            !(e.target instanceof HTMLElement && e.target.closest('.clinic-controls'))) ||
          e.ctrlKey ||
          e.altKey ||
          e.metaKey
        )
          return;
        const dir: Record<string, number[]> = { w: [0, 1], s: [0, -1], a: [-1, 0], d: [1, 0] };
        const step = dir[e.key.toLowerCase()];
        if (step && adult) {
          exam.current?.step(step[0], step[1]);
          return;
        }
        if (step) walk(offset + step[0] * 0.12, forward + step[1] * 0.12);
      };
      document.addEventListener('keydown', keys);
      document.addEventListener('visibilitychange', draw);
      canvas.addEventListener('webglcontextlost', fail);
      remove = () => {
        exam.current?.clear();
        exam.current = null;
        cancelAnimationFrame(raf);
        resize.disconnect();
        document.removeEventListener('keydown', keys);
        document.removeEventListener('visibilitychange', draw);
        canvas.removeEventListener('webglcontextlost', fail);
        canvas.remove();
        dispose(world);
        renderer.dispose();
        if (canvas.dataset.backend === 'webgl2')
          canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
      };
    }
    start().catch(fail);
    return () => {
      dead = true;
      remove();
    };
  }, [attempt]);
  useEffect(() => {
    const v =
      panel === 'talk'
        ? speaker === 'mom_elena'
          ? 'Raj'
          : speaker === 'patient_leo'
            ? 'Maya'
            : 'Room'
        : view;
    if (adult) {
      setReaction(undefined);
      setTool('');
    }
    dismissRegion();
    setAtCart(false);
    if (panel === 'talk') setDetail('');
    if (!detail || panel === 'talk') position.current(v);
    setMenu(current => !panel && current === 'Room' ? current : null);
  }, [panel, speaker, view, ready]);
  useEffect(()=>{ if (ready) exam.current?.updatePatient(caseFile); },[ready,caseFile]);
  useEffect(()=>{
    if (ready && care) exam.current?.updateCare(care.effect,given,improved);
  },[ready,care?.effect,given,improved]);
  const distressed=care?.effect==='inhaler' && parseFloat(caseFile.patient.vitals.rr)>28;
  const partialResponse=care?.effect==='inhaler' && !improved && parseFloat(caseFile.patient.vitals.rr)<28;
  useEffect(()=>{if(ready) exam.current?.reassure(findings.some(f=>f.toolId==='care:calm'))},[findings,ready]);
  useEffect(()=>{
    if(talking && reply?.text.includes('…')) exam.current?.interruptSpeech();
  },[reply?.id,talking]);
  const treating = treatment && !menu && !atCart && !region && inRoom && !panel;
  useEffect(()=>{
    if (treating) return ()=>auscultationSynth.stop();
    showTreatment(false);
  },[treating]);
  const renderMenu = (menu: MenuName | null) => menu && menu !== 'Room' && (
    <div className="clinic-menu">
      {menu === 'Examine' && adult && (
        <button onClick={() => setMenu('Position')}>Position · {pose}</button>
      )}
      {menu === 'Tablet' && (
        <>
          <strong className="tablet-heading">
            {caseFile.patient.name} · {minutes}/{caseFile.budget.time_minutes} min
          </strong>
          <button onClick={() => openSection('notes')}>Medical records</button>
          <button onClick={() => openSection('timeline')}>Visit timeline</button>
          <button onClick={() => openSection('journal')}>Learning journal</button>
          <button onClick={() => openSection('room')}>Bedside observations</button>
          <button onClick={() => openSection('checks')}>Findings</button>
          <button onClick={() => openSection('catalog')}>
            Lab orders &amp; medications
          </button>
          <button onClick={() => openSection('possibilities')}>Differential diagnosis</button>
          <button onClick={() => openSection('plan')}>Treatment plan</button>
          <button onClick={() => openSection('finish')}>Finish case &amp; review</button>
          <button onClick={() => openSection('chen')}>Consult Dr. Chen</button>
          {uti && (
            <button
              onClick={() => {
                setMenu(null);
                act('anatomy');
              }}
            >
              Urinary anatomy
            </button>
          )}
          <button onClick={() => openSection('science')}>Science diagrams</button>
          <button onClick={() => openSection('noor')}>Chat with Dr. Noor</button>
        </>
      )}
      {menu === 'Position' || (adult && menu === 'Views') ? (
        (menu === 'Position' ? [...poses, raised ? 'Lower arms' : 'Raise arms'] : angles).map(
          (id) => (
            <button key={id} aria-pressed={pose === id} onClick={() => select(id)}>
              {id}
            </button>
          ),
        )
      ) : menu === 'Timeline' ? (
        <section style={{ gridColumn: '1/-1', padding: 10 }}>
          <strong>
            Recorded findings · {minutes}/{caseFile.budget.time_minutes} min
          </strong>
          <button onClick={() => openSection('tablet')}>Back to tablet</button>
          {!findings.length && <p>Use Examine to check {patient} and record a finding.</p>}
          {findings
            .slice()
            .reverse()
            .map((f, i) => (
              <p key={i}>
                {f.measuredAtMin} min · {f.label} — {f.summary}
              </p>
            ))}
          <a
            href={import.meta.env.BASE_URL + 'clinic/CREDITS.txt'}
            target="_blank"
            rel="noreferrer"
          >
            Equipment credits
          </a>
        </section>
      ) : menu === 'Views' ? (
        Object.keys(views)
          .filter((k) => !adult || !['Raj', 'Feet'].includes(k))
          .map((v) => (
            <button
              key={v}
              onClick={() => {
                setView(v as View);
                position.current(v as View);
                setMenu(null);
              }}
            >
              {v === 'Maya' ? patient : v}
            </button>
          ))
      ) : (
        Object.entries(
          menu === 'Tablet' ? options.Orders : menu === 'Talk' ? options.Talk : options.Examine,
        )
          .filter(
            ([id]) =>
              menu === 'Tablet' ||
              menu === 'Talk' ||
              instruments.includes(id) === (menu === 'Tools'),
          )
          .map(([id, name]) => (
            <button
              key={id}
              onClick={() => {
                setMenu(null);
                if (adult && tools[id]) {
                  select(id);
                  return;
                }
                act(id as Parameters<Props['act']>[0]);
              }}
            >
              {name}
            </button>
          ))
      )}
    </div>
  );
  return (
    <div className="clinic" data-open={!!panel}>
      {(panel === 'tablet' || panel === 'timeline' || panel === 'anatomy') && (
        <aside className="room-workspace" aria-label={panel}>
          {panel === 'anatomy' ? <>
            <button onClick={() => openSection('tablet')}>Back to tablet</button>
            <Suspense fallback={<p>Loading anatomy…</p>}><UrinaryTract /></Suspense>
          </> : renderMenu(panel === 'timeline' ? 'Timeline' : 'Tablet')}
        </aside>
      )}
      <div
        ref={mount}
        className="clinic-stage"
        onPointerDown={() => {
          dismissRegion();
          setMenu(null);
        }}
      >
        {Object.entries(adult ? ({} as typeof labels) : labels)
          .filter(([, label]) => label)
          .map(([key, label]) => (
            <button
              key={key}
              data-item={key}
              style={{ visibility: hints && inRoom ? 'visible' : 'hidden' }}
              onClick={() => act(key as Action)}
            >
              {label}
            </button>
          ))}
      </div>
      {practice ? (
        <FirstVisit ready={ready} care={stage => exam.current?.updateKnee?.(stage)} exit={practice}
          view={(name) => exam.current?.choose(name)}
          speak={(text) => setReaction(text ? { id: crypto.randomUUID(), text } : undefined)} />
      ) : <>
      {region && inRoom && (
        <div
          role="group"
          aria-label={region.label}
          className="region-actions"
          style={
            {
              left: region.x,
              top: region.y,
              '--rx': region.x + 'px',
              '--ry': region.y + 'px',
            } as React.CSSProperties
          }
        >
          <header>
            {region.label}
            <button aria-label="Close region" onClick={dismissRegion}>
              <X size={15} />
            </button>
          </header>
          {regionActions(region).map(([label, run]) => (
            <button
              key={label}
              onClick={() => {
                dismissRegion();
                run();
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {lesson && coaching && <Coach
        compact={!!quietStep && !alert}
        notice={later && guidance !== 'On request' ? alert : ''}
        vocabulary={word ? word + ' means ' + meanings[word] + '.' : ''}
        markCoached={coaching.markCoached} lesson={lesson} mode={guidance} change={setGuidance}
        hidden={sideExam || !ready || !!coaching?.paused || !!menu || !!region || atCart || (!!activeTool && !(!later && activeTool === 'vitals_temp' && findings.some(f => f.toolId === 'vitals_temp'))) || !!detail || ['tablet','journal','catalog','anatomy','timeline','science'].includes(panel) ||
          (panel === 'talk' && !talking)}
        quiet={talking || !!reaction}
        panel={panel}
        skip={() => setSkipped(prev => [...prev, lesson.id])}
        ask={() => openSection('chen')}
        go={action => {
          if (action === 'temperature') select('vitals_temp');
          else if (action === 'touch') select('hands');
          else if (action === 'eyes') inspect('eyes');
          else if (action === 'legs' || action === 'case_exam' || action === 'stethoscope') select(action);
          else openSection(action);
        }} />}
      {!ready && <div className="clinic-load" role="status" style={{zIndex:100,pointerEvents:'auto'}}>
        {interrupted ? <>Your visit is saved. <button onClick={()=>{interrupt(false);retry(0)}}>Retry 3D</button>
          <button onClick={()=>leave()}>Continue without 3D</button></> :
          attempt ? 'Restoring the room…' : 'Preparing '+patient+'’s room…'}
      </div>}
      {distressed && !panel && <div role="alert" style={{position:'absolute',top:60,left:12,zIndex:6,
        width:'min(280px,45%)',padding:12,background:'#fff1da',borderRadius:14,color:'#693419'}}>
        <b>Dr. Chen</b> · Dana is struggling to speak. We need urgent help. Check oxygen and breathing now.
        {!given && <button className="btn" onClick={()=>select('Instrument cart')}>Open tools</button>}
      </div>}
      <div className="clinic-head">
        {!panel ? (
          <>
            <button aria-expanded={menu === 'Room'} onClick={() => toggleMenu('Room')}>
              <Menu size={18} /> {room}
            </button>
            <button onClick={() => act('chen')}>
              Dr. Chen <i className="chen-dot" aria-hidden="true" />
            </button>
          </>
        ) : (
          <>
            <button onClick={() => act('close')}>
              <X size={16} /> {sideExam ? 'Back to patient' : 'Back to room'}
            </button>
            <button onClick={() => toggleMenu('Tablet')}>
              <Tablet size={16} /> Tablet
            </button>
            {adult && talking && <button onClick={voice.toggle}>{voice.label}</button>}
          </>
        )}
        {menu === 'Room' && !panel && (
          <div className="room-popover">
            <strong>
              {patient} · {minutes}/{caseFile.budget.time_minutes} min
            </strong>
            <button onClick={() => openSection('finish')}>Finish visit</button>
            <button aria-haspopup="dialog" onClick={() => openSection('rooms')}>Switch rooms</button>
            {!adult && (
              <button
                aria-pressed={hints}
                onClick={() => {
                  setHints(!hints);
                  setMenu(null);
                }}
              >
                {hints ? 'Hide' : 'Show'} targets
              </button>
            )}
          </div>
        )}
      </div>
      {inRoom && (
        <div className="clinic-controls">
          {detail && !menu && !region && !activeTool && (
            <div className="cart-picks">
              {detail === 'outer ear' && (
                <button onClick={() => closeUp(detail, !leftEar)}>
                  View {leftEar ? 'right' : 'left'} ear
                </button>
              )}
              {detail === 'outer ear' && ear && (
                <button onClick={() => act('otoscope', leftEar ? 'left' : 'right')}>Otoscope</button>
              )}
              {detail === 'eyes' && <button onClick={() => inspect('retina')}>Retina</button>}
              {detail === 'hands' && <button onClick={() => inspect('fingernails')}>Fingernails</button>}
              {detail === 'outer ear' && !ear && (
                <button onClick={() => inspect(leftEar ? 'left eardrum' : 'right eardrum')}>
                  Otoscope
                </button>
              )}
              <button onClick={() => inspect(detail)}>Clinical photo</button>
              <button onClick={() => select('Room')}>Room</button>
            </div>
          )}
          {atCart && !menu && (
            <div className="cart-picks" role="group" aria-label="Instrument cart">
              {care && <button onClick={()=>{
                if(panel) act('close');
                if (raised) select('Lower arms');
                select('Sit');
                select(({knee:'Legs', elevate:'Support', splint:'Wrist', rest:'Chest', observe:'Room'} as Record<string,string>)[care.effect] || 'Face');
                showTreatment(true);
              }}>{given ? 'Review '+care.label : care.label}</button>}
              {Object.entries(kit).map(([id, label]) => (
                <button key={id} onClick={() => select(id)}>
                  {label}
                </button>
              ))}
              {throat && <button onClick={() => act('throat')}>Penlight · Throat</button>}
              {ear && <button onClick={() => act('otoscope')}>Otoscope</button>}
              <button onClick={() => select('Room')}>Return</button>
            </div>
          )}
          {treating && care && <div className="exam-guide bedside-care">
            <strong>{care.label}{improved ? ' · '+care.minutes+' minutes later' : ''}</strong>
            <div role="status">{improved ? patient+' says “'+care.response+'”' :
              partialResponse ? 'Dana · I can take a deeper breath now. It’s still tight.' :
              distressed ? 'Dana · I need … a moment. It’s harder to breathe.' :
              given ? patient+' says “'+care.during+'”' : care.intro}</div>
            {improved && <div>{care.pain!==undefined && <>Pain now {care.pain}/10 · </>}{care.recheck}</div>}
            <div className="exam-sites">
              {care.effect==='inhaler' && !given && !distressed && <button onClick={()=>{
                record('care:restOnly');
                setReaction({id:crypto.randomUUID(),text:'Rest isn’t helping. It’s harder to breathe.'});
              }}>Try rest alone · 6 min</button>}
              {care.effect==='inhaler' && given && !improved && !partialResponse && <button onClick={()=>{
                exam.current?.choose('Chest');
                record('care:early');
                setReaction({id:crypto.randomUUID(),text:'I can take a deeper breath now. It’s still tight.'});
              }}>Check at 3 minutes</button>}
              {!given ? <button onClick={()=>{
                window.dispatchEvent(new Event('rounds:listen'));
                if (care.effect==='inhaler') exam.current?.administerInhaler();
                record(care.given);
                setReaction({id:crypto.randomUUID(),text:care.during});
              }}>{care.action}</button> : !improved ? <button onClick={()=>{
                window.dispatchEvent(new Event('rounds:listen'));
                if (care.effect==='inhaler') exam.current?.choose('Chest');
                record(care.checked);
                setReaction({id:crypto.randomUUID(),text:care.response});
              }}>{partialResponse?'Check at 15 minutes':'Advance '+care.minutes+' minutes'}</button> : <>
                {care.effect==='inhaler' && <>
                  <button onClick={()=>auscultationSynth.play(findings.some(f=>f.toolId==='care:restOnly' || (f.toolId===care.given && f.measuredAtMin>=6))?'synth:wheeze@32':'synth:wheeze@28')}>▶ Before</button>
                  <button onClick={()=>auscultationSynth.play('synth:wheeze_soft@20')}>▶ Now</button>
                  <button onClick={()=>auscultationSynth.stop()}>Stop sounds</button>
                </>}
                {['inhaler','rest'].includes(care.effect) && <>
                  <button onClick={()=>select('stethoscope')}>Listen again</button>
                  <button onClick={()=>select('oxygen')}>Check oxygen</button>
                </>}
                {care.effect==='ear' && ear && <button onClick={()=>act('otoscope','right')}>Check right ear</button>}
                {care.effect==='throat' && throat && <button onClick={()=>act('throat')}>Check throat</button>}
                {care.effect==='drink' && <button onClick={()=>select('hands')}>Check abdomen</button>}
                {care.effect==='elevate' && <button onClick={()=>select('legs')}>Check shins</button>}
                {['knee','splint'].includes(care.effect) && caseFile.delivery &&
                  <button onClick={()=>select('case_exam')}>Repeat exam</button>}
              </>}
              {reaction && <button onClick={voice.toggle}>{voice.label} voice</button>}
              <button onClick={()=>select('Room')}>Done</button>
            </div>
          </div>}
          {!treating && adult && ready && !menu && !atCart && (activeTool || tip) && (
            <div className="exam-guide">
              <div role="status">
                {activeTool && kit[activeTool] && <strong>{kit[activeTool]} · </strong>}
                <span className={/°|SpO₂|mmHg|BP \d/.test(tip) ? 'instrument-reading' : ''}>{tip}</span>
                {reaction && (
                  <div>
                    {patient} · “{reaction.text}”
                  </div>
                )}
              </div>
              {repeat && activeTool && guidance !== 'On request' && <p role="status">{repeat}</p>}
              {listening && activeTool === 'stethoscope' && (
                <div className="listen-compare" key={tip}>
                  {coaching && /^synth:(wheeze|crackles_right_base)/.test(listening.patient) &&
                    <ListeningChallenge sample={listening} learned={coaching.learned}
                      play={mode => exam.current?.listen(listening,mode)} />}
                  <div role="group" aria-label="Compare sounds">
                    {(['patient', 'normal'] as const).map(mode => (
                      <button key={mode} aria-pressed={listening.playing === mode}
                        onClick={() => exam.current?.listen(listening, mode)}>
                        <span aria-hidden="true">{listening.playing === mode ? '■' : '▶'}</span>
                        {mode === 'patient' ? 'Patient' : 'Normal'}
                      </button>
                    ))}
                  </div>
                  <details>
                    <summary>What to listen for</summary>
                    <p><b>Normal</b> · {listening.patient.startsWith('synth:heart_')
                      ? 'Listen for a steady lub-dub. This example is 85 beats per minute.'
                      : 'Listen for a soft rush in and a shorter, quieter breath out.'}</p>
                    <p><b>{patient}</b> · {listening.finding}</p>
                    {['pcp_003_asthma', 'pcp_007_pneumonia'].includes(caseFile.case_id)
                      && !listening.patient.startsWith('synth:heart_') && (
                      <button onClick={() => act('lungScience')}>Compare lung diagrams</button>
                    )}
                  </details>
                </div>
              )}
              {activeTool && (
                <div className="exam-sites">
                  {exam.current
                    ?.sites()
                    .filter((s) => pose !== 'Lie on stomach' || s.label !== 'Heart')
                    .map((s) => (
                      <button key={s.label} onClick={() => exam.current?.apply(s)}>
                        {s.label}
                      </button>
                    ))}
                  <button onClick={() => select('Room')}>Done</button>
                </div>
              )}
            </div>
          )}
          {!adult && menu === 'Views' && (
            <p className="clinic-tip">Drag to move in Room view, or use W A S D.</p>
          )}
          {renderMenu(menu)}
          <VisitToolbar compact={!!panel} highlight={highlight} ready={!adult || ready}
            expanded={(name) => name === 'Tools' && adult ? atCart : menu === name}
            select={toggleMenu} />
        </div>
      )}
      </>}
    </div>
  );
}
