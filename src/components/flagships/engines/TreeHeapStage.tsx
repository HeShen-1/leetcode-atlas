import * as React from 'react';
import { motion } from 'motion/react';
import type { MathStateTone } from './MathStateStage';

export interface TreeHeapNode {
  id: string;
  label: string;
  sub?: string;
  /** Parent node id for tree/heap mode (null/undefined for root) */
  parentId?: string | null;
  /** Child slot in binary tree mode */
  side?: 'left' | 'right';
  tone?: MathStateTone;
  pointer?: string;
}

export interface TreeHeapStageProps {
  id: string;
  mode: 'tree' | 'heap' | 'list';
  nodes: TreeHeapNode[];
  /** Optional auxiliary strip below the SVG (e.g., heap array or traversal result) */
  auxLabel?: string;
  auxItems?: { value: string; tone?: MathStateTone }[];
}

function nodePalette(tone: MathStateTone = 'neutral') {
  if (tone === 'sky') {
    return { stroke: 'var(--sky-border)', fill: 'var(--sky-surface)', ink: 'var(--sky-ink)' };
  }
  if (tone === 'pink') {
    return { stroke: 'var(--pink-border)', fill: 'var(--pink-surface)', ink: 'var(--pink-ink)' };
  }
  if (tone === 'emerald') {
    return { stroke: 'var(--emerald-border)', fill: 'var(--emerald-surface)', ink: 'var(--emerald-ink)' };
  }
  return { stroke: 'var(--hairline-strong)', fill: 'var(--surface)', ink: 'var(--muted)' };
}

