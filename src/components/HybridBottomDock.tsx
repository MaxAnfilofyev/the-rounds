import React, { useEffect, useRef } from 'react';
import {
  Activity,
  ClipboardList,
  Eye,
  FlaskConical,
  FolderOpen,
  HeartPulse,
  Pin,
  Pill,
  ScanLine,
  SlidersHorizontal,
  Stethoscope,
  Thermometer,
  X,
} from 'lucide-react';
import type {
  ChartFinding,
  GlossaryTerm,
  OrderSetDefinition,
  PlayerState,
} from '../types/rounds';
import {
  ROUTINE_TEST_BUNDLES,
  UNIFIED_CATALOG,
  type CatalogItem,
} from '../data/catalogItems';
import { GlossaryText } from './GlossaryText';
import type { UiStageTier } from './TopLedgerStrip';

interface HybridBottomDockProps {
  uiStage: UiStageTier;
  playerState: PlayerState;
  glossaryTerms: GlossaryTerm[];
  equippedToolId: string;
  findings: ChartFinding[];
  selectedRxIds: string[];
  available?:string[];
  starterTray?: string[];
  bundlesOpen: boolean;
  onEquipOrRunItem: (item: CatalogItem) => void;
  onOpenCatalog: () => void;
  onToggleBundles: () => void;
  onRunBundle: (name: string, itemIds: string[], timeCost: number) => void;
  onCreateCustomBundle: (setDef: OrderSetDefinition) => void;
  onSelectTerm: (term: GlossaryTerm) => void;
}

const STAGE_1_ORDER = [
  'stethoscope',
  'vitals_bp',
  'otoscope',
  'vitals_temp',
  'inspection_general',
];

