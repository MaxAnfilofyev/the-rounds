import * as T from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const kit: Record<string, string> = {
  stethoscope: 'Stethoscope',
  vitals_temp: 'Thermometer',
  vitals_bp: 'BP cuff',
  penlight: 'Penlight',
  hammer: 'Reflex hammer',
  oxygen: 'Pulse oximeter',
  hands: 'Hands',
};
const V = T.Vector3,
  pi = Math.PI;
const ink = 0x18324b,
  teal = 0x08796f,
  white = 0xf4f6f2,
  steel = 0xbac8cd,
  rubber = 0x25313e;
function part(
  parent: T.Object3D,
  geo: T.BufferGeometry,
  color: number,
  x: number,
  y: number,
  z: number,
) {
  const obj = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ color, roughness: 0.48, metalness: color === steel ? 0.66 : 0.04 }),
  );
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
function box(
  p: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  return part(p, new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.19), c, x, y, z);
}
function disc(p: T.Object3D, c: number, x: number, y: number, z: number, r: number, h: number) {
  return part(p, new T.CylinderGeometry(r, r, h, 24), c, x, y, z);
}
function tube(p: T.Object3D, c: number, r: number, ...points: number[][]) {
  part(
    p,
    new T.TubeGeometry(new T.CatmullRomCurve3(points.map(([x, z]) => new V(x, 0, z))), 24, r, 8, false),
    c,
    0,
    0,
    0,
  );
}
function glove() {
  const g = new T.Group();
  const pad = (x: number, z: number, w: number, d: number) => {
    const m = part(g, new T.SphereGeometry(1, 14, 10), 0x5db0c8, x, 0, z);
    m.scale.set(w, 0.022, d);
    return m;
  };
  pad(0, 0, 0.061, 0.071);
  pad(0.004, 0.105, 0.048, 0.108);
  pad(-0.052, -0.009, 0.022, 0.058).rotation.y = 0.56;
  for (let i = 0; i < 4; i++) pad((i - 1.5) * 0.026, -0.069, 0.015, [0.062, 0.068, 0.059, 0.045][i]);
  return g;
}
function model(id: string) {
  const g = new T.Group();
  if (id === 'stethoscope') {
    tube(g, teal, 0.008, [-0.051, 0], [-0.098, 0.039], [-0.082, 0.073], [0.045, 0.064], [0.081, -0.025]);
    for (const s of [-1, 1]) {
      tube(
        g,
        steel,
        0.005,
        [-0.051, 0],
        [-0.051 + s * 0.048, -0.033],
        [-0.051 + s * 0.04, -0.082],
        [-0.051 + s * 0.027, -0.081],
      );
      box(g, ink, -0.051 + s * 0.026, 0, -0.081, 0.024, 0.014, 0.015);
    }
    disc(g, steel, 0.082, 0, -0.027, 0.037, 0.023);
    disc(g, ink, 0.082, 0.013, -0.027, 0.031, 0.006);
    disc(g, steel, 0.082, 0.017, -0.027, 0.024, 0.004);
  } else if (id === 'vitals_temp') {
    box(g, white, 0.033, 0, 0, 0.173, 0.031, 0.048);
    box(g, teal, 0.105, 0, 0, 0.04, 0.032, 0.048);
    box(g, 0x709792, 0.025, 0.017, 0, 0.067, 0.005, 0.03);
    disc(g, teal, 0.078, 0.018, 0, 0.009, 0.006);
    box(g, steel, -0.085, 0, 0, 0.091, 0.012, 0.014);
  } else if (id === 'vitals_bp') {
    box(g, ink, -0.043, 0, -0.008, 0.15, 0.061, 0.14);
    box(g, 0x365976, -0.04, 0.032, -0.008, 0.071, 0.008, 0.14);
    box(g, white, -0.04, 0.037, 0, 0.052, 0.004, 0.036);
    tube(g, rubber, 0.006, [-0.015, 0.041], [0.051, 0.074], [0.115, 0.053], [0.085, -0.01]);
    disc(g, steel, 0.085, 0.01, -0.03, 0.043, 0.038);
    disc(g, white, 0.085, 0.031, -0.03, 0.037, 0.005);
    box(g, ink, 0.079, 0.036, -0.041, 0.004, 0.003, 0.031).rotation.y = 0.6;
  } else if (id === 'penlight') {
    for (const [x, r, h, c] of [
      [0, 0.018, 0.22, 0xf5ae30],
      [-0.11, 0.021, 0.03, ink],
      [-0.127, 0.018, 0.005, white],
      [0.11, 0.019, 0.015, steel],
    ])
      disc(g, c, x, 0, 0, r, h).rotation.z = pi / 2;
    box(g, steel, 0.067, 0.018, 0, 0.078, 0.005, 0.01);
  } else if (id === 'hammer') {
    box(g, steel, 0.017, 0, 0, 0.215, 0.016, 0.021);
    box(g, ink, 0.087, 0, 0, 0.086, 0.024, 0.028);
    part(g, new T.CylinderGeometry(0.016, 0.041, 0.134, 18), 0xc95542, -0.09, 0, 0).rotation.x = pi / 2;
  } else if (id === 'oxygen') {
    for (const s of [-1, 1]) box(g, s === 1 ? teal : white, 0, s * 0.02, 0, 0.138, 0.03, 0.082);
    box(g, rubber, 0, 0.036, 0, 0.085, 0.006, 0.059);
    for (const z of [-0.014, 0.013])
      box(g, z < 0 ? 0x58efa1 : 0x74ceff, 0, 0.04, z, 0.054, 0.002, 0.007);
  }
  return g;
}

