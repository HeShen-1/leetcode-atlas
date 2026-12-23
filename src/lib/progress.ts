import type { ProblemProgress, ProgressMap, StudyStatus } from './types';

export const PROGRESS_STORAGE_KEY = 'lc-atlas-progress';
export const THEME_STORAGE_KEY = 'lc-theme';
export const LANG_STORAGE_KEY = 'lc-lang';

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isTimestamp(value: unknown): boolean {
  return typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value.slice(0, 19));
}

function isProgressMap(value: unknown): value is ProgressMap {
  return isRecord(value) && Object.entries(value).every(([id, entry]) =>
    /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id)) &&
    isRecord(entry) && Object.keys(entry).every(key => ['status', 'bookmarked', 'updatedAt'].includes(key)) &&
    (entry.status === 'mastered' || entry.status === 'review' || entry.status === 'unstarted') &&
    typeof entry.bookmarked === 'boolean' &&
    (entry.status !== 'unstarted' || entry.bookmarked) &&
    (!('updatedAt' in entry) || isTimestamp(entry.updatedAt))
  );
}

// A missing key is empty. An unreadable key must never be used as an empty merge base.
export function loadProgress(): ProgressMap | null {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (raw === null) return {};
    const parsed: unknown = JSON.parse(raw);
    return isProgressMap(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function requireProgress(): ProgressMap {
  const map = loadProgress();
  if (!map) throw new Error('无法读取本地进度，请检查浏览器存储权限或本地数据。');
  return map;
}

function saveProgress(map: ProgressMap): void {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    throw new Error('无法保存进度，请检查浏览器存储权限或剩余空间。');
  }
  window.dispatchEvent(new CustomEvent('lc-progress-change', { detail: map }));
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
  const map = requireProgress();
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
  const map = requireProgress();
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
  const map = requireProgress();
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
    progress: requireProgress(),
  };
  return JSON.stringify(payload, null, 2);
}

type ConflictChoice = { choice: 'local' | 'backup'; snapshot: string };
type ImportResult =
  | { ok: true; count: number }
  | { ok: false; count: 0; error: string; conflict?: { ids: string[]; snapshot: string } };

export function importProgressJson(jsonText: string, resolution?: ConflictChoice): ImportResult {
  let source: unknown;
  try {
    source = JSON.parse(jsonText);
  } catch {
    return { ok: false, count: 0, error: '文件不是有效的 JSON。' };
  }
  if (isRecord(source) && 'progress' in source) {
    if (source.version !== 1 || !isTimestamp(source.exportedAt) || Object.keys(source).length !== 3) {
      return { ok: false, count: 0, error: '备份版本或格式不受支持。' };
    }
    source = source.progress;
  }
  if (!isProgressMap(source) || !Object.keys(source).length) {
    return { ok: false, count: 0, error: '备份为空或含有无效记录，未导入任何进度。' };
  }

  try {
    const map = requireProgress();
    const snapshot = JSON.stringify(map);
    if (resolution && resolution.snapshot !== snapshot) {
      return { ok: false, count: 0, error: '本地进度已变化，请重新选择文件。' };
    }

    const ids: string[] = [];
    let count = 0;
    for (const [id, entry] of Object.entries(source)) {
      const local = map[id];
      if (local) {
        if (local.status === entry.status && local.bookmarked === entry.bookmarked) continue;
        ids.push(id);
        if (resolution?.choice !== 'backup') continue;
      }
      map[id] = entry;
      count++;
    }
    if (ids.length && !resolution) {
      return { ok: false, count: 0, error: '存在冲突，尚未写入。', conflict: { ids, snapshot } };
    }
    if (count) saveProgress(map);
    return { ok: true, count };
  } catch (err) {
    return { ok: false, count: 0, error: err instanceof Error ? err.message : '导入失败。' };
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
