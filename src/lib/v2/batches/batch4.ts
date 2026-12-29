import type { V2ProblemSpec } from '../types';
import { groupASpecs } from './batch4/groupA.ts';
import { groupBSpecs } from './batch4/groupB.ts';
import { groupCSpecs } from './batch4/groupC.ts';
import { groupDSpecs } from './batch4/groupD.ts';

/**
 * Declarative v2 specs for Milestone 2 batch-4:
 * 20 Array-Linear problems (Part B: #3105 – #3983).
 */
export const batch4Specs: Record<number, V2ProblemSpec> = {
  ...groupASpecs,
  ...groupBSpecs,
  ...groupCSpecs,
  ...groupDSpecs,
};
