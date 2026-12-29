import { MessageCircle, Stethoscope, Hand, Tablet, Eye } from 'lucide-react';

const controls = [
  ['Talk', MessageCircle],
  ['Examine', Hand],
  ['Tools', Stethoscope],
  ['Views', Eye],
  ['Tablet', Tablet],
] as const;

type Control = typeof controls[number][0];

export function VisitToolbar({ ready, select, expanded, guide, highlight, compact }: {
  ready: boolean;
  select: (name: Control) => void;
  expanded?: (name: Control) => boolean;
  guide?: string;
  highlight?: string;
  compact?: boolean;
}) {
  return (
    <nav aria-label="3D visit">
      {controls.map(([name, Icon]) => compact && name === 'Tablet' ? null : (
        <button key={name} disabled={!ready || (guide !== undefined && name !== guide)}
          aria-expanded={expanded?.(name)} aria-current={(guide ?? highlight) === name ? 'step' : undefined}
          onClick={() => select(name)}>
          <Icon size={19} />
          {name}
        </button>
      ))}
    </nav>
  );
}
