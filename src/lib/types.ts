export type Difficulty = '简单' | '中等' | '困难';

export type StudyStatus = 'unstarted' | 'review' | 'mastered';

export interface ProblemProgress {
  status: StudyStatus;
  bookmarked: boolean;
  updatedAt?: string;
}

export type ProgressMap = Record<string, ProblemProgress>;

export interface ProblemIndexItem {
  id: number;
  title: string;
  englishTitle: string;
  difficulty: Difficulty;
  tags: string[];
  source: string;
  sourceGroup: string;
  date: string;
  url: string;
  insight: string;
  hasDemo: boolean;
  hasAssets: boolean;
  approachCount: number;
  relatedCount: number;
}

export interface TagIndexItem {
  name: string;
  count: number;
  easy: number;
  medium: number;
  hard: number;
  problemIds: number[];
}

export const FLAGSHIP_IDS = [
  1, 3, 209, 1658, 32, 2104, 704, 115, 1202, 3530, 2262, 1254, 1140,
] as const;

export type FlagshipId = (typeof FLAGSHIP_IDS)[number];

export function isFlagshipId(id: number): id is FlagshipId {
  return (FLAGSHIP_IDS as readonly number[]).includes(id);
}

export function diffClass(difficulty: Difficulty): string {
  if (difficulty === '简单') return 'diff-text diff-easy';
  if (difficulty === '困难') return 'diff-text diff-hard';
  return 'diff-text diff-medium';
}

export function diffRank(difficulty: Difficulty): number {
  if (difficulty === '简单') return 1;
  if (difficulty === '中等') return 2;
  return 3;
}
