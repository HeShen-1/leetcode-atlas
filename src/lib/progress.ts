import type { ProblemProgress, ProgressMap, StudyStatus } from './types';

export const PROGRESS_STORAGE_KEY = 'lc-atlas-progress';
export const THEME_STORAGE_KEY = 'lc-theme';
export const LANG_STORAGE_KEY = 'lc-lang';

export function loadProgress(): ProgressMap {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as ProgressMap;
  } catch {
    return {};
  }
}

export function saveProgress(map: ProgressMap): void {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(map));
    window.dispatchEvent(new CustomEvent('lc-progress-change', { detail: map }));
  } catch {
    // Ignore storage quota errors
  }
}

export function getProblemProgress(map: ProgressMap, id: number | string): ProblemProgress {
  const key = String(id);
  const entry = map[key];
  if (!entry) {
    return { status: 'unstarted', bookmarked: false };
  }
  return {
    status: entry.status === 'mastered' || entry.status === 'review' ? entry.status : 'unstarted',
    bookmarked: Boolean(entry.bookmarked),
    updatedAt: entry.updatedAt,
  };
}

export function setProblemStatus(id: number | string, status: StudyStatus): ProgressMap {
  const map = loadProgress();
  const key = String(id);
  const curr = getProblemProgress(map, key);
  const nextStatus = curr.status === status ? 'unstarted' : status;
  if (nextStatus === 'unstarted' && !curr.bookmarked) {
    delete map[key];
  } else {
    map[key] = {
      status: nextStatus,
      bookmarked: curr.bookmarked,
      updatedAt: new Date().toISOString(),
    };
  }
  saveProgress(map);
  return map;
}

export function setProblemStatusDirect(id: number | string, status: StudyStatus): ProgressMap {
  const map = loadProgress();
  const key = String(id);
  const curr = getProblemProgress(map, key);
  if (status === 'unstarted' && !curr.bookmarked) {
    delete map[key];
  } else {
    map[key] = {
      status,
      bookmarked: curr.bookmarked,
      updatedAt: new Date().toISOString(),
    };
  }
  saveProgress(map);
  return map;
}

export function toggleProblemBookmark(id: number | string): ProgressMap {
  const map = loadProgress();
  const key = String(id);
  const curr = getProblemProgress(map, key);
  const nextBookmarked = !curr.bookmarked;
  if (curr.status === 'unstarted' && !nextBookmarked) {
    delete map[key];
  } else {
    map[key] = {
      status: curr.status,
      bookmarked: nextBookmarked,
      updatedAt: new Date().toISOString(),
    };
  }
  saveProgress(map);
  return map;
}

export function exportProgressJson(): string {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    progress: loadProgress(),
  };
  return JSON.stringify(payload, null, 2);
}

export function importProgressJson(jsonText: string): { ok: boolean; count: number; error?: string } {
  try {
    const parsed = JSON.parse(jsonText);
    const source = parsed && typeof parsed === 'object' && 'progress' in parsed ? parsed.progress : parsed;
    if (!source || typeof source !== 'object') {
      return { ok: false, count: 0, error: '无效的 JSON 格式' };
    }
    const clean: ProgressMap = {};
    let count = 0;
    for (const [k, v] of Object.entries(source)) {
      if (!/^\d+$/.test(k) || !v || typeof v !== 'object') continue;
      const rec = v as Partial<ProblemProgress>;
      const status: StudyStatus =
        rec.status === 'mastered' || rec.status === 'review' ? rec.status : 'unstarted';
      const bookmarked = Boolean(rec.bookmarked);
      if (status !== 'unstarted' || bookmarked) {
        clean[k] = {
          status,
          bookmarked,
          updatedAt: typeof rec.updatedAt === 'string' ? rec.updatedAt : new Date().toISOString(),
        };
        count++;
      }
    }
    saveProgress(clean);
    return { ok: true, count };
  } catch (err) {
    return { ok: false, count: 0, error: err instanceof Error ? err.message : '解析失败' };
  }
}

export function pickRandomProblemId(
  problemIds: number[],
  map: ProgressMap,
  preferReview = true
): number | null {
  if (problemIds.length === 0) return null;
  if (preferReview) {
    const reviewPool = problemIds.filter((id) => getProblemProgress(map, id).status === 'review');
    if (reviewPool.length > 0) {
      return reviewPool[Math.floor(Math.random() * reviewPool.length)];
    }
    const unmasteredPool = problemIds.filter((id) => getProblemProgress(map, id).status !== 'mastered');
    if (unmasteredPool.length > 0) {
      return unmasteredPool[Math.floor(Math.random() * unmasteredPool.length)];
    }
  }
  return problemIds[Math.floor(Math.random() * problemIds.length)];
}
