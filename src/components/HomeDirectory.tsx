import * as React from 'react';
import {
  Search,
  SlidersHorizontal,
  Download,
  Upload,
  Shuffle,
  Check,
  RotateCcw,
  Sparkles,
  ChevronDown,
  X,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from './ui/dialog';
import CustomSelect, { type SelectOption } from './ui/CustomSelect';
import {
  exportProgressJson,
  getProblemProgress,
  importProgressJson,
  loadProgress,
  pickRandomProblemId,
  setProblemStatusDirect,
} from '../lib/progress';
import {
  diffRank,
  isFlagshipId,
  type Difficulty,
  type ProgressMap,
  type StudyStatus,
} from '../lib/types';

export interface DirectoryProblemItem {
  id: number;
  title: string;
  englishTitle: string;
  difficulty: Difficulty;
  tags: string[];
  date: string;
}

interface IndexedProblem extends DirectoryProblemItem {
  flagship: boolean;
  searchHay: string;
  tagSet: Set<string>;
}

export interface FlagshipShowcaseItem {
  id: number;
  title: string;
  difficulty: Difficulty;
  archetype: string;
}

interface HomeDirectoryProps {
  problems: DirectoryProblemItem[];
  allTags: { name: string; count: number }[];
  flagshipShowcase: FlagshipShowcaseItem[];
}

type ScopeFilter = 'all' | 'flagship';
type MasteryFilter = 'all' | 'unstarted' | 'review' | 'mastered';
type SortMode = 'id-asc' | 'diff-asc' | 'diff-desc' | 'date-desc';

const INITIAL_BATCH = 40;
const BATCH_STEP = 40;

const DIFF_OPTIONS: SelectOption<Difficulty | ''>[] = [
  { value: '', label: '全部难度' },
  { value: '简单', label: '简单' },
  { value: '中等', label: '中等' },
  { value: '困难', label: '困难' },
];

const MASTERY_OPTIONS: SelectOption<MasteryFilter>[] = [
  { value: 'all', label: '全部状态' },
  { value: 'mastered', label: '已掌握' },
  { value: 'review', label: '待复习' },
  { value: 'unstarted', label: '未开始' },
];

const SORT_OPTIONS: SelectOption<SortMode>[] = [
  { value: 'id-asc', label: '按题号' },
  { value: 'date-desc', label: '最近收录' },
  { value: 'diff-asc', label: '由易到难' },
  { value: 'diff-desc', label: '由难到易' },
];

const NEXT_STATUS: Record<StudyStatus, StudyStatus> = {
  unstarted: 'mastered',
  mastered: 'review',
  review: 'unstarted',
};

const STATUS_LABEL: Record<StudyStatus, string> = {
  unstarted: '未学（点击标记为已掌握）',
  mastered: '已掌握（点击标记为待复习）',
  review: '待复习（点击重置为未学）',
};

/* ---------- Memoized Row Component (Prevents Full-List Re-render on Single-Row Mastery Toggle) ---------- */
interface ProblemRowProps {
  problem: IndexedProblem;
  status: StudyStatus;
  onToggleTag: (tag: string) => void;
  onCycleMastery: (id: number) => void;
}

const ProblemRow = React.memo(function ProblemRow({
  problem: p,
  status: st,
  onToggleTag,
  onCycleMastery,
}: ProblemRowProps) {
  const diffDotColor =
    p.difficulty === '简单'
      ? 'var(--diff-easy-ink)'
      : p.difficulty === '困难'
        ? 'var(--diff-hard-ink)'
        : 'var(--diff-med-ink)';

  return (
    <div className="problem-row group grid grid-cols-[58px_minmax(0,1fr)_auto] sm:grid-cols-[68px_minmax(0,1fr)_auto_74px_40px] items-center gap-3 sm:gap-4 px-4 sm:px-6 py-3.5 transition-colors hover:bg-[var(--canvas-soft)]">
      <a
        href={`/problems/${p.id}/`}
        className="font-mono text-[13px] font-medium tabular-nums no-underline"
        style={{ color: p.flagship ? 'var(--sky-ink)' : 'var(--muted)' }}
      >
        #{p.id}
      </a>

      <a
        href={`/problems/${p.id}/`}
        className="flex items-center gap-2 min-w-0 no-underline"
      >
        <span
          className="truncate text-[14.5px] font-medium group-hover:text-[var(--sky-ink)] transition-colors"
          style={{ color: 'var(--ink)' }}
        >
          {p.title}
        </span>
        {p.flagship && (
          <span
            className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold"
            style={{ background: 'var(--sky-surface)', color: 'var(--sky-ink)' }}
          >
            精讲
          </span>
        )}
      </a>

      <div className="hidden sm:flex items-center justify-end gap-1.5">
        {p.tags.slice(0, 2).map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => onToggleTag(tag)}
            className="rounded-md border px-2 py-0.5 text-[11.5px] cursor-pointer transition-colors hover:border-[var(--hairline-strong)]"
            style={{
              borderColor: 'var(--hairline)',
              background: 'var(--canvas-soft)',
              color: 'var(--muted)',
            }}
          >
            {tag}
          </button>
        ))}
      </div>

      <div className="hidden sm:flex items-center justify-end">
        <span
          className={`diff-text ${
            p.difficulty === '简单'
              ? 'diff-easy'
              : p.difficulty === '困难'
                ? 'diff-hard'
                : 'diff-medium'
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: diffDotColor }} />
          {p.difficulty}
        </span>
      </div>

      <div className="flex items-center justify-end gap-2">
        <span
          className="sm:hidden h-2 w-2 rounded-full shrink-0"
          style={{ background: diffDotColor }}
          title={p.difficulty}
        />
        <button
          type="button"
          onClick={() => onCycleMastery(p.id)}
          title={STATUS_LABEL[st]}
          aria-label={`#${p.id} ${p.title} ${STATUS_LABEL[st]}`}
          className="inline-flex h-5 w-5 items-center justify-center rounded-full border cursor-pointer transition-colors"
          style={{
            borderColor:
              st === 'mastered'
                ? 'var(--emerald-border)'
                : st === 'review'
                  ? 'var(--diff-med-ink)'
                  : 'var(--hairline-strong)',
            background:
              st === 'mastered'
                ? 'var(--emerald-surface)'
                : st === 'review'
                  ? 'var(--diff-med-bg)'
                  : 'transparent',
            color:
              st === 'mastered'
                ? 'var(--emerald-ink)'
                : st === 'review'
                  ? 'var(--diff-med-ink)'
                  : 'transparent',
          }}
        >
          {st === 'mastered' ? (
            <Check className="h-3 w-3" />
          ) : st === 'review' ? (
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--diff-med-ink)' }} />
          ) : null}
        </button>
      </div>
    </div>
  );
});

