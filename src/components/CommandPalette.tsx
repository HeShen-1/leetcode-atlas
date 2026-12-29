import * as React from 'react';
import { Command } from 'cmdk';
import { Search, Sparkles, Tag, ArrowRight } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog';
import { isFlagshipId } from '../lib/types';

export interface PaletteProblem {
  id: number;
  title: string;
  englishTitle: string;
  difficulty: string;
  tags: string[];
}

export interface PaletteTag {
  name: string;
  count: number;
}

interface SearchIndexPayload {
  problems: PaletteProblem[];
  tags: PaletteTag[];
}

const FLAGSHIP_LABEL: Record<number, string> = {
  1: '哈希互补',
  3: '滑动窗口',
  209: '最短滑窗',
  1658: '逆向滑窗',
  32: '下标栈',
  2104: '单调栈贡献',
  704: '二分空间',
  115: '二维序列DP',
  1202: '并查集连通',
  3530: 'DAG状压DP',
  2262: '线性贡献',
  1254: '网格洪泛',
  1140: '区间博弈',
};

let cachedIndex: SearchIndexPayload | null = null;
let inflightRequest: Promise<SearchIndexPayload> | null = null;

async function fetchSearchIndex(): Promise<SearchIndexPayload> {
  if (cachedIndex) return cachedIndex;
  if (!inflightRequest) {
    inflightRequest = fetch('/search-index.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<SearchIndexPayload>;
      })
      .then((data) => {
        cachedIndex = data;
        return data;
      })
      .catch((err) => {
        inflightRequest = null;
        throw err;
      });
  }
  return inflightRequest;
}

