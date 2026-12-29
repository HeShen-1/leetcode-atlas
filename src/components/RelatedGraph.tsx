import * as React from 'react';
import {
  ReactFlow,
  Controls,
  Handle,
  Position,
  type Node,
  type Edge,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { RelatedGraphPayload } from '../lib/graph';
import type { Difficulty } from '../lib/types';

interface ProblemNodeData extends Record<string, unknown> {
  problemId: number;
  title: string;
  difficulty: Difficulty;
  isFocal: boolean;
  isDimmed: boolean;
  isHovered: boolean;
}

type ProblemFlowNode = Node<ProblemNodeData, 'problem'>;

const DIFF_DOT: Record<Difficulty, string> = {
  简单: 'var(--diff-easy-ink)',
  中等: 'var(--diff-med-ink)',
  困难: 'var(--diff-hard-ink)',
};

const HANDLE_STYLE: React.CSSProperties = {
  width: 6,
  height: 6,
  opacity: 0,
  pointerEvents: 'none',
  border: 0,
  background: 'transparent',
};

function ProblemGraphNode({ data }: NodeProps<ProblemFlowNode>) {
  const { problemId, title, difficulty, isFocal, isDimmed, isHovered } = data;

  return (
    <div
      className="relative flex h-[44px] w-[188px] items-center justify-between gap-2 rounded-lg border px-3 text-[13px] transition-colors"
      style={{
        borderColor: isFocal
          ? 'var(--sky-border)'
          : isHovered
            ? 'var(--sky-border)'
            : 'var(--hairline-strong)',
        background: isFocal ? 'var(--sky-surface)' : 'var(--surface)',
        color: 'var(--ink)',
        opacity: isDimmed ? 0.42 : 1,
        cursor: isFocal ? 'default' : 'pointer',
      }}
      data-graph-node={problemId}
      data-focal={isFocal ? 'true' : undefined}
    >
      <Handle id="left-tgt" type="target" position={Position.Left} style={HANDLE_STYLE} />
      <Handle id="left-src" type="source" position={Position.Left} style={HANDLE_STYLE} />
      <Handle id="right-tgt" type="target" position={Position.Right} style={HANDLE_STYLE} />
      <Handle id="right-src" type="source" position={Position.Right} style={HANDLE_STYLE} />

      <div className="flex items-center gap-2 min-w-0">
        <span
          className="font-mono text-[12.5px] font-medium tabular-nums shrink-0"
          style={{ color: isFocal ? 'var(--sky-ink)' : 'var(--muted)' }}
        >
          #{problemId}
        </span>
        <span
          className="truncate text-[13px] font-medium"
          style={{ color: 'var(--ink)' }}
          title={`#${problemId} ${title}`}
        >
          {title}
        </span>
      </div>

      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ background: DIFF_DOT[difficulty] }}
        title={difficulty}
      />
    </div>
  );
}

const NODE_TYPES = { problem: ProblemGraphNode };

interface RelatedGraphProps {
  graph: RelatedGraphPayload;
  caption?: string;
}

