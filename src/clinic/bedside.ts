import { fitOlderAdult } from './olderAdult';
import { cart, kit } from './cart';
import { anatomy, type Region } from './regions';
import { addShinFinding } from './shin';
import { examInfo } from '../lib/examViews';
import * as T from 'three/webgpu';
import { animatePatient } from './patientVoice';
import { auscultationSynth as sound, lungPreset } from '../lib/auscultationAudio';
import type { CaseFile } from '../types/rounds';

export const poses = [
  'Sit',
  'Stand',
  'Lie on back',
  'Lie on stomach',
  'Lie on left side',
  'Lie on right side',
];
export const arms = ['Raise arms', 'Lower arms'];
export const tools: Record<string, string> = {
  legs: 'Examine legs',
  case_exam: 'Focused exam',
  touch: 'Palpate abdomen',
  back: 'Check flanks',
  ...kit,
};
export const angles = [
  'Instrument cart',
  'Room',
  'Face',
  'Chest',
  'Abdomen',
  'Back',
  'Legs',
  'Feet',
  'Left side',
  'Right side',
];
const V = T.Vector3,
  pi = Math.PI;
type Site = { label: string; at: T.Vector3 };
export type Listening = {
  patient: string;
  normal: string;
  finding: string;
  playing: 'patient' | 'normal' | null;
};

