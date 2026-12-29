import type { FlagshipMeta } from '../../data/flagships';
import type { V2ProblemSpec } from './types';

/**
 * Declarative v2 registry populated across Milestone 3 migration batches (149 problems).
 * Each registered spec renders automatically via UnifiedProblemWorkbench + FlagshipLadder
 * without writing per-problem workbench boilerplate.
 */
export const DECLARATIVE_V2_SPECS: Record<number, V2ProblemSpec> = {};

export function getDeclarativeV2Spec(id: number): V2ProblemSpec | null {
  return DECLARATIVE_V2_SPECS[id] ?? null;
}

export function listDeclarativeV2Specs(): V2ProblemSpec[] {
  return Object.values(DECLARATIVE_V2_SPECS).sort((a, b) => a.id - b.id);
}

export function toLadderMeta(spec: V2ProblemSpec): Omit<FlagshipMeta, 'id'> & { id: number } {
  return {
    id: spec.id,
    archetype: spec.archetype,
    triggerCue: spec.triggerCue,
    summary: spec.summary,
    timeTex: spec.timeTex,
    spaceTex: spec.spaceTex,
    ladder: spec.ladder,
    pitfalls: spec.pitfalls,
    statement: spec.statement,
  };
}