export default function RelatedGraph({ graph, caption }: RelatedGraphProps) {
  const [colorMode, setColorMode] = React.useState<'light' | 'dark'>('light');
  const [hoveredId, setHoveredId] = React.useState<number | null>(null);

  React.useEffect(() => {
    const syncTheme = () => {
      const theme =
        document.documentElement.getAttribute('data-theme') === 'dark'
          ? 'dark'
          : 'light';
      setColorMode(theme);
    };
    syncTheme();

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class'],
    });
    window.addEventListener('lc-theme-change', syncTheme);

    return () => {
      observer.disconnect();
      window.removeEventListener('lc-theme-change', syncTheme);
    };
  }, []);

  const connectedToHover = React.useMemo(() => {
    if (hoveredId === null) return null;
    const set = new Set<number>([hoveredId]);
    for (const e of graph.edges) {
      if (e.source === hoveredId) set.add(e.target);
      if (e.target === hoveredId) set.add(e.source);
    }
    return set;
  }, [graph.edges, hoveredId]);

  const flowNodes = React.useMemo<ProblemFlowNode[]>(
    () =>
      graph.nodes.map((n) => ({
        id: String(n.id),
        type: 'problem',
        position: { x: n.x, y: n.y },
        data: {
          problemId: n.id,
          title: n.title,
          difficulty: n.difficulty,
          isFocal: n.isFocal,
          isHovered: hoveredId === n.id,
          isDimmed:
            connectedToHover !== null && !connectedToHover.has(n.id),
        },
        draggable: false,
        selectable: false,
      })),
    [graph.nodes, hoveredId, connectedToHover]
  );

  const flowEdges = React.useMemo<Edge[]>(
    () =>
      graph.edges.map((e) => {
        const touchesHover =
          hoveredId !== null &&
          (e.source === hoveredId || e.target === hoveredId);
        const dimmed = hoveredId !== null && !touchesHover;

        const baseStroke = colorMode === 'dark' ? '#334056' : '#cbd5e1';
        const intraStroke = colorMode === 'dark' ? '#253042' : '#e2e8f0';
        const activeStroke = colorMode === 'dark' ? '#38bdf8' : '#00a6f4';

        return {
          id: e.id,
          source: String(e.source),
          target: String(e.target),
          sourceHandle: e.sourceHandle,
          targetHandle: e.targetHandle,
          type: 'default',
          style: {
            stroke: touchesHover
              ? activeStroke
              : e.isPrimary
                ? baseStroke
                : intraStroke,
            strokeWidth: touchesHover ? 2 : e.isPrimary ? 1.4 : 1.15,
            strokeDasharray: e.isPrimary ? undefined : '4 3',
            opacity: dimmed ? 0.22 : 1,
            transition: 'stroke 140ms ease, opacity 140ms ease',
          },
        };
      }),
    [graph.edges, hoveredId, colorMode]
  );

  const heightClass =
    graph.nodes.length <= 4
      ? 'h-[260px]'
      : graph.nodes.length <= 8
        ? 'h-[296px]'
        : 'h-[320px]';

  const hiddenCount = Math.max(0, graph.totalNeighbors - graph.shownNeighbors);

  return (
    <div
      className="atlas-flow overflow-hidden rounded-xl border"
      style={{
        borderColor: 'var(--hairline)',
        background: 'var(--surface)',
      }}
      data-related-graph="true"
      data-graph-theme={colorMode}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-[13px]"
        style={{
          borderColor: 'var(--hairline)',
          background: 'var(--canvas-soft)',
          color: 'var(--muted)',
        }}
      >
        <span>
          {caption ??
            (graph.mode === 'tag'
              ? '专题内关联题目图谱（点击节点直达）'
              : '关联题目图谱（点击任意节点跳转）')}
        </span>
        <span className="font-mono text-[12px] tabular-nums">
          {hiddenCount > 0
            ? `展示 ${graph.shownNeighbors} / ${graph.totalNeighbors} 个关联题 (+${hiddenCount})`
            : `${graph.nodes.length} 题 · ${graph.edges.length} 条关联`}
        </span>
      </div>

      <div className={`relative w-full ${heightClass}`}>
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          nodeTypes={NODE_TYPES}
          fitView
          fitViewOptions={{ padding: 0.16, maxZoom: 1.05 }}
          minZoom={0.45}
          maxZoom={1.4}
          zoomOnScroll={false}
          preventScrolling={false}
          panOnScroll={false}
          zoomOnPinch={false}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          proOptions={{ hideAttribution: true }}
          onNodeMouseEnter={(_, node) => setHoveredId(node.data.problemId)}
          onNodeMouseLeave={() => setHoveredId(null)}
          onNodeClick={(_, node) => {
            if (!node.data.isFocal) {
              window.location.href = `/problems/${node.data.problemId}/`;
            }
          }}
        >
          <Controls
            position="bottom-right"
            showInteractive={false}
          />
        </ReactFlow>
      </div>
    </div>
  );
}
