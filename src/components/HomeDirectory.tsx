import * as React from 'react';
import {
  Search,
  SlidersHorizontal,
  Download,
  Upload,
  Shuffle,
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
  unstarted: '未学（点击标记为已掌握）',
  mastered: '已掌握（点击标记为待复习）',
  review: '待复习（点击重置为未学）',
};

export default function HomeDirectory({ problems, topTags }: HomeDirectoryProps) {
  const [scope, setScope] = React.useState<ScopeFilter>('all');
  const [selectedTag, setSelectedTag] = React.useState<string>('');
  const [difficulty, setDifficulty] = React.useState<Difficulty | ''>('');
  const [masteryFilter, setMasteryFilter] = React.useState<MasteryFilter>('all');
  const [query, setQuery] = React.useState('');
  const [storedProgress, setProgress] = React.useState<ProgressMap | null>({});
  const progress = storedProgress ?? {};
  const [pendingImport, setPendingImport] = React.useState<{
    text: string;
    ids: string[];
    snapshot: string;
  } | null>(null);
  const [importFeedback, setImportFeedback] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const activeFile = React.useRef<File | null>(null);

  React.useEffect(() => {
    setProgress(loadProgress());
    const onProgressChange = (event: Event) => setProgress((event as CustomEvent<ProgressMap>).detail);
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
    if (!storedProgress) return window.alert('无法读取本地进度，请检查浏览器存储后刷新。');
    const curr = getProblemProgress(progress, id).status;
    const next = NEXT_STATUS[curr];
    try {
      setProblemStatusDirect(id, next);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : '未保存学习进度。');
    }
  };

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
    const res = importProgressJson(text, choice && pendingImport
      ? { choice, snapshot: pendingImport.snapshot } : undefined);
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
      {/* Quiet Filter Bar */}
      <div
        className="border-b px-5 sm:px-8 lg:px-10 py-4 space-y-3.5"
        style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setScope('all');
                setSelectedTag('');
              }}
              className="type-meta rounded-full border px-3 py-1 font-medium cursor-pointer transition-colors"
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
              className="type-meta rounded-full border px-3 py-1 font-medium cursor-pointer transition-colors"
              style={{
                borderColor: scope === 'flagship' ? 'var(--sky-border)' : 'var(--hairline)',
                background: scope === 'flagship' ? 'var(--sky-surface)' : 'var(--canvas)',
                color: scope === 'flagship' ? 'var(--sky-ink)' : 'var(--body)',
              }}
            >
              标杆精讲 3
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
                  className="type-meta rounded-full border px-3 py-1 cursor-pointer transition-colors"
                  style={{
                    borderColor: active ? 'var(--ink)' : 'var(--hairline)',
                    background: active ? 'var(--ink)' : 'var(--canvas)',
                    color: active ? 'var(--ink-inverse)' : 'var(--muted)',
                  }}
                >
                  {t.name}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: 'var(--ghost)' }}
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="筛选题号或关键词..."
                className="type-meta h-8 w-48 sm:w-56 rounded-full border pl-8 pr-3 outline-none focus:border-[var(--hairline-strong)]"
                style={{
                  borderColor: 'var(--hairline)',
                  background: 'var(--canvas)',
                  color: 'var(--ink)',
                }}
              />
            </div>

            <Dialog onOpenChange={() => {
              activeFile.current = null;
              setPendingImport(null);
              setImportFeedback(null);
            }}>
              <DialogTrigger asChild>
                <button
                  type="button"
                  className="type-meta inline-flex h-8 items-center gap-1.5 rounded-full border px-3 font-mono tabular-nums cursor-pointer transition-colors"
                  style={{
                    borderColor: 'var(--hairline)',
                    background: 'var(--canvas)',
                    color: 'var(--body)',
                  }}
                  title="查看学习进度与导入导出"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: 'var(--muted)' }} />
                  <span>
                    {storedProgress ? `${stats.mastered}/${stats.total}` : '无法读取进度'}
                  </span>
                </button>
              </DialogTrigger>

              <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-xl p-6 space-y-5">
                <div className="space-y-1.5">
                  <DialogTitle className="type-h2">
                    本地学习进度
                  </DialogTitle>
                  <DialogDescription className="type-meta" style={{ color: 'var(--muted)' }}>
                    进度保存在本地浏览器中。导入会合并新题，保留本地独有的记录。
                  </DialogDescription>
                </div>

                {!storedProgress ? <p role="alert">无法读取本地进度，请检查浏览器存储权限或本地数据。</p> : <div
                  className="grid grid-cols-3 divide-x border text-center"
                  style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
                >
                  <div className="py-3.5">
                    <div className="font-mono text-xl font-semibold tabular-nums" style={{ color: 'var(--emerald-ink)' }}>
                      {stats.mastered}
                    </div>
                    <div className="type-meta" style={{ color: 'var(--muted)' }}>已掌握</div>
                  </div>
                  <div className="py-3.5">
                    <div className="font-mono text-xl font-semibold tabular-nums" style={{ color: 'var(--diff-med-ink)' }}>
                      {stats.review}
                    </div>
                    <div className="type-meta" style={{ color: 'var(--muted)' }}>待复习</div>
                  </div>
                  <div className="py-3.5">
                    <div className="font-mono text-xl font-semibold tabular-nums" style={{ color: 'var(--ink)' }}>
                      {stats.total - stats.mastered - stats.review}
                    </div>
                    <div className="type-meta" style={{ color: 'var(--muted)' }}>未开始</div>
                  </div>
                </div>}

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleRandomReview}
                    className="pill-primary px-4 py-2 cursor-pointer"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    <span>随机复习一题</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExport}
                    className="pill-ghost px-4 py-2 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>导出 JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="pill-ghost px-4 py-2 cursor-pointer"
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

                {pendingImport && (
                  <div className="space-y-3 type-meta">
                    <p role="alert">
                      {pendingImport.ids.length} 道题的状态或收藏有冲突（#{pendingImport.ids.slice(0, 5).join('、#')}
                      {pendingImport.ids.length > 5 ? ' 等' : ''}）。请选择保留哪一方的冲突记录，其他新题将一并导入。
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className="pill-primary px-3 py-2 cursor-pointer"
                        onClick={() => importRecords(pendingImport.text, 'local')}>保留本地</button>
                      <button type="button" className="pill-ghost px-3 py-2 cursor-pointer"
                        onClick={() => importRecords(pendingImport.text, 'backup')}>使用备份覆盖冲突项</button>
                      <button type="button" className="pill-ghost px-3 py-2 cursor-pointer"
                        onClick={() => setPendingImport(null)}>取消导入</button>
                    </div>
                  </div>
                )}
                {importFeedback && (
                  <p role="status" className="type-meta font-medium">
                    {importFeedback}
                  </p>
                )}
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Difficulty + Mastery Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 type-meta">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1">
              <span className="mr-1" style={{ color: 'var(--muted)' }}>难度</span>
              {(['', '简单', '中等', '困难'] as const).map((d) => (
                <button
                  key={d || 'all'}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  className="rounded px-2 py-0.5 cursor-pointer transition-colors"
                  style={{
                    background: difficulty === d ? 'var(--canvas)' : 'transparent',
                    color: difficulty === d ? 'var(--ink)' : 'var(--muted)',
                    border:
                      difficulty === d
                        ? '1px solid var(--hairline-strong)'
                        : '1px solid transparent',
                  }}
                >
                  {d || '全部'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <span className="mr-1" style={{ color: 'var(--muted)' }}>状态</span>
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
                  className="rounded px-2 py-0.5 cursor-pointer transition-colors"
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

          <div className="flex items-center gap-3 font-mono tabular-nums" style={{ color: 'var(--muted)' }}>
            <span>{filtered.length} / {problems.length}</span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-sans hover:underline cursor-pointer"
                style={{ color: 'var(--sky-ink)' }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>重置</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Uncluttered Typographic Directory: ID · Title · 1-Line Intuition · Difficulty · Mastery */}
      <div className="divide-y" style={{ borderColor: 'var(--hairline)' }}>
        <div
          className="hidden md:grid grid-cols-[68px_240px_minmax(0,1fr)_56px_44px] items-center gap-5 px-5 sm:px-8 lg:px-10 py-3 type-meta"
          style={{ color: 'var(--muted)', background: 'var(--canvas)' }}
        >
          <span>题号</span>
          <span>题目</span>
          <span>核心直觉</span>
          <span className="text-right">难度</span>
          <span className="text-center">掌握</span>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-16 text-center space-y-3">
            <p className="type-body" style={{ color: 'var(--muted)' }}>
              当前筛选条件下暂无匹配题目。
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="pill-ghost px-4 py-1.5 cursor-pointer"
            >
              重置筛选条件
            </button>
          </div>
        ) : (
          filtered.map((p) => {
            const flagship = isFlagshipId(p.id);
            const st = getProblemProgress(progress, p.id).status;
            return (
              <div
                key={p.id}
                className="group grid grid-cols-[56px_minmax(0,1fr)_auto] md:grid-cols-[68px_240px_minmax(0,1fr)_56px_44px] items-center gap-3 md:gap-5 px-5 sm:px-8 lg:px-10 py-4 transition-colors hover:bg-[var(--canvas-soft)]"
                style={{ borderColor: 'var(--hairline)' }}
              >
                <a
                  href={`/problems/${p.id}/`}
                  className="font-mono type-meta tabular-nums no-underline"
                  style={{ color: flagship ? 'var(--sky-ink)' : 'var(--muted)' }}
                >
                  #{p.id}
                </a>

                <a href={`/problems/${p.id}/`} className="min-w-0 no-underline">
                  <div
                    className="truncate text-[15px] font-medium group-hover:underline"
                    style={{ color: 'var(--ink)' }}
                  >
                    {p.title}
                  </div>
                  <div
                    className="mt-1 truncate type-meta md:hidden"
                    style={{ color: 'var(--muted)' }}
                  >
                    {p.insight}
                  </div>
                </a>

                <a
                  href={`/problems/${p.id}/`}
                  className="hidden md:block min-w-0 truncate text-[14px] no-underline"
                  style={{ color: 'var(--muted)' }}
                  title={p.insight}
                >
                  {p.insight}
                </a>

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

                <div className="flex items-center justify-end md:justify-center gap-2.5">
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
