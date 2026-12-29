import graphRaw from '../data/graph.json';
import type { Difficulty } from './types';

interface RawGraphNode {
  id: number;
  title: string;
  difficulty: Difficulty;
  tags: string[];
}

interface RawGraphEdge {
  source: number;
  target: number;
}

interface RawGraphData {
  nodes: RawGraphNode[];
  edges: RawGraphEdge[];
}

export interface GraphNodePayload {
  id: number;
  title: string;
  difficulty: Difficulty;
  x: number;
  y: number;
  isFocal: boolean;
  side: 'center' | 'left' | 'right';
}

export interface GraphEdgePayload {
  id: string;
  source: number;
  target: number;
  sourceHandle: 'left-src' | 'right-src';
  targetHandle: 'left-tgt' | 'right-tgt';
  isPrimary: boolean;
}

export interface RelatedGraphPayload {
  nodes: GraphNodePayload[];
  edges: GraphEdgePayload[];
  totalNeighbors: number;
  shownNeighbors: number;
  mode: 'problem' | 'tag';
}

const graphData = graphRaw as RawGraphData;
const nodeById = new Map<number, RawGraphNode>(
  graphData.nodes.map((n) => [n.id, n])
);

const adjMap = new Map<number, Set<number>>();
for (const n of graphData.nodes) {
  adjMap.set(n.id, new Set());
}
for (const e of graphData.edges) {
  adjMap.get(e.source)?.add(e.target);
  adjMap.get(e.target)?.add(e.source);
}

function chooseHandles(
  a: GraphNodePayload,
  b: GraphNodePayload
): { sourceHandle: 'left-src' | 'right-src'; targetHandle: 'left-tgt' | 'right-tgt' } {
  if (a.x < b.x - 40) {
    return { sourceHandle: 'right-src', targetHandle: 'left-tgt' };
  }
  if (a.x > b.x + 40) {
    return { sourceHandle: 'left-src', targetHandle: 'right-tgt' };
  }
  // Same vertical wing: route cleanly on the outer edge of the wing
  if (a.side === 'left') {
    return { sourceHandle: 'left-src', targetHandle: 'left-tgt' };
  }
  return { sourceHandle: 'right-src', targetHandle: 'right-tgt' };
}

/**
 * Builds a deterministic, guaranteed non-overlapping 1-hop ego graph
 * around `focalId` plus intra-neighbor edges from graph.json.
 */
export function buildLocalProblemGraph(
  focalId: number,
  maxNeighbors = 10
): RelatedGraphPayload | null {
  const focal = nodeById.get(focalId);
  const neighborIds = [...(adjMap.get(focalId) ?? [])].filter((id) =>
    nodeById.has(id)
  );
  if (!focal || neighborIds.length === 0) return null;

  const neighborSet = new Set(neighborIds);

  // Rank neighbors by how many other neighbors in this cluster they also connect to
  const rankedNeighbors = [...neighborIds].sort((a, b) => {
    let intraA = 0;
    for (const nb of adjMap.get(a) ?? []) {
      if (neighborSet.has(nb)) intraA++;
    }
    let intraB = 0;
    for (const nb of adjMap.get(b) ?? []) {
      if (neighborSet.has(nb)) intraB++;
    }
    return intraB - intraA || a - b;
  });

  const keptIds = rankedNeighbors.slice(0, maxNeighbors);
  // Sort kept IDs cleanly by numeric ID for visual scanning consistency
  keptIds.sort((a, b) => a - b);

  const k = keptIds.length;
  const nodes: GraphNodePayload[] = [];

  if (k === 1) {
    const nb = nodeById.get(keptIds[0])!;
    nodes.push({
      id: focal.id,
      title: focal.title,
      difficulty: focal.difficulty,
      x: -155,
      y: 0,
      isFocal: true,
      side: 'left',
    });
    nodes.push({
      id: nb.id,
      title: nb.title,
      difficulty: nb.difficulty,
      x: 155,
      y: 0,
      isFocal: false,
      side: 'right',
    });
  } else if (k === 2) {
    const n0 = nodeById.get(keptIds[0])!;
    const n1 = nodeById.get(keptIds[1])!;
    nodes.push({
      id: focal.id,
      title: focal.title,
      difficulty: focal.difficulty,
      x: 0,
      y: 0,
      isFocal: true,
      side: 'center',
    });
    nodes.push({
      id: n0.id,
      title: n0.title,
      difficulty: n0.difficulty,
      x: -260,
      y: -24,
      isFocal: false,
      side: 'left',
    });
    nodes.push({
      id: n1.id,
      title: n1.title,
      difficulty: n1.difficulty,
      x: 260,
      y: 24,
      isFocal: false,
      side: 'right',
    });
  } else {
    nodes.push({
      id: focal.id,
      title: focal.title,
      difficulty: focal.difficulty,
      x: 0,
      y: 0,
      isFocal: true,
      side: 'center',
    });

    const leftCount = Math.ceil(k / 2);
    const leftIds = keptIds.slice(0, leftCount);
    const rightIds = keptIds.slice(leftCount);
    const rowPitch = 70;
    const baseWingX = k <= 6 ? 280 : 300;

    leftIds.forEach((id, row) => {
      const n = nodeById.get(id)!;
      const curve =
        leftIds.length >= 3
          ? Math.round(28 * Math.sin((row / (leftIds.length - 1)) * Math.PI))
          : 0;
      nodes.push({
        id: n.id,
        title: n.title,
        difficulty: n.difficulty,
        x: -(baseWingX + curve),
        y: Math.round((row - (leftIds.length - 1) / 2) * rowPitch),
        isFocal: false,
        side: 'left',
      });
    });

    rightIds.forEach((id, row) => {
      const n = nodeById.get(id)!;
      const curve =
        rightIds.length >= 3
          ? Math.round(28 * Math.sin((row / (rightIds.length - 1)) * Math.PI))
          : 0;
      nodes.push({
        id: n.id,
        title: n.title,
        difficulty: n.difficulty,
        x: baseWingX + curve,
        y: Math.round((row - (rightIds.length - 1) / 2) * rowPitch),
        isFocal: false,
        side: 'right',
      });
    });
  }

  const posMap = new Map(nodes.map((n) => [n.id, n]));
  const keptSet = new Set([focalId, ...keptIds]);
  const edges: GraphEdgePayload[] = [];
  const seenEdge = new Set<string>();

  for (const e of graphData.edges) {
    if (!keptSet.has(e.source) || !keptSet.has(e.target)) continue;
    const isPrimary = e.source === focalId || e.target === focalId;
    const srcId = isPrimary ? focalId : Math.min(e.source, e.target);
    const tgtId = isPrimary
      ? e.source === focalId
        ? e.target
        : e.source
      : Math.max(e.source, e.target);
    const key = `${srcId}-${tgtId}`;
    if (seenEdge.has(key)) continue;
    seenEdge.add(key);

    const srcNode = posMap.get(srcId)!;
    const tgtNode = posMap.get(tgtId)!;
    const handles = chooseHandles(srcNode, tgtNode);
    edges.push({
      id: `e-${key}`,
      source: srcId,
      target: tgtId,
      ...handles,
      isPrimary,
    });
  }

  return {
    nodes,
    edges,
    totalNeighbors: neighborIds.length,
    shownNeighbors: keptIds.length,
    mode: 'problem',
  };
}

