import type { V2ProblemSpec } from '../types';
import { binarySearchBatch5Specs } from './batch5/binarySearch.ts';
import { treeHeapABatch5Specs } from './batch5/treeHeapA.ts';
import { treeHeapBBatch5Specs } from './batch5/treeHeapB.ts';

/**
 * Milestone 2 Full Migration — batch-5 (19 Binary-Search / Tree-Heap problems):
 * Binary Search (6): 1201, 1385, 2089, 2333, 3116, 3934
 * Tree / Heap / Segment Tree / Linked List (13):
 *   1569, 1606, 1882, 2058, 2213, 2265, 2916, 3501, 3505, 3525, 3841, 3947, 3970
 */
export const batch5Specs: Record<number, V2ProblemSpec> = {
  ...binarySearchBatch5Specs,
  ...treeHeapABatch5Specs,
  ...treeHeapBBatch5Specs,
};

export const batch5SpecList: V2ProblemSpec[] = Object.values(batch5Specs).sort(
  (a, b) => a.id - b.id
);
