import type { V2ProblemSpec } from '../types';
import { part1Specs } from './batch2/part1.ts';
import { part2Specs } from './batch2/part2.ts';
import { part3Specs } from './batch2/part3.ts';
import { part4Specs } from './batch2/part4.ts';

/**
 * Milestone 2 Wave 1 — batch-2 (19 Hash-Lookup Problems):
 * 202, 242, 349, 454, 1357, 1386, 1520, 2295, 2301, 2913,
 * 2996, 3471, 3483, 3545, 3551, 3718, 3720, 3731, 3842.
 */
export const batch2Specs: Record<number, V2ProblemSpec> = {
  ...part1Specs,
  ...part2Specs,
  ...part3Specs,
  ...part4Specs,
};