export function cart(world: T.Object3D, camera: T.PerspectiveCamera, canvas: HTMLCanvasElement) {
  const stand = new T.Group();
  world.add(stand);
  stand.position.set(-1.72, 0.97, 1.02);
  box(stand, steel, 0, -0.035, 0, 1.09, 0.06, 0.72);
  box(stand, teal, 0, -0.33, 0, 1, 0.49, 0.61);
  for (let i = 0; i < 3; i++) {
    box(stand, white, 0, -0.16 - i * 0.15, 0.311, 0.95, 0.136, 0.028);
    box(stand, steel, 0, -0.16 - i * 0.15, 0.337, 0.32, 0.024, 0.028);
  }
  for (const x of [-0.45, 0.45])
    for (const z of [-0.25, 0.25]) {
      disc(stand, steel, x, -0.71, z, 0.022, 0.33);
      disc(stand, rubber, x, -0.895, z, 0.073, 0.045).rotation.z = pi / 2;
    }
  const tiles: ReturnType<typeof box>[] = [];
  const held = new T.Group();
  world.add(camera);
  camera.add(held);
  const hand = glove();
  held.add(hand);
  hand.position.set(0.096, -0.023, 0.035);
  hand.rotation.y = -0.34;
  const items = new Map<string, T.Group>();
  Object.entries(kit)
    .filter(([id]) => id !== 'hands')
    .forEach(([id, name], i) => {
      const x = ((i % 3) - 1) * 0.348,
        z = i < 3 ? -0.165 : 0.165;
      const tile = box(stand, 0xe1efeb, x, 0, z, 0.333, 0.022, 0.315);
      tile.userData.id = id;
      tiles.push(tile);
      const prop = model(id);
      prop.position.set(x, 0.05, z - 0.03);
      stand.add(prop);
      const item = prop.clone();
      held.add(item);
      item.position.set(0, 0, 0);
      items.set(id, item);
      const label = document.createElement('canvas');
      label.width = 512;
      label.height = 80;
      const ctx = label.getContext('2d')!;
      ctx.fillStyle = '#173d3a';
      ctx.fillRect(0, 0, 512, 80);
      ctx.fillStyle = 'white';
      ctx.textAlign = 'center';
      ctx.font = '600 45px system-ui';
      ctx.fillText(name, 256, 55);
      const map = new T.CanvasTexture(label);
      map.colorSpace = T.SRGBColorSpace;
      const text = new T.Mesh(new T.PlaneGeometry(0.299, 0.047), new T.MeshBasicMaterial({ map }));
      text.position.set(x, 0.013, z + 0.117);
      text.rotation.x = -pi / 2;
      stand.add(text);
    });
  const pointer = new T.Vector2(0.55, -0.28),
    ray = new T.Raycaster();
  held.visible = false;
  held.rotation.set(0.96, -0.32, -0.38);
  function move(e: PointerEvent) {
    const b = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - b.left) * 2) / b.width - 1, 1 - ((e.clientY - b.top) * 2) / b.height);
    ray.setFromCamera(pointer, camera);
    const tile = ray.intersectObjects(tiles, false)[0]?.object;
    for (const t of tiles) t.material.color.setHex(tile === t ? 0x83d6be : 0xe1efeb);
    if (tile) canvas.dataset.pickup = tile.userData.id;
    else delete canvas.dataset.pickup;
    return tile?.userData.id as string | undefined;
  }
  function equip(id: string) {
    pointer.set(0.48, -0.24);
    held.visible = id in kit;
    for (const [key, item] of items) item.visible = key === id;
    hand.position.x = id === 'hands' ? 0 : 0.096;
    if (id) canvas.dataset.equipped = id;
    else delete canvas.dataset.equipped;
    delete canvas.dataset.pickup;
    for (const tile of tiles) tile.material.color.setHex(0xe1efeb);
  }
  return {
    center: stand.position,
    move,
    equip,
    held,
    tick(strikeTarget?: T.Vector3, elapsed = 0) {
      if (!held.visible) return;
      const h = 0.105,
        w = h * camera.aspect;
      const scale = Math.min(0.28, w * 3.3);
      held.rotation.set(0.96, -0.32, -0.38);
      held.scale.setScalar(scale);
      held.position.set(pointer.x * w + 0.088 * scale, pointer.y * h - 0.048 * scale, -0.242);
      if (strikeTarget) {
        camera.updateMatrixWorld();
        const aim = strikeTarget.project(camera);
        const weight = 1 - T.MathUtils.smoothstep(elapsed, 0.12, 0.36);
        held.rotation.z += 0.42 * Math.sin(Math.PI * elapsed / 0.36);
        const head = new V(-0.09, 0, 0).applyQuaternion(held.quaternion).multiplyScalar(scale);
        const depth = 0.242 - head.z;
        const contact = new V(aim.x * w, aim.y * h, -0.242).multiplyScalar(depth / 0.242).sub(head);
        held.position.lerp(contact, weight);
      }
    },
  };
}
