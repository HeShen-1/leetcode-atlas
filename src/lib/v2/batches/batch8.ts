import type { V2ProblemSpec } from '../types';
import { batch8Part1Specs } from './batch8/part1.ts';
import { batch8Part2Specs } from './batch8/part2.ts';
import { batch8Part3Specs } from './batch8/part3.ts';
import { batch8Part4Specs } from './batch8/part4.ts';

/**
 * Milestone 2 batch-8 declarative v2 specifications:
 * 22 math-state / bit / geometry / simulation problems.
 */
export const batch8Specs: Record<number, V2ProblemSpec> = {
  ...batch8Part1Specs,
  ...batch8Part2Specs,
  ...batch8Part3Specs,
  ...batch8Part4Specs,
};
