import * as React from 'react';
import {
  Search,
  SlidersHorizontal,
  Download,
  Upload,
  Shuffle,
  Sparkles,
  Check,
  RotateCcw,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from './ui/dialog';
import {
  exportProgressJson,
  getProblemProgress,
  importProgressJson,
  loadProgress,
  pickRandomProblemId,
  setProblemStatusDirect,
} from '../lib/progress';
import {
  isFlagshipId,
  type Difficulty,
  type ProblemIndexItem,
  type ProgressMap,
  type StudyStatus,
} from '../lib/types';

interface HomeDirectoryProps {
  problems: ProblemIndexItem[];
  topTags: { name: string; count: number }[];
}

type ScopeFilter = 'all' | 'flagship';
type MasteryFilter = 'all' | 'unstarted' | 'review' | 'mastered';

const NEXT_STATUS: Record<StudyStatus, StudyStatus> = {
  unstarted: 'mastered',
  mastered: 'review',
  review: 'unstarted',
};

const STATUS_LABEL: Record<StudyStatus, string> = {
  unstarted: '未学（点击切换为已掌握）',
  mastered: '已掌握（点击切换为待复习）',
  review: '待复习（点击重置为未学）',
};

export default function HomeDirectory({ problems, topTags }: HomeDirectoryProps) {
  const [scope, setScope] = React.useState<ScopeFilter>('all');
  const [selectedTag, setSelectedTag] = React.useState<string>('');
  const [difficulty, setDifficulty] = React.useState<Difficulty | ''>('');
  const [masteryFilter, setMasteryFilter] = React.useState<MasteryFilter>('all');
  const [query, setQuery] = React.useState('');
  const [progress, setProgress] = React.useState<ProgressMap>({});
  const [importFeedback, setImportFeedback] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    setProgress(loadProgress());
    const onProgressChange = () => setProgress(loadProgress());
    window.addEventListener('lc-progress-change', onProgressChange);
    return () => window.removeEventListener('lc-progress-change', onProgressChange);
  }, []);

  const stats = React.useMemo(() => {
    let mastered = 0;
    let review = 0;
    for (const p of problems) {
      const st = getProblemProgress(progress, p.id).status;
      if (st === 'mastered') mastered++;
      else if (st === 'review') review++;
    }
    return { mastered, review, total: problems.length };
  }, [problems, progress]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return problems.filter((p) => {
      if (scope === 'flagship' && !isFlagshipId(p.id)) return false;
      if (selectedTag && !p.tags.includes(selectedTag)) return false;
      if (difficulty && p.difficulty !== difficulty) return false;
      if (masteryFilter !== 'all') {
        const st = getProblemProgress(progress, p.id).status;
        if (st !== masteryFilter) return false;
      }
      if (q) {
        const hay = `${p.id} ${p.title} ${p.englishTitle} ${p.tags.join(' ')} ${p.insight}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [problems, scope, selectedTag, difficulty, masteryFilter, query, progress]);

  const cycleMastery = (id: number) => {
    const curr = getProblemProgress(progress, id).status;
    const next = NEXT_STATUS[curr];
    const updated = setProblemStatusDirect(id, next);
    setProgress({ ...updated });
  };

  const handleExport = () => {
    const json = exportProgressJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leetcode-atlas-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importProgressJson(text);
    if (res.ok) {
      setProgress(loadProgress());
      setImportFeedback(`已成功导入 ${res.count} 条本地学习记录。`);
    } else {
      setImportFeedback(`导入失败：${res.error || '文件格式不正确'}`);
    }
    e.target.value = '';
  };

  const handleRandomReview = () => {
    const picked = pickRandomProblemId(
      problems.map((p) => p.id),
      progress,
      true
    );
    if (picked !== null) {
      window.location.href = `/problems/${picked}/`;
    }
  };

  const resetFilters = () => {
    setScope('all');
    setSelectedTag('');
    setDifficulty('');
    setMasteryFilter('all');
    setQuery('');
  };

  const hasActiveFilters =
    scope !== 'all' ||
    selectedTag !== '' ||
    difficulty !== '' ||
    masteryFilter !== 'all' ||
    query.trim() !== '';

  return (
    <div>
      {/* Quiet Filter Bar (Full-bleed 1px hairline band) */}
      <div
        className="border-b px-5 sm:px-8 lg:px-10 py-4 space-y-3"
        style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Scope + Top Algorithm Tags */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setScope('all');
                setSelectedTag('');
              }}
              className="rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors"
              style={{
                borderColor: scope === 'all' && !selectedTag ? 'var(--ink)' : 'var(--hairline)',
                background: scope === 'all' && !selectedTag ? 'var(--ink)' : 'var(--canvas)',
                color: scope === 'all' && !selectedTag ? 'var(--ink-inverse)' : 'var(--body)',
              }}
            >
              全部 {problems.length}
            </button>

            <button
              type="button"
              onClick={() => {
                setScope(scope === 'flagship' ? 'all' : 'flagship');
                setSelectedTag('');
              }}
              className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors"
              style={{
                borderColor: scope === 'flagship' ? 'var(--sky-border)' : 'var(--hairline)',
                background: scope === 'flagship' ? 'var(--sky-surface)' : 'var(--canvas)',
                color: scope === 'flagship' ? 'var(--sky-ink)' : 'var(--body)',
              }}
            >
              <Sparkles className="h-3 w-3" />
              <span>标杆精讲 3</span>
            </button>

            {topTags.slice(0, 6).map((t) => {
              const active = selectedTag === t.name;
              return (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => {
                    setScope('all');
                    setSelectedTag(active ? '' : t.name);
                  }}
                  className="rounded-full border px-2.5 py-1 text-xs cursor-pointer transition-colors"
                  style={{
                    borderColor: active ? 'var(--ink)' : 'var(--hairline)',
                    background: active ? 'var(--ink)' : 'var(--canvas)',
                    color: active ? 'var(--ink-inverse)' : 'var(--muted)',
                  }}
                >
                  {t.name}
                  <span className="ml-1 font-mono text-[10px] opacity-70">{t.count}</span>
                </button>
              );
            })}
          </div>

          {/* Right: Inline Filter Input + Subtle Progress Dialog Trigger */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: 'var(--ghost)' }}
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="筛选题号 / 标题 / 思路..."
                className="h-8 w-48 sm:w-56 rounded-full border pl-8 pr-3 text-xs outline-none focus:border-[var(--hairline-strong)]"
                style={{
                  borderColor: 'var(--hairline)',
                  background: 'var(--canvas)',
                  color: 'var(--ink)',
                }}
              />
            </div>

            <Dialog>
              <DialogTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-mono tabular-nums cursor-pointer transition-colors"
                  style={{
                    borderColor: 'var(--hairline)',
                    background: 'var(--canvas)',
                    color: 'var(--body)',
                  }}
                  title="查看掌握统计与导入导出"
                >
                  <SlidersHorizontal className="h-3 w-3" style={{ color: 'var(--muted)' }} />
                  <span>
                    {stats.mastered}/{stats.total}
                  </span>
                </button>
              </DialogTrigger>

              <DialogContent className="rounded-xl p-6 space-y-5">
                <div className="space-y-1">
                  <DialogTitle className="text-base font-semibold">
                    本地学习进度与备份
                  </DialogTitle>
                  <DialogDescription className="text-xs" style={{ color: 'var(--muted)' }}>
                    进度保存在浏览器 localStorage 中，无需账号，支持随时导出 JSON 备份或跨设备恢复。
                  </DialogDescription>
                </div>

                <div
                  className="grid grid-cols-3 divide-x border text-center"
                  style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
                >
                  <div className="py-3">
                    <div className="font-mono text-lg font-bold tabular-nums" style={{ color: 'var(--emerald-ink)' }}>
                      {stats.mastered}
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--muted)' }}>已掌握</div>
                  </div>
                  <div className="py-3">
                    <div className="font-mono text-lg font-bold tabular-nums" style={{ color: 'var(--diff-med-ink)' }}>
                      {stats.review}
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--muted)' }}>待复习</div>
                  </div>
                  <div className="py-3">
                    <div className="font-mono text-lg font-bold tabular-nums" style={{ color: 'var(--ink)' }}>
                      {stats.total - stats.mastered - stats.review}
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--muted)' }}>未开始</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRandomReview}
                    className="pill-primary px-3.5 py-2 text-xs cursor-pointer"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    <span>随机复习一题</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExport}
                    className="pill-ghost px-3.5 py-2 text-xs cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>导出 JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="pill-ghost px-3.5 py-2 text-xs cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>导入 JSON</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={handleImportFile}
                  />
                </div>

                {importFeedback && (
                  <p
                    className="text-xs font-medium"
                    style={{ color: 'var(--emerald-ink)' }}
                  >
                    {importFeedback}
                  </p>
                )}
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Secondary Micro-Row: Difficulty + Mastery Filter + Active Count */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1">
              <span className="mr-1 text-[11px]" style={{ color: 'var(--ghost)' }}>
                难度
              </span>
              {(['', '简单', '中等', '困难'] as const).map((d) => (
                <button
                  key={d || 'all'}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  className="rounded px-2 py-0.5 text-xs cursor-pointer transition-colors"
                  style={{
                    background: difficulty === d ? 'var(--canvas)' : 'transparent',
                    color: difficulty === d ? 'var(--ink)' : 'var(--muted)',
                    border:
                      difficulty === d
                        ? '1px solid var(--hairline-strong)'
                        : '1px solid transparent',
                  }}
                >
                  {d || '不限'}
                </button>
              ))}
            </div>

            <span className="hidden sm:inline" style={{ color: 'var(--hairline-strong)' }}>
              |
            </span>

            <div className="flex items-center gap-1">
              <span className="mr-1 text-[11px]" style={{ color: 'var(--ghost)' }}>
                状态
              </span>
              {(
                [
                  ['all', '全部'],
                  ['mastered', '已掌握'],
                  ['review', '待复习'],
                  ['unstarted', '未开始'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setMasteryFilter(k)}
                  className="rounded px-2 py-0.5 text-xs cursor-pointer transition-colors"
                  style={{
                    background: masteryFilter === k ? 'var(--canvas)' : 'transparent',
                    color: masteryFilter === k ? 'var(--ink)' : 'var(--muted)',
                    border:
                      masteryFilter === k
                        ? '1px solid var(--hairline-strong)'
                        : '1px solid transparent',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums" style={{ color: 'var(--muted)' }}>
            <span>显示 {filtered.length} / {problems.length}</span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-sans hover:underline cursor-pointer"
                style={{ color: 'var(--sky-ink)' }}
              >
                <RotateCcw className="h-3 w-3" />
                <span>清除筛选</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Pure Typographic Hairline Directory */}
      <div className="divide-y" style={{ borderColor: 'var(--hairline)' }}>
        {/* Column Header Strip */}
        <div
          className="hidden md:grid grid-cols-[64px_220px_minmax(0,1fr)_84px_56px_44px] items-center gap-4 px-5 sm:px-8 lg:px-10 py-2.5 text-[11px] font-mono uppercase tracking-wider"
          style={{ color: 'var(--ghost)', background: 'var(--canvas)' }}
        >
          <span>ID</span>
          <span>题目</span>
          <span>一句话核心直觉</span>
          <span className="text-right">交互版</span>
          <span className="text-right">难度</span>
          <span className="text-center">掌握</span>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-16 text-center space-y-3">
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              当前筛选条件下暂无匹配题目。
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="pill-ghost px-4 py-1.5 text-xs cursor-pointer"
            >
              重置全部筛选条件
            </button>
          </div>
        ) : (
          filtered.map((p) => {
            const flagship = isFlagshipId(p.id);
            const st = getProblemProgress(progress, p.id).status;
            return (
              <div
                key={p.id}
                className="group grid grid-cols-[54px_minmax(0,1fr)_auto] md:grid-cols-[64px_220px_minmax(0,1fr)_84px_56px_44px] items-center gap-3 md:gap-4 px-5 sm:px-8 lg:px-10 py-3.5 transition-colors hover:bg-[var(--canvas-soft)]"
                style={{ borderColor: 'var(--hairline)' }}
              >
                {/* ID */}
                <a
                  href={`/problems/${p.id}/`}
                  className="font-mono text-xs tabular-nums no-underline"
                  style={{ color: flagship ? 'var(--sky-ink)' : 'var(--ghost)' }}
                >
                  #{p.id}
                </a>

                {/* Title */}
                <a
                  href={`/problems/${p.id}/`}
                  className="min-w-0 no-underline"
                >
                  <div
                    className="truncate text-sm font-medium group-hover:underline"
                    style={{ color: 'var(--ink)' }}
                  >
                    {p.title}
                  </div>
                  <div
                    className="mt-0.5 truncate text-xs md:hidden"
                    style={{ color: 'var(--muted)' }}
                  >
                    {p.insight}
                  </div>
                </a>

                {/* Concise 1-line Core Intuition (Desktop) */}
                <a
                  href={`/problems/${p.id}/`}
                  className="hidden md:block min-w-0 truncate text-[13px] no-underline"
                  style={{ color: 'var(--muted)' }}
                  title={p.insight}
                >
                  {p.insight}
                </a>

                {/* Subtle v2 / legacy indicator */}
                <div className="hidden md:flex justify-end">
                  {flagship ? (
                    <span
                      className="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold"
                      style={{
                        background: 'var(--sky-surface)',
                        color: 'var(--sky-ink)',
                      }}
                    >
                      v2 Debug
                    </span>
                  ) : p.hasDemo ? (
                    <span className="font-mono text-[10px]" style={{ color: 'var(--ghost)' }}>
                      v1 Demo
                    </span>
                  ) : (
                    <span className="font-mono text-[10px]" style={{ color: 'var(--ghost)' }}>
                      精讲
                    </span>
                  )}
                </div>

                {/* Difficulty Text */}
                <div className="hidden md:block text-right">
                  <span
                    className={`diff-text ${
                      p.difficulty === '简单'
                        ? 'diff-easy'
                        : p.difficulty === '困难'
                          ? 'diff-hard'
                          : 'diff-medium'
                    }`}
                  >
                    {p.difficulty}
                  </span>
                </div>

                {/* Quiet Mastery Dot Toggle */}
                <div className="flex items-center justify-end md:justify-center gap-2">
                  <span
                    className={`md:hidden diff-text ${
                      p.difficulty === '简单'
                        ? 'diff-easy'
                        : p.difficulty === '困难'
                          ? 'diff-hard'
                          : 'diff-medium'
                    }`}
                  >
                    {p.difficulty}
                  </span>
                  <button
                    type="button"
                    onClick={() => cycleMastery(p.id)}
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
                            ? 'var(--canvas-soft)'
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
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: 'var(--diff-med-ink)' }}
                      />
                    ) : null}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
