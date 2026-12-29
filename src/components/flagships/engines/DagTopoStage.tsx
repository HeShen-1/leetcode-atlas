import * as React from 'react';
import { motion } from 'motion/react';
import type { DagMaskEntry } from '../../../lib/traces/trace3530';

export interface DagTopoStageProps {
  id: string;
  n: number;
  edges: [number, number][];
  score: number[];
  pre: number[];
  mask: number;
  pos: number;
  candidateNode: number | null;
  nextMask: number | null;
  unlockedNodes: number[];
  dpEntries: DagMaskEntry[];
  bestOrder: number[];
  isReturn: boolean;
}

function fmtMask(mask: number, n: number): string {
  return mask.toString(2).padStart(n, '0');
}

export default function DagTopoStage({
  id,
  n,
  edges,
  score,
  pre,
  mask,
  pos,
  candidateNode,
  nextMask,
  unlockedNodes,
  dpEntries,
  bestOrder,
  isReturn,
}: DagTopoStageProps) {
  const svgW = 520;
  const svgH = 186;

  // Compute deterministic topological depth layers (left -> right)
  const positions = React.useMemo(() => {
    const depth = Array(n).fill(0);
    for (let iter = 0; iter < n; iter++) {
      for (const [u, v] of edges) {
        if (depth[v] <= depth[u]) depth[v] = depth[u] + 1;
      }
    }
    const maxDepth = Math.max(0, ...depth);
    const layers: number[][] = Array.from({ length: maxDepth + 1 }, () => []);
    for (let i = 0; i < n; i++) layers[depth[i]].push(i);

    const coords: { x: number; y: number }[] = Array(n);
    layers.forEach((nodesInLayer, d) => {
      const x =
        maxDepth === 0 ? svgW / 2 : 84 + (d * (svgW - 168)) / maxDepth;
      nodesInLayer.forEach((nodeId, idx) => {
        const y =
          nodesInLayer.length === 1
            ? svgH / 2
            : 46 + (idx * (svgH - 92)) / (nodesInLayer.length - 1);
        coords[nodeId] = { x, y };
      });
    });
    return coords;
  }, [n, edges]);

  const unlockedSet = React.useMemo(() => new Set(unlockedNodes), [unlockedNodes]);

  return (
    <div className="flex-1 flex flex-col justify-center gap-4">
      {/* Layered SVG DAG */}
      <div
        className="rounded-xl border p-3 overflow-x-auto"
        style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
      >
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="mx-auto block w-full max-w-[540px] h-[186px]"
          role="img"
          aria-label="DAG 拓扑排序状态图"
          data-dag-graph="true"
        >
          <defs>
            <marker
              id={`dag-arrow-ok-${id}`}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--emerald-border)" />
            </marker>
            <marker
              id={`dag-arrow-block-${id}`}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--pink-border)" />
            </marker>
          </defs>

          {/* Directed Edges u -> v */}
          {edges.map(([u, v], idx) => {
            const p1 = positions[u];
            const p2 = positions[v];
            if (!p1 || !p2) return null;
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const len = Math.hypot(dx, dy) || 1;
            const r = 30;
            const x1 = p1.x + (dx / len) * r;
            const y1 = p1.y + (dy / len) * r;
            const x2 = p2.x - (dx / len) * (r + 4);
            const y2 = p2.y - (dy / len) * (r + 4);

            const uPlaced = (mask & (1 << u)) !== 0;

            return (
              <line
                key={`e-${u}-${v}-${idx}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={uPlaced ? 'var(--emerald-border)' : 'var(--pink-border)'}
                strokeWidth={uPlaced ? 2.4 : 1.8}
                strokeDasharray={uPlaced ? undefined : '5 4'}
                markerEnd={
                  uPlaced ? `url(#dag-arrow-ok-${id})` : `url(#dag-arrow-block-${id})`
                }
                opacity={uPlaced ? 0.9 : 0.68}
              />
            );
          })}

          {/* DAG Nodes */}
          {Array.from({ length: n }, (_, u) => {
            const p = positions[u];
            if (!p) return null;
            const placed = (mask & (1 << u)) !== 0;
            const isCandidate = candidateNode === u;
            const unlocked = unlockedSet.has(u);

            let stroke = 'var(--pink-border)';
            let fill = 'var(--pink-surface)';
            let subInk = 'var(--pink-ink)';
            let statusTag = '前置未满';

            if (placed) {
              stroke = 'var(--emerald-border)';
              fill = 'var(--emerald-surface)';
              subInk = 'var(--emerald-ink)';
              const ordIdx = bestOrder.indexOf(u);
              statusTag = isReturn && ordIdx >= 0 ? `第${ordIdx + 1}位` : '已排';
            } else if (isCandidate) {
              stroke = 'var(--sky-border)';
              fill = 'var(--sky-surface)';
              subInk = 'var(--sky-ink)';
              statusTag = `+${pos}×${score[u]}`;
            } else if (unlocked) {
              stroke = 'var(--sky-border)';
              fill = 'var(--surface)';
              subInk = 'var(--sky-ink)';
              statusTag = '已解锁';
            }

            return (
              <g key={`n-${u}`} transform={`translate(${p.x}, ${p.y})`}>
                <circle
                  r={isCandidate ? 30 : 27}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isCandidate ? 3 : 2}
                  strokeDasharray={!placed && !unlocked ? '4 3' : undefined}
                />
                <text
                  y="-4"
                  textAnchor="middle"
                  fontSize="13.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                  fill="var(--ink)"
                >
                  u={u}
                </text>
                <text
                  y="11"
                  textAnchor="middle"
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                  fill={subInk}
                >
                  s={score[u]}
                </text>
                <text
                  y="42"
                  textAnchor="middle"
                  fontSize="10.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                  fill={subInk}
                >
                  {statusTag}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Live Reachable Bitmask DP Table Strip */}
      <div
        className="rounded-xl border px-3.5 py-3 space-y-2"
        style={{ borderColor: 'var(--hairline)', background: 'var(--surface)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] font-mono" style={{ color: 'var(--muted)' }}>
          <span>可达状态 dp[mask]（mask 位图低位为节点 0）</span>
          <span>
            pre = [{pre.map((p) => fmtMask(p, n)).join(', ')}]
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 font-mono text-[12px] tabular-nums">
          {dpEntries.map((entry) => {
            const isFrom = entry.mask === mask && !isReturn;
            const isTo = entry.mask === nextMask || (isReturn && entry.mask === (1 << n) - 1);
            return (
              <motion.span
                key={entry.mask}
                animate={{ scale: isTo ? 1.05 : 1 }}
                className="rounded-lg border px-2.5 py-1 transition-colors"
                style={{
                  borderColor: isTo
                    ? 'var(--emerald-border)'
                    : isFrom
                      ? 'var(--sky-border)'
                      : 'var(--hairline)',
                  background: isTo
                    ? 'var(--emerald-surface)'
                    : isFrom
                      ? 'var(--sky-surface)'
                      : 'var(--canvas-soft)',
                  color: isTo
                    ? 'var(--emerald-ink)'
                    : isFrom
                      ? 'var(--sky-ink)'
                      : 'var(--body)',
                }}
              >
                {fmtMask(entry.mask, n)} → <strong>{entry.profit}</strong>
              </motion.span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
