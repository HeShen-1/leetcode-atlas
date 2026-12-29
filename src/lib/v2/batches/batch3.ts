import type { V2ProblemSpec } from '../types';
import { PART1_SPECS } from './batch3/part1.ts';
import { PART2_SPECS } from './batch3/part2.ts';
import { PART3_SPECS } from './batch3/part3.ts';
import { PART4_SPECS } from './batch3/part4.ts';

const ALL_BATCH3_LIST: V2ProblemSpec[] = [
  ...PART1_SPECS,
  ...PART2_SPECS,
  ...PART3_SPECS,
  ...PART4_SPECS,
];

/**
 * Milestone 2 Wave 1 — Batch 3 (19 Array-Linear Problems, Part A).
 * Keys match the exact problem IDs defined in `batch-3` of `src/data/v2-migration-plan.json`.
 */
export const batch3Specs: Record<number, V2ProblemSpec> = Object.fromEntries(
  ALL_BATCH3_LIST.map((spec) => [spec.id, spec])
);
