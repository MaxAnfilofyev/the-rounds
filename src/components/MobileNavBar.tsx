import React from 'react';
import { MessageSquare, NotebookPen, Stethoscope } from 'lucide-react';

export type MobilePaneId = 'room' | 'talk' | 'notes';

interface MobileNavBarProps {
  activePane: MobilePaneId;
  onSelectPane: (pane: MobilePaneId) => void;
  hasAttendingAlert: boolean;
  notesCount: number;
}

export const MobileNavBar: React.FC<MobileNavBarProps> = ({
  activePane,
  onSelectPane,
  hasAttendingAlert,
  notesCount,
}) => {
  return (
    <nav
      className="mobile-bottom-nav"
      role="tablist"
      aria-label="Mobile workspace panes"
    >
      <button
        type="button"
        role="tab"
        aria-selected={activePane === 'room'}
        className={`mobile-nav-tab ${activePane === 'room' ? 'mobile-nav-tab--active' : ''}`}
        onClick={() => onSelectPane('room')}
      >
        <Stethoscope size={19} aria-hidden="true" />
        <span>Room</span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activePane === 'talk'}
        className={`mobile-nav-tab ${activePane === 'talk' ? 'mobile-nav-tab--active' : ''}`}
        onClick={() => onSelectPane('talk')}
      >
        <span className="mobile-nav-icon-wrap">
          <MessageSquare size={19} aria-hidden="true" />
          {hasAttendingAlert && (
            <span
              className="mobile-nav-dot"
              aria-label="Attending prompt waiting"
            />
          )}
        </span>
        <span>Talk</span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activePane === 'notes'}
        className={`mobile-nav-tab ${activePane === 'notes' ? 'mobile-nav-tab--active' : ''}`}
        onClick={() => onSelectPane('notes')}
      >
        <span className="mobile-nav-icon-wrap">
          <NotebookPen size={19} aria-hidden="true" />
          {notesCount > 0 && (
            <span className="mobile-nav-count">{notesCount}</span>
          )}
        </span>
        <span>Notes</span>
      </button>
    </nav>
  );
};
