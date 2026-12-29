import type { FlagshipMeta } from '../../data/flagships';
import type { V2ProblemSpec } from './types';
import { batch1Specs } from './batches/batch1.ts';
import { batch2Specs } from './batches/batch2.ts';
import { batch3Specs } from './batches/batch3.ts';
import { batch4Specs } from './batches/batch4.ts';
import { batch5Specs } from './batches/batch5.ts';
import { batch6SpecsById } from './batches/batch6.ts';
import { batch7Specs } from './batches/batch7.ts';
import { batch8Specs } from './batches/batch8.ts';

/**
 * Full-corpus declarative v2 registry (149 declarative specs across batch-1..batch-8).
 * Combined with the 13 built-in v2 workbenches, all 162 / 162 problems run natively on v2.
 */
export const DECLARATIVE_V2_SPECS: Record<number, V2ProblemSpec> = {
  ...batch1Specs,
  ...batch2Specs,
  ...batch3Specs,
  ...batch4Specs,
  ...batch5Specs,
  ...batch6SpecsById,
  ...batch7Specs,
  ...batch8Specs,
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
