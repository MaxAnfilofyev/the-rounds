import * as T from 'three/webgpu';

export type Region = { label: string; area: string; center: T.Vector3; x: number; y: number };

// Only the selected proxy is rendered. Raycasting these shapes avoids skinning the
// full character on every mouse move.
export function anatomy(
  pivot: T.Group,
  point: (id: string) => T.Vector3,
  camera: T.Camera,
  canvas: HTMLCanvasElement,
) {
  const root = new T.Group();
  pivot.parent!.add(root);
  const geometry = new T.SphereGeometry(1, 20, 14);
  const material = new T.MeshBasicMaterial({
    color: 0x66f6d2,
    transparent: true,
    opacity: 0.27,
    depthWrite: false,
  });
  const up = new T.Vector3(0, 1, 0);
  const volumes: { mesh: T.Mesh; label: string; area: string; update: () => void }[] = [];
  const ray = new T.Raycaster();
  function add(label: string, area: string, r: number, update: (mesh: T.Mesh) => void) {
    const mesh = new T.Mesh(geometry, material);
    mesh.visible = false;
    mesh.scale.setScalar(r);
    root.add(mesh);
    volumes.push({ mesh, label, area, update: () => update(mesh) });
  }
  function segment(label: string, area: string, a: string, b: string, r: number, start = 0, end = 1) {
    add(label, area, r, (mesh) => {
      const from = point(a),
        axis = point(b).sub(from);
      mesh.position.copy(from).addScaledVector(axis, (start + end) / 2);
      mesh.scale.y = (axis.length() * (end - start)) / 2 + r * 0.42;
      mesh.quaternion.setFromUnitVectors(up, axis.normalize());
    });
  }
  for (const [label, area, y, w, h, d] of [
    ['Hips', 'hips', 0, 0.19, 0.105, 0.15],
    ['Abdomen', 'abdomen', 0.175, 0.172, 0.14, 0.151],
    ['Chest', 'chest', 0.388, 0.203, 0.145, 0.165],
  ] as const)
    add(label, area, w, (m) => {
      m.position.set(0, y, 0).applyMatrix4(pivot.matrixWorld);
      m.quaternion.copy(pivot.quaternion);
      m.scale.set(w, h, d);
    });
  segment('Neck', 'neck', 'Neck', 'Head', 0.075);
  segment('Head', 'head', 'Neck', 'Head', 0.129, 1, 2.4);
  for (const side of ['Left', 'Right']) {
    const part = (name: string, area: string, a: string, b: string, r: number, start = 0, end = 1) =>
      segment(side + ' ' + name, area, side + a, side + b, r, start, end);
    part('shoulder', 'arms', 'Shoulder', 'Arm', 0.084, 0.45);
    part('upper arm', 'arms', 'Arm', 'ForeArm', 0.071, 0.1, 0.86);
    part('elbow', 'arms', 'Arm', 'ForeArm', 0.061, 0.9, 1.1);
    part('forearm', 'arms', 'ForeArm', 'Hand', 0.057, 0.1, 0.87);
    part('wrist', 'arms', 'ForeArm', 'Hand', 0.046, 0.9, 1.05);
    part('hand', 'hands', 'ForeArm', 'Hand', 0.064, 1.05, 1.62);
    part('thigh', 'thigh', 'UpLeg', 'Leg', 0.105, 0.1, 0.88);
    part('knee', 'knees', 'UpLeg', 'Leg', 0.088, 0.9, 1.1);
    part('lower leg', 'legs', 'Leg', 'Foot', 0.079, 0.12, 0.88);
    part('ankle', 'ankle', 'Leg', 'Foot', 0.055, 0.91, 1);
    part('foot', 'feet', 'Foot', 'ToeBase', 0.078, 0, 1.38);
  }
  let active: (typeof volumes)[number] | undefined;
  function hide() {
    if (active) active.mesh.visible = false;
    active = undefined;
    delete canvas.dataset.region;
    if (canvas.style.cursor === 'pointer') canvas.style.cursor = 'grab';
  }
  function pick(e: PointerEvent, surface?: T.Vector3): Region | undefined {
    hide();
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2((2 * (e.clientX - b.left)) / b.width - 1, 1 - (2 * (e.clientY - b.top)) / b.height),
      camera,
    );
    let best = Infinity;
    for (const v of volumes) {
      v.update();
      v.mesh.updateMatrixWorld();
      const hit = ray.intersectObject(v.mesh, false)[0];
      const score = hit?.distance ?? (surface ? 10 + surface.distanceTo(v.mesh.position) : Infinity);
      if (score < best) {
        best = score;
        active = v;
      }
    }
    if (!active) return;
    active.mesh.visible = true;
    canvas.dataset.region = active.label;
    canvas.style.cursor = 'pointer';
    const rear = ray.ray.direction.clone().applyQuaternion(pivot.quaternion.clone().invert()).z > 0;
    const back = rear && ['chest', 'abdomen'].includes(active.area);
    const label = back ? (active.area === 'chest' ? 'Upper back' : 'Lower back') : active.label;
    canvas.dataset.region = label;
    return {
      label,
      area: back ? 'back' : active.area,
      center: active.mesh.position.clone(),
      x: e.clientX,
      y: e.clientY,
    };
  }
  return { pick, hide, update: () => active?.update() };
}
