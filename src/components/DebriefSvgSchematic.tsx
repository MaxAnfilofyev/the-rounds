import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import type { CaseFile } from '../types/rounds';

interface DebriefSvgSchematicProps {
  debrief: CaseFile['svg_debrief'];
}

/**
 * Splits a clinical label into explicit balanced lines of <= 4 words each
 * (preferring 2-3 words per line) so <tspan> nodes never clip or overflow.
 */
function splitToLines(text: string): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length <= 2) return [words.join(' ')];
  if (words.length <= 4) {
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  }
  // Safety cap: chunk into groups of at most 3 words
  const lines: string[] = [];
  for (let i = 0; i < words.length; i += 3) {
    lines.push(words.slice(i, i + 3).join(' '));
  }
  return lines.slice(0, 2);
}

/**
 * Deterministic Two-Panel Side-by-Side SVG Debrief ($0 API cost).
 * Strictly obeys Calm Botanical Print-Journal anti-clipping legibility rules:
 * - Warm paper background (#fbfaf5)
 * - Soft jade (#056854) left baseline vs. muted ochre (#a04f24) right mechanism
 * - >= 18px font size (19px bold nodes, 22px panel headers, 18px subtitles)
 * - >= 16px box padding (84px box height, 384px box width)
 * - >= 24px gap between boxes (36px vertical arrow gap, 56px panel gap)
 * - Max 4 words per line with explicit <tspan> breaks
 */
