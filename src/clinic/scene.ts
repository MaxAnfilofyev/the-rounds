import * as T from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type Action =
  | 'urine_dipstick'
  | 'inspection_general'
  | 'maya'
  | 'raj'
  | 'chen'
  | 'throat'
  | 'neck'
  | 'feet'
  | 'hands'
  | 'vitals_temp'
  | 'vitals_bp'
  | 'stethoscope'
  | 'rapid_strep';
export function dispose(root: T.Object3D) {
  const used = new Set<T.Texture | T.Material | T.BufferGeometry>();
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    used.add(o.geometry);
    for (const mat of [o.material].flat()) {
      used.add(mat);
      for (const value of Object.values(mat)) if (value instanceof T.Texture) used.add(value);
    }
  });
  used.forEach((x) => x.dispose());
}

export function furnish(scene: T.Scene, refresh: () => void, alive: () => boolean, adult = false) {
  const sphere = new T.SphereGeometry(1, 20, 14);
  const cube = new T.BoxGeometry();
  const round = new RoundedBoxGeometry(1, 1, 1, 2, 0.1);
  const mats = new Map<string, T.MeshStandardMaterial>();
  const targets = new Map<Action, T.Vector3>();
  function group(parent: T.Object3D, x: number, y: number, z: number, action?: Action) {
    const g = new T.Group();
    g.position.set(x, y, z);
    if (action) g.userData.action = action;
    parent.add(g);
    return g;
  }
  function shape(
    p: T.Object3D,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    geo: T.BufferGeometry = round,
  ) {
    if (!mats.has(c)) mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.76 }));
    const obj = new T.Mesh(geo, mats.get(c));
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    p.add(obj);
    return obj;
  }
  function ball(
    p: T.Object3D,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    return shape(p, c, x, y, z, w, h, d, sphere);
  }
  function rod(p: T.Object3D, c: string, a: number[], b: number[], r: number) {
    const u = new T.Vector3(...a),
      v = new T.Vector3(...b),
      mid = u.clone().lerp(v, 0.5);
    const obj = shape(
      p,
      c,
      mid.x,
      mid.y,
      mid.z,
      1,
      1,
      1,
      new T.CapsuleGeometry(r, u.distanceTo(v), 4, 10),
    );
    obj.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.sub(u).normalize());
  }
  const teal = '#237b76',
    oak = '#bb8051',
    cream = '#fff4de',
    ink = '#253844',
    metal = '#acbfc4';
  scene.background = new T.Color('#f3eedf');
  scene.add(new T.HemisphereLight(0xfff8ef, 0xffdfc4, 1.65));
  const sun = new T.DirectionalLight(0xfff1d9, 2.1);
  sun.position.set(-4, 6, 4);
  scene.add(sun);
  const room = group(scene, 0, 0, 0);
  if (adult) {
    for (const side of [-1, 1]) {
      shape(room, '#c6dcd4', side * 4.5, 1.7, 0, 0.1, 6, 10, cube);
      shape(room, cream, side * 4.43, 0.12, 0, 0.04, 0.24, 10, cube);
      shape(room, '#c6dcd4', 0, 1.7, side * 4.55, 10, 6, 0.1, cube);
      shape(room, cream, 0, 0.12, side * 4.47, 10, 0.24, 0.04, cube);
      shape(room, oak, side * 2.7, 1.16, 4.43, 1.1, 2.32, 0.08);
      ball(room, metal, side * 2.32, 1.02, 4.34, 0.05, 0.05, 0.05);
    }
    shape(room, cream, 0, 3.4, 0, 10, 0.1, 10, cube);
  }
  const rear = adult ? group(room, 0, 0, -3) : room;
  shape(rear, '#b6d1c8', 0, 1.7, -1.42, 14, 10, 0.12, cube);
  shape(rear, '#759d91', 0, 0.43, -1.34, 10, 0.86, 0.06, cube);
  shape(rear, cream, 0, 0.88, -1.29, 10, 0.045, 0.065);
  for (let i = -16; i <= 16; i++)
    shape(room, i % 2 ? '#dcb288' : '#d4a87d', i * 0.29, -0.04, adult ? 0 : 4, 0.288, 0.08, 12, cube);
  for (let i = 0; i < 3; i++) {
    shape(rear, cream, -2.95 + i * 0.53, 1.91, -1.31, 0.54, 1.86, 0.09);
    shape(rear, '#ceefff', -2.95 + i * 0.53, 1.91, -1.24, 0.49, 1.78, 0.06, cube);
  }
  shape(rear, cream, -2.42, 0.98, -1.16, 1.77, 0.08, 0.3);
  for (let i = 0; i < 4; i++) {
    const x = 1.83 + i * 0.58;
    shape(rear, oak, x, 0.45, -1, 0.575, 0.9, 0.6);
    shape(rear, '#dcaa79', x, 2.12, -1.14, 0.575, 0.81, 0.4);
    shape(rear, ink, x - 0.2, 1.86, -0.92, 0.025, 0.14, 0.03);
  }
  shape(rear, cream, 2.7, 0.94, -0.99, 2.4, 0.08, 0.69);
  // Soft contact shadows stay static on both graphics backends.
  const shade = document.createElement('canvas');
  shade.width = shade.height = 128;
  const ctx = shade.getContext('2d')!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, '#34201ccb');
  gradient.addColorStop(1, '#34201c00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const material = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(shade),
    transparent: true,
    depthWrite: false,
  });
  for (const [x, y, z, w, d] of [
    [0, 0.002, 0, 3, 1.8],
    [1.25, 0.002, 0.3, 1.6, 1.5],
    [-1.8, 0.002, -0.6, 1.6, 1.4],
    [-1, 0.002, 1, 1, 1],
    [0, 0.906, 0.06, 1, 0.55],
    [1.24, 0.561, 0.2, 0.72, 0.46],
  ]) {
    if (adult && x !== 0) continue;
    const shadow = new T.Mesh(new T.PlaneGeometry(w, d), material);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(x, y, z);
    room.add(shadow);
  }
  function plant(x: number, y: number, z: number) {
    shape(rear, '#c26843', x, y + 0.1, z, 0.22, 0.2, 0.22);
    for (let i = -2; i <= 2; i++)
      ball(
        rear,
        i % 2 ? '#34684b' : '#699846',
        x + i * 0.066,
        y + 0.33 - Math.abs(i) * 0.026,
        z,
        0.055,
        0.16,
        0.065,
      ).rotation.z = -i * 0.55;
  }
  plant(-2.8, 1.02, -1.14);
  plant(1.96, 0.98, -0.98);
  // Framed sun and mountains over the table.
  shape(rear, oak, 0.55, 2.02, -1.29, 0.81, 0.85, 0.06);
  shape(rear, cream, 0.55, 2.02, -1.25, 0.75, 0.78, 0.03, cube);
  ball(rear, '#ed994d', 0.64, 2.1, -1.22, 0.17, 0.17, 0.01);
  for (let i = 0; i < 3; i++)
    ball(
      rear,
      ['#85a18a', '#3b7668', '#2b5454'][i],
      0.38 + i * 0.17,
      1.83,
      -1.2 + i * 0.02,
      0.18,
      0.12 + i * 0.025,
      0.012,
    );
  function model(name: string, x: number, z: number, act?: Action) {
    const anchor = group(rear, x, 0, z, act);
    new GLTFLoader().load(
      import.meta.env.BASE_URL + 'clinic/' + name + '.glb',
      (g) => {
        if (!alive()) return dispose(g.scene);
        anchor.add(g.scene);
        refresh();
      },
      undefined,
      () => console.warn('Optional room prop unavailable', name),
    );
  }
  model('exam-light', -1.03, -0.42, 'throat');
  model('bedside-cabinet', -1.88, -0.65);

  shape(room, cream, 0, 0.4, -0.13, 1.55, 0.8, 0.68);
  shape(room, teal, 0, 0.83, -0.13, adult ? 2.2 : 1.9, 0.15, adult ? 0.92 : 0.84);
  for (let i = 0; i < 3; i++) {
    shape(room, '#ebdcc0', -0.33, 0.16 + i * 0.23, 0.216, 0.68, 0.21, 0.04);
    shape(room, metal, -0.33, 0.18 + i * 0.23, 0.25, 0.21, 0.025, 0.04);
  }
  if (!adult) {
    shape(room, teal, 1.24, 0.5, 0.1, 0.72, 0.12, 0.63);
    shape(room, teal, 1.24, 0.83, -0.17, 0.72, 0.73, 0.12);
    for (const x of [0.98, 1.5])
      for (const z of [-0.12, 0.33]) rod(room, oak, [x, 0, z], [x, 0.48, z], 0.032);
  }
  function person(child: boolean) {
    const skin = child ? '#b97450' : '#9b5739',
      hair = '#301e21',
      shirt = child ? '#a59b91' : '#42678a';
    const g = group(
      room,
      child ? 0 : 1.24,
      child ? 0.92 : 0.58,
      child ? 0.04 : 0.18,
      child ? 'maya' : 'raj',
    );
    if (child) g.scale.setScalar(0.82);
    g.rotation.y = child ? 0.08 : -0.32;
    const pants = child ? '#537392' : '#786352';
    shape(g, shirt, 0, 0.33, 0, 0.49, 0.6, 0.32);
    ball(g, shirt, 0, 0.56, 0, 0.272, 0.12, 0.162);
    const neck = group(g, 0, 0.68, 0, child ? 'neck' : undefined);
    ball(neck, skin, 0, 0, 0, 0.104, 0.14, 0.1);
    const head = group(g, 0, 0.91, 0);
    head.rotation.z = child ? -0.085 : 0;
    ball(head, hair, 0, 0.05, -0.04, 0.238, 0.263, 0.212);
    ball(head, skin, 0, 0, 0.022, 0.214, 0.245, 0.206);
    for (const side of [-1, 1]) {
      const x = side * 0.087;
      ball(head, skin, 0.211 * side, -0.02, 0, 0.04, 0.061, 0.034);
      if (child)
        for (let i = 0; i < 6; i++)
          ball(
            head,
            hair,
            side * (0.197 + Math.sin(i * 2) * 0.019),
            0.07 - i * 0.084,
            -0.046,
            0.074,
            0.118,
            0.116,
          );
      ball(head, hair, side * 0.103, 0.19, 0.102, 0.148, 0.071, 0.1).rotation.z = -side * 0.49;
      ball(head, '#fff9ec', x, 0, 0.208, 0.048, 0.037, 0.017);
      ball(head, '#442925', x, -0.002, 0.225, 0.027, 0.032, 0.012);
      ball(head, '#170f13', x, -0.002, 0.236, 0.016, 0.02, 0.006);
      ball(head, '#ffffff', x - 0.008, 0.008, 0.242, 0.006, 0.007, 0.003);
      rod(
        head,
        hair,
        [x - 0.038, 0.067 + side * 0.01, 0.212],
        [x + 0.038, 0.067 - side * 0.01, 0.212],
        0.009,
      );
      if (!child) {
        shape(head, ink, x, 0, 0.244, 1, 1, 1, new T.TorusGeometry(0.073, 0.006, 6, 28)).scale.y = 0.82;
        rod(head, ink, [-0.015, 0, 0.244], [0.015, 0, 0.244], 0.006);
      }
      rod(g, pants, [side * 0.135, 0.035, 0], [side * 0.157, 0.02, 0.423], 0.109);
      rod(g, pants, [side * 0.157, 0.02, 0.423], [side * 0.157, -0.433, 0.45], 0.085);
      const foot = group(g, side * 0.157, -0.47, 0.49, child ? 'feet' : undefined);
      shape(foot, cream, 0, 0, 0, 0.184, 0.132, 0.265);
      shape(foot, '#dedbcf', 0, -0.063, 0, 0.19, 0.038, 0.28);
      const elbow = [side * 0.31, 0.245, 0.08],
        hand = child && side === -1 ? [-0.035, 0.644, 0.17] : [side * 0.15, 0.17, 0.35];
      rod(g, shirt, [side * 0.22, 0.53, 0], elbow, 0.082);
      rod(
        g,
        shirt,
        elbow,
        hand.map((n, i) => n * 0.77 + elbow[i] * 0.23),
        0.065,
      );
      ball(
        group(g, ...(hand as [number, number, number]), child ? 'hands' : undefined),
        skin,
        0,
        0,
        0,
        0.071,
        0.073,
        0.061,
      );
    }
    ball(head, skin, 0, -0.043, 0.23, 0.028, 0.034, 0.023);
    if (!child) ball(head, hair, 0, -0.165, 0.126, 0.15, 0.085, 0.079);
    ball(
      group(head, 0, -0.108, 0.213, child ? 'throat' : undefined),
      '#723932',
      0,
      0,
      0,
      0.054,
      0.012,
      0.009,
    );
  }
  if (!adult) {
    person(true);
    person(false);
  }
  if (adult) return targets;
  const tray = group(room, -0.87, 0.87, 1.04);
  shape(tray, metal, 0, 0, 0, 0.75, 0.043, 0.44);
  rod(tray, metal, [0, -0.87, 0], [0, 0, 0], 0.035);
  const pen = group(tray, 0.21, 0.046, 0.07, 'throat');
  rod(pen, '#f8c54d', [-0.11, 0, 0], [0.09, 0, 0], 0.019);
  rod(pen, ink, [0.09, 0, 0], [0.12, 0, 0], 0.021);
  const temp = group(tray, 0.15, 0.05, -0.07, 'vitals_temp');
  shape(temp, cream, 0, 0, 0, 0.25, 0.046, 0.063);
  shape(temp, teal, 0, 0.024, 0, 0.1, 0.005, 0.04);
  const scope = group(tray, -0.19, 0.05, 0, 'stethoscope');
  const loop = shape(scope, ink, 0, 0, 0, 1, 1, 1, new T.TorusGeometry(0.125, 0.012, 6, 34));
  loop.rotation.x = Math.PI / 2;
  ball(scope, '#477b80', 0.12, 0.008, 0.05, 0.046, 0.015, 0.046);
  const cuff = group(room, 0.68, 0.98, 0.03, 'vitals_bp');
  shape(cuff, ink, 0, 0, 0, 0.29, 0.15, 0.19);
  shape(cuff, cream, 0, 0.02, 0.097, 0.16, 0.07, 0.01);
  for (const [id, x, y, z] of [
    ['maya', 0, 1.66, 0.2],
    ['raj', 1.2, 1.5, 0.32],
    ['throat', -0.65, 0.94, 1.12],
    ['vitals_temp', -0.72, 0.94, 0.97],
    ['vitals_bp', 0.68, 1, 0.14],
    ['stethoscope', -1.06, 0.94, 1.04],
  ] as const)
    targets.set(id, new T.Vector3(x, y, z));
  return targets;
}