export default function TreeHeapStage({
  id,
  mode,
  nodes,
  auxLabel,
  auxItems = [],
}: TreeHeapStageProps) {
  const svgW = 540;
  const svgH = mode === 'list' ? 140 : 220;

  // Compute deterministic non-overlapping coordinates
  const { coords, edges } = React.useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    const edgeList: { from: string; to: string; tone: MathStateTone }[] = [];

    if (mode === 'list') {
      const n = Math.max(1, nodes.length);
      const padX = 56;
      const step = n === 1 ? 0 : (svgW - padX * 2) / (n - 1);
      nodes.forEach((node, idx) => {
        map.set(node.id, { x: n === 1 ? svgW / 2 : padX + idx * step, y: svgH / 2 });
        if (idx > 0) {
          edgeList.push({
            from: nodes[idx - 1].id,
            to: node.id,
            tone: node.tone ?? 'neutral',
          });
        }
      });
      return { coords: map, edges: edgeList };
    }

    // Tree / Heap deterministic layout using binary heap slot indices
    const slotMap = new Map<string, number>();
    const depthMap = new Map<string, number>();
    const childrenByParent = new Map<string, TreeHeapNode[]>();

    for (const node of nodes) {
      if (node.parentId) {
        const list = childrenByParent.get(node.parentId) ?? [];
        list.push(node);
        childrenByParent.set(node.parentId, list);
      }
    }

    const roots = nodes.filter((n) => !n.parentId);
    const assign = (node: TreeHeapNode, depth: number, slot: number) => {
      depthMap.set(node.id, depth);
      slotMap.set(node.id, slot);
      const kids = childrenByParent.get(node.id) ?? [];
      kids.forEach((kid, idx) => {
        const isRight = kid.side === 'right' || (kid.side === undefined && idx === 1);
        const childSlot = slot * 2 + (isRight ? 1 : 0);
        edgeList.push({ from: node.id, to: kid.id, tone: kid.tone ?? 'neutral' });
        assign(kid, depth + 1, childSlot);
      });
    };

    roots.forEach((r, idx) => assign(r, 0, idx));
    const maxDepth = Math.max(0, ...Array.from(depthMap.values()));

    for (const node of nodes) {
      const d = depthMap.get(node.id) ?? 0;
      const s = slotMap.get(node.id) ?? 0;
      const slotsAtDepth = Math.max(1, 1 << d);
      const x = ((s + 0.5) / slotsAtDepth) * (svgW - 40) + 20;
      const y = maxDepth === 0 ? svgH / 2 : 38 + (d * (svgH - 76)) / maxDepth;
      map.set(node.id, { x, y });
    }

    return { coords: map, edges: edgeList };
  }, [mode, nodes, svgW, svgH]);

  return (
    <div className="flex-1 flex flex-col justify-center gap-4" data-tree-heap-stage="true">
      <div
        className="rounded-xl border p-3 overflow-x-auto"
        style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
      >
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="mx-auto block w-full max-w-[560px]"
          style={{ height: `${svgH}px` }}
          role="img"
          aria-label="树堆链表结构视图"
        >
          <defs>
            <marker
              id={`th-arrow-${id}`}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--hairline-strong)" />
            </marker>
          </defs>

          {/* Edges */}
          {edges.map((e, idx) => {
            const p1 = coords.get(e.from);
            const p2 = coords.get(e.to);
            if (!p1 || !p2) return null;
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const len = Math.hypot(dx, dy) || 1;
            const r = 22;
            const x1 = p1.x + (dx / len) * r;
            const y1 = p1.y + (dy / len) * r;
            const x2 = p2.x - (dx / len) * (r + (mode === 'list' ? 4 : 0));
            const y2 = p2.y - (dy / len) * (r + (mode === 'list' ? 4 : 0));
            const pal = nodePalette(e.tone);

            return (
              <line
                key={`${e.from}-${e.to}-${idx}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={e.tone !== 'neutral' ? pal.stroke : 'var(--hairline-strong)'}
                strokeWidth={e.tone !== 'neutral' ? 2.4 : 1.8}
                strokeDasharray={e.tone === 'pink' ? '4 3' : undefined}
                markerEnd={mode === 'list' ? `url(#th-arrow-${id})` : undefined}
              />
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const pos = coords.get(node.id);
            if (!pos) return null;
            const pal = nodePalette(node.tone);
            const active = node.tone && node.tone !== 'neutral';

            return (
              <g key={node.id} transform={`translate(${pos.x}, ${pos.y})`}>
                <circle
                  r={active ? 23 : 20}
                  fill={pal.fill}
                  stroke={pal.stroke}
                  strokeWidth={active ? 2.6 : 1.8}
                  strokeDasharray={node.tone === 'pink' ? '4 3' : undefined}
                />
                <text
                  y={node.sub ? -1 : 4}
                  textAnchor="middle"
                  fontSize="13.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                  fill="var(--ink)"
                >
                  {node.label}
                </text>
                {node.sub && (
                  <text
                    y="12"
                    textAnchor="middle"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                    fill={pal.ink}
                  >
                    {node.sub}
                  </text>
                )}
                {node.pointer && (
                  <text
                    y="-29"
                    textAnchor="middle"
                    fontSize="10.5"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="600"
                    fill={pal.ink}
                  >
                    {node.pointer}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Optional Auxiliary Array / Result Strip */}
      {auxItems.length > 0 && (
        <div
          className="rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center gap-2 font-mono text-[12.5px]"
          style={{ borderColor: 'var(--hairline)', background: 'var(--surface)' }}
        >
          {auxLabel && (
            <span className="text-[12px]" style={{ color: 'var(--muted)' }}>
              {auxLabel}
            </span>
          )}
          <div className="flex flex-wrap gap-1.5">
            {auxItems.map((it, i) => {
              const pal = nodePalette(it.tone);
              return (
                <motion.span
                  key={i}
                  animate={{ scale: it.tone && it.tone !== 'neutral' ? 1.04 : 1 }}
                  className="rounded-md border px-2 py-0.5 tabular-nums font-medium"
                  style={{ borderColor: pal.stroke, background: pal.fill, color: 'var(--ink)' }}
                >
                  {it.value}
                </motion.span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
