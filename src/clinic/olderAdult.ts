import * as T from 'three/webgpu';

// Fit a second Humanoit body in bind space before the shared skeleton is posed.
// All garments follow the same smooth field as the skin. Preserve joint centers.
export function fitOlderAdult(root: T.Group) {
  const gaussian = (x: number, w: number) => Math.exp(-(x * x) / (w * w));
  root.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh)) return;
    const material = mesh.material;
    const hair = material.name === 'Fitted cards';
    const skin = material.name === 'Character surface';
    const geo = mesh.geometry,
      pos = geo.getAttribute('position');
    if (!pos) return;
    const color = skin ? new Float32Array(pos.count * 3).fill(1) : null;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i),
        a = Math.abs(x);
      if (y < 0.13) continue;
      const waist = gaussian(y - 1.06, 0.19) * gaussian(a, 0.235);
      const thigh = gaussian(y - 0.72, 0.23);
      const jaw = gaussian(y - 1.515, 0.057) * gaussian(a, 0.095);
      const cheek = gaussian(y - 1.55, 0.035) * gaussian(a - 0.045, 0.023);
      const face = T.MathUtils.smoothstep(z, 0.052, 0.092);
      const nose = gaussian(y - 1.548, 0.022) * gaussian(x, 0.018) * face;
      const changeX = x * (0.165 * waist + 0.041 * thigh + 0.095 * jaw + 0.04 * cheek + 0.095 * nose);
      const changeZ =
        z * (0.28 * waist + 0.105 * thigh) + 0.013 * waist + 0.005 * nose - 0.002 * cheek * face;
      const fold =
        gaussian(a - (0.019 + (0.55 - (y - 1)) * 0.43), 0.003) * gaussian(y - 1.526, 0.024) * face;
      pos.setXYZ(i, x + changeX, y - 0.006 * jaw - 0.003 * cheek * face, z + changeZ - 0.0018 * fold);
      if (color) {
        const underEye = gaussian(y - 1.569, 0.006) * gaussian(a - 0.032, 0.017) * face;
        const outer = gaussian(a - 0.051, 0.011) * gaussian(y - 1.58, 0.011);
        const crow =
          outer * Math.pow(Math.cos(((y - 1.58) * 530) / (1 + Math.max(0, a - 0.04) * 50)), 6);
        const brow =
          gaussian(y - 1.626, 0.013) *
          gaussian(a, 0.043) *
          Math.pow(Math.cos((y - 0.7 * x * x) * 352), 8);
        const tone = 1 - 0.42 * fold - 0.28 * underEye - face * (0.4 * crow + 0.18 * brow);
        color.set([tone, tone * 0.955, tone * 0.89], i * 3);
      }
    }
    if (color) {
      geo.setAttribute('color', new T.BufferAttribute(color, 3));
      material.vertexColors = true;
    }
    pos.needsUpdate = true;
    geo.computeBoundingSphere();
    if (hair) {
      material.color.setHex(0xd8d6d1);
      material.emissive.setHex(0x898885);
      material.emissiveIntensity = 0.52;
      material.emissiveMap = material.map;
      material.color.setScalar(3.4);
    }
    if (['bodice', 'sleeves', 'cuffs', 'neckline'].includes(material.name))
      material.color.setHex(0x497988);
    if (material.name === 'Eyebrows') material.emissive.setHex(0x534d48);
  });
}
