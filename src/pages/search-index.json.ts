import type { APIRoute } from 'astro';
import problemsRaw from '../data/problems.json';
import tagsRaw from '../data/tags.json';
import type { ProblemIndexItem, TagIndexItem } from '../lib/types';

export const GET: APIRoute = () => {
  const problems = (problemsRaw as ProblemIndexItem[]).map((p) => ({
    id: p.id,
    title: p.title,
    englishTitle: p.englishTitle,
    difficulty: p.difficulty,
    tags: p.tags,
  }));

  const tags = (tagsRaw as TagIndexItem[]).map((t) => ({
    name: t.name,
    count: t.count,
  }));

  return new Response(JSON.stringify({ problems, tags }), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
