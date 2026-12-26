import React from 'react';

/**
 * Delicate botanical corner leaf sprig ornament inspired by archival
 * medical print-journals (decorative only, hidden from screen readers).
 */
export const LeafSprig: React.FC<{ flip?: boolean; className?: string }> = ({
  flip = false,
  className = '',
}) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 64 34"
    className={`leaf-sprig ${className}`}
    style={flip ? { transform: 'scaleX(-1)' } : undefined}
  >
    <path
      d="M4 30 C16 22 30 14 56 6"
      fill="none"
      stroke="#49685d"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <path
      d="M16 23 C12 14 16 8 24 8 C23 16 20 20 16 23 Z"
      fill="#8ea89c"
      fillOpacity="0.42"
      stroke="#3b5a50"
      strokeWidth="1"
    />
    <path
      d="M29 16 C27 8 33 4 40 5 C38 11 34 14 29 16 Z"
      fill="#8ea89c"
      fillOpacity="0.38"
      stroke="#3b5a50"
      strokeWidth="1"
    />
    <path
      d="M23 20 C29 24 35 23 39 18 C32 17 27 18 23 20 Z"
      fill="#8ea89c"
      fillOpacity="0.32"
      stroke="#3b5a50"
      strokeWidth="1"
    />
    <path
      d="M42 11 C46 14 52 13 56 9 C50 8 46 9 42 11 Z"
      fill="#8ea89c"
      fillOpacity="0.32"
      stroke="#3b5a50"
      strokeWidth="1"
    />
  </svg>
);

export type PortraitId =
  | 'attending_chen'
  | 'patient_leo'
  | 'mom_elena'
  | 'ma_jordan'
  | 'rn_chloe'
  | 'pharm_samir'
  | 'icu_priya'
  | 'science_noor';

/**
 * Calm editorial botanical line-and-wash character portraits for the
 * single-row Communications & Team portrait strip.
 */
