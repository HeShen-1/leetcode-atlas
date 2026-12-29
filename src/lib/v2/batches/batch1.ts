import type { V2ProblemSpec } from '../types';
import { STACK_PARENS_A_SPECS } from './batch1/stackParensA.ts';
import { STACK_PARENS_B_SPECS } from './batch1/stackParensB.ts';
import { SLIDING_WINDOW_A_SPECS } from './batch1/slidingWindowA.ts';
import { SLIDING_WINDOW_B_SPECS } from './batch1/slidingWindowB.ts';

export const batch1SpecList: V2ProblemSpec[] = [
  ...STACK_PARENS_A_SPECS,
  ...STACK_PARENS_B_SPECS,
  ...SLIDING_WINDOW_A_SPECS,
  ...SLIDING_WINDOW_B_SPECS,
];

/**
 * Milestone 2 Wave 1 — batch-1 (20 Stack / Monotonic-Stack / Sliding-Window problems).
 */
export const batch1Specs: Record<number, V2ProblemSpec> = Object.fromEntries(
  batch1SpecList.map((spec) => [spec.id, spec])
);