export default function CommandPalette() {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [indexData, setIndexData] = React.useState<SearchIndexPayload | null>(cachedIndex);
  const [loading, setLoading] = React.useState(false);

  const ensureLoaded = React.useCallback(() => {
    if (cachedIndex) {
      setIndexData(cachedIndex);
      return;
    }
    setLoading(true);
    fetchSearchIndex()
      .then((data) => setIndexData(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => {
          if (!prev) ensureLoaded();
          return !prev;
        });
        return;
      }

      if (!isEditable && e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        ensureLoaded();
        setOpen(true);
      }
    };

    const onCustomOpen = () => {
      ensureLoaded();
      setOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('atlas:open-command-palette', onCustomOpen);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('atlas:open-command-palette', onCustomOpen);
    };
  }, [ensureLoaded]);

  const problems = indexData?.problems ?? [];
  const tags = indexData?.tags ?? [];

  const flagships = React.useMemo(
    () => problems.filter((p) => isFlagshipId(p.id)),
    [problems]
  );

  // When query is empty, show top 16 tags to keep the initial list tidy;
  // when searching, expose ALL tags so every algorithm model is discoverable.
  const visibleTags = React.useMemo(
    () => (query.trim().length > 0 ? tags : tags.slice(0, 16)),
    [tags, query]
  );

  const navigate = (href: string) => {
    setOpen(false);
    window.location.href = href;
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          ensureLoaded();
          setOpen(true);
        }}
        onMouseEnter={ensureLoaded}
        data-command-trigger="true"
        className="type-meta inline-flex items-center gap-2 rounded-full border px-3.5 py-1 transition-colors cursor-pointer hover:border-[var(--hairline-strong)]"
        style={{
          borderColor: 'var(--hairline)',
          background: 'var(--surface)',
          color: 'var(--muted)',
        }}
        aria-label="打开全局搜索面板 (⌘K 或 /)"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">搜索题号或算法</span>
        <span className="inline sm:hidden">搜索</span>
        <kbd
          className="ml-1 hidden rounded border px-1.5 py-0.5 font-mono text-[12px] leading-none sm:inline-block"
          style={{
            borderColor: 'var(--hairline-strong)',
            background: 'var(--canvas)',
            color: 'var(--ghost)',
          }}
        >
          ⌘K
        </kbd>
      </button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (next) ensureLoaded();
          setOpen(next);
          if (!next) setQuery('');
        }}
      >
        <DialogContent
          hideClose
          className="overflow-hidden rounded-xl p-0 !top-[16%] !-translate-y-0"
          aria-label="全局题目与算法检索"
        >
          <DialogTitle className="sr-only">全局题目与算法检索</DialogTitle>
          <DialogDescription className="sr-only">
            输入题号、中文标题、英文标题或算法标签快速跳转
          </DialogDescription>
          <Command label="LeetCode Atlas 检索" shouldFilter={true}>
            <div
              className="flex items-center gap-3 border-b px-4 py-3.5"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--ghost)' }} />
              <Command.Input
                value={query}
                onValueChange={setQuery}
                placeholder="输入题号、题名或算法标签..."
                className="w-full bg-transparent text-[15px] outline-none placeholder:text-[var(--ghost)]"
                style={{ color: 'var(--ink)' }}
                autoFocus
              />
              <kbd
                className="shrink-0 rounded border px-1.5 py-0.5 font-mono text-[12px] leading-none"
                style={{
                  borderColor: 'var(--hairline)',
                  color: 'var(--ghost)',
                }}
              >
                Esc
              </kbd>
            </div>

            <Command.List className="max-h-[400px] overflow-y-auto p-2">
              {loading && !indexData ? (
                <div className="py-10 text-center type-meta" style={{ color: 'var(--muted)' }}>
                  正在加载全站索引...
                </div>
              ) : (
                <>
                  <Command.Empty className="py-10 text-center type-meta" style={{ color: 'var(--muted)' }}>
                    未找到匹配的题目或算法标签
                  </Command.Empty>

                  {flagships.length > 0 && (
                    <Command.Group heading="标杆精讲">
                      {flagships.map((p) => (
                        <Command.Item
                          key={`flagship-${p.id}`}
                          value={`标杆 ${p.id} ${p.title} ${p.englishTitle} ${p.tags.join(' ')}`}
                          onSelect={() => navigate(`/problems/${p.id}/`)}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--sky-ink)' }} />
                            <span className="font-mono text-[13px] tabular-nums shrink-0" style={{ color: 'var(--muted)' }}>
                              #{p.id}
                            </span>
                            <span className="font-medium truncate" style={{ color: 'var(--ink)' }}>
                              {p.title}
                            </span>
                          </div>
                          <span className="type-meta shrink-0 hidden sm:inline" style={{ color: 'var(--sky-ink)' }}>
                            {FLAGSHIP_LABEL[p.id]}
                          </span>
                        </Command.Item>
                      ))}
                    </Command.Group>
                  )}

                  {problems.length > 0 && (
                    <Command.Group heading={`全部题目 (${problems.length})`}>
                      {problems.map((p) => (
                        <Command.Item
                          key={`p-${p.id}`}
                          value={`${p.id} ${p.title} ${p.englishTitle} ${p.difficulty} ${p.tags.join(' ')}`}
                          onSelect={() => navigate(`/problems/${p.id}/`)}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-mono text-[13px] tabular-nums w-12 shrink-0" style={{ color: 'var(--muted)' }}>
                              #{p.id}
                            </span>
                            <span className="truncate" style={{ color: 'var(--ink)' }}>
                              {p.title}
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5 shrink-0">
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
                            <ArrowRight className="h-3.5 w-3.5" style={{ color: 'var(--ghost)' }} />
                          </div>
                        </Command.Item>
                      ))}
                    </Command.Group>
                  )}

                  {visibleTags.length > 0 && (
                    <Command.Group heading={`算法模型 (${tags.length})`}>
                      {visibleTags.map((t) => (
                        <Command.Item
                          key={`tag-${t.name}`}
                          value={`算法 模型 标签 ${t.name}`}
                          onSelect={() => navigate(`/tags/${encodeURIComponent(t.name)}/`)}
                        >
                          <div className="flex items-center gap-2.5">
                            <Tag className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--ghost)' }} />
                            <span>{t.name}</span>
                          </div>
                          <span className="font-mono text-[13px] tabular-nums" style={{ color: 'var(--muted)' }}>
                            {t.count} 题
                          </span>
                        </Command.Item>
                      ))}
                    </Command.Group>
                  )}
                </>
              )}
            </Command.List>

            <div
              className="flex items-center justify-between border-t px-4 py-2.5 type-meta"
              style={{
                borderColor: 'var(--hairline)',
                background: 'var(--canvas-soft)',
                color: 'var(--muted)',
              }}
            >
              <span>↑↓ 选择 · 回车跳转</span>
              <span>按 / 或 ⌘K 随时打开</span>
            </div>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}
