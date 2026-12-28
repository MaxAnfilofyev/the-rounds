import { useEffect, useRef, useState } from 'react';
import * as T from 'three/webgpu';
import { furnish, dispose, type Action } from './scene';
import { MessageCircle, Stethoscope, Ellipsis, Tablet, Camera, X } from 'lucide-react';
import './room.css';

type Props = {
  act: (id: Action | 'close' | 'notes' | 'catalog' | 'noor' | 'room') => void;
  leave: (reason?: string) => void;
  panel: string;
  findings: readonly { label: string; summary: string; measuredAtMin: number }[];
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
  More: {
    rapid_strep: 'Rapid strep',
    catalog: 'All tests & tools',
    notes: 'Diagnosis & plan',
    room: 'Bedside observations',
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

export default function Clinic({ act, leave, panel, minutes, speaker, findings }: Props) {
  const mount = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>('Room');
  const [menu, setMenu] = useState<keyof typeof menus | 'Views' | 'Timeline' | null>(null);
  const [ready, setReady] = useState(false);
  const [hints, setHints] = useState(false);
  const latest = useRef({ act, leave });
  const position = useRef<(v: View) => void>(() => {});
  useEffect(() => {
    latest.current = { act, leave };
  });
  useEffect(() => {
    const host = mount.current!;
    let dead = false,
      remove = () => {};
    const fail = () => {
      if (!dead) latest.current.leave('3D is unavailable. Your visit continues in 2D.');
    };
    async function start() {
      const renderer = new T.WebGPURenderer({
        antialias: true,
        forceWebGL: new URLSearchParams(location.search).has('webgl2'),
      });
      try {
        await renderer.init();
      } catch {
        fail();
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
      const draw = () => {
        if (dead || document.hidden || raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          if (dead) return;
          try {
            renderer.render(world, camera);
            setReady(true);
          } catch {
            fail();
          }
        });
      };
      const targets = furnish(world, draw, () => !dead);
      let selected: View = 'Room',
        offset = 0,
        forward = 0;
      function frame() {
        const w = host.clientWidth,
          h = host.clientHeight;
        if (!w || !h) return;
        const [x, y, z, tx, ty, tz, r] = views[selected];
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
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
        if (hit) latest.current.act(hit.userData.action);
      };
      const keys = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setMenu(null);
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
        if (step) walk(offset + step[0] * 0.12, forward + step[1] * 0.12);
      };
      document.addEventListener('keydown', keys);
      document.addEventListener('visibilitychange', draw);
      canvas.addEventListener('webglcontextlost', fail);
      remove = () => {
        cancelAnimationFrame(raf);
        resize.disconnect();
        document.removeEventListener('keydown', keys);
        document.removeEventListener('visibilitychange', draw);
        canvas.removeEventListener('webglcontextlost', fail);
        dispose(world);
        renderer.dispose();
        canvas.remove();
      };
    }
    start().catch(fail);
    return () => {
      dead = true;
      remove();
    };
  }, []);
  useEffect(() => {
    const v =
      panel === 'talk'
        ? speaker === 'mom_elena'
          ? 'Raj'
          : speaker === 'patient_leo'
            ? 'Maya'
            : 'Room'
        : view;
    position.current(v);
    setMenu(null);
  }, [panel, speaker, view, ready]);
  return (
    <div className="clinic" data-open={!!panel}>
      <div ref={mount} className="clinic-stage">
        {Object.entries(labels).map(([key, label]) => (
          <button
            key={key}
            data-item={key}
            style={{ visibility: hints && !panel ? 'visible' : 'hidden' }}
            onClick={() => act(key as Action)}
          >
            {label}
          </button>
        ))}
      </div>
      {!ready && <div className="clinic-load">Preparing Maya’s room…</div>}
      <div className="clinic-head">
        <button onClick={() => leave()}>← 2D visit</button>
        {!panel && (
          <button
            aria-label="Visit timeline"
            aria-expanded={menu === 'Timeline'}
            onClick={() => setMenu(menu === 'Timeline' ? null : 'Timeline')}
          >
            Maya · {minutes}/20 min
          </button>
        )}
        {panel ? (
          <button onClick={() => act('close')}>
            <X size={16} /> Back to room
          </button>
        ) : (
          <button aria-pressed={hints} onClick={() => setHints(!hints)}>
            {hints ? 'Hide' : 'Show'} targets
          </button>
        )}
      </div>
      {!panel && (
        <div className="clinic-controls">
          {menu === 'Views' && <p className="clinic-tip">Drag to move in Room view, or use W A S D.</p>}
          {menu && (
            <div className="clinic-menu">
              {menu === 'Timeline' ? (
                <section style={{ gridColumn: '1/-1', padding: 10 }}>
                  <strong>Recorded findings</strong>
                  {!findings.length && <p>Use Examine to check Maya and record a finding.</p>}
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
                Object.keys(views).map((v) => (
                  <button
                    key={v}
                    onClick={() => {
                      setView(v as View);
                      position.current(v as View);
                      setMenu(null);
                    }}
                  >
                    {v}
                  </button>
                ))
              ) : (
                Object.entries(menus[menu]).map(([id, name]) => (
                  <button
                    key={id}
                    onClick={() => {
                      setMenu(null);
                      act(id as Parameters<Props['act']>[0]);
                    }}
                  >
                    {name}
                  </button>
                ))
              )}
            </div>
          )}
          <nav aria-label="3D visit">
            {(
              [
                ['Views', Camera],
                ['Talk', MessageCircle],
                ['Examine', Stethoscope],
                ['More', Ellipsis],
              ] as const
            ).map(([name, Icon]) => (
              <button
                key={name}
                aria-expanded={menu === name}
                onClick={() => setMenu(menu === name ? null : name)}
              >
                <Icon size={19} />
                {name}
              </button>
            ))}
            <button onClick={() => act('notes')}>
              <Tablet size={19} />
              Tablet
            </button>
          </nav>
        </div>
      )}
    </div>
  );
}