export default function HomeDirectory({
  problems,
  allTags,
  flagshipShowcase,
}: HomeDirectoryProps) {
  const [scope, setScope] = React.useState<ScopeFilter>('all');
  const [selectedTags, setSelectedTags] = React.useState<string[]>([]);
  const [tagMenuOpen, setTagMenuOpen] = React.useState(false);
  const [tagSearch, setTagSearch] = React.useState('');
  const [difficulty, setDifficulty] = React.useState<Difficulty | ''>('');
  const [masteryFilter, setMasteryFilter] = React.useState<MasteryFilter>('all');
  const [sortMode, setSortMode] = React.useState<SortMode>('id-asc');
  const [query, setQuery] = React.useState('');
  const [visibleCount, setVisibleCount] = React.useState(INITIAL_BATCH);
  const [showcaseExpanded, setShowcaseExpanded] = React.useState(false);

  const deferredQuery = React.useDeferredValue(query);
  const deferredTagSearch = React.useDeferredValue(tagSearch);

  const [storedProgress, setProgress] = React.useState<ProgressMap | null>({});
  const progress = storedProgress ?? {};
  const progressRef = React.useRef(progress);
  progressRef.current = progress;
  const storedProgressRef = React.useRef(storedProgress);
  storedProgressRef.current = storedProgress;

  const [pendingImport, setPendingImport] = React.useState<{
    text: string;
    ids: string[];
    snapshot: string;
  } | null>(null);
  const [importFeedback, setImportFeedback] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const activeFile = React.useRef<File | null>(null);
  const tagMenuRef = React.useRef<HTMLDivElement | null>(null);
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);

  // Pre-index problems once for O(1) tag lookup and zero-allocation search
  const indexedProblems = React.useMemo<IndexedProblem[]>(
    () =>
      problems.map((p) => ({
        ...p,
        flagship: isFlagshipId(p.id),
        searchHay: `${p.id} ${p.title} ${p.englishTitle} ${p.tags.join(' ')}`.toLowerCase(),
        tagSet: new Set(p.tags),
      })),
    [problems]
  );

  const quickTags = React.useMemo(() => allTags.slice(0, 3), [allTags]);
  const selectedTagSet = React.useMemo(() => new Set(selectedTags), [selectedTags]);

  const filteredMenuTags = React.useMemo(() => {
    const q = deferredTagSearch.trim().toLowerCase();
    if (!q) return allTags;
    return allTags.filter((t) => t.name.toLowerCase().includes(q));
  }, [allTags, deferredTagSearch]);

  React.useEffect(() => {
    setProgress(loadProgress());
    const onProgressChange = (event: Event) =>
      setProgress((event as CustomEvent<ProgressMap>).detail);
    window.addEventListener('lc-progress-change', onProgressChange);
    return () => window.removeEventListener('lc-progress-change', onProgressChange);
  }, []);

  React.useEffect(() => {
    if (!tagMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!tagMenuRef.current?.contains(e.target as Node)) setTagMenuOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTagMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [tagMenuOpen]);

  const stats = React.useMemo(() => {
    let mastered = 0;
    let review = 0;
    for (const p of indexedProblems) {
      const st = getProblemProgress(progress, p.id).status;
      if (st === 'mastered') mastered++;
      else if (st === 'review') review++;
    }
    return { mastered, review, total: indexedProblems.length };
  }, [indexedProblems, progress]);

  const filtered = React.useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const list = indexedProblems.filter((p) => {
      if (scope === 'flagship' && !p.flagship) return false;
      if (selectedTags.length > 0) {
        for (const t of selectedTags) {
          if (!p.tagSet.has(t)) return false;
        }
      }
      if (difficulty && p.difficulty !== difficulty) return false;
      if (masteryFilter !== 'all') {
        const st = getProblemProgress(progress, p.id).status;
        if (st !== masteryFilter) return false;
      }
      if (q && !p.searchHay.includes(q)) return false;
      return true;
    });

    if (sortMode === 'diff-asc') {
      return [...list].sort((a, b) => diffRank(a.difficulty) - diffRank(b.difficulty) || a.id - b.id);
    }
    if (sortMode === 'diff-desc') {
      return [...list].sort((a, b) => diffRank(b.difficulty) - diffRank(a.difficulty) || a.id - b.id);
    }
    if (sortMode === 'date-desc') {
      return [...list].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
    }
    return list;
  }, [indexedProblems, scope, selectedTags, difficulty, masteryFilter, sortMode, deferredQuery, progress]);

  // Reset progressive render window when filters change
  React.useEffect(() => {
    setVisibleCount(INITIAL_BATCH);
  }, [scope, selectedTags, difficulty, masteryFilter, sortMode, deferredQuery]);

  // Automatically reveal more rows as user scrolls down
  React.useEffect(() => {
    if (visibleCount >= filtered.length) return;
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisibleCount(filtered.length);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          React.startTransition(() => {
            setVisibleCount((prev) => Math.min(filtered.length, prev + BATCH_STEP));
          });
        }
      },
      { rootMargin: '320px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visibleCount, filtered.length]);

  const toggleTag = React.useCallback((tag: string) => {
    React.startTransition(() => {
      setScope('all');
      setSelectedTags((prev) =>
        prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
      );
    });
  }, []);

  const cycleMastery = React.useCallback((id: number) => {
    if (!storedProgressRef.current) {
      window.alert('无法读取本地进度，请检查浏览器存储后刷新。');
      return;
    }
    const curr = getProblemProgress(progressRef.current, id).status;
    try {
      setProblemStatusDirect(id, NEXT_STATUS[curr]);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : '未保存学习进度。');
    }
  }, []);

  const handleExport = () => {
    setImportFeedback(null);
    let json: string;
    try {
      json = exportProgressJson();
    } catch (err) {
      setImportFeedback(err instanceof Error ? err.message : '导出失败。');
      return;
    }
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leetcode-atlas-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importRecords = (text: string, choice?: 'local' | 'backup') => {
    const res = importProgressJson(
      text,
      choice && pendingImport ? { choice, snapshot: pendingImport.snapshot } : undefined
    );
    setPendingImport(null);
    if (!res.ok && res.conflict) {
      setPendingImport({ text, ...res.conflict });
    } else if (!res.ok) {
      setImportFeedback(`导入失败：${res.error}`);
    } else {
      setImportFeedback(res.count ? `已合并 ${res.count} 条学习记录。` : '本地进度未变更。');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';
    activeFile.current = file;
    setImportFeedback(null);
    setPendingImport(null);
    let text: string;
    try {
      text = await file.text();
    } catch {
      if (activeFile.current !== file) return;
      activeFile.current = null;
      setImportFeedback('读取文件失败，请重新选择文件。');
      return;
    }
    if (activeFile.current !== file) return;
    activeFile.current = null;
    if (input.isConnected) importRecords(text);
  };

  const handleRandomReview = () => {
    const picked = pickRandomProblemId(
      problems.map((p) => p.id),
      progress,
      true
    );
    if (picked !== null) window.location.href = `/problems/${picked}/`;
  };

  const resetFilters = () => {
    React.startTransition(() => {
      setScope('all');
      setSelectedTags([]);
      setDifficulty('');
      setMasteryFilter('all');
      setSortMode('id-asc');
      setQuery('');
    });
  };

  const hasActiveFilters =
    scope !== 'all' ||
    selectedTags.length > 0 ||
    difficulty !== '' ||
    masteryFilter !== 'all' ||
    sortMode !== 'id-asc' ||
    query.trim() !== '';

  const extraSelectedTags = selectedTags.filter((t) => !quickTags.some((q) => q.name === t));
  const visibleRows = filtered.slice(0, visibleCount);

  return (
    <div className="pb-12">
      {/* Lightweight High-FPS Sticky Filter Toolbar (Zero Double Blur Repaint) */}
      <div
        className="sticky top-[92px] md:top-14 z-30 border-b"
        style={{
          borderColor: 'var(--hairline)',
          background: 'color-mix(in srgb, var(--canvas) 96%, transparent)',
        }}
        data-sticky-filter="true"
      >
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  React.startTransition(() => {
                    setScope('all');
                    setSelectedTags([]);
                  });
                }}
                className="type-meta rounded-full border px-3 py-1 font-medium cursor-pointer transition-colors"
                style={{
                  borderColor: scope === 'all' && selectedTags.length === 0 ? 'var(--ink)' : 'var(--hairline)',
                  background: scope === 'all' && selectedTags.length === 0 ? 'var(--ink)' : 'var(--surface)',
                  color: scope === 'all' && selectedTags.length === 0 ? 'var(--ink-inverse)' : 'var(--body)',
                }}
              >
                全部 {problems.length}
              </button>

              <button
                type="button"
                onClick={() => {
                  React.startTransition(() => {
                    setScope(scope === 'flagship' ? 'all' : 'flagship');
                    setSelectedTags([]);
                  });
                }}
                className="type-meta inline-flex items-center gap-1 rounded-full border px-3 py-1 font-medium cursor-pointer transition-colors"
                style={{
                  borderColor: scope === 'flagship' ? 'var(--sky-border)' : 'var(--hairline)',
                  background: scope === 'flagship' ? 'var(--sky-surface)' : 'var(--surface)',
                  color: scope === 'flagship' ? 'var(--sky-ink)' : 'var(--body)',
                }}
              >
                <Sparkles className="h-3 w-3" />
                <span>标杆精讲 {flagshipShowcase.length}</span>
              </button>

              {quickTags.map((t) => {
                const active = selectedTagSet.has(t.name);
                return (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => toggleTag(t.name)}
                    className="type-meta rounded-full border px-3 py-1 cursor-pointer transition-colors"
                    style={{
                      borderColor: active ? 'var(--sky-border)' : 'var(--hairline)',
                      background: active ? 'var(--sky-surface)' : 'var(--surface)',
                      color: active ? 'var(--sky-ink)' : 'var(--muted)',
                      fontWeight: active ? 600 : 400,
                    }}
                  >
                    {t.name}
                  </button>
                );
              })}

              {/* Searchable Multi-Select All-Models Filter Dropdown */}
              <div ref={tagMenuRef} className="relative inline-block">
                <button
                  type="button"
                  aria-label="按算法模型筛选"
                  aria-haspopup="listbox"
                  aria-expanded={tagMenuOpen}
                  onClick={() => {
                    setTagMenuOpen((v) => !v);
                    setTagSearch('');
                  }}
                  className="type-meta inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-medium cursor-pointer transition-colors hover:border-[var(--hairline-strong)]"
                  style={{
                    borderColor:
                      selectedTags.length > 0 || tagMenuOpen ? 'var(--sky-border)' : 'var(--hairline)',
                    background: selectedTags.length > 0 ? 'var(--sky-surface)' : 'var(--surface)',
                    color: selectedTags.length > 0 ? 'var(--sky-ink)' : 'var(--muted)',
                  }}
                >
                  <span>
                    {selectedTags.length > 0 ? `模型 (${selectedTags.length})` : '全部模型'}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-150 ${
                      tagMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {tagMenuOpen && (
                  <div
                    role="listbox"
                    aria-multiselectable="true"
                    aria-label="多选算法模型"
                    className="absolute left-0 top-full mt-1.5 z-50 w-72 overflow-hidden rounded-xl border"
                    style={{
                      borderColor: 'var(--hairline-strong)',
                      background: 'var(--surface)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    <div className="border-b p-2 space-y-2" style={{ borderColor: 'var(--hairline)' }}>
                      <div className="relative">
                        <Search
                          className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                          style={{ color: 'var(--ghost)' }}
                        />
                        <input
                          type="search"
                          value={tagSearch}
                          onChange={(e) => setTagSearch(e.target.value)}
                          placeholder={`搜索 ${allTags.length} 个模型（支持多选）...`}
                          autoFocus
                          className="w-full rounded-lg border py-1.5 pl-8 pr-2.5 text-[12.5px] outline-none focus:border-[var(--sky-border)]"
                          style={{
                            borderColor: 'var(--hairline)',
                            background: 'var(--canvas-soft)',
                            color: 'var(--ink)',
                          }}
                        />
                      </div>

                      {selectedTags.length > 0 && (
                        <div className="flex items-center justify-between px-1 text-[11.5px]">
                          <span style={{ color: 'var(--muted)' }}>
                            已选 <strong style={{ color: 'var(--sky-ink)' }}>{selectedTags.length}</strong> 项（同时满足）
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedTags([])}
                            className="cursor-pointer font-medium hover:underline"
                            style={{ color: 'var(--sky-ink)' }}
                          >
                            清空
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="max-h-72 overflow-y-auto p-1">
                      {!deferredTagSearch.trim() && (
                        <button
                          type="button"
                          role="option"
                          aria-selected={selectedTags.length === 0}
                          onClick={() => {
                            React.startTransition(() => {
                              setScope('all');
                              setSelectedTags([]);
                            });
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] cursor-pointer transition-colors hover:bg-[var(--canvas-soft)]"
                          style={{
                            color: selectedTags.length === 0 ? 'var(--sky-ink)' : 'var(--body)',
                            background: selectedTags.length === 0 ? 'var(--sky-surface)' : undefined,
                            fontWeight: selectedTags.length === 0 ? 600 : 400,
                          }}
                        >
                          <span>全部模型</span>
                          <span className="font-mono text-[11.5px] tabular-nums" style={{ color: 'var(--muted)' }}>
                            {problems.length}
                          </span>
                        </button>
                      )}

                      {filteredMenuTags.length === 0 ? (
                        <div className="py-6 text-center text-[12.5px]" style={{ color: 'var(--muted)' }}>
                          无匹配模型
                        </div>
                      ) : (
                        filteredMenuTags.map((t) => {
                          const active = selectedTagSet.has(t.name);
                          return (
                            <button
                              key={t.name}
                              type="button"
                              role="option"
                              aria-selected={active}
                              onClick={() => toggleTag(t.name)}
                              className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] cursor-pointer transition-colors hover:bg-[var(--canvas-soft)]"
                              style={{
                                color: active ? 'var(--sky-ink)' : 'var(--body)',
                                background: active ? 'var(--sky-surface)' : undefined,
                                fontWeight: active ? 600 : 400,
                              }}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <span
                                  className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors"
                                  style={{
                                    borderColor: active ? 'var(--sky-border)' : 'var(--hairline-strong)',
                                    background: active ? 'var(--sky-border)' : 'var(--surface)',
                                    color: '#ffffff',
                                  }}
                                >
                                  {active && <Check className="h-3 w-3" strokeWidth={2.5} />}
                                </span>
                                <span className="truncate">{t.name}</span>
                              </span>
                              <span
                                className="shrink-0 font-mono text-[11.5px] tabular-nums"
                                style={{ color: active ? 'var(--sky-ink)' : 'var(--muted)' }}
                              >
                                {t.count}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                  style={{ color: 'var(--ghost)' }}
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="筛选题号或题名..."
                  className="type-meta h-8 w-40 rounded-full border pl-8 pr-3 outline-none focus:border-[var(--sky-border)]"
                  style={{
                    borderColor: 'var(--hairline)',
                    background: 'var(--surface)',
                    color: 'var(--ink)',
                  }}
                />
              </div>

              <CustomSelect
                value={difficulty}
                options={DIFF_OPTIONS}
                onChange={(v) => React.startTransition(() => setDifficulty(v))}
                ariaLabel="按难度筛选"
              />

              <CustomSelect
                value={masteryFilter}
                options={MASTERY_OPTIONS}
                onChange={(v) => React.startTransition(() => setMasteryFilter(v))}
                ariaLabel="按掌握状态筛选"
              />

              <CustomSelect
                value={sortMode}
                options={SORT_OPTIONS}
                onChange={(v) => React.startTransition(() => setSortMode(v))}
                ariaLabel="题目排序方式"
                align="right"
              />

              <Dialog
                onOpenChange={() => {
                  activeFile.current = null;
                  setPendingImport(null);
                  setImportFeedback(null);
                }}
              >
                <DialogTrigger asChild>
                  <button
                    type="button"
                    className="type-meta inline-flex h-8 items-center gap-1.5 rounded-full border px-3 font-mono tabular-nums cursor-pointer transition-colors hover:border-[var(--hairline-strong)]"
                    style={{
                      borderColor: 'var(--hairline)',
                      background: 'var(--surface)',
                      color: 'var(--body)',
                    }}
                    title="查看学习进度与导入导出"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: 'var(--muted)' }} />
                    <span>{storedProgress ? `${stats.mastered}/${stats.total}` : '进度异常'}</span>
                  </button>
                </DialogTrigger>

                <DialogContent className="max-h-[90dvh] overflow-y-auto p-6 space-y-5">
                  <div className="space-y-1">
                    <DialogTitle className="type-h2">本地学习进度</DialogTitle>
                    <DialogDescription className="type-meta" style={{ color: 'var(--muted)' }}>
                      进度保存在当前浏览器中，支持 JSON 备份与合并导入。
                    </DialogDescription>
                  </div>

                  {!storedProgress ? (
                    <p role="alert" className="type-meta">
                      无法读取本地进度，请检查浏览器存储权限。
                    </p>
                  ) : (
                    <div
                      className="grid grid-cols-3 divide-x divide-[var(--hairline)] rounded-xl border text-center overflow-hidden"
                      style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
                    >
                      <div className="py-3.5">
                        <div className="font-mono text-xl font-bold tabular-nums" style={{ color: 'var(--emerald-ink)' }}>
                          {stats.mastered}
                        </div>
                        <div className="type-meta" style={{ color: 'var(--muted)' }}>已掌握</div>
                      </div>
                      <div className="py-3.5">
                        <div className="font-mono text-xl font-bold tabular-nums" style={{ color: 'var(--diff-med-ink)' }}>
                          {stats.review}
                        </div>
                        <div className="type-meta" style={{ color: 'var(--muted)' }}>待复习</div>
                      </div>
                      <div className="py-3.5">
                        <div className="font-mono text-xl font-bold tabular-nums" style={{ color: 'var(--ink)' }}>
                          {stats.total - stats.mastered - stats.review}
                        </div>
                        <div className="type-meta" style={{ color: 'var(--muted)' }}>未开始</div>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={handleRandomReview} className="pill-primary px-4 py-2 cursor-pointer">
                      <Shuffle className="h-3.5 w-3.5" />
                      <span>随机复习</span>
                    </button>
                    <button type="button" onClick={handleExport} className="pill-ghost px-4 py-2 cursor-pointer">
                      <Download className="h-3.5 w-3.5" />
                      <span>导出 JSON</span>
                    </button>
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="pill-ghost px-4 py-2 cursor-pointer">
                      <Upload className="h-3.5 w-3.5" />
                      <span>导入 JSON</span>
                    </button>
                    <input ref={fileInputRef} type="file" accept="application/json" className="hidden" onChange={handleImportFile} />
                  </div>

                  {pendingImport && (
                    <div className="space-y-3 type-meta">
                      <p role="alert">
                        {pendingImport.ids.length} 道题存在冲突（#{pendingImport.ids.slice(0, 5).join('、#')}
                        {pendingImport.ids.length > 5 ? ' 等' : ''}），请选择冲突保留策略：
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button type="button" className="pill-primary px-3 py-1.5 cursor-pointer" onClick={() => importRecords(pendingImport.text, 'local')}>
                          保留本地
                        </button>
                        <button type="button" className="pill-ghost px-3 py-1.5 cursor-pointer" onClick={() => importRecords(pendingImport.text, 'backup')}>
                          使用备份覆盖
                        </button>
                        <button type="button" className="pill-ghost px-3 py-1.5 cursor-pointer" onClick={() => setPendingImport(null)}>
                          取消
                        </button>
                      </div>
                    </div>
                  )}
                  {importFeedback && (
                    <p role="status" className="type-meta font-medium" style={{ color: 'var(--emerald-ink)' }}>
                      {importFeedback}
                    </p>
                  )}
                </DialogContent>
              </Dialog>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="type-meta inline-flex items-center gap-1 px-2 py-1 hover:underline cursor-pointer"
                  style={{ color: 'var(--sky-ink)' }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>重置</span>
                </button>
              )}
            </div>
          </div>

          {/* Selected Extra Multi-Tag Chips Strip */}
          {extraSelectedTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[12px]" style={{ color: 'var(--muted)' }}>已选模型：</span>
              {extraSelectedTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[12px] font-medium cursor-pointer transition-colors"
                  style={{
                    borderColor: 'var(--sky-border)',
                    background: 'var(--sky-surface)',
                    color: 'var(--sky-ink)',
                  }}
                >
                  <span>{tag}</span>
                  <X className="h-3 w-3" />
                </button>
              ))}
              <span className="ml-1 font-mono text-[12px] tabular-nums" style={{ color: 'var(--muted)' }}>
                匹配 {filtered.length} 题
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Compact Restrained Flagship Drafting Showcase Strip (2 Rows by Default, Expandable to All 13) */}
      {!hasActiveFilters && flagshipShowcase.length > 0 && (
        <section
          className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 pt-5"
          aria-label="标杆精讲"
          data-flagship-showcase="true"
        >
          <div className="atlas-card overflow-hidden">
            <div
              className="flex flex-wrap items-center justify-between gap-3 border-b px-4 sm:px-6 py-2.5"
              style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--sky-ink)' }} />
                <span className="text-[13px] font-semibold" style={{ color: 'var(--ink)' }}>
                  标杆精讲
                </span>
                <span className="hidden sm:inline text-[12.5px]" style={{ color: 'var(--muted)' }}>
                  原生互动动画 · 逐行单步调试
                </span>
              </div>
              <div className="flex items-center gap-3">
                {flagshipShowcase.length > 8 && (
                  <button
                    type="button"
                    onClick={() => setShowcaseExpanded((v) => !v)}
                    className="font-mono text-[12px] cursor-pointer hover:underline"
                    style={{ color: 'var(--muted)' }}
                    data-showcase-expand="true"
                  >
                    {showcaseExpanded ? '收起' : `展开全部 ${flagshipShowcase.length} 题`}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    React.startTransition(() => {
                      setScope('flagship');
                      setSelectedTags([]);
                    });
                  }}
                  className="font-mono text-[12px] tabular-nums cursor-pointer hover:underline"
                  style={{ color: 'var(--sky-ink)' }}
                >
                  列表筛选 ({flagshipShowcase.length}) →
                </button>
              </div>
            </div>

            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px"
              style={{ background: 'var(--hairline)' }}
            >
              {(showcaseExpanded ? flagshipShowcase : flagshipShowcase.slice(0, 8)).map((item) => (
                <a
                  key={item.id}
                  href={`/problems/${item.id}/`}
                  className="group flex flex-col gap-1 px-4 py-3 no-underline transition-colors hover:bg-[var(--canvas-soft)]"
                  style={{ background: 'var(--surface)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-mono text-[12.5px] font-medium tabular-nums"
                      style={{ color: 'var(--sky-ink)' }}
                    >
                      #{item.id}
                    </span>
                    <span className="text-[12px] truncate" style={{ color: 'var(--muted)' }}>
                      {item.archetype}
                    </span>
                  </div>
                  <span
                    className="truncate text-[13.5px] font-medium group-hover:text-[var(--sky-ink)] transition-colors"
                    style={{ color: 'var(--ink)' }}
                  >
                    {item.title}
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Clean Minimal Problem List Card (Progressive Batched Rendering + content-visibility) */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 pt-4">
        <div className="atlas-card overflow-hidden" style={{ contain: 'layout style' }}>
          {filtered.length === 0 ? (
            <div className="px-6 py-16 text-center space-y-3">
              <p className="type-body" style={{ color: 'var(--muted)' }}>
                当前筛选条件下暂无匹配题目。
              </p>
              <button type="button" onClick={resetFilters} className="pill-ghost px-4 py-1.5 cursor-pointer">
                重置筛选
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[var(--hairline)]">
              {visibleRows.map((p) => (
                <ProblemRow
                  key={p.id}
                  problem={p}
                  status={getProblemProgress(progress, p.id).status}
                  onToggleTag={toggleTag}
                  onCycleMastery={cycleMastery}
                />
              ))}
            </div>
          )}
        </div>

        {/* Progressive Scroll Sentinel */}
        {visibleCount < filtered.length && (
          <div ref={sentinelRef} className="py-6 text-center">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => Math.min(filtered.length, c + BATCH_STEP))}
              className="pill-ghost px-4 py-1.5 cursor-pointer"
            >
              加载更多（已显示 {visibleCount} / {filtered.length}）
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
