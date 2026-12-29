import * as React from 'react';
import { motion } from 'motion/react';
import type { ComponentBucket } from '../../../lib/traces/trace1202';

export interface GraphComponentStageProps {
  s: string;
  pairs: [number, number][];
  phase: 'init' | 'union' | 'group' | 'place' | 'return';
  activeEdgeIdx: number;
  parent: number[];
  roots: number[];
  buckets: ComponentBucket[];
  activeRoot: number | null;
  resultChars: string[];
  isReturn: boolean;
}

const COMP_PALETTE = [
  { border: 'var(--sky-border)', bg: 'var(--sky-surface)', ink: 'var(--sky-ink)' },
  { border: 'var(--pink-border)', bg: 'var(--pink-surface)', ink: 'var(--pink-ink)' },
  { border: 'var(--emerald-border)', bg: 'var(--emerald-surface)', ink: 'var(--emerald-ink)' },
  { border: 'var(--diff-med-ink)', bg: 'var(--diff-med-bg)', ink: 'var(--diff-med-ink)' },
];

export default function GraphComponentStage({
  s,
  pairs,
  phase,
  activeEdgeIdx,
  parent,
  roots,
  buckets,
  activeRoot,
  resultChars,
  isReturn,
}: GraphComponentStageProps) {
  const n = s.length;

  // Deterministic circular/arc node positions in a crisp 520x168 SVG canvas
  const svgW = 520;
  const svgH = 168;
  const positions = React.useMemo(() => {
    const cx = svgW / 2;
    const cy = 92;
    const ry = n <= 3 ? 44 : 54;
    return Array.from({ length: n }, (_, i) => {
      const angle = Math.PI + (n === 1 ? 0 : (i / (n - 1)) * Math.PI);
      // Slight alternating stagger so edges between non-adjacent indices never overlap horizontally
      const yOffset = i % 2 === 0 ? -16 : 16;
      const x = n <= 2 ? cx + (i === 0 ? -90 : 90) : 64 + (i * (svgW - 128)) / (n - 1);
      const y = n <= 4 ? cy + yOffset : cy + Math.sin(angle * 1.4) * (ry * 0.45) + yOffset * 0.6;
      return { x, y };
    });
  }, [n]);

  // Stable component color index per root
  const rootColorMap = React.useMemo(() => {
    const uniqueRoots = Array.from(new Set(roots)).sort((a, b) => a - b);
    const map = new Map<number, (typeof COMP_PALETTE)[number]>();
    uniqueRoots.forEach((r, idx) => {
      map.set(r, COMP_PALETTE[idx % COMP_PALETTE.length]);
    });
    return map;
  }, [roots]);

  return (
    <div className="flex-1 flex flex-col justify-center gap-4">
      {/* Top SVG Index Graph */}
      <div
        className="rounded-xl border p-3 overflow-x-auto"
        style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
      >
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="mx-auto block w-full max-w-[540px] h-[168px]"
          role="img"
          aria-label="并查集下标连通分量图"
          data-uf-graph="true"
        >
          {/* Undirected Swap Edges */}
          {pairs.map(([u, v], idx) => {
            const p1 = positions[u];
            const p2 = positions[v];
            if (!p1 || !p2) return null;
            const processed = idx <= activeEdgeIdx;
            const isCurrent = phase === 'union' && idx === activeEdgeIdx;
            const midX = (p1.x + p2.x) / 2;
            const dist = Math.abs(p2.x - p1.x);
            const curveY = Math.min(p1.y, p2.y) - Math.min(58, 22 + dist * 0.14);
            const d = `M ${p1.x} ${p1.y} Q ${midX} ${curveY} ${p2.x} ${p2.y}`;
            const compStyle = rootColorMap.get(roots[u]);

            return (
              <g key={`edge-${u}-${v}-${idx}`}>
                <path
                  d={d}
                  fill="none"
                  stroke={
                    isCurrent
                      ? 'var(--sky-border)'
                      : processed
                        ? compStyle?.border ?? 'var(--hairline-strong)'
                        : 'var(--hairline-strong)'
                  }
                  strokeWidth={isCurrent ? 3 : processed ? 2.2 : 1.5}
                  strokeDasharray={processed ? undefined : '5 4'}
                  opacity={processed ? 0.92 : 0.45}
                />
                {isCurrent && (
                  <text
                    x={midX}
                    y={Math.max(14, curveY + 8)}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="600"
                    fill="var(--sky-ink)"
                  >
                    union({u},{v})
                  </text>
                )}
              </g>
            );
          })}

          {/* Nodes (index + char) */}
          {s.split('').map((ch, i) => {
            const pos = positions[i];
            const root = roots[i];
            const pal = rootColorMap.get(root) ?? COMP_PALETTE[0];
            const isActiveGroup = activeRoot !== null && root === activeRoot;
            const shownChar = resultChars[i] || ch;
            const placed = Boolean(resultChars[i]);

            return (
              <g key={`node-${i}`} transform={`translate(${pos.x}, ${pos.y})`}>
                <circle
                  r={isActiveGroup ? 27 : 24}
                  fill={isReturn || placed ? 'var(--emerald-surface)' : pal.bg}
                  stroke={isReturn || placed ? 'var(--emerald-border)' : pal.border}
                  strokeWidth={isActiveGroup ? 3 : 2}
                />
                <text
                  y="-1"
                  textAnchor="middle"
                  fontSize="16"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                  fill="var(--ink)"
                >
                  {shownChar}
                </text>
                <text
                  y="14"
                  textAnchor="middle"
                  fontSize="10.5"
                  fontFamily="JetBrains Mono, monospace"
                  fill={isReturn || placed ? 'var(--emerald-ink)' : pal.ink}
                >
                  [{i}]
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Bottom Dual Strip: parent[] Union-Find Array + Grouped Sorted Buckets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div
          className="rounded-xl border px-3.5 py-3 space-y-2"
          style={{ borderColor: 'var(--hairline)', background: 'var(--surface)' }}
        >
          <div className="flex items-center justify-between text-[12px] font-mono" style={{ color: 'var(--muted)' }}>
            <span>parent[] 并查集数组</span>
            <span>原串 "{s}"</span>
          </div>
          <div className="flex flex-wrap gap-1.5 font-mono text-[12.5px] tabular-nums">
            {parent.map((p, i) => {
              const pal = rootColorMap.get(roots[i]) ?? COMP_PALETTE[0];
              return (
                <span
                  key={`par-${i}`}
                  className="rounded-lg border px-2 py-0.5"
                  style={{ borderColor: pal.border, background: pal.bg, color: pal.ink }}
                >
                  {i}→{p}
                </span>
              );
            })}
          </div>
        </div>

        <div
          className="rounded-xl border px-3.5 py-3 space-y-2"
          style={{ borderColor: 'var(--hairline)', background: 'var(--surface)' }}
        >
          <div className="flex items-center justify-between text-[12px] font-mono" style={{ color: 'var(--muted)' }}>
            <span>分量组内排序与回填</span>
            <span style={{ color: isReturn ? 'var(--emerald-ink)' : 'var(--ink)' }}>
              res = "{resultChars.map((c) => c || '_').join('')}"
            </span>
          </div>

          {buckets.length === 0 ? (
            <p className="font-mono text-[12px]" style={{ color: 'var(--ghost)' }}>
              阶段 1 合并连通分量中…
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5 font-mono text-[12px]">
              {buckets.map((b) => {
                const pal = rootColorMap.get(b.root) ?? COMP_PALETTE[0];
                const highlight = activeRoot === b.root;
                return (
                  <motion.span
                    key={`b-${b.root}`}
                    animate={{ scale: highlight ? 1.04 : 1 }}
                    className="rounded-lg border px-2.5 py-1"
                    style={{
                      borderColor: b.sorted ? 'var(--emerald-border)' : pal.border,
                      background: b.sorted ? 'var(--emerald-surface)' : pal.bg,
                      color: b.sorted ? 'var(--emerald-ink)' : pal.ink,
                    }}
                  >
                    [{b.indices.join(',')}] → "{b.chars.join('')}"
                  </motion.span>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