export const CharacterPortrait: React.FC<{ id: PortraitId; size?: number }> = ({
  id,
  size = 46,
}) => {
  const renderFace = () => {
    switch (id) {
      case 'attending_chen':
        return (
          <>
            <rect width="64" height="64" rx="10" fill="#eef3ee" />
            {/* White coat & stethoscope */}
            <path d="M12 64 C14 48 22 44 32 44 C42 44 50 48 52 64 Z" fill="#fffefb" stroke="#112f2b" strokeWidth="1.6" />
            <path d="M24 46 C24 55 40 55 40 46" fill="none" stroke="#056854" strokeWidth="2.2" />
            {/* Hair + bun */}
            <circle cx="32" cy="14" r="7" fill="#233632" />
            <path d="M19 29 C19 15 45 15 45 29 C45 35 42 39 32 39 C22 39 19 35 19 29 Z" fill="#233632" />
            {/* Face */}
            <ellipse cx="32" cy="28" rx="10.5" ry="11.5" fill="#f3d8c4" stroke="#112f2b" strokeWidth="1.5" />
            {/* Glasses */}
            <circle cx="27.5" cy="28" r="3.2" fill="none" stroke="#112f2b" strokeWidth="1.2" />
            <circle cx="36.5" cy="28" r="3.2" fill="none" stroke="#112f2b" strokeWidth="1.2" />
            <line x1="30.7" y1="28" x2="33.3" y2="28" stroke="#112f2b" strokeWidth="1.2" />
            <path d="M29 34 Q32 36.2 35 34" fill="none" stroke="#112f2b" strokeWidth="1.3" strokeLinecap="round" />
          </>
        );
      case 'patient_leo':
        return (
          <>
            <rect width="64" height="64" rx="10" fill="#e6f2ee" />
            {/* Casual heather-beige sweater */}
            <path d="M12 64 C14 50 22 46 32 46 C42 46 50 50 52 64 Z" fill="#dfd4be" stroke="#112f2b" strokeWidth="1.6" />
            <path d="M25 46 Q32 51 39 46" fill="none" stroke="#112f2b" strokeWidth="1.3" />
            {/* Face & warm flushed cheeks */}
            <ellipse cx="32" cy="31" rx="11" ry="12" fill="#f2d1bc" stroke="#112f2b" strokeWidth="1.5" />
            {/* Hair */}
            <path d="M21 29 C21 15 43 15 43 29 C38 23 26 23 21 29 Z" fill="#4f3728" stroke="#112f2b" strokeWidth="1.3" />
            <circle cx="28" cy="31.5" r="1.4" fill="#112f2b" />
            <circle cx="36" cy="31.5" r="1.4" fill="#112f2b" />
            <ellipse cx="25.5" cy="35.2" rx="2.8" ry="1.4" fill="#d97b62" opacity="0.45" />
            <ellipse cx="38.5" cy="35.2" rx="2.8" ry="1.4" fill="#d97b62" opacity="0.45" />
            <path d="M29.5 38 Q32 39.2 34.5 38" fill="none" stroke="#112f2b" strokeWidth="1.3" strokeLinecap="round" />
          </>
        );
      case 'mom_elena':
        return (
          <>
            <rect width="64" height="64" rx="10" fill="#eef3ef" />
            {/* Cardigan / top */}
            <path d="M12 64 C14 48 22 44 32 44 C42 44 50 48 52 64 Z" fill="#5e7f74" stroke="#112f2b" strokeWidth="1.6" />
            <path d="M27 45 L32 54 L37 45" fill="#fbfaf5" stroke="#112f2b" strokeWidth="1.2" />
            {/* Hair */}
            <path d="M19 29 C19 13 45 13 45 30 L44 45 L20 45 Z" fill="#3a2f2a" />
            {/* Face */}
            <ellipse cx="32" cy="29" rx="10.2" ry="11.2" fill="#f1d0ba" stroke="#112f2b" strokeWidth="1.5" />
            <path d="M22 25 C26 20 38 20 42 25" fill="none" stroke="#3a2f2a" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="28.2" cy="29" r="1.35" fill="#112f2b" />
            <circle cx="35.8" cy="29" r="1.35" fill="#112f2b" />
            <path d="M29 34.5 Q32 36.8 35 34.5" fill="none" stroke="#112f2b" strokeWidth="1.3" strokeLinecap="round" />
          </>
        );
      case 'ma_jordan':
        return (
          <>
            <rect width="64" height="64" rx="10" fill="#eef2eb" />
            {/* Scrubs */}
            <path d="M12 64 C14 48 22 44 32 44 C42 44 50 48 52 64 Z" fill="#6b9386" stroke="#112f2b" strokeWidth="1.6" />
            <path d="M26 45 L32 52 L38 45" fill="none" stroke="#112f2b" strokeWidth="1.5" />
            {/* Nurse cap */}
            <path d="M21 20 L24 12 L40 12 L43 20 Z" fill="#fffefb" stroke="#112f2b" strokeWidth="1.4" />
            <path d="M32 14 V18 M30 16 H34" stroke="#056854" strokeWidth="1.5" />
            <ellipse cx="32" cy="29" rx="10" ry="11" fill="#f0d1bc" stroke="#112f2b" strokeWidth="1.5" />
            <circle cx="28.5" cy="28.5" r="1.4" fill="#112f2b" />
            <circle cx="35.5" cy="28.5" r="1.4" fill="#112f2b" />
            <path d="M28.5 34.5 Q32 37 35.5 34.5" fill="none" stroke="#112f2b" strokeWidth="1.3" strokeLinecap="round" />
          </>
        );
      case 'rn_chloe':
        return (
          <>
            <rect width="64" height="64" rx="10" fill="#eceae1" />
            <path d="M12 64 C14 49 22 45 32 45 C42 45 50 49 52 64 Z" fill="#95a39e" stroke="#395550" strokeWidth="1.5" />
            <path d="M20 27 C20 14 44 14 44 27 L44 38 L20 38 Z" fill="#524a44" />
            <ellipse cx="32" cy="28" rx="9.8" ry="10.8" fill="#ecd5c5" stroke="#395550" strokeWidth="1.4" />
            <circle cx="28.5" cy="28" r="1.3" fill="#395550" />
            <circle cx="35.5" cy="28" r="1.3" fill="#395550" />
            <line x1="29" y1="34" x2="35" y2="34" stroke="#395550" strokeWidth="1.3" strokeLinecap="round" />
          </>
        );
      case 'pharm_samir':
        return (
          <>
            <rect width="64" height="64" rx="10" fill="#f5efe6" />
            <path d="M12 64 C14 48 22 44 32 44 C42 44 50 48 52 64 Z" fill="#fffefb" stroke="#112f2b" strokeWidth="1.6" />
            <path d="M27 45 L32 54 L37 45" fill="#d9e6e1" stroke="#112f2b" strokeWidth="1.2" />
            <path d="M21 25 C21 14 43 14 43 25 C40 20 24 20 21 25 Z" fill="#2c2a28" />
            <ellipse cx="32" cy="28.5" rx="10" ry="11" fill="#d9b092" stroke="#112f2b" strokeWidth="1.5" />
            <rect x="24" y="25.5" width="6.5" height="4.5" rx="1.5" fill="none" stroke="#112f2b" strokeWidth="1.2" />
            <rect x="33.5" y="25.5" width="6.5" height="4.5" rx="1.5" fill="none" stroke="#112f2b" strokeWidth="1.2" />
            <line x1="30.5" y1="27.5" x2="33.5" y2="27.5" stroke="#112f2b" strokeWidth="1.2" />
            <path d="M28.5 34.5 Q32 36.8 35.5 34.5" fill="none" stroke="#112f2b" strokeWidth="1.3" strokeLinecap="round" />
          </>
        );
      case 'icu_priya':
        return (
          <>
            <rect width="64" height="64" rx="10" fill="#e9f0ec" />
            <path d="M12 64 C14 48 22 44 32 44 C42 44 50 48 52 64 Z" fill="#2f5d54" stroke="#112f2b" strokeWidth="1.6" />
            <path d="M20 28 C20 14 44 14 44 28 C44 34 42 40 32 40 C22 40 20 34 20 28 Z" fill="#1f1e1d" />
            <ellipse cx="32" cy="28.5" rx="9.8" ry="10.8" fill="#cfa07f" stroke="#112f2b" strokeWidth="1.5" />
            <circle cx="28.5" cy="28" r="1.4" fill="#112f2b" />
            <circle cx="35.5" cy="28" r="1.4" fill="#112f2b" />
            <path d="M28.5 34 Q32 36.4 35.5 34" fill="none" stroke="#112f2b" strokeWidth="1.3" strokeLinecap="round" />
          </>
        );
      case 'science_noor':
        return (
          <>
            <rect width="64" height="64" rx="10" fill="#edf4f0" />
            {/* Botanical scarf / lab jacket */}
            <path d="M10 64 C13 48 21 44 32 44 C43 44 51 48 54 64 Z" fill="#fbfaf5" stroke="#112f2b" strokeWidth="1.6" />
            <path d="M23 45 C26 53 38 53 41 45 L39 64 L25 64 Z" fill="#056854" fillOpacity="0.22" stroke="#056854" strokeWidth="1.2" />
            {/* Soft jade headwrap / hijab framing face */}
            <path d="M18 32 C17 13 47 13 46 32 C46 41 41 46 32 46 C23 46 18 41 18 32 Z" fill="#3b6d61" stroke="#112f2b" strokeWidth="1.5" />
            {/* Face */}
            <ellipse cx="32" cy="29.5" rx="9.6" ry="10.6" fill="#e2be9e" stroke="#112f2b" strokeWidth="1.4" />
            {/* Delicate round scholarly spectacles */}
            <circle cx="28" cy="29" r="3" fill="none" stroke="#112f2b" strokeWidth="1.15" />
            <circle cx="36" cy="29" r="3" fill="none" stroke="#112f2b" strokeWidth="1.15" />
            <line x1="31" y1="29" x2="33" y2="29" stroke="#112f2b" strokeWidth="1.15" />
            <path d="M29 34.8 Q32 37.2 35 34.8" fill="none" stroke="#112f2b" strokeWidth="1.3" strokeLinecap="round" />
          </>
        );
    }
  };

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      style={{ borderRadius: '8px', flexShrink: 0 }}
    >
      {renderFace()}
    </svg>
  );
};
