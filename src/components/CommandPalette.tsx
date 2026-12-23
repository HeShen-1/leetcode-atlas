import * as React from 'react';
import { Command } from 'cmdk';
import { Search, Sparkles, Tag, ArrowRight, Hash } from 'lucide-react';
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

interface CommandPaletteProps {
  problems: PaletteProblem[];
  tags: PaletteTag[];
}

const FLAGSHIP_META: Record<number, string> = {
  2262: '线性贡献 · GSAP + JetBrains Debug',
  1254: '二维洪泛 · 可编辑网格 + 双阶段 Debug',
  1140: '区间博弈 DP · 二维状态表 + 全程 Debug',
};

export default function CommandPalette({ problems, tags }: CommandPaletteProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');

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
        setOpen((prev) => !prev);
        return;
      }

      if (!isEditable && e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setOpen(true);
      }
    };

    const onCustomOpen = () => setOpen(true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('atlas:open-command-palette', onCustomOpen);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('atlas:open-command-palette', onCustomOpen);
    };
  }, []);

  const flagships = React.useMemo(
    () => problems.filter((p) => isFlagshipId(p.id)),
    [problems]
  );

  const navigate = (href: string) => {
    setOpen(false);
    window.location.href = href;
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-command-trigger="true"
        className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors cursor-pointer"
        style={{
          borderColor: 'var(--hairline)',
          background: 'var(--canvas-soft)',
          color: 'var(--muted)',
        }}
        aria-label="打开全局搜索面板 (⌘K 或 /)"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">搜索题号、标题或算法...</span>
        <span className="inline sm:hidden">搜索</span>
        <kbd
          className="ml-1 hidden rounded border px-1.5 py-0.5 font-mono text-[10px] sm:inline-block"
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
          setOpen(next);
          if (!next) setQuery('');
        }}
      >
        <DialogContent
          hideClose
          className="overflow-hidden rounded-xl p-0 !top-[18%] !-translate-y-0"
          aria-label="全局题目与算法检索"
        >
          <DialogTitle className="sr-only">全局题目与算法检索</DialogTitle>
          <DialogDescription className="sr-only">
            输入题号、中文标题、英文标题或算法标签快速跳转
          </DialogDescription>
          <Command label="LeetCode Atlas 检索" shouldFilter={true}>
            <div
              className="flex items-center gap-2.5 border-b px-3.5 py-3"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--ghost)' }} />
              <Command.Input
                value={query}
                onValueChange={setQuery}
                placeholder="输入题号（如 2262）、题名或算法标签（如 动态规划）..."
                className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--ghost)]"
                style={{ color: 'var(--ink)' }}
                autoFocus
              />
              <kbd
                className="shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px]"
                style={{
                  borderColor: 'var(--hairline)',
                  color: 'var(--ghost)',
                }}
              >
                ESC
              </kbd>
            </div>

            <Command.List className="max-h-[380px] overflow-y-auto p-2">
              <Command.Empty className="py-10 text-center text-xs" style={{ color: 'var(--muted)' }}>
                未找到匹配的题目或算法标签
              </Command.Empty>

              <Command.Group heading="标杆精讲 · v2 原生动画 + 全程 Debug">
                {flagships.map((p) => (
                  <Command.Item
                    key={`flagship-${p.id}`}
                    value={`标杆 ${p.id} ${p.title} ${p.englishTitle} ${p.tags.join(' ')}`}
                    onSelect={() => navigate(`/problems/${p.id}/`)}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--sky-ink)' }} />
                      <span className="font-mono text-xs tabular-nums shrink-0" style={{ color: 'var(--ghost)' }}>
                        #{p.id}
                      </span>
                      <span className="font-medium truncate" style={{ color: 'var(--ink)' }}>
                        {p.title}
                      </span>
                    </div>
                    <span className="text-[11px] shrink-0 hidden sm:inline" style={{ color: 'var(--sky-ink)' }}>
                      {FLAGSHIP_META[p.id]}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>

              <Command.Group heading={`全部题目 (${problems.length})`}>
                {problems.map((p) => (
                  <Command.Item
                    key={`p-${p.id}`}
                    value={`${p.id} ${p.title} ${p.englishTitle} ${p.difficulty} ${p.tags.join(' ')}`}
                    onSelect={() => navigate(`/problems/${p.id}/`)}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Hash className="h-3 w-3 shrink-0" style={{ color: 'var(--ghost)' }} />
                      <span className="font-mono text-xs tabular-nums w-10 shrink-0" style={{ color: 'var(--muted)' }}>
                        {p.id}
                      </span>
                      <span className="truncate" style={{ color: 'var(--ink)' }}>
                        {p.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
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
                      <ArrowRight className="h-3 w-3" style={{ color: 'var(--ghost)' }} />
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>

              <Command.Group heading={`算法模型 (${tags.length})`}>
                {tags.slice(0, 24).map((t) => (
                  <Command.Item
                    key={`tag-${t.name}`}
                    value={`算法 模型 标签 ${t.name}`}
                    onSelect={() => navigate(`/tags/${encodeURIComponent(t.name)}/`)}
                  >
                    <div className="flex items-center gap-2.5">
                      <Tag className="h-3 w-3 shrink-0" style={{ color: 'var(--ghost)' }} />
                      <span>{t.name}</span>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums" style={{ color: 'var(--muted)' }}>
                      {t.count} 题
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            </Command.List>

            <div
              className="flex items-center justify-between border-t px-3.5 py-2 text-[11px]"
              style={{
                borderColor: 'var(--hairline)',
                background: 'var(--canvas-soft)',
                color: 'var(--ghost)',
              }}
            >
              <span>↑↓ 选择 · ↵ 跳转</span>
              <span>按 / 或 ⌘K 随时呼出</span>
            </div>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}
