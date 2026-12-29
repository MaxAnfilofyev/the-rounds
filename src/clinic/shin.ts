import * as T from 'three/webgpu';

// Project onto the front of the shin in the neutral pose. Reuse the skin weights
// so the same patch follows the knee and ankle through every position.
export type KneeCare = 'scraped' | 'clean' | 'covered';

function paintKnee(ctx: CanvasRenderingContext2D, stage: KneeCare) {
  ctx.clearRect(0, 0, 240, 320);
  ctx.save();
  ctx.translate(120, 160);
  ctx.rotate(-0.19);
  if (stage === 'covered') {
    ctx.shadowColor = '#58280d88';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#f3cd98';
    ctx.beginPath();
    ctx.roundRect(-87, -33, 174, 66, 15);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#b88152';
    ctx.stroke();
    ctx.fillStyle = '#ffefcd';
    ctx.beginPath();
    ctx.roundRect(-39, -30, 78, 60, 6);
    ctx.fill();
    ctx.fillStyle = '#ae7852';
    for (const side of [-1, 1])
      for (let x = 49; x <= 75; x += 12)
        for (let y = -18; y <= 18; y += 12) {
          ctx.beginPath();
          ctx.arc(x * side, y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
  } else {
    ctx.save();
    ctx.scale(1, 0.56);
    const blush = ctx.createRadialGradient(0, 0, 5, 0, 0, 72);
    blush.addColorStop(0, '#cb4142bc');
    blush.addColorStop(1, '#d9414300');
    ctx.fillStyle = blush;
    ctx.fillRect(-74, -74, 148, 148);
    ctx.restore();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stage === 'clean' ? '#cc554b' : '#9d3931';
    ctx.lineWidth = 7;
    ctx.stroke(new Path2D('M-43 2 L-25 4 -12 -2 8 0 27 -5 43 -4 M-28 12 L-14 9 8 11 23 7 M-9 -10 L7 -12 20 -11'));
    if (stage === 'scraped') {
      ctx.strokeStyle = '#792e25';
      ctx.lineWidth = 4;
      ctx.stroke(new Path2D('M-38 1 L-24 3 -16 0 M3 -1 L17 -4 M-23 14 L-13 12 M32 5 L41 2'));
      for (let i = 0; i < 30; i++) {
        ctx.fillStyle = i % 2 ? '#8c3a29' : '#b54e39';
        ctx.fillRect(Math.sin(i * 19) * 47, Math.cos(i * 7) * 17, 3, 3);
      }
    }
  }
  ctx.restore();
}

export function addShinFinding(root: T.Group, knee: T.Vector3, ankle: T.Vector3, practice = false) {
  const maps: T.CanvasTexture[] = [];
  const center = knee.clone().lerp(ankle, practice ? 0.075 : 0.47);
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
    if (practice) paintKnee(ctx, 'scraped');
    else {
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
    }
    const map = new T.CanvasTexture(canvas);
    maps.push(map);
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
  return (stage: KneeCare) => {
    for (const map of maps) {
      paintKnee(map.image.getContext('2d')!, stage);
      map.needsUpdate = true;
    }
  };
}
