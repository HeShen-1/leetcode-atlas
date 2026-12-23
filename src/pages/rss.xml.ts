import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import problemsRaw from '../data/problems.json';
import type { ProblemIndexItem } from '../lib/types';

export function GET(context: APIContext) {
  const problems = [...(problemsRaw as ProblemIndexItem[])].sort(
    (a, b) => b.date.localeCompare(a.date) || b.id - a.id
  );

  return rss({
    title: 'LeetCode Atlas — 算法精讲与交互式演示图谱',
    description: '鞭辟入里、通俗易懂的 LeetCode 中文算法精讲与交互式分步演示。',
    site: context.site ?? 'https://atlas.riverkits.com',
    items: problems.slice(0, 50).map((p) => ({
      title: `${p.id}. ${p.title}（${p.difficulty}）`,
      pubDate: p.date ? new Date(`${p.date}T00:00:00Z`) : new Date(),
      description: p.insight,
      link: `/problems/${p.id}/`,
      categories: [p.difficulty, ...p.tags],
    })),
    customData: '<language>zh-cn</language>',
  });
}
