import type { V2ProblemSpec } from '../types';
import { spec59, spec1267, spec1992, spec3963 } from './batch6/gridBasic.ts';
import { spec2088, spec2267, spec3665, spec4205 } from './batch6/gridDp.ts';
import { spec3568, spec3619 } from './batch6/gridSearch.ts';
import { spec1203, spec2076, spec2097, spec3310 } from './batch6/graphDsuTopo.ts';

/**
 * Milestone 2 Migration Batch 6 (14 problems):
 * 二维网格 (grid-2d: 10)、并查集/图论 (graph-dsu: 3) 与双层拓扑排序 (dag-topo: 1)。
 */
export const batch6Specs: V2ProblemSpec[] = [
  spec59,
  spec1267,
  spec1992,
  spec2088,
  spec2267,
  spec3568,
  spec3619,
  spec3665,
  spec3963,
  spec4205,
  spec2076,
  spec2097,
  spec3310,
  spec1203,
];

export const batch6SpecsById: Record<number, V2ProblemSpec> = Object.fromEntries(
  batch6Specs.map((spec) => [spec.id, spec])
);
