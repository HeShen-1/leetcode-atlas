import type { V2ProblemSpec } from '../types';
import { GAME_SPECS } from './batch7/games.ts';
import { DP_PART1_SPECS } from './batch7/dpPart1.ts';
import { DP_PART2_SPECS } from './batch7/dpPart2.ts';

const ALL_BATCH7_SPECS: V2ProblemSpec[] = [
  ...GAME_SPECS,
  ...DP_PART1_SPECS,
  ...DP_PART2_SPECS,
];

/**
 * Milestone 2 batch-7 declarative v2 specs (16 Interval-Game / DP-2D problems).
 */
export const batch7Specs: Record<number, V2ProblemSpec> = Object.fromEntries(
  ALL_BATCH7_SPECS.map((spec) => [spec.id, spec])
);

export const batch7SpecList: V2ProblemSpec[] = [...ALL_BATCH7_SPECS].sort((a, b) => a.id - b.id);