export const DebriefSvgSchematic: React.FC<DebriefSvgSchematicProps> = ({
  debrief,
}) => {
  const frame = useRef<HTMLElement>(null);
  const [stacked, setStacked] = useState(false);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setStacked(entry.contentRect.width < 580));
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);
  const titleId = useId();
  const descId = useId();
  const jadeArrowId = useId();
  const ochreArrowId = useId();

  const leftNodes = debrief.left_panel.nodes.slice(0, 5);
  const rightNodes = debrief.right_panel.nodes.slice(0, 5);
  const maxNodes = Math.max(leftNodes.length, rightNodes.length, 3);

  const boxWidth = 384;
  const boxHeight = 84;
  const verticalGap = 36; // >= 24px strictly enforced
  const firstNodeY = 136;
  const panelWidth = 456;
  const leftPanelX = stacked ? 6 : 36;
  const panelGap = 56; // >= 24px strictly enforced
  const rightPanelX = stacked ? leftPanelX : leftPanelX + panelWidth + panelGap;
  const svgWidth = rightPanelX + panelWidth + leftPanelX;

  const panelHeight =
    firstNodeY - 24 + maxNodes * boxHeight + (maxNodes - 1) * verticalGap + 38;
  const secondRow = stacked ? panelHeight + 24 : 0;
  const svgHeight = panelHeight + 48 + secondRow;

  const renderPanel = (
    panel: CaseFile['svg_debrief']['left_panel'],
    nodes: string[],
    panelX: number,
    accent: string,
    softFill: string,
    strokeTint: string,
    arrowMarkerId: string,
  ) => {
    const centerX = panelX + panelWidth / 2;
    const boxX = panelX + (panelWidth - boxWidth) / 2;

    return (
      <g>
        {/* Panel Outer Archival Card */}
        <rect
          x={panelX}
          y={24}
          width={panelWidth}
          height={panelHeight}
          rx={14}
          fill="#fffefb"
          stroke={strokeTint}
          strokeWidth={2}
        />

        {/* Top Accent Rule */}
        <rect
          x={panelX + 24}
          y={24}
          width={panelWidth - 48}
          height={4}
          rx={2}
          fill={accent}
        />

        {/* Panel Heading (>= 18px) */}
        <text
          x={centerX}
          y={68}
          textAnchor="middle"
          fill="#112f2b"
          fontFamily="Newsreader, Georgia, serif"
          fontSize={23}
          fontWeight={700}
        >
          {panel.label}
        </text>

        <text
          x={centerX}
          y={96}
          textAnchor="middle"
          fill={accent}
          fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
          fontSize={18}
          fontWeight={600}
        >
          {panel.subtitle}
        </text>

        <line
          x1={panelX + 36}
          y1={114}
          x2={panelX + panelWidth - 36}
          y2={114}
          stroke="#d9d3c1"
          strokeWidth={1.5}
        />

        {/* Stacked Labeled Nodes + Directional Arrows */}
        {nodes.map((nodeText, idx) => {
          const y = firstNodeY + idx * (boxHeight + verticalGap);
          const lines = splitToLines(nodeText);
          const textStartY =
            lines.length === 1 ? y + boxHeight / 2 + 7 : y + boxHeight / 2 - 5;

          return (
            <g key={`${panel.label}-${idx}`}>
              <rect
                x={boxX}
                y={y}
                width={boxWidth}
                height={boxHeight}
                rx={10}
                fill={softFill}
                stroke={accent}
                strokeWidth={2}
              />

              {/* Step Numeral Badge */}
              <circle
                cx={boxX + 28}
                cy={y + boxHeight / 2}
                r={15}
                fill={accent}
              />
              <text
                x={boxX + 28}
                y={y + boxHeight / 2 + 6}
                textAnchor="middle"
                fill="#fbfaf5"
                fontFamily="JetBrains Mono, monospace"
                fontSize={18}
                fontWeight={700}
              >
                {idx + 1}
              </text>

              {/* Node Text (>= 18px bold, explicit <tspan> breaks, max 4 words/line) */}
              <text
                x={boxX + 58 + (boxWidth - 76) / 2}
                y={textStartY}
                textAnchor="middle"
                fill="#112f2b"
                fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
                fontSize={19}
                fontWeight={700}
              >
                {lines.map((line, lineIdx) => (
                  <tspan
                    key={lineIdx}
                    x={boxX + 58 + (boxWidth - 76) / 2}
                    dy={lineIdx === 0 ? 0 : 25}
                  >
                    {line}
                  </tspan>
                ))}
              </text>

              {/* Directional Arrow inside 36px gap */}
              {idx < nodes.length - 1 && (
                <line
                  x1={centerX}
                  y1={y + boxHeight + 4}
                  x2={centerX}
                  y2={y + boxHeight + verticalGap - 8}
                  stroke={accent}
                  strokeWidth={2.5}
                  markerEnd={`url(#${arrowMarkerId})`}
                />
              )}
            </g>
          );
        })}
      </g>
    );
  };

  return (
    <figure ref={frame} className="debrief-svg-frame" style={{ margin: '0.85rem 0 1.15rem' }}>
      <svg
        role="img"
        aria-labelledby={`${titleId} ${descId}`}
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        width="100%"
        style={{ height: 'auto', display: 'block' }}
      >
        <title id={titleId}>{debrief.title}</title>
        <desc id={descId}>{debrief.caption}</desc>

        <defs>
          <marker
            id={jadeArrowId}
            viewBox="0 0 12 12"
            refX={10}
            refY={6}
            markerWidth={9}
            markerHeight={9}
            orient="auto"
          >
            <path d="M 1 1 L 11 6 L 1 11 z" fill="#056854" />
          </marker>
          <marker
            id={ochreArrowId}
            viewBox="0 0 12 12"
            refX={10}
            refY={6}
            markerWidth={9}
            markerHeight={9}
            orient="auto"
          >
            <path d="M 1 1 L 11 6 L 1 11 z" fill="#a04f24" />
          </marker>
        </defs>

        {/* Warm Paper Archival Background */}
        <rect x={0} y={0} width={svgWidth} height={svgHeight} rx={12} fill="#fbfaf5" />

        {/* Left Panel — Normal / Baseline (Soft Jade #056854) */}
        {renderPanel(
          debrief.left_panel,
          leftNodes,
          leftPanelX,
          '#056854',
          '#e6f2ee',
          '#9ec8bc',
          jadeArrowId,
        )}

        {/* Center Editorial VS Divider */}
        {!stacked && <g aria-hidden="true">
          <line
            x1={leftPanelX + panelWidth + panelGap / 2}
            y1={84}
            x2={leftPanelX + panelWidth + panelGap / 2}
            y2={svgHeight - 64}
            stroke="#d9d3c1"
            strokeWidth={1.5}
            strokeDasharray="6 6"
          />
          <circle
            cx={leftPanelX + panelWidth + panelGap / 2}
            cy={svgHeight / 2}
            r={20}
            fill="#fbfaf5"
            stroke="#bfb7a1"
            strokeWidth={1.5}
          />
          <text
            x={leftPanelX + panelWidth + panelGap / 2}
            y={svgHeight / 2 + 6}
            textAnchor="middle"
            fill="#395550"
            fontFamily="Newsreader, Georgia, serif"
            fontSize={18}
            fontStyle="italic"
            fontWeight={600}
          >
            vs
          </text>
        </g>}

        {/* Right Panel — Pathologic / Confirmed Cause (Muted Ochre #a04f24) */}
        <g transform={"translate(0 " + secondRow + ")"}>
        {renderPanel(
          debrief.right_panel,
          rightNodes,
          rightPanelX,
          '#a04f24',
          '#f9ebe2',
          '#ddb199',
          ochreArrowId,
        )}
        </g>
      </svg>

      <figcaption
        style={{
          marginBlockStart: '0.6rem',
          fontSize: '0.84rem',
          color: 'var(--ink-muted)',
          textAlign: 'center',
        }}
      >
        {debrief.caption}
      </figcaption>
    </figure>
  );
};
