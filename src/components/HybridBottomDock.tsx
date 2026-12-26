import React, { useEffect, useRef } from 'react';
import {
  Activity,
  Backpack,
  ClipboardList,
  Eye,
  FlaskConical,
  HeartPulse,
  Pill,
  ScanLine,
  Stethoscope,
  Thermometer,
  X,
} from 'lucide-react';
import type {
  CaseFile,
  ChartFinding,
  OrderSetDefinition,
  PlayerState,
} from '../types/rounds';
import {
  PRESET_ORDER_SETS,
  TEAM_DELEGATION_ROSTER,
  UNIFIED_CATALOG,
  type CatalogItem,
  type TeamMemberChip,
} from '../data/catalogItems';
import type { UiStageTier } from './TopLedgerStrip';

interface HybridBottomDockProps {
  caseFile: CaseFile;
  uiStage: UiStageTier;
  playerState: PlayerState;
  findings: ChartFinding[];
  selectedRxIds: string[];
  activeDelegateId: string | null;
  orderSetsOpen: boolean;
  onSelectDelegate: (member: TeamMemberChip) => void;
  onActivateCatalogItem: (item: CatalogItem) => void;
  onOpenCatalogChest: () => void;
  onToggleOrderSets: () => void;
  onRunOrderSet: (name: string, itemIds: string[], timeCost: number) => void;
  onCreateCustomOrderSet: (setDef: OrderSetDefinition) => void;
}

