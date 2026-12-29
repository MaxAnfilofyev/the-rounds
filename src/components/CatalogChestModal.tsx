import React, { useState } from 'react';
import { Pin, PinOff, Play, Search } from 'lucide-react';
import type { GlossaryTerm, PlayerState } from '../types/rounds';
import {
  UNIFIED_CATALOG,
  type CatalogCategory,
  type CatalogItem,
} from '../data/catalogItems';
import { DictationMicButton } from './DictationMicButton';
import { GlossaryText } from './GlossaryText';
import { ModalDialog } from './ModalDialog';

interface CatalogChestModalProps {
  available?: string[];
  open: boolean;
  playerState: PlayerState;
  glossaryTerms: GlossaryTerm[];
  completedIds: Set<string>;
  selectedRxIds: string[];
  onClose: () => void;
  onTablet?: () => void;
  onTogglePin: (itemId: string) => void;
  onActivateItem: (item: CatalogItem) => void;
  onSelectTerm: (term: GlossaryTerm) => void;
}

const CATEGORIES: { id: 'all' | CatalogCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'exams', label: 'Bedside Exams' },
  { id: 'labs', label: 'Quick Tests & Labs' },
  { id: 'imaging', label: 'Scans & Ear Pressure' },
  { id: 'rx', label: 'Medications & Care' },
];

export const CatalogChestModal: React.FC<CatalogChestModalProps> = ({
  available,
  open,
  playerState,
  glossaryTerms,
  completedIds,
  selectedRxIds,
  onClose,
  onTablet,
  onTogglePin,
  onActivateItem,
  onSelectTerm,
}) => {
  const [category, setCategory] = useState<'all' | CatalogCategory>('all');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const filtered = UNIFIED_CATALOG.filter((item) => {
    if(available && !available.includes(item.id))return false;
    if (category !== 'all' && item.category !== category) return false;
    if (!q) return true;
    return (
      item.label.toLowerCase().includes(q) ||
      item.shortLabel.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q)
    );
  });

  const pinnedCount = playerState.pinned_quick_tools.length;

  const content = (
      <div style={{ display: 'grid', gap: '0.85rem' }}>
        {/* Search + Category Filter Bar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', alignItems: 'center' }}>
          <div className="input-with-mic" style={{ flex: '1 1 240px' }}>
            <div style={{ position: 'relative', flex: '1 1 0', minInlineSize: 0 }}>
              <label htmlFor="catalog-chest-search" className="visually-hidden">
                Search exams, labs, imaging, or medications
              </label>
              <Search
                size={15}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  insetInlineStart: '0.68rem',
                  insetBlockStart: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--ink-subtle)',
                }}
              />
              <input
                id="catalog-chest-search"
                type="search"
                className="text-input"
                style={{ paddingInlineStart: '2.1rem' }}
                placeholder="Search exams, rapid swabs, imaging, amoxicillin…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
              />
            </div>
            <DictationMicButton
              value={query}
              onChange={setQuery}
              ariaLabel="Dictate catalog search"
              compact
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`btn btn--sm ${category === cat.id ? 'btn--primary' : ''}`}
                aria-pressed={category === cat.id}
                onClick={() => setCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Item Rows */}
        <div className="tool-list">
          {filtered.length === 0 ? (
            <div className="catalog-locked-card">
              No catalog items match &ldquo;{query}&rdquo;. Try clearing your search filter.
            </div>
          ) : (
            filtered.map((item) => {
              const pinnedIdx = playerState.pinned_quick_tools.indexOf(item.id);
              const isPinned = pinnedIdx !== -1;
              const isDone =
                completedIds.has(item.id) ||
                (item.rxId ? selectedRxIds.includes(item.rxId) : false);
              const pinFull = !isPinned && pinnedCount >= 6;

              return (
                <div key={item.id} className="tool-row">
                  <div className="tool-meta">
                    <div className="tool-title-line">
                      <span className="tool-name">
                        <GlossaryText
                          text={item.label}
                          terms={glossaryTerms}
                          onSelectTerm={onSelectTerm}
                        />
                      </span>
                      <span className="skill-level-pill">
                        {item.category === 'rx' ? 'Rx' : item.category}
                      </span>
                      <span className="skill-level-pill">
                        {item.timeCostMinutes}m
                      </span>
                      {isPinned && (
                        <span className="skill-level-pill skill-level-pill--mastered">
                          Slot {pinnedIdx + 1}
                        </span>
                      )}
                      {isDone && (
                        <span className="skill-level-pill skill-level-pill--mastered">
                          {item.category === 'rx' ? 'In Plan' : 'Recorded'}
                        </span>
                      )}
                    </div>
                    <span className="tool-sub">
                      <GlossaryText
                        text={item.description}
                        terms={glossaryTerms}
                        onSelectTerm={onSelectTerm}
                      />
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={`btn btn--sm ${isPinned ? 'btn--primary' : ''}`}
                      disabled={pinFull}
                      title={
                        pinFull
                          ? 'Unpin a slot first (max 6 pinned slots)'
                          : isPinned
                            ? 'Remove from Bottom Hotbar'
                            : 'Pin to Bottom Hotbar'
                      }
                      onClick={() => onTogglePin(item.id)}
                    >
                      {isPinned ? (
                        <PinOff size={13} aria-hidden="true" />
                      ) : (
                        <Pin size={13} aria-hidden="true" />
                      )}
                      <span>{isPinned ? 'Pinned' : 'Pin'}</span>
                    </button>

                    <button
                      type="button"
                      className="btn btn--sm"
                      onClick={() => {
                        if (!onTablet) onClose();
                        onActivateItem(item);
                      }}
                    >
                      <Play size={13} aria-hidden="true" />
                      <span>{item.category === 'rx' ? 'Queue Rx' : 'Run'}</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
  );
  if (onTablet) return open ? (
    <aside className="room-workspace" aria-label="Lab orders and medications">
      <header><h2>Lab orders &amp; medications</h2>
        <button className="btn" onClick={onTablet}>Back to tablet</button>
      </header>
      {content}
    </aside>
  ) : null;
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      wide
      title="All Tests, Labs & Treatments — Customize Hotbar"
      subtitle={`Pin up to 6 favorites to your Bottom Hotbar (${pinnedCount}/6 pinned) or equip/order directly.`}
      footer={<>
        <button type="button" className="btn btn--primary" onClick={onClose}>
          Done
        </button>
      </>}
    >
      {content}
    </ModalDialog>
  );
};