export function bedside(
  scene: T.Group,
  camera: T.PerspectiveCamera,
  canvas: HTMLCanvasElement,
  level: { current: number },
  say: (msg: string, line?: string) => void,
  record: (id: string, summary?: string) => void,
  data: CaseFile,
  openRegion: (region: Region) => void,
  pickUp: (id: string) => void,
  showListening: (sample?: Listening) => void,
  practice = false,
) {
  if (data.patient.body === 'older-adult') fitOlderAdult(scene);
  const vitals = data.patient.vitals;
  const abdomen = data.sensory_media.abdominal_exam ?? {
    listen: 'Bowel sounds are present.',
    percuss: 'A hollow sound on percussion.',
  };
  const audio = data.sensory_media.auscultation_audio;
  const copiedGates = [
    'pcp_003_asthma',
    'pcp_004_cellulitis',
    'pcp_006_conjunctivitis',
    'pcp_007_pneumonia',
  ].includes(data.case_id);
  const pivot = new T.Group();
  scene.parent!.add(pivot);
  pivot.add(scene);
  scene.updateMatrixWorld(true);
  const bone = (id: string) => scene.getObjectByName('mixamorig' + id)!;
  const point = (id: string) => bone(id).getWorldPosition(new V());
  const regions = anatomy(pivot, point, camera, canvas);
  const hip = point('LeftUpLeg').lerp(point('RightUpLeg'), 0.5);
  const scale = 0.44 / point('LeftLeg').distanceTo(point('LeftUpLeg'));
  scene.scale.multiplyScalar(scale);
  scene.position.copy(hip).multiplyScalar(-scale);
  scene.updateMatrixWorld(true);
  const rosa = data.case_id === 'pcp_004_cellulitis';
  if (data.case_id === 'pcp_006_conjunctivitis') {
    scene.traverse((o) => {
      if (!(o instanceof T.Mesh) || o.material.name !== 'Cornea and iris') return;
      o.material = o.material.clone();
      const center = new T.Box3().setFromObject(o).getCenter(new V());
      o.material.color.setHex(center.x < 0 ? 0xffb8b8 : 0xffd5d5);
    });
  }
  const updateKnee = practice || rosa
    ? addShinFinding(scene, point('RightLeg'), point('RightFoot'), practice)
    : undefined;
  const neck = bone('Neck'),
    neckRest = neck.quaternion.clone();
  const parent = neck.parent!.getWorldQuaternion(new T.Quaternion());
  const turned = parent
    .clone()
    .invert()
    .multiply(new T.Quaternion().setFromAxisAngle(new V(0, 1, 0), -1.28))
    .multiply(parent)
    .multiply(neckRest);
  const legBones: { node: T.Object3D; side: T.Quaternion }[] = [];
  const armBones: {
    node: T.Object3D;
    raised: T.Quaternion;
    side: T.Quaternion;
    overhead: T.Quaternion;
    k: number;
  }[] = [];
  let raised = false,
    lift = 0,
    lateral = 0;
  const joints: { node: T.Object3D; seat: T.Quaternion; rest: T.Quaternion }[] = [];
  for (const [side, k] of [
    ['Left', 1],
    ['Right', -1],
  ] as const) {
    function aim(a: string, b: string, x: number, y: number, z: number) {
      const node = bone(side + a),
        q = node.parent!.getWorldQuaternion(new T.Quaternion());
      const turn = new T.Quaternion().setFromUnitVectors(
        point(side + b)
          .sub(point(side + a))
          .normalize(),
        new V(x, y, z).normalize(),
      );
      node.quaternion.premultiply(q.clone().invert().multiply(turn).multiply(q));
      scene.updateMatrixWorld(true);
    }
    for (const [a, b, x, y, z] of [
      ['UpLeg', 'Leg', k * 0.065, -0.105, 1],
      ['Leg', 'Foot', 0, -1, -0.1],
      ['Arm', 'ForeArm', k * 0.12, -1, 0.21],
      ['ForeArm', 'Hand', -k * 0.4, -0.65, 0.8],
    ] as const) {
      const node = bone(side + a),
        rest = node.quaternion.clone();
      if (a === 'Arm') {
        aim(a, b, k * 0.17, -1, 0.02);
        rest.copy(node.quaternion);
      }
      aim(a, b, x, y, z);
      joints.push({ node, rest, seat: node.quaternion.clone() });
    }
    const thigh = bone(side + 'UpLeg'),
      shin = bone(side + 'Leg');
    const seated = [thigh.quaternion.clone(), shin.quaternion.clone()];
    aim('UpLeg', 'Leg', -k * 0.06, -1, 0.38);
    aim('Leg', 'Foot', 0, -1, -0.48);
    [thigh, shin].forEach((node, i) => {
      legBones.push({ node, side: node.quaternion.clone() });
      node.quaternion.copy(seated[i]);
    });
    scene.updateMatrixWorld(true);
    // Capture shoulder and elbow rotations in parent space, then restore the seated rig.
    const upper = bone(side + 'Arm'),
      lower = bone(side + 'ForeArm');
    const saved = [upper.quaternion.clone(), lower.quaternion.clone()];
    aim('Arm', 'ForeArm', -k * 0.16, -0.85, 1);
    aim('ForeArm', 'Hand', -k * 0.38, 0.48, 1);
    const resting = [upper.quaternion.clone(), lower.quaternion.clone()];
    aim('Arm', 'ForeArm', -k * 0.16, 1, 0.47);
    aim('ForeArm', 'Hand', -k * 0.05, 1, 0.04);
    const overhead = [upper.quaternion.clone(), lower.quaternion.clone()];
    aim('Arm', 'ForeArm', k * 0.45, 0.93, 0.26);
    aim('ForeArm', 'Hand', -k * 0.12, 1, 0.07);
    [upper, lower].forEach((node, i) => {
      armBones.push({
        node,
        k,
        overhead: overhead[i],
        raised: node.quaternion.clone(),
        side: resting[i],
      });
      node.quaternion.copy(saved[i]);
    });
    scene.updateMatrixWorld(true);
  }
  const animate = animatePatient(scene, level),
    spine = bone('Spine1'),
    base = spine.quaternion.clone();
  const target = new V(),
    goal = new V(),
    rotation = new T.Quaternion(),
    destination = new V();
  let currentFocus = 'Room';
  // Lift the hips during the turn so the body clears the cushion.
  const from = new V(),
    startQ = new T.Quaternion();
  let changeAt = -5000;
  let pose = 0,
    seat = 1,
    yaw = 0,
    pitch = 0.16,
    distance = 3,
    tool = '',
    hurt = -5000,
    travel = 0,
    prevTime = 0,
    az = 0,
    started = -1;
  const heard = new Set<string>();
  const station = cart(pivot.parent!, camera, canvas);
  const beam = new T.SpotLight(0xfff3d5, 0, 1.8, 0.21, 0.68);
  pivot.parent!.add(beam, beam.target);
  let kickAt = -5000,
    kickSide = 'Right',
    clipSide = '';
  const instrument = new T.Group();
  pivot.add(instrument);
  function part(geometry: T.BufferGeometry, color: number, x = 0, y = 0, z = 0) {
    const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ color, metalness: 0.18 }));
    mesh.position.set(x, y, z);
    instrument.add(mesh);
    return mesh;
  }
  const teal = 0x00685e,
    white = 0xf6f6ef;
  function removeTool() {
    for (const child of instrument.children as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[]) {
      child.geometry.dispose();
      child.material.dispose();
    }
    instrument.clear();
  }
  function place(at: T.Vector3, rear: boolean) {
    started = performance.now();
    if (tool === 'vitals_temp') at.set(0, 0.618, 0.127);
    if (tool === 'vitals_bp') at.set(Math.sign(at.x) * 0.202, 0.34, 0.03);
    removeTool();
    instrument.position.copy(at);
    instrument.rotation.y = rear ? pi : 0;
    if (tool === 'vitals_temp') {
      part(new T.CylinderGeometry(0.004, 0.004, 0.105), white, 0, 0, 0.05).rotation.x = pi / 2;
      part(new T.BoxGeometry(0.019, 0.015, 0.085), teal, 0, 0, 0.13);
      instrument.rotateY(1.02);
      instrument.rotateX(0.12);
    } else if (tool === 'vitals_bp') {
      instrument.position.z = pose === 0 ? 0.025 : 0;
      part(new T.CylinderGeometry(0.083, 0.08, 0.14, 32), 0x233d55);
      part(new T.BoxGeometry(0.069, 0.047, 0.018), white, 0, 0, 0.073);
      part(new T.BoxGeometry(0.053, 0.03, 0.019), teal, 0, 0, 0.075);
    } else if (tool === 'stethoscope') {
      part(new T.CylinderGeometry(0.035, 0.035, 0.024, 32), 0xb9d0d5, 0, 0, 0.013).rotation.x = pi / 2;
      part(new T.SphereGeometry(0.02), teal, 0, 0, 0.029);
      part(
        new T.TubeGeometry(
          new T.CatmullRomCurve3([
            new V(0, 0, 0.03),
            new V(0, -0.1, 0.08),
            new V(0.1, -0.3, 0.19),
            new V(0.27, -0.45, 0.4),
          ]),
          24,
          0.007,
          8,
        ),
        0x18374a,
      );
    } else {
      part(new T.TorusGeometry(0.036, 0.004, 8, 32), teal);
      part(new T.TorusGeometry(0.028, 0.002, 8, 32), white);
    }
  }
  function focus(name: string) {
    currentFocus = name;
    if (name === 'Instrument cart') {
      goal.copy(station.center);
      goal.z += 0.08;
      yaw = 0;
      pitch = 1.23;
      distance = Math.min(2.36, Math.max(1.23, 1.46 / camera.aspect));
      return;
    }
    const flat = pose >= 2;
    const h: Record<string, number> = {
      Face: 0.61,
      Maya: 0.59,
      Chest: 0.355,
      Abdomen: 0.16,
      Back: 0.24,
      Legs: pose === 0 ? -0.31 : -0.61,
      Feet: pose === 0 ? -0.44 : -0.84,
    };
    const profile = name === 'Left side' || name === 'Right side';
    if (profile) h[name] = 0.32;
    const close = name in h;
    const local = new V(
      0,
      h[name] ?? (pose === 0 ? 0.13 : 0),
      (name === 'Feet' || name === 'Legs') && !pose ? 0.39 : 0,
    );
    goal.copy(local.applyQuaternion(rotation).add(destination));
    if (!close) goal.y -= 0.09;
    if (raised && name === 'Room') {
      if (flat) goal.x -= 0.23;
      else goal.y += 0.29;
    }
    yaw =
      name === 'Back' && !flat
        ? pi
        : name === 'Left side'
          ? pi / 2
          : name === 'Right side'
            ? -pi / 2
            : 0;
    if (flat && profile) yaw = (name === 'Left side') === (pose !== 3) ? pi : 0;
    if (pose >= 4 && !profile) yaw = (pose === 4) !== (name === 'Back') ? pi : 0;
    if (flat && !close && camera.aspect < 0.85 && name === 'Room') yaw = pi / 2;
    pitch = flat ? (profile || pose >= 4 ? 0.42 : close ? 1.22 : 0.83) : close ? 0.09 : 0.17;
    distance =
      (profile ? 1.42 : close ? (name === 'Face' ? 0.69 : 1.08) : 3.16) *
      Math.max(1, (flat && !close ? 1 : 0.68) / camera.aspect);
  }
  const hairCards: T.Mesh[] = [];
  scene.traverse((o) => {
    if (o instanceof T.Mesh && o.material.name === 'Fitted cards') hairCards.push(o);
  });
  let earView = false;
  function stopListening() {
    sound.stop();
    showListening();
  }
  function listen(sample: Listening, mode: 'patient' | 'normal') {
    sound.stop();
    if (sample.playing === mode) {
      showListening({ ...sample, playing: null });
      return;
    }
    const playing = sound.play(sample[mode], () => showListening({ ...sample, playing: null }));
    showListening(playing ? { ...sample, playing: mode } : undefined);
    return playing;
  }
  function clear() {
    earView = false;
    hairCards.forEach((m) => (m.visible = true));
    regions.hide();
    stopListening();
    station.equip('');
    kickAt = -5000;
    beam.intensity = 0;
    clipSide = '';
    removeTool();
    tool = '';
    canvas.style.cursor = 'grab';
  }
  function choose(id: string) {
    clear();
    if (arms.includes(id)) {
      raised = id === 'Raise arms';
      focus('Room');
      say(raised ? 'Arms raised · Choose Position to lower them.' : 'Arms lowered');
      return;
    }
    if (poses.includes(id)) {
      from.copy(pivot.position);
      startQ.copy(pivot.quaternion);
      changeAt = pose === poses.indexOf(id) ? -5000 : performance.now();
      pose = poses.indexOf(id);
      rotation.setFromEuler(
        new T.Euler([0, 0, -pi / 2, pi / 2, -pi, 0][pose], 0, pose >= 2 ? pi / 2 : 0),
      );
      destination.set(
        pose >= 2 ? -0.06 : 0,
        [1.01, 0.99, 1.04, 1.06, 1.1, 1.1][pose],
        pose === 0 ? -0.056 : pose === 1 ? 0.91 : -0.13,
      );
      focus('Room');
      say('Drag to orbit · Scroll or pinch to zoom');
      return;
    }
    if (id === 'Instrument cart') {
      focus(id);
      say('Select an instrument on the cart.');
      return;
    }
    if (!tools[id]) {
      focus(id);
      say('Drag to orbit · Pinch or scroll to zoom · Tap to focus');
      return;
    }
    if (id === 'case_exam' && data.delivery) {
      tool = id;
      const area = data.delivery.exam.area;
      const view: Record<string, string> = {
        legs: 'Legs',
        knees: 'Legs',
        feet: 'Feet',
        abdomen: 'Abdomen',
        arms: 'Chest',
        hands: 'Room',
        skin: 'Room',
      };
      focus(view[area] ?? 'Face');
      if (area === 'hands' && data.patient.body === 'older-adult') {
        goal.copy(point('RightHand'));
        distance = 0.82 * Math.max(1, 0.6 / camera.aspect);
      }
      say('Inspect ' + area + ' and record the finding.');
      return;
    }
    if (id === 'legs') {
      if (pose === 3) {
        say('Turn onto the back, sit or stand to see both shins.');
        return;
      }
      tool = id;
      canvas.style.cursor = 'crosshair';
      focus('Legs');
      say('Compare both lower legs. Tap either shin to examine it.');
      return;
    }
    if (id === 'hammer' && pose !== 0) {
      focus('Room');
      say('Ask the patient to sit with her knees bent first.');
      return;
    }
    if (id === 'vitals_bp' && (raised || pose >= 4)) {
      focus('Room');
      say('Lower the arms and choose Sit or Lie on back for the cuff.');
      return;
    }
    if (
      (id === 'back' && pose === 2) ||
      (id !== 'back' && !['stethoscope', 'hands', 'penlight', 'oxygen'].includes(id) && pose === 3)
    ) {
      focus('Room');
      say('Choose Position to turn the patient over or select Stand.');
      return;
    }
    tool = id;
    station.equip(['touch', 'back'].includes(id) ? 'hands' : id);
    canvas.style.cursor = 'crosshair';
    focus(
      (
        {
          penlight: 'Face',
          hammer: 'Legs',
          oxygen: 'Room',
          hands: 'Room',
          touch: 'Abdomen',
          back: 'Back',
          vitals_temp: 'Face',
          vitals_bp: 'Chest',
          stethoscope: 'Chest',
        } as Record<string, string>
      )[id],
    );
    say(
      (
        {
          penlight: 'Aim at a region and tap to illuminate it.',
          hammer: 'Tap just below a kneecap.',
          oxygen: 'Clip the sensor onto a finger.',
          hands: 'Press a region to check for tenderness.',
          touch: 'Press the lower abdomen',
          back: 'Check both sides of the lower back',
          vitals_temp: 'Place thermometer at her mouth',
          vitals_bp: 'Place cuff on either upper arm',
          stethoscope: 'Tap chest or upper back to listen',
        } as Record<string, string>
      )[id],
    );
  }
  choose('Sit');
  pivot.position.copy(destination);
  target.copy(goal);
  camera.position.set(0, 1.6, 3);
  const ray = new T.Raycaster();
  const paired = (part: string) =>
    ['Left', 'Right'].map((side) => ({
      label: side + ' ' + part,
      at: new V(side === 'Left' ? 1 : -1, 0, 0),
    }));
  const sites: Record<string, Site[]> = {
    hammer: paired('knee'),
    oxygen: paired('finger'),
    penlight: [
      { label: 'Face', at: new V(0, 0.62, 0.13) },
      { label: 'Hands', at: new V() },
    ],
    hands: [{ label: 'Abdomen', at: new V(0, 0.11, 0.13) }, ...paired('shin')],
    case_exam: [{ label: 'Inspect and record', at: new V() }],
    legs: [
      { label: 'Right shin', at: new V(-1, 0, 0) },
      { label: 'Left shin', at: new V(1, 0, 0) },
    ],
    touch: [
      { label: 'Lower abdomen', at: new V(0, 0.115, 0.12) },
      { label: 'Upper right abdomen', at: new V(-0.096, 0.219, 0.12) },
      { label: 'Upper left abdomen', at: new V(0.096, 0.219, 0.12) },
    ],
    back: [
      { label: 'Left flank', at: new V(0.095, 0.19, -0.13) },
      { label: 'Right flank', at: new V(-0.095, 0.19, -0.13) },
    ],
    vitals_temp: [{ label: 'Mouth', at: new V(0, 0.604, 0.127) }],
    vitals_bp: [
      { label: 'Left arm', at: new V(0.21, 0.34, 0.09) },
      { label: 'Right arm', at: new V(-0.21, 0.34, 0.09) },
    ],
    stethoscope: [
      { label: 'Bowel sounds', at: new V(0.06, 0.18, 0.14) },
      { label: 'Right lower back', at: new V(-0.1, 0.31, -0.135) },
      { label: 'Left lower back', at: new V(0.1, 0.31, -0.135) },
      { label: 'Heart', at: new V(0.062, 0.33, 0.16) },
      { label: 'Left lung', at: new V(0.1, 0.428, 0.135) },
      { label: 'Right lung', at: new V(-0.1, 0.428, 0.135) },
    ],
  };
  if (data.sensory_media.abdominal_exam?.palpation) {
    sites.hands = [...sites.touch, ...sites.back];
  }
  function checkLeg(right: boolean) {
    const side = right ? 'Right' : 'Left';
    if (!rosa) {
      say(side + ' shin · ' + examInfo(data.case_id, 'legs').description);
      return;
    }
    if (!right) {
      say('Left shin · No visible redness or swelling.');
      return;
    }
    hurt = performance.now();
    say(
      'Right shin · Warm, tender, mildly swollen red patch around a scrape (10 × 7 cm).',
      'That spot is really sore, right around the scrape.',
    );
    record('inspection_general');
  }
  function illuminate(at: T.Vector3) {
    beam.position.copy(camera.position);
    beam.target.position.copy(at);
    beam.intensity = 0.49;
    goal.copy(at);
    distance = 0.58 * Math.max(1, 0.56 / camera.aspect);
    say('Penlight · illuminated close-up');
  }
  function applyExtra(area: string, side: string, at: T.Vector3) {
    const left = side === 'Left';
    const local = pivot.worldToLocal(at.clone());
    if (tool === 'penlight') {
      illuminate(at);
      return;
    }
    if (tool === 'hammer') {
      if (area !== 'knees') {
        say('Tap just below a kneecap.');
        return;
      }
      kickAt = performance.now();
      kickSide = side;
      say(side + ' knee · Brief lower leg extension.');
      return;
    }
    if (tool === 'oxygen') {
      if (area !== 'hands') {
        say('Place the clip on a finger.');
        return;
      }
      clipSide = side;
      removeTool();
      for (const k of [-1, 1])
        part(new T.BoxGeometry(0.045, 0.019, 0.065), k === 1 ? teal : white, 0, k * 0.017, 0);
      part(new T.BoxGeometry(0.036, 0.004, 0.041), 0x132535, 0, 0.028, 0);
      const reading = 'SpO₂ ' + vitals.spo2 + ' · Pulse ' + vitals.hr;
      say(reading);
      record('oxygen', reading);
      return;
    }
    if (tool === 'hands') {
      if (data.patient.body === 'older-adult' && area === data.delivery?.exam.area && !left) {
        place(local, false);
        if (area === 'knees') hurt = performance.now();
        say(
          data.tool_mastery_gates.find((g) => g.tool_id === 'inspection_general')!.finding_summary,
          data.delivery.exam.reaction,
        );
        record('inspection_general');
        return;
      }
      if (data.case_id === 'pcp_005_uti' && (area === 'abdomen' || area === 'back')) {
        tool = area === 'back' ? 'back' : 'touch';
        local.z = area === 'back' ? -0.13 : 0.13;
        examine(local, area === 'back');
        tool = 'hands';
        return;
      }
      if (area === 'legs' && rosa) {
        checkLeg(!left);
        if (!left) say('Right shin · Warm and tender.', "Ouch, that's sore.");
        return;
      }
      if (area === 'neck' && data.case_id === 'pcp_002_strep') {
        say('Tender anterior neck nodes.', 'That hurts a little.');
        return;
      }
      if (area === 'head') {
        say('Select a different area or use the penlight.');
        return;
      }
      place(local, false);
      say('No focal tenderness here.', 'I can feel you pressing there.');
    }
  }
  function examine(p: T.Vector3, rear: boolean) {
    if (tool === 'stethoscope' && !rear && p.y > 0.04 && p.y < 0.26 && Math.abs(p.x) < 0.17) {
      place(p, false);
      stopListening();
      sound.play('synth:bowel');
      say('Abdomen · ' + abdomen.listen);
      return;
    }
    const { x, y } = p,
      a = Math.abs(x);
    const valid =
      tool === 'vitals_temp'
        ? y > 0.569 && y < 0.64 && a < 0.052 && !rear
        : tool === 'vitals_bp'
          ? a > 0.14 && y > 0.18 && y < 0.49
          : tool === 'stethoscope'
            ? y > 0.26 && y < 0.51 && a < 0.19
            : tool === 'back'
              ? rear && y > 0.07 && y < 0.32 && a > 0.025 && a < 0.19
              : !rear && y > 0.025 && y < 0.275 && a < 0.17;
    if (!valid) {
      if (tool === 'stethoscope') stopListening();
      say('Try another spot · ' + tools[tool]);
      return;
    }
    place(p, rear);
    if (tool === 'stethoscope') {
      const heart = !rear && x > 0 && y < 0.39;
      const focal = audio.lungs.file === 'synth:crackles_right_base';
      const atBase = rear && x < 0 && y < 0.39;
      const clear = focal && !atBase;
      const preset = heart ? audio.heart.file
        : lungPreset(clear ? 'synth:vesicular_normal' : audio.lungs.file, vitals.rr);
      const finding = heart ? audio.heart.patient_description
        : clear ? 'Clear breath sounds here.' : audio.lungs.patient_description;
      const normal = heart ? audio.heart.baseline_comparison : audio.lungs.baseline_comparison;
      if (!listen({ patient: preset, normal, finding, playing: null }, 'patient')) {
        say('Audio unavailable · ' + finding);
        return;
      }
      if (!clear || x > 0) heard.add(heart ? 'heart' : x > 0 ? 'left' : 'right');
      const site = heart ? 'Heart · ' + vitals.hr
        : (x > 0 ? 'Left' : 'Right') + (rear && y < 0.39 ? ' lower back' : ' lung');
      say(site + ' · ' + heard.size + '/3' +
        (focal && !heard.has('right') ? ' · Compare both posterior bases' : ''));
      if (heard.size === 3)
        record(
          tool,
          copiedGates
            ? audio.lungs.patient_description + ' ' + audio.heart.patient_description
            : undefined,
        );
      return;
    }
    if (tool === 'touch' || tool === 'back') {
      const side = x > 0 ? 'Left' : 'Right';
      const key =
        tool === 'back'
          ? x > 0
            ? 'leftFlank'
            : 'rightFlank'
          : y < 0.16
            ? a < 0.085
              ? 'lower'
              : 'lower' + side
            : a < 0.035
              ? 'upperMiddle'
              : 'upper' + side;
      const response = data.sensory_media.abdominal_exam?.palpation?.[key];
      if (response) {
        hurt = response.discomfort ? performance.now() : -5000;
        say(response.label + ' · ' + response.finding, response.reply);
        record('palpation:' + key);
      } else say('Abdomen · Soft', "No, that doesn't hurt.");
      return;
    }
    const summary = copiedGates
      ? tool === 'vitals_temp'
        ? vitals.temp
        : 'BP ' + vitals.bp + ' · HR ' + vitals.hr + ' · RR ' + vitals.rr + ' · SpO2 ' + vitals.spo2
      : undefined;
    say(summary ?? data.tool_mastery_gates.find((g) => g.tool_id === tool)!.finding_summary);
    record(tool, summary);
  }
  function tap(e: PointerEvent) {
    if (!tool) {
      const item = station.move(e);
      if (item) {
        pickUp(item);
        return;
      }
      if (currentFocus === 'Instrument cart') return;
    }
    if (['hammer', 'oxygen', 'penlight', 'hands'].includes(tool)) {
      const r = regions.pick(e);
      if (!r) {
        say('Tap the patient or choose a site below.');
        return;
      }
      regions.hide();
      const at = r.center.clone();
      if (tool === 'hands') {
        const b = canvas.getBoundingClientRect();
        ray.setFromCamera(
          new T.Vector2(
            ((e.clientX - b.left) * 2) / b.width - 1,
            1 - ((e.clientY - b.top) * 2) / b.height,
          ),
          camera,
        );
        const hit = ray.intersectObject(scene, true)[0];
        if (hit) at.copy(hit.point);
      }
      applyExtra(r.area, r.label.startsWith('Left') ? 'Left' : 'Right', at);
      return;
    }
    if (!tool) {
      const region = regions.pick(e);
      if (region) {
        openRegion(region);
        return;
      }
    }
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(((e.clientX - b.left) * 2) / b.width - 1, 1 - ((e.clientY - b.top) * 2) / b.height),
      camera,
    );
    scene.traverse((o) => {
      if (o instanceof T.SkinnedMesh) o.boundingSphere = null;
    });
    const hit = ray.intersectObject(scene, true)[0];
    if (!hit) {
      if (!tool && e.timeStamp - last < 300) {
        choose('Room');
        return;
      }
      const floor = ray.ray.intersectPlane(new T.Plane(new V(0, 1, 0), 0), new V());
      if (tool)
        say(
          tool === 'legs'
            ? 'Tap a shin or choose a side below.'
            : 'Tap the patient to place the instrument or choose a site below.',
        );
      if (floor && !tool && ray.ray.direction.y < 0) {
        floor.sub(target);
        yaw = Math.atan2(floor.x, floor.z);
        distance = T.MathUtils.clamp(Math.hypot(floor.x, floor.z), 1.1, 3.2);
        pitch = 0.22;
      }
      return;
    }
    const p = pivot.worldToLocal(hit.point.clone()),
      rear = ray.ray.direction.clone().applyQuaternion(pivot.quaternion.clone().invert()).z > 0;
    // Use the animated knee-to-ankle segments to distinguish shins from shoes.
    const leg = ['Right', 'Left']
      .map((side) => {
        const knee = point(side + 'Leg'),
          axis = point(side + 'Foot').sub(knee);
        const t = hit.point.clone().sub(knee).dot(axis) / axis.lengthSq();
        return { side, t, d: knee.addScaledVector(axis, t).distanceTo(hit.point) };
      })
      .sort((a, b) => a.d - b.d)[0];
    const shin = leg.d < 0.115 && leg.t >= -0.09 && leg.t < 0.91;
    if (tool === 'case_exam' && data.delivery) {
      const r = regions.pick(e, hit.point);
      regions.hide();
      if (
        !r ||
        r.area !== data.delivery.exam.area ||
        (data.patient.body === 'older-adult' && !r.label.startsWith('Right'))
      ) {
        say('Compare both sides, then select the affected area.');
        return;
      }
      say(
        data.tool_mastery_gates.find((g) => g.tool_id === 'inspection_general')!.finding_summary,
        data.delivery.exam.reaction,
      );
      record('inspection_general');
      return;
    }
    if (tool === 'legs') {
      if (!shin || rear) {
        say('Tap the front of the lower leg between knee and ankle.');
        return;
      }
      checkLeg(leg.side === 'Right');
      return;
    }
    if (!tool) {
      const region = regions.pick(e, hit.point);
      if (region) openRegion(region);
      return;
    }
    examine(p, rear);
  }
  const fingers = new Map<number, T.Vector2>();
  let last = 0;
  canvas.onpointerleave = () => regions.hide();
  canvas.onpointerdown = (e) => {
    regions.hide();
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, new T.Vector2(e.clientX, e.clientY));
    travel = fingers.size > 1 ? 99 : 0;
  };
  canvas.onpointermove = (e) => {
    const item = station.move(e);
    const v = fingers.get(e.pointerId);
    if (!v && !tool && (item || currentFocus === 'Instrument cart')) {
      regions.hide();
      canvas.style.cursor = item ? 'pointer' : 'grab';
      return;
    }
    if (!v) {
      if (!tool && e.pointerType !== 'touch') regions.pick(e);
      return;
    }
    const dx = e.clientX - v.x,
      dy = e.clientY - v.y;
    travel += Math.hypot(dx, dy);
    const other = [...fingers.values()].find((f) => f !== v);
    if (other) {
      const d = v.distanceTo(other);
      v.set(e.clientX, e.clientY);
      distance *= d / Math.max(1, v.distanceTo(other));
    } else {
      yaw -= dx * 0.008;
      pitch += dy * 0.007;
      v.set(e.clientX, e.clientY);
    }
  };
  canvas.onpointercancel = (e) => {
    fingers.delete(e.pointerId);
  };
  canvas.onpointerup = (e) => {
    fingers.delete(e.pointerId);
    if (travel < 7) {
      tap(e);
      last = e.timeStamp;
    }
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    distance *= Math.exp(e.deltaY * 0.001);
  };
  return {
    updateKnee,
    choose,
    listen,
    clear,
    palpate(r: Region) {
      clear();
      goal.copy(r.center);
      distance = 0.95;
      tool = 'hands';
      applyExtra(r.area, r.label.startsWith('Left') ? 'Left' : 'Right', r.center);
      tool = '';
    },
    facialDetail(area: string, left = false) {
      clear();
      currentFocus = 'Detail';
      const ear = area === 'outer ear';
      earView = ear;
      const height = ear ? 0.662 : area === 'eyes' ? 0.677 : area === 'nose' ? 0.645 : 0.613;
      const turn = pose === 3 ? -1.28 : 0;
      const side = left ? 1 : -1;
      const offset = new V(ear ? side * 0.082 : 0, 0, ear ? -0.032 : 0.09).applyAxisAngle(
        new V(0, 1, 0),
        turn,
      );
      goal.copy(pivot.localToWorld(new V(0, height, 0).add(offset)));
      const direction = new V(0, 0, 1)
        .applyAxisAngle(new V(0, 1, 0), turn + (ear ? side * 1.23 : 0))
        .applyQuaternion(pivot.quaternion);
      yaw = Math.atan2(direction.x, direction.z);
      pitch = Math.asin(T.MathUtils.clamp(direction.y, -0.16, 0.996));
      distance = ear ? 0.225 : 0.29 * Math.max(1, 0.61 / camera.aspect);
    },
    zoom(region: Region) {
      clear();
      currentFocus = 'Detail';
      goal.copy(region.center);
      distance = (region.area === 'head' ? 0.56 : 0.69) * Math.max(1, 0.62 / camera.aspect);
    },
    abdominal(action: 'listen' | 'percuss') {
      clear();

      focus('Abdomen');
      tool = action === 'listen' ? 'stethoscope' : 'touch';
      place(new V(0.056, 0.185, 0.14), false);
      tool = '';
      if (action === 'listen') sound.play('synth:bowel');
      say('Abdomen · ' + abdomen[action]);
    },
    hideHighlight: regions.hide,
    resize: () => {
      if (currentFocus !== 'Detail') focus(currentFocus);
    },
    sites: () => sites[tool] || [],
    apply: (s: Site) => {
      const side = s.at.x > 0 ? 'Left' : 'Right';
      if (tool === 'oxygen') return applyExtra('hands', side, point(side + 'Hand'));
      if (tool === 'hammer') return applyExtra('knees', side, point(side + 'Leg'));
      if (tool === 'penlight')
        return illuminate(s.label === 'Face' ? pivot.localToWorld(s.at.clone()) : point('RightHand'));
      if (tool === 'hands' && data.sensory_media.abdominal_exam?.palpation) {
        const rear = s.label.endsWith('flank');
        if ((rear && pose === 2) || (!rear && pose === 3)) {
          say('Ask Hannah to turn over before checking that area.');
          return;
        }
        focus(rear ? 'Back' : 'Abdomen');
        applyExtra(rear ? 'back' : 'abdomen', side, pivot.localToWorld(s.at.clone()));
        return;
      }
      if (tool === 'hands')
        return applyExtra(
          s.label === 'Abdomen' ? 'abdomen' : 'legs',
          side,
          pivot.localToWorld(s.at.clone()),
        );
      if (tool === 'case_exam' && data.delivery) {
        say(
          data.tool_mastery_gates.find((g) => g.tool_id === 'inspection_general')?.finding_summary ??
            data.delivery.exam.finding,
          data.delivery.exam.reaction,
        );
        record('inspection_general');
        return;
      }
      if (tool === 'legs') {
        checkLeg(s.at.x < 0);
        return;
      }
      const posterior = tool === 'stethoscope' && s.at.z < 0;
      if (posterior) focus('Back');
      const rear = tool === 'back' || posterior || (tool === 'stethoscope' && pose === 3);
      const p = s.at.clone();
      if (rear) p.z = -Math.abs(p.z);
      examine(p, rear);
    },
    step: (x: number, z: number) => {
      yaw += x * 0.16;
      distance -= z * 0.16;
    },
    tick(t: number) {
      const f = 1 - Math.exp(-Math.min(0.1, t - prevTime) * 10);
      prevTime = t;
      seat += ((pose === 0 ? 1 : 0) - seat) * f;
      for (const j of joints) j.node.quaternion.copy(j.rest).slerp(j.seat, seat);
      lift += ((raised ? 1 : 0) - lift) * f * 0.68;
      lateral += ((pose >= 4 ? 1 : 0) - lateral) * f;
      const kick = (performance.now() - kickAt) / 1000;
      if (kick < 0.78 && pose === 0) {
        const shin = bone(kickSide + 'Leg');
        const q = shin.parent!.getWorldQuaternion(new T.Quaternion());
        const axis = new V(1, 0, 0).applyQuaternion(q.invert());
        shin.quaternion.premultiply(
          new T.Quaternion().setFromAxisAngle(axis, -0.55 * Math.sin(kick * 7) * Math.exp(-kick * 3)),
        );
      }
      for (const j of legBones) j.node.quaternion.slerp(j.side, lateral);
      for (const a of armBones) {
        const underneath = (pose === 4 && a.k === 1) || (pose === 5 && a.k === -1);
        a.node.quaternion.slerp(a.side, lateral).slerp(underneath ? a.overhead : a.raised, lift);
      }
      const u = T.MathUtils.smoothstep(performance.now() - changeAt, 0, 850);
      pivot.position.lerpVectors(from, destination, u);
      pivot.position.y += 0.16 * Math.sin(pi * u);
      pivot.quaternion.slerpQuaternions(startQ, rotation, u);
      neck.quaternion.slerp(pose === 3 ? turned : neckRest, f);
      const elapsed = (performance.now() - started) / 1000;
      instrument.scale.setScalar(
        tool === 'vitals_bp' ? 1 + 0.055 * Math.sin(Math.min(pi, elapsed * 3)) : 1,
      );
      const sincePress = performance.now() - hurt;
      const pain = Math.min(1, sincePress / 150) * Math.max(0, 1 - sincePress / 1650);
      animate(t, pain);
      spine.quaternion.copy(base);
      spine.rotateX(0.013 * Math.sin(1.49 * t) + pain * 0.085);
      target.lerp(goal, f);
      pitch = T.MathUtils.clamp(pitch, -0.24, 1.49);
      distance = T.MathUtils.clamp(distance, currentFocus === 'Detail' ? 0.22 : 0.36, 3.65);
      az += Math.atan2(Math.sin(yaw - az), Math.cos(yaw - az)) * f;
      const pos = new V().setFromSphericalCoords(distance, pi / 2 - pitch, az).add(target);
      pos.y = T.MathUtils.clamp(pos.y, 0.22, 3.24);
      if (Math.abs(pos.x) < 1.18 && Math.abs(pos.z + 0.13) < 0.57) pos.y = Math.max(pos.y, 1.03);
      pos.z = T.MathUtils.clamp(pos.z, -3.65, 4.15);
      pos.x = T.MathUtils.clamp(pos.x, -4.12, 4.12);
      camera.position.lerp(pos, f);
      camera.lookAt(target);
      if (earView) hairCards.forEach((m) => (m.visible = camera.position.distanceTo(goal) > 0.34));
      // Move the held hammer to the tendon and back without creating a second mesh.
      const strike = tool === 'hammer' && kick < 0.36;
      station.tick(strike ? point(kickSide + 'Leg').add(new V(0, -0.045, 0.086)) : undefined, kick);
      if (tool === 'penlight') beam.position.copy(camera.position);
      if (clipSide) {
        const hand = point(clipSide + 'Hand');
        instrument.position.copy(
          pivot.worldToLocal(hand.clone().lerp(point(clipSide + 'ForeArm'), -0.39)),
        );
      }
      regions.update();
    },
  };
}
