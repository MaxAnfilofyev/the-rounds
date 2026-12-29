import * as T from 'three/webgpu';

// Project onto the front of the shin in the neutral pose. Reuse the skin weights
// so the same patch follows the knee and ankle through every position.
export function addShinFinding(root: T.Group, knee: T.Vector3, ankle: T.Vector3) {
  const center = knee.clone().lerp(ankle, 0.47);
  const up = knee.clone().sub(ankle).normalize();
  const across = new T.Vector3().crossVectors(up, new T.Vector3(0, 0, 1)).normalize();
  const face = new T.Vector3().crossVectors(across, up);

  const meshes: T.SkinnedMesh[] = [];
  root.traverse((o) => {
    if (
      o instanceof T.SkinnedMesh &&
      !Array.isArray(o.material) &&
      o.material.name === 'Character surface'
    )
      meshes.push(o);
  });
  for (const mesh of meshes) {
    const g = mesh.geometry,
      indices = g.index!;
    const uv = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2);
    const front = new Set<number>(),
      v = new T.Vector3();
    for (let i = 0; i < uv.count; i++) {
      mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld).sub(center);
      const x = v.dot(across),
        y = v.dot(up);
      uv.setXY(i, 0.5 + x / 0.12, 0.5 + y / 0.16);
      if (Math.abs(x) < 0.075 && Math.abs(y) < 0.11 && v.dot(face) > 0.002) front.add(i);
    }
    const tris: number[] = [];
    for (let i = 0; i < indices.count; i += 3) {
      const a = indices.getX(i),
        b = indices.getX(i + 1),
        c = indices.getX(i + 2);
      if (front.has(a) || front.has(b) || front.has(c)) tris.push(a, b, c);
    }
    if (!tris.length) continue;
    const overlay = new T.BufferGeometry();
    for (const key of ['position', 'normal', 'skinIndex', 'skinWeight'])
      overlay.setAttribute(key, g.attributes[key]);
    overlay.setAttribute('uv', uv);
    overlay.setIndex(tris);
    const canvas = document.createElement('canvas');
    canvas.width = 240;
    canvas.height = 320;
    const ctx = canvas.getContext('2d')!;
    const pixels = ctx.createImageData(240, 320);
    for (let y = 0; y < 320; y++)
      for (let x = 0; x < 240; x++) {
        const u = x - 120,
          w = y - 160;
        const r =
          Math.hypot(u / 70, w / 100) +
          0.04 * Math.sin(w * 0.14) +
          0.05 * Math.cos(u * 0.13 + w * 0.08) +
          0.025 * Math.sin(u * 0.39);
        const a = 1 - T.MathUtils.smoothstep(r, 0.68, 1.09);
        const scrape = Math.abs(u - w * 0.46 - 1.4 * Math.sin(w * 0.4)) < 2.4 && Math.abs(w) < 18;
        pixels.data.set(
          scrape
            ? [115, 47, 29, 223]
            : [183, 32, 30, Math.round(a * (131 + 14 * Math.cos(u * w * 0.004)))],
          4 * (y * 240 + x),
        );
      }
    ctx.putImageData(pixels, 0, 0);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const mat = new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const patch = new T.SkinnedMesh(overlay, mat);
    patch.bind(mesh.skeleton, mesh.bindMatrix);
    patch.frustumCulled = false;
    patch.raycast = () => {};
    mesh.add(patch);
  }
}