/**
 * Builds a deterministic, guaranteed non-overlapping internal knowledge graph
 * for a topic (/tags/[tag]) when >= 3 problems share internal edges.
 */
export function buildTagSubgraph(
  problemIds: number[],
  maxNodes = 12
): RelatedGraphPayload | null {
  if (problemIds.length < 3) return null;
  const tagSet = new Set(problemIds);

  const internalEdges = graphData.edges.filter(
    (e) => tagSet.has(e.source) && tagSet.has(e.target)
  );
  if (internalEdges.length === 0) return null;

  const deg = new Map<number, number>();
  for (const e of internalEdges) {
    deg.set(e.source, (deg.get(e.source) ?? 0) + 1);
    deg.set(e.target, (deg.get(e.target) ?? 0) + 1);
  }

  const connectedIds = [...deg.keys()].filter((id) => nodeById.has(id));
  if (connectedIds.length < 3) return null;

  connectedIds.sort((a, b) => (deg.get(b) ?? 0) - (deg.get(a) ?? 0) || a - b);
  const keptIds = connectedIds.slice(0, maxNodes);
  keptIds.sort((a, b) => a - b);

  const cols = keptIds.length <= 4 ? 2 : 3;
  const colPitch = 255;
  const rowPitch = 78;
  const rows = Math.ceil(keptIds.length / cols);

  const nodes: GraphNodePayload[] = keptIds.map((id, idx) => {
    const n = nodeById.get(id)!;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const staggerY = cols === 3 && col === 1 ? 22 : 0;
    const x = Math.round((col - (cols - 1) / 2) * colPitch);
    const y = Math.round((row - (rows - 1) / 2) * rowPitch + staggerY);
    const side: GraphNodePayload['side'] =
      col === 0 ? 'left' : col === cols - 1 ? 'right' : 'center';
    return {
      id: n.id,
      title: n.title,
      difficulty: n.difficulty,
      x,
      y,
      isFocal: false,
      side,
    };
  });

  const posMap = new Map(nodes.map((n) => [n.id, n]));
  const keptSet = new Set(keptIds);
  const edges: GraphEdgePayload[] = [];
  const seenEdge = new Set<string>();

  for (const e of internalEdges) {
    if (!keptSet.has(e.source) || !keptSet.has(e.target)) continue;
    const a = Math.min(e.source, e.target);
    const b = Math.max(e.source, e.target);
    const key = `${a}-${b}`;
    if (seenEdge.has(key)) continue;
    seenEdge.add(key);

    const srcNode = posMap.get(a)!;
    const tgtNode = posMap.get(b)!;
    const handles = chooseHandles(srcNode, tgtNode);
    edges.push({
      id: `te-${key}`,
      source: a,
      target: b,
      ...handles,
      isPrimary: true,
    });
  }

  if (edges.length === 0) return null;

  return {
    nodes,
    edges,
    totalNeighbors: connectedIds.length,
    shownNeighbors: keptIds.length,
    mode: 'tag',
  };
}
