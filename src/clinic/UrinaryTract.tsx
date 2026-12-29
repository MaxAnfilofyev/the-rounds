import { useEffect, useRef, useState } from 'react';
import * as T from 'three/webgpu';
import { dispose } from './scene';

const topics = {
  Kidneys: 'The kidneys filter blood and make urine. Find the two bean-shaped organs at the top.',
  Ureters:
    'Each ureter carries urine from one kidney to the bladder. Follow the two narrow tubes downward.',
  Bladder: 'The bladder stores urine. Its wall stretches as it fills and contracts when you urinate.',
  Urethra:
    'The urethra carries urine out of the bladder. Compare this single outlet with the two ureters.',
  'Infection spread':
    'Follow the dots upward. Bacteria can enter through the urethra and reach the bladder. Sometimes infection travels farther up to a kidney. This shows a possible route, not a finding in this patient.',
  Discomfort:
    'Inflammation can irritate the bladder wall. This can cause a feeling of pressure low in the abdomen and a frequent urge to urinate. Where would you check for tenderness?',
};
type Topic = keyof typeof topics;
export default function UrinaryTract() {
  const host = useRef<HTMLDivElement>(null);
  const [topic, setTopic] = useState<Topic>('Bladder');
  const current = useRef(topic);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const el = host.current!;
    const renderer = new T.WebGPURenderer({ antialias: true });
    const canvas = renderer.domElement;
    canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab';
    el.append(canvas);
    const scene = new T.Scene(),
      model = new T.Group();
    scene.background = new T.Color(0x112e32);
    scene.add(model, new T.HemisphereLight(0xfff9ed, 0x94bbc2, 1.8));
    const sun = new T.DirectionalLight(0xffeee0, 2.3);
    sun.position.set(-3, 5, 4);
    scene.add(sun);
    const camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 30);
    camera.position.z = 9;
    const V = T.Vector3;
    const materials = new Map<string, T.MeshStandardMaterial>();
    function add(name: Topic, geo: T.BufferGeometry, color: number) {
      if (!materials.has(name))
        materials.set(name, new T.MeshStandardMaterial({ color, roughness: 0.48 }));
      const mesh = new T.Mesh(geo, materials.get(name));
      mesh.name = name;
      model.add(mesh);
      return mesh;
    }
    function pipe(name: Topic, points: T.Vector3[], radius: number) {
      add(name, new T.TubeGeometry(new T.CatmullRomCurve3(points), 56, radius, 12, false), 0xf1be8c);
    }
    const paths: T.Vector3[][] = [];
    for (const side of [-1, 1]) {
      const y = side === -1 ? 1.55 : 1.78;
      const kidney = new T.SphereGeometry(1, 48, 40),
        p = kidney.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          h = p.getY(i);
        p.setXYZ(
          i,
          side * (x * 0.56 + 0.31 * Math.max(0, -x) * Math.exp(-h * h * 12)),
          h * 0.89,
          p.getZ(i) * 0.43,
        );
      }
      kidney.computeVertexNormals();
      const organ = add('Kidneys', kidney, 0xb34e45);
      organ.position.set(side * 1.35, y, 0);
      organ.rotation.z = side * 0.19;
      const path = [
        new V(side * 1.11, y, 0),
        new V(side * 0.83, y - 0.23, 0),
        new V(side * 0.72, 0.28, -0.12),
        new V(side * 0.65, -0.56, -0.16),
        new V(side * 0.38, -1.34, -0.08),
      ];
      paths.push(path);
      pipe('Ureters', path, 0.061);
    }
    const bladder = add('Bladder', new T.SphereGeometry(1, 48, 32), 0xd78276);
    bladder.scale.set(0.77, 0.64, 0.58);
    bladder.position.y = -1.5;
    pipe('Urethra', [new V(0, -2, 0), new V(0, -2.32, 0.02), new V(0, -2.65, 0.16)], 0.09);
    const route = new T.CatmullRomCurve3([
      new V(0, -2.65, 0.28),
      new V(0, -2.12, 0.27),
      new V(0, -1.54, 0.66),
      ...paths[1]
        .slice()
        .reverse()
        .map((p) => new V(p.x, p.y, 0.26)),
    ]);
    const dots = Array.from(
      { length: 5 },
      () =>
        new T.Mesh(new T.SphereGeometry(0.058, 12, 10), new T.MeshBasicMaterial({ color: 0xffef68 })),
    );
    model.add(...dots);
    let last = 0,
      travel = 0,
      dead = false,
      frame = 0;
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      last = e.clientX;
      travel = 0;
    };
    canvas.onpointermove = (e) => {
      if (canvas.hasPointerCapture(e.pointerId)) {
        const dx = e.clientX - last;
        travel += Math.abs(dx);
        model.rotation.y += dx * 0.013;
        last = e.clientX;
      }
    };
    canvas.onpointerup = (e) => {
      if (travel > 5) return;
      const rect = canvas.getBoundingClientRect(),
        ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - rect.left) * 2) / rect.width - 1,
          1 - ((e.clientY - rect.top) * 2) / rect.height,
        ),
        camera,
      );
      const name = ray.intersectObjects(model.children, false).find((h) => h.object.name)?.object.name;
      if (name && name in topics) setTopic(name as Topic);
    };
    function draw(t: number) {
      if (dead) return;
      const w = el.clientWidth,
        h = el.clientHeight;
      if (w && h) {
        if (canvas.width !== w || canvas.height !== h) {
          renderer.setSize(w, h, false);
          const top = Math.max(3, (2.3 * h) / w);
          Object.assign(camera, { top, bottom: -top, right: (top * w) / h, left: (-top * w) / h });
          camera.updateProjectionMatrix();
        }
        for (const [key, m] of materials)
          m.emissive.setHex(
            key === current.current
              ? 0x704920
              : current.current === 'Discomfort' && key === 'Bladder'
                ? 0xb6170c
                : 0,
          );
        dots.forEach((dot, i) => {
          dot.visible = current.current === 'Infection spread';
          if (dot.visible) dot.position.copy(route.getPointAt((t / 7200 + i * 0.043) % 1));
        });
        renderer.render(scene, camera);
      }
      frame = requestAnimationFrame(draw);
    }
    renderer
      .init()
      .then(() => {
        if (dead) renderer.dispose();
        else draw(0);
      })
      .catch(() => {
        if (!dead) setFailed(true);
      });
    return () => {
      dead = true;
      cancelAnimationFrame(frame);
      dispose(scene);
      if (renderer.initialized) renderer.dispose();
      canvas.remove();
    };
  }, []);
  useEffect(() => {
    current.current = topic;
  }, [topic]);
  return (
    <section aria-label="Urinary anatomy">
      {!failed && (
        <div ref={host} style={{ height: 'min(40dvh,370px)', overflow: 'hidden', borderRadius: 16 }} />
      )}
      <small>
        {failed ? '3D view unavailable.' : 'Teaching model · Drag to rotate or select an organ.'}
      </small>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBlock: 10 }}>
        {(Object.keys(topics) as Topic[]).map((key) => (
          <button
            className={'btn btn--sm ' + (topic === key ? 'btn--primary' : '')}
            aria-pressed={topic === key}
            key={key}
            onClick={() => setTopic(key)}
          >
            {key}
          </button>
        ))}
      </div>
      <p aria-live="polite">{topics[topic]}</p>
      <small>
        Further reading from NIDDK ·{' '}
        <a
          href="https://www.niddk.nih.gov/health-information/urologic-diseases/urinary-tract-how-it-works"
          target="_blank"
          rel="noreferrer"
        >
          Urinary anatomy
        </a>{' '}
        ·{' '}
        <a
          href="https://www.niddk.nih.gov/health-information/urologic-diseases/bladder-infection-uti-in-adults/definition-facts"
          target="_blank"
          rel="noreferrer"
        >
          Bladder infections
        </a>
      </small>
    </section>
  );
}