export const HybridBottomDock: React.FC<HybridBottomDockProps> = ({
  caseFile,
  uiStage,
  playerState,
  findings,
  selectedRxIds,
  activeDelegateId,
  orderSetsOpen,
  onSelectDelegate,
  onActivateCatalogItem,
  onOpenCatalogChest,
  onToggleOrderSets,
  onRunOrderSet,
  onCreateCustomOrderSet,
}) => {
  const toolbarRef = useRef<HTMLDivElement>(null);
  const completedMap = new Map(findings.map((f) => [f.toolId, f]));

  // Stage 1: fixed 5-slot Starter Hotbar. Stage 2+: customizable 6-slot Pinned Quick Bar.
  const hotbarItems: CatalogItem[] =
    uiStage === 1
      ? caseFile.suggested_starter_tray
          .map((id) => UNIFIED_CATALOG.find((c) => c.id === id))
          .filter((item): item is CatalogItem => Boolean(item))
          .slice(0, 5)
      : playerState.pinned_quick_tools
          .map((id) => UNIFIED_CATALOG.find((c) => c.id === id))
          .filter((item): item is CatalogItem => Boolean(item))
          .slice(0, 6);

  // Number keys 1-6 equip/trigger the corresponding Minecraft hotbar slot
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      // Do not steal keys when a modal <dialog> is open
      if (document.querySelector('dialog[open]')) return;

      const digit = Number(e.key);
      if (Number.isInteger(digit) && digit >= 1 && digit <= hotbarItems.length) {
        e.preventDefault();
        onActivateCatalogItem(hotbarItems[digit - 1]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hotbarItems, onActivateCatalogItem]);

  // Modern Web Guidance roving-tabindex fallback ONLY when native focusgroup is unsupported
  useEffect(() => {
    const bar = toolbarRef.current;
    if (!bar || 'focusGroup' in HTMLElement.prototype) return;

    const getButtons = () =>
      Array.from(bar.querySelectorAll<HTMLButtonElement>('button:not([disabled])'));

    const initTabIndices = () => {
      const items = getButtons();
      items.forEach((b, i) => {
        b.tabIndex = i === 0 ? 0 : -1;
      });
    };
    initTabIndices();

    const onFocusIn = (e: FocusEvent) => {
      const items = getButtons();
      const target = e.target as HTMLButtonElement;
      if (items.includes(target)) {
        items.forEach((b) => {
          b.tabIndex = b === target ? 0 : -1;
        });
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const items = getButtons();
      const currentIdx = items.indexOf(document.activeElement as HTMLButtonElement);
      if (currentIdx === -1) return;

      const rtl = getComputedStyle(bar).direction === 'rtl';
      let nextIdx: number | null = null;
      if (e.key === 'ArrowRight') nextIdx = (currentIdx + (rtl ? -1 : 1) + items.length) % items.length;
      else if (e.key === 'ArrowLeft') nextIdx = (currentIdx + (rtl ? 1 : -1) + items.length) % items.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = items.length - 1;

      if (nextIdx !== null) {
        e.preventDefault();
        items[nextIdx]?.focus();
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
      case 'vitals_temp':
        return <Thermometer size={15} aria-hidden="true" />;
      case 'vitals_bp':
        return <HeartPulse size={15} aria-hidden="true" />;
      case 'otoscope':
        return <Eye size={15} aria-hidden="true" />;
      case 'stethoscope':
        return <Stethoscope size={15} aria-hidden="true" />;
      case 'chest_xray':
      case 'tympanometry':
        return <ScanLine size={15} aria-hidden="true" />;
      case 'rapid_strep':
      case 'urine_dipstick':
      case 'cbc_bmp':
        return <FlaskConical size={15} aria-hidden="true" />;
      default:
        return item.category === 'rx' ? (
          <Pill size={15} aria-hidden="true" />
        ) : (
          <Activity size={15} aria-hidden="true" />
        );
    }
  };

  const handleSavePinnedAsOrderSet = () => {
    const ids = hotbarItems.slice(0, 3).map((i) => i.id);
    if (!ids.length) return;
    onCreateCustomOrderSet({
      id: `custom_${Date.now()}`,
      name: `Marina's Quick Bundle (${ids.length} items)`,
      includes: ids,
      time_cost_minutes: Math.max(2, ids.length),
    });
  };

  const focusGroupProps = { focusgroup: 'toolbar wrap' } as Record<string, string>;

  return (
    <footer className="bottom-dock" aria-label="Clinical hotbar and command dock">
      {/* Slide-up CPOE Order Sets Drawer (Stage 2+ Civilization Chrome) */}
      {uiStage >= 2 && orderSetsOpen && (
        <div
          className="dock-popout-drawer"
          role="region"
          aria-label="CPOE Order Sets"
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBlockEnd: '0.55rem',
            }}
          >
            <div>
              <p className="section-kicker" style={{ margin: 0 }}>
                Civilization Command · CPOE Order Sets
              </p>
              <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.05rem' }}>
                Bundled Clinical Orders
              </strong>
            </div>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              aria-label="Close Order Sets drawer"
              onClick={onToggleOrderSets}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>

          <div className="tool-list">
            {PRESET_ORDER_SETS.map((os) => (
              <div key={os.id} className="tool-row">
                <div className="tool-meta">
                  <span className="tool-name">{os.name}</span>
                  <span className="tool-sub">
                    {os.description} ({os.timeCostMinutes}m)
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn--sm btn--primary"
                  onClick={() => onRunOrderSet(os.name, os.itemIds, os.timeCostMinutes)}
                >
                  Run Set
                </button>
              </div>
            ))}

            {playerState.custom_order_sets.map((cos) => (
              <div key={cos.id} className="tool-row">
                <div className="tool-meta">
                  <span className="tool-name">{cos.name}</span>
                  <span className="tool-sub">
                    Custom bundle: {cos.includes.join(', ')} ({cos.time_cost_minutes}m)
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn--sm btn--primary"
                  onClick={() =>
                    onRunOrderSet(cos.name, cos.includes, cos.time_cost_minutes)
                  }
                >
                  Run Set
                </button>
              </div>
            ))}
          </div>

          <div style={{ marginBlockStart: '0.7rem', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn--sm"
              onClick={handleSavePinnedAsOrderSet}
            >
              + Save First 3 Pinned Slots as Custom Set
            </button>
          </div>
        </div>
      )}

      <div className="dock-inner">
        {/* Stage 3-4: Team Delegation Chips directly above the Hotbar */}
        {uiStage >= 3 && (
          <div className="delegation-strip" role="group" aria-label="Team delegation roster">
            <span className="delegation-strip-label">Team Delegation:</span>
            {TEAM_DELEGATION_ROSTER.map((member) => {
              const selected = activeDelegateId === member.id;
              return (
                <button
                  key={member.id}
                  type="button"
                  className={`team-chip ${
                    member.availability !== 'live' ? 'team-chip--caveat' : ''
                  }`}
                  aria-pressed={selected}
                  title={member.caveat}
                  onClick={() => onSelectDelegate(member)}
                >
                  <span
                    className={`team-state-dot ${
                      member.availability === 'paged'
                        ? 'team-state-dot--paged'
                        : member.availability === 'notes_only'
                          ? 'team-state-dot--notes'
                          : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span>{member.shortRole}</span>
                  <span style={{ fontWeight: 500, color: 'var(--ink-subtle)' }}>
                    · {member.availabilityLabel}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Minecraft Numbered Hotbar + Stage 2+ Civilization Command Group */}
        <div
          ref={toolbarRef}
          role="toolbar"
          aria-label={
            uiStage === 1
              ? 'Stage 1 starter bedside hotbar'
              : 'Pinned quick bar and clinical catalog controls'
          }
          className="hotbar-toolbar"
          {...focusGroupProps}
        >
          <div
            role="group"
            aria-label={uiStage === 1 ? 'Starter hotbar slots' : 'Pinned quick bar slots'}
            className="hotbar-slots-group"
          >
            {hotbarItems.map((item, idx) => {
              const finding = completedMap.get(item.id);
              const isRxQueued = item.rxId ? selectedRxIds.includes(item.rxId) : false;
              const skill = playerState.skills[item.id];
              const needsRefresher = Boolean(skill?.refresher_reason);
              const isDone = Boolean(finding) || isRxQueued;
              const isAbnormal = finding?.status === 'abnormal';

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`hotbar-slot ${
                    isAbnormal
                      ? 'hotbar-slot--abnormal'
                      : isDone
                        ? 'hotbar-slot--done'
                        : ''
                  } ${needsRefresher ? 'hotbar-slot--refresher' : ''}`}
                  title={`${item.label} (Key ${idx + 1}) — ${item.description}`}
                  onClick={() => onActivateCatalogItem(item)}
                >
                  <div className="hotbar-slot-top">
                    <span className="slot-keycap" aria-hidden="true">
                      {idx + 1}
                    </span>
                    <span className="slot-status-text">
                      {needsRefresher
                        ? 'Refresher'
                        : isAbnormal
                          ? 'Flag'
                          : isDone
                            ? 'Done'
                            : `${item.timeCostMinutes}m`}
                    </span>
                  </div>
                  <div className="slot-label-row">
                    {renderIcon(item)}
                    <span>{item.shortLabel}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Stage 2+: All Exams, Labs & Rx Chest + CPOE Order Sets Toggle */}
          {uiStage >= 2 && (
            <>
              <span
                role="separator"
                aria-orientation="vertical"
                className="toolbar-separator"
              />
              <div
                role="group"
                aria-label="Clinical catalog and order sets"
                className="hotbar-commands-group"
              >
                <button
                  type="button"
                  className="dock-cmd-btn"
                  onClick={onOpenCatalogChest}
                >
                  <Backpack size={16} aria-hidden="true" />
                  <span>All Exams, Labs &amp; Rx</span>
                </button>

                <button
                  type="button"
                  className="dock-cmd-btn dock-cmd-btn--secondary"
                  aria-pressed={orderSetsOpen}
                  onClick={onToggleOrderSets}
                >
                  <ClipboardList size={16} aria-hidden="true" />
                  <span>CPOE Order Sets</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </footer>
  );
};