export const HybridBottomDock: React.FC<HybridBottomDockProps> = ({
  uiStage,
  playerState,
  glossaryTerms,
  equippedToolId,
  findings,
  selectedRxIds,
  available,
  starterTray,
  bundlesOpen,
  onEquipOrRunItem,
  onOpenCatalog,
  onToggleBundles,
  onRunBundle,
  onCreateCustomBundle,
  onSelectTerm,
}) => {
  const toolbarRef = useRef<HTMLDivElement>(null);
  const completedMap = new Map(findings.map((f) => [f.toolId, f]));

  const defaultTray = starterTray && starterTray.length > 0 ? starterTray : STAGE_1_ORDER;
  const hotbarIds =
    uiStage === 1
      ? defaultTray
      : playerState.pinned_quick_tools.length > 0
        ? playerState.pinned_quick_tools.slice(0, 6)
        : defaultTray;

  const hotbarItems: CatalogItem[] = (available ? [...new Set([...hotbarIds.filter(id=>available.includes(id)),...defaultTray])].slice(0,6) : hotbarIds)
    .map((id) => UNIFIED_CATALOG.find((c) => c.id === id))
    .filter((i): i is CatalogItem => Boolean(i));

  // Minecraft-style 1-6 number keys
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.tagName === 'INPUT' ||
          t.tagName === 'TEXTAREA' ||
          t.tagName === 'SELECT' ||
          t.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('dialog[open]')) return;
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= hotbarItems.length) {
        e.preventDefault();
        onEquipOrRunItem(hotbarItems[n - 1]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hotbarItems, onEquipOrRunItem]);

  // Modern Web Guidance roving-tabindex fallback when focusgroup is unsupported
  useEffect(() => {
    const bar = toolbarRef.current;
    if (!bar || 'focusGroup' in HTMLElement.prototype) return;
    const getButtons = () =>
      Array.from(bar.querySelectorAll<HTMLButtonElement>('button:not([disabled])'));
    getButtons().forEach((b, i) => {
      b.tabIndex = i === 0 ? 0 : -1;
    });
    const onFocusIn = (e: FocusEvent) => {
      const btns = getButtons();
      const target = e.target as HTMLButtonElement;
      if (btns.includes(target)) {
        btns.forEach((b) => {
          b.tabIndex = b === target ? 0 : -1;
        });
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const btns = getButtons();
      const idx = btns.indexOf(document.activeElement as HTMLButtonElement);
      if (idx === -1) return;
      let next: number | null = null;
      if (e.key === 'ArrowRight') next = (idx + 1) % btns.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + btns.length) % btns.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = btns.length - 1;
      if (next !== null) {
        e.preventDefault();
        btns[next]?.focus();
      }
    };
    bar.addEventListener('focusin', onFocusIn);
    bar.addEventListener('keydown', onKeyDown);
    return () => {
      bar.removeEventListener('focusin', onFocusIn);
      bar.removeEventListener('keydown', onKeyDown);
    };
  }, [uiStage, hotbarItems.length]);

  const renderIcon = (item: CatalogItem) => {
    switch (item.id) {
      case 'stethoscope':
        return <Stethoscope size={14} aria-hidden="true" />;
      case 'vitals_bp':
        return <HeartPulse size={14} aria-hidden="true" />;
      case 'otoscope':
        return <Eye size={14} aria-hidden="true" />;
      case 'vitals_temp':
        return <Thermometer size={14} aria-hidden="true" />;
      case 'tympanometry':
      case 'chest_xray':
        return <ScanLine size={14} aria-hidden="true" />;
      case 'rapid_strep':
      case 'urine_dipstick':
      case 'cbc_bmp':
        return <FlaskConical size={14} aria-hidden="true" />;
      default:
        return item.category === 'rx' ? (
          <Pill size={14} aria-hidden="true" />
        ) : (
          <Activity size={14} aria-hidden="true" />
        );
    }
  };

  const focusGroupProps = { focusgroup: 'toolbar wrap' } as Record<string, string>;

  return (
    <footer className="wood-dock" aria-label="Pinned tools and test catalogs">
      {/* Slide-up Routine Test Bundles Drawer (Stage 2+) */}
      {uiStage >= 2 && bundlesOpen && (
        <div
          className="dock-popout-drawer"
          role="region"
          aria-label="Routine Test Bundles"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBlockEnd: '0.5rem' }}>
            <div>
              <p className="section-kicker" style={{ margin: 0 }}>
                Quick Orders · Order Sets
              </p>
              <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.02rem' }}>
                Routine Test Bundles
              </strong>
            </div>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              aria-label="Close Routine Test Bundles"
              onClick={onToggleBundles}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>

          <div className="tool-list">
            {ROUTINE_TEST_BUNDLES.map((b) => (
              <div key={b.id} className="tool-row">
                <div className="tool-meta">
                  <span className="tool-name">
                    <GlossaryText
                      text={b.name}
                      terms={glossaryTerms}
                      onSelectTerm={onSelectTerm}
                    />
                  </span>
                  <span className="tool-sub">
                    <GlossaryText
                      text={`${b.description} (${b.timeCostMinutes}m)`}
                      terms={glossaryTerms}
                      onSelectTerm={onSelectTerm}
                    />
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn--sm btn--primary"
                  onClick={() => onRunBundle(b.name, b.itemIds, b.timeCostMinutes)}
                >
                  Run Bundle
                </button>
              </div>
            ))}

            {playerState.custom_order_sets.map((cos) => (
              <div key={cos.id} className="tool-row">
                <div className="tool-meta">
                  <span className="tool-name">{cos.name}</span>
                  <span className="tool-sub">
                    Custom: {cos.includes.join(', ')} ({cos.time_cost_minutes}m)
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn--sm btn--primary"
                  onClick={() => onRunBundle(cos.name, cos.includes, cos.time_cost_minutes)}
                >
                  Run Bundle
                </button>
              </div>
            ))}
          </div>

          <div style={{ marginBlockStart: '0.6rem', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => {
                const ids = hotbarItems.slice(0, 3).map((i) => i.id);
                if (!ids.length) return;
                onCreateCustomBundle({
                  id: `bundle_${Date.now()}`,
                  name: `My Quick Bundle (${ids.length} checks)`,
                  includes: ids,
                  time_cost_minutes: Math.max(2, ids.length),
                });
              }}
            >
              + Save First 3 Pinned Tools as Bundle
            </button>
          </div>
        </div>
      )}

      <div
        ref={toolbarRef}
        role="toolbar"
        aria-label="Pinned tools and test catalogs"
        className="wood-dock-inner"
        {...focusGroupProps}
      >
        {/* Left/Center (Expanded): Numbered Pinned Tools Hotbar */}
        <div className="dock-group dock-group--hotbar">
          <span className="dock-group-label">
            <Pin size={11} color="#a04f24" aria-hidden="true" />
            <span>
              {uiStage === 1
                ? 'Starter Tools (Press Keys 1–5 to Equip):'
                : 'Pinned Tools (Press Keys 1–6):'}
            </span>
          </span>

          <div
            role="group"
            aria-label="Pinned quick tools"
            className="hotbar-row"
          >
            {hotbarItems.map((item, idx) => {
              const finding = completedMap.get(item.id);
              const isEquipped = equippedToolId === item.id;
              const isRx = item.rxId ? selectedRxIds.includes(item.rxId) : false;
              const skill = playerState.skills[item.id];
              const refresher = Boolean(skill?.refresher_reason);
              const abnormal = finding?.status === 'abnormal';
              const done = Boolean(finding) || isRx;

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`hotbar-slot ${
                    abnormal || refresher
                      ? 'hotbar-slot--flag'
                      : done
                        ? 'hotbar-slot--done'
                        : ''
                  }`}
                  aria-pressed={isEquipped}
                  title={`${item.label} (Key ${idx + 1})`}
                  onClick={() => onEquipOrRunItem(item)}
                >
                  <span className="slot-num">[{idx + 1}]</span>
                  {renderIcon(item)}
                  <span>{item.shortLabel}</span>
                  {(done || refresher) && (
                    <span
                      className={`slot-dot ${
                        abnormal || refresher ? 'slot-dot--amber' : ''
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}

            {uiStage === 1 ? (
              <button
                type="button"
                className="btn btn--sm"
                onClick={onOpenCatalog}
              >
                <FolderOpen size={12} aria-hidden="true" />
                <span>More Tests &amp; Tools</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn--sm"
                onClick={onOpenCatalog}
              >
                <SlidersHorizontal size={12} aria-hidden="true" />
                <span>Customize Hotbar</span>
              </button>
            )}
          </div>
        </div>

        {/* Right (Stage 2+): Tests & Treatment Catalogs */}
        {uiStage >= 2 && (
          <>
            <span
              role="separator"
              aria-orientation="vertical"
              className="dock-separator"
            />
            <div className="dock-group">
              <span className="dock-group-label">Tests &amp; Treatment Catalogs</span>
              <div
                role="group"
                aria-label="Tests and treatment catalogs"
                className="dock-catalog-row"
              >
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={onOpenCatalog}
                >
                  <FolderOpen size={13} aria-hidden="true" />
                  <span>All Tests &amp; Labs</span>
                </button>

                <button
                  type="button"
                  className={`btn btn--sm ${bundlesOpen ? 'btn--primary' : ''}`}
                  aria-pressed={bundlesOpen}
                  onClick={onToggleBundles}
                >
                  <ClipboardList size={13} aria-hidden="true" />
                  <span>Routine Test Bundles</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </footer>
  );
};
