import type { FlagshipMeta } from '../../data/flagships';
import type { V2ProblemSpec } from './types';
import { batch1Specs } from './batches/batch1.ts';
import { batch2Specs } from './batches/batch2.ts';
import { batch3Specs } from './batches/batch3.ts';
import { batch4Specs } from './batches/batch4.ts';

/**
 * Declarative v2 registry populated across full-corpus migration batches.
 * Wave 1 wired: batch-1 (20) + batch-2 (19) + batch-3 (19) + batch-4 (20) = 78 specs
 * (+ 13 built-in v2 workbenches = 91 / 162 migrated).
 */
export const DECLARATIVE_V2_SPECS: Record<number, V2ProblemSpec> = {
  ...batch1Specs,
  ...batch2Specs,
  ...batch3Specs,
  ...batch4Specs,
};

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
