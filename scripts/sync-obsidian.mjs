#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

function parseArgs(argv) {
  let source = process.env.OBSIDIAN_LEETCODE_DIR || '';
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--source' && argv[i + 1]) {
      source = argv[i + 1];
      i++;
    } else if (argv[i].startsWith('--source=')) {
      source = argv[i].slice('--source='.length);
    }
  }
  if (!source) {
    source = path.join(os.homedir(), 'ObsidianNote', 'work', 'leetcode');
  }
  return { source: path.resolve(source) };
}

function repairFrontmatter(rawYaml) {
  const outLines = [];
  for (const originalLine of rawYaml.split(/\r?\n/)) {
    let line = originalLine;

    // Fix multiple quoted list items jammed onto one line:
    //   - "[[3551. ...]]"  - "[[2243. ...]]"
    if (/^\s*-\s+".*?"\s+-\s+"/.test(line)) {
      const indent = line.match(/^(\s*)/)?.[1] ?? '  ';
      const items = [...line.matchAll(/-\s+("[^"]*")/g)].map((m) => `${indent}- ${m[1]}`);
      if (items.length > 0) {
        outLines.push(...items);
        continue;
      }
    }

    // Fix missing opening bracket and closing quote on wikilink list items:
    //   - "[3619. 总价值可以被 K 整除的岛屿数目]]
    const brokenWiki = line.match(/^(\s*-\s+)"\[([^\[\]"]+?)\]\]\s*$/);
    if (brokenWiki) {
      outLines.push(`${brokenWiki[1]}"[[${brokenWiki[2]}]]"`);
      continue;
    }

    // Fix unclosed quote on wikilink list item:
    //   - "[[3619. ...]]
    const unclosedWiki = line.match(/^(\s*-\s+)"(\[\[[^\]]+\]\])\s*$/);
    if (unclosedWiki) {
      outLines.push(`${unclosedWiki[1]}"${unclosedWiki[2]}"`);
      continue;
    }

    outLines.push(line);
  }
  return outLines.join('\n');
}

function extractFrontmatter(rawMd, folderName) {
  const match = rawMd.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    throw new Error(`Missing YAML frontmatter in ${folderName}`);
  }
  const repaired = repairFrontmatter(match[1]);
  const data = YAML.parse(repaired);
  if (!data || typeof data !== 'object') {
    throw new Error(`Invalid YAML frontmatter object in ${folderName}`);
  }
  return { data, body: match[2] };
}

function formatDate(val) {
  if (!val) return '';
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString().slice(0, 10);
  }
  const str = String(val).trim();
  const m = str.match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : str;
}

function normalizeSourceGroup(source) {
  if (!source) return '其他';
  if (source.includes('每日一题')) return '每日一题';
  if (source.includes('周赛') || source.includes('双周赛')) return '周赛 / 双周赛';
  if (source.includes('手动补题')) return '手动补题';
  return '其他';
}

function stripLeadingId(str) {
  return String(str || '')
    .trim()
    .replace(/^\d+\.\s*/, '')
    .trim();
}

function latexToReadable(tex) {
  return tex
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\mathrm\{([^}]*)\}/g, '$1')
    .replace(/\\operatorname\{([^}]*)\}/g, '$1')
    .replace(/\\left|\\right/g, '')
    .replace(/\\lceil\s*/g, '⌈')
    .replace(/\\rceil/g, '⌉')
    .replace(/\\lfloor\s*/g, '⌊')
    .replace(/\\rfloor/g, '⌋')
    .replace(/\\le\b|\\leq\b/g, '≤')
    .replace(/\\ge\b|\\geq\b/g, '≥')
    .replace(/\\ne\b|\\neq\b/g, '≠')
    .replace(/\\times\b/g, '×')
    .replace(/\\cdot\b/g, '·')
    .replace(/\\sum\b/g, 'Σ')
    .replace(/\\min\b/g, 'min')
    .replace(/\\max\b/g, 'max')
    .replace(/\\log\b/g, 'log')
    .replace(/\\alpha\b/g, 'α')
    .replace(/\\beta\b/g, 'β')
    .replace(/\\infty\b/g, '∞')
    .replace(/\\in\b/g, '∈')
    .replace(/\\to\b|\\rightarrow\b/g, '→')
    .replace(/\\Rightarrow\b/g, '⇒')
    .replace(/\\Leftrightarrow\b/g, '⇔')
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)')
    .replace(/\\,/g, ' ')
    .replace(/\\;/g, ' ')
    .replace(/\\!/g, '')
    .replace(/\{([^{}]+)\}/g, '$1')
    .replace(/\\[a-zA-Z]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanPlainText(mdText) {
  return mdText
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\$\$([\s\S]*?)\$\$/g, (_, tex) => ` ${latexToReadable(tex)} `)
    .replace(/\$([^$\n]+?)\$/g, (_, tex) => latexToReadable(tex))
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\[\[(\d+)\.\s*([^\]|]+?)(?:\|([^\]]+))?\]\]/g, (_, id, title, alias) => alias || `${id}. ${title}`)
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^>\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractSection(body, headingRegex) {
  const match = headingRegex.exec(body);
  if (!match) return null;
  const start = match.index + match[0].length;
  const rest = body.slice(start);
  const nextH2 = rest.search(/^##\s+/m);
  return nextH2 === -1 ? rest : rest.slice(0, nextH2);
}

function extractInsight(body) {
  const section = extractSection(body, /^##\s+核心思路[^\n]*\r?\n/m);
  if (!section) return '';

  // Remove fenced code blocks first so ASCII diagrams aren't picked as prose.
  const withoutCode = section.replace(/```[\s\S]*?```/g, '\n');
  const blocks = withoutCode
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  const candidates = [];
  for (const block of blocks) {
    // Skip headings, tables, images, and long bullet lists unless nothing else found
    if (/^#{1,6}\s/.test(block)) continue;
    if (/^\|/.test(block)) continue;
    if (/^!\[/.test(block)) continue;
    if (/^[-*+]\s/.test(block) && candidates.length > 0) continue;
    if (/^\d+\.\s/.test(block) && candidates.length > 0) continue;

    const cleaned = cleanPlainText(block);
    if (cleaned.length < 12) continue;
    // Avoid appending a second short lead-in line that ends with a colon (e.g. "于是：")
    if (candidates.length > 0 && /[：:]$/.test(cleaned) && cleaned.length < 70) break;
    candidates.push(cleaned);
    if (candidates.join(' ').length >= 110 || candidates.length >= 2) break;
  }

  let text = candidates.join(' ').replace(/[：:]\s*$/, '。');
  if (!text) {
    // Fallback to first readable line in section
    const fallback = blocks.map(cleanPlainText).find((t) => t.length >= 10) || '';
    text = fallback;
  }

  // Trim cleanly to ~135 chars at sentence boundary when possible
  const maxLen = 140;
  if (text.length > maxLen) {
    const slice = text.slice(0, maxLen);
    const lastPunct = Math.max(
      slice.lastIndexOf('。'),
      slice.lastIndexOf('；'),
      slice.lastIndexOf('！'),
      slice.lastIndexOf('？')
    );
    if (lastPunct >= 55) {
      text = slice.slice(0, lastPunct + 1);
    } else {
      text = slice.replace(/[，、,:：\s]+$/, '') + '…';
    }
  }
  return text;
}

function extractApproaches(body) {
  const approaches = [];
  const regex = /^##\s+(解法[^\n]*)\r?\n/gm;
  const matches = [...body.matchAll(regex)];
  for (let idx = 0; idx < matches.length; idx++) {
    const m = matches[idx];
    const rawHeading = m[1].trim();
    const start = (m.index ?? 0) + m[0].length;
    const rest = body.slice(start);
    const nextH2 = rest.search(/^##\s+/m);
    const content = nextH2 === -1 ? rest : rest.slice(0, nextH2);
    const cleanTitle = cleanPlainText(rawHeading)
      .replace(/^解法[一二三四五六七八九十\d]*[：:]\s*/, '')
      .trim();

    let time = '';
    let space = '';
    const timeMatch = content.match(/\|\s*时间复杂度\s*\|\s*([^|\n]+)\|/);
    const spaceMatch = content.match(/\|\s*(?:额外空间|空间复杂度)\s*\|\s*([^|\n]+)\|/);
    if (timeMatch) time = cleanPlainText(timeMatch[1]).split(/[，,]/)[0].trim();
    if (spaceMatch) space = cleanPlainText(spaceMatch[1]).split(/[，,]/)[0].trim();

    approaches.push({
      title: cleanTitle || cleanPlainText(rawHeading),
      time,
      space,
    });
  }
  return approaches;
}

function parseWikilinkTarget(raw) {
  const inner = String(raw || '')
    .trim()
    .replace(/^"+|"+$/g, '')
    .replace(/^\[\[?/, '')
    .replace(/\]\]?$/, '')
    .trim();
  const [targetPart, aliasPart] = inner.split('|');
  const m = targetPart.trim().match(/^(\d+)\.\s*(.+)$/);
  if (!m) return null;
  const id = Number(m[1]);
  const title = m[2].trim();
  const alias = aliasPart ? aliasPart.trim() : '';
  return { id, title, alias };
}

function parseRelatedSection(body) {
  const section = extractSection(body, /^##\s+相关题目[^\n]*\r?\n/m);
  if (!section) return [];
  const items = [];
  for (const line of section.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('-')) continue;
    const m = trimmed.match(/^-\s+\[\[([^\]]+)\]\](?:\s*(?:—|–|--|-|:|：)\s*(.+))?$/);
    if (!m) continue;
    const parsed = parseWikilinkTarget(m[1]);
    if (!parsed) continue;
    const reason = m[2] ? cleanPlainText(m[2]) : '';
    items.push({ id: parsed.id, title: parsed.title, reason });
  }
  return items;
}

function rewriteBodyMarkdown(body, problemId, syncedById) {
  let text = body;

  // 1. Strip top-level duplicate H1 (`# 2262. ...`)
  text = text.replace(/^\s*#\s+[^\n]+\r?\n+/, '');

  // 2. Remove `## 相关题目` section (rendered as rich cards in page template)
  const relMatch = /^##\s+相关题目[^\n]*\r?\n/m.exec(text);
  if (relMatch) {
    const before = text.slice(0, relMatch.index);
    const afterStart = relMatch.index + relMatch[0].length;
    const rest = text.slice(afterStart);
    const nextH2 = rest.search(/^##\s+/m);
    text = nextH2 === -1 ? before : before + rest.slice(nextH2);
  }

  // 3. Rewrite relative asset image paths in markdown & inline HTML
  text = text.replace(
    /(!\[[^\]]*\]\()(?:\.\/)?assets\/([^)\s]+)(\))/g,
    `$1/assets/problems/${problemId}/$2$3`
  );
  text = text.replace(
    /(src=["'])(?:\.\/)?assets\/([^"']+)(["'])/g,
    `$1/assets/problems/${problemId}/$2$3`
  );

  // 4. Resolve Obsidian wikilinks [[id. title]] OUTSIDE fenced code blocks & inline code
  const resolveInlineSegment = (segment) => {
    // Split on inline code spans (`...`) so array literals like `[[1,0,0,1]]` stay untouched
    const parts = segment.split(/(`[^`\n]+`)/g);
    return parts
      .map((part, idx) => {
        if (idx % 2 === 1) return part; // inline code
        return part.replace(/\[\[(\d+)\.\s*([^\]|]+?)(?:\|([^\]]+))?\]\]/g, (_, idStr, title, alias) => {
          const targetId = Number(idStr);
          const display = (alias || `${targetId}. ${title.trim()}`).trim();
          if (syncedById.has(targetId)) {
            return `[${display}](/problems/${targetId}/)`;
          }
          return `**${display}**`;
        });
      })
      .join('');
  };

  const fenceParts = text.split(/(```[\s\S]*?```)/g);
  text = fenceParts
    .map((part, idx) => (idx % 2 === 1 ? part : resolveInlineSegment(part)))
    .join('');

  return text.trim() + '\n';
}

function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  let count = 0;
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      count += copyDirRecursive(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
      count++;
    }
  }
  return count;
}

function cleanStaleEntries(dir, validNames) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir)) {
    if (!validNames.has(entry)) {
      fs.rmSync(path.join(dir, entry), { recursive: true, force: true });
    }
  }
}

function main() {
  const { source } = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(source)) {
    console.error(`Error: Obsidian source directory not found: ${source}`);
    process.exit(1);
  }

  const contentProblemsDir = path.join(ROOT_DIR, 'src', 'content', 'problems');
  const dataDir = path.join(ROOT_DIR, 'src', 'data');
  const publicDemosDir = path.join(ROOT_DIR, 'public', 'demos');
  const publicAssetsDir = path.join(ROOT_DIR, 'public', 'assets', 'problems');

  fs.mkdirSync(contentProblemsDir, { recursive: true });
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(publicDemosDir, { recursive: true });
  fs.mkdirSync(publicAssetsDir, { recursive: true });

  const entries = fs.readdirSync(source, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  const skipped = [];
  const rawProblems = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const folderPath = path.join(source, entry.name);
    const idMatch = entry.name.match(/^(\d+)-(.+)$/);
    const files = fs.readdirSync(folderPath);
    const mdFiles = files.filter((f) => f.endsWith('.md'));
    const htmlFiles = files.filter((f) => f.endsWith('.html'));

    if (!idMatch || mdFiles.length === 0) {
      skipped.push({
        folder: entry.name,
        reason: !idMatch ? '非数字题号目录（跳过）' : '缺少 Markdown 笔记',
      });
      continue;
    }

    const id = Number(idMatch[1]);
    const mdPath = path.join(folderPath, mdFiles[0]);
    const htmlPath = htmlFiles.length > 0 ? path.join(folderPath, htmlFiles[0]) : null;
    const assetsSrc = path.join(folderPath, 'assets');
    const hasAssets = fs.existsSync(assetsSrc) && fs.statSync(assetsSrc).isDirectory();

    const rawMd = fs.readFileSync(mdPath, 'utf-8');
    const { data, body } = extractFrontmatter(rawMd, entry.name);

    const fullTitle = String(data.title || `${id}. ${idMatch[2]}`).trim();
    const title = stripLeadingId(fullTitle);
    const englishFullTitle = String(data.english_title || '').trim();
    const englishTitle = stripLeadingId(englishFullTitle);
    const difficulty = ['简单', '中等', '困难'].includes(data.difficulty) ? data.difficulty : '中等';
    const tags = Array.isArray(data.tags)
      ? [...new Set(data.tags.map((t) => String(t).trim()).filter(Boolean))]
      : [];
    const sourceLabel = data.source ? String(data.source).trim() : '手动补题';
    const sourceGroup = normalizeSourceGroup(sourceLabel);
    const date = formatDate(data.date);
    const url = String(data.url || `https://leetcode.cn/problems/`).trim();

    const fmRelated = Array.isArray(data.related)
      ? data.related.map(parseWikilinkTarget).filter(Boolean)
      : [];
    const bodyRelated = parseRelatedSection(body);
    const insight = extractInsight(body);
    const approaches = extractApproaches(body);

    rawProblems.push({
      id,
      slug: String(id),
      title,
      fullTitle,
      englishTitle,
      difficulty,
      tags,
      source: sourceLabel,
      sourceGroup,
      date,
      url,
      insight,
      approaches,
      hasDemo: Boolean(htmlPath),
      hasAssets,
      htmlPath,
      assetsSrc: hasAssets ? assetsSrc : null,
      rawBody: body,
      fmRelated,
      bodyRelated,
    });
  }

  rawProblems.sort((a, b) => a.id - b.id);
  const syncedById = new Map(rawProblems.map((p) => [p.id, p]));

  // Build bidirectional related links map
  // For each problem, map targetId -> { id, title, reason, direct }
  const directRelations = new Map();
  for (const p of rawProblems) {
    const relMap = new Map();
    for (const item of p.bodyRelated) {
      if (item.id === p.id) continue;
      relMap.set(item.id, { id: item.id, title: item.title, reason: item.reason, direct: true });
    }
    for (const item of p.fmRelated) {
      if (item.id === p.id) continue;
      if (!relMap.has(item.id)) {
        relMap.set(item.id, { id: item.id, title: item.title, reason: '', direct: true });
      }
    }
    directRelations.set(p.id, relMap);
  }

  // Merge reverse edges for synced problems
  const mergedRelations = new Map();
  for (const p of rawProblems) {
    mergedRelations.set(p.id, new Map(directRelations.get(p.id)));
  }
  for (const p of rawProblems) {
    for (const [targetId, rel] of directRelations.get(p.id).entries()) {
      if (!syncedById.has(targetId)) continue;
      const targetMap = mergedRelations.get(targetId);
      if (!targetMap.has(p.id)) {
        targetMap.set(p.id, {
          id: p.id,
          title: p.title,
          reason: rel.reason ? `（关联自 ${p.id}. ${p.title}）${rel.reason}` : `与 ${p.id}. ${p.title} 共享核心算法思想或题型延伸`,
          direct: false,
        });
      }
    }
  }

  const validMdFiles = new Set();
  const validDemoDirs = new Set();
  const validAssetDirs = new Set();

  let totalAssetsCopied = 0;
  let totalDemosCopied = 0;
  let totalProblemsWithoutDemo = 0;

  const problemsJson = [];
  const graphNodes = [];
  const graphEdgesSet = new Set();
  const graphEdges = [];
  const tagMap = new Map();

  for (const p of rawProblems) {
    const idStr = String(p.id);
    validMdFiles.add(`${idStr}.md`);

    // Copy interactive HTML demo
    if (p.htmlPath) {
      const destDemoDir = path.join(publicDemosDir, idStr);
      fs.mkdirSync(destDemoDir, { recursive: true });
      fs.copyFileSync(p.htmlPath, path.join(destDemoDir, 'index.html'));
      validDemoDirs.add(idStr);
      totalDemosCopied++;
    } else {
      totalProblemsWithoutDemo++;
    }

    // Copy assets to BOTH public/assets/problems/<id>/ and public/demos/<id>/assets/
    let assetCount = 0;
    if (p.assetsSrc) {
      const destNoteAssets = path.join(publicAssetsDir, idStr);
      fs.rmSync(destNoteAssets, { recursive: true, force: true });
      assetCount = copyDirRecursive(p.assetsSrc, destNoteAssets);
      validAssetDirs.add(idStr);
      totalAssetsCopied += assetCount;

      if (p.htmlPath) {
        const destDemoAssets = path.join(publicDemosDir, idStr, 'assets');
        fs.rmSync(destDemoAssets, { recursive: true, force: true });
        copyDirRecursive(p.assetsSrc, destDemoAssets);
      }
    }

    // Build related lists
    const relMap = mergedRelations.get(p.id);
    const relatedSynced = [];
    const relatedExternal = [];
    for (const rel of relMap.values()) {
      const target = syncedById.get(rel.id);
      if (target) {
        relatedSynced.push({
          id: target.id,
          title: target.title,
          difficulty: target.difficulty,
          tags: target.tags.slice(0, 3),
          reason: rel.reason,
          bidirectional: directRelations.get(target.id)?.has(p.id) && rel.direct,
        });
        const [a, b] = p.id < target.id ? [p.id, target.id] : [target.id, p.id];
        const edgeKey = `${a}-${b}`;
        if (!graphEdgesSet.has(edgeKey)) {
          graphEdgesSet.add(edgeKey);
          graphEdges.push({ source: a, target: b });
        }
      } else {
        relatedExternal.push({
          id: rel.id,
          title: stripLeadingId(rel.title),
          reason: rel.reason,
        });
      }
    }
    relatedSynced.sort((a, b) => a.id - b.id);
    relatedExternal.sort((a, b) => a.id - b.id);

    // Rewrite body markdown cleanly
    const cleanBody = rewriteBodyMarkdown(p.rawBody, p.id, syncedById);
    const normalizedFm = {
      id: p.id,
      title: p.title,
      fullTitle: p.fullTitle,
      englishTitle: p.englishTitle,
      difficulty: p.difficulty,
      tags: p.tags,
      source: p.source,
      sourceGroup: p.sourceGroup,
      date: p.date,
      url: p.url,
      insight: p.insight,
      hasDemo: p.hasDemo,
      hasAssets: p.hasAssets,
      assetCount,
      approaches: p.approaches,
      relatedSynced,
      relatedExternal,
    };

    const mdOutput = `---\n${YAML.stringify(normalizedFm).trim()}\n---\n\n${cleanBody}`;
    fs.writeFileSync(path.join(contentProblemsDir, `${idStr}.md`), mdOutput, 'utf-8');

    // Collect compact index metadata for problems.json
    problemsJson.push({
      id: p.id,
      title: p.title,
      englishTitle: p.englishTitle,
      difficulty: p.difficulty,
      tags: p.tags,
      source: p.source,
      sourceGroup: p.sourceGroup,
      date: p.date,
      url: p.url,
      insight: p.insight,
      hasDemo: p.hasDemo,
      hasAssets: p.hasAssets,
      approachCount: p.approaches.length,
      relatedCount: relatedSynced.length,
    });

    graphNodes.push({
      id: p.id,
      title: p.title,
      difficulty: p.difficulty,
      tags: p.tags,
    });

    for (const tag of p.tags) {
      if (!tagMap.has(tag)) {
        tagMap.set(tag, {
          name: tag,
          count: 0,
          easy: 0,
          medium: 0,
          hard: 0,
          problemIds: [],
        });
      }
      const entry = tagMap.get(tag);
      entry.count++;
      if (p.difficulty === '简单') entry.easy++;
      else if (p.difficulty === '中等') entry.medium++;
      else entry.hard++;
      entry.problemIds.push(p.id);
    }
  }

  // Clean stale synced files from previous runs
  cleanStaleEntries(contentProblemsDir, validMdFiles);
  cleanStaleEntries(publicDemosDir, validDemoDirs);
  cleanStaleEntries(publicAssetsDir, validAssetDirs);

  const tagsJson = [...tagMap.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));

  fs.writeFileSync(path.join(dataDir, 'problems.json'), JSON.stringify(problemsJson, null, 2) + '\n', 'utf-8');
  fs.writeFileSync(path.join(dataDir, 'tags.json'), JSON.stringify(tagsJson, null, 2) + '\n', 'utf-8');
  fs.writeFileSync(
    path.join(dataDir, 'graph.json'),
    JSON.stringify({ nodes: graphNodes, edges: graphEdges }, null, 2) + '\n',
    'utf-8'
  );

  // Print concise sync summary
  console.log('=== LeetCode Atlas Sync Complete ===');
  console.log(`Synced problems : ${rawProblems.length}`);
  console.log(`Interactive demos: ${totalDemosCopied} (missing demo: ${totalProblemsWithoutDemo})`);
  console.log(`Problem images  : ${totalAssetsCopied} files across ${validAssetDirs.size} problems`);
  console.log(`Unique tags     : ${tagsJson.length}`);
  console.log(`Related edges   : ${graphEdges.length} (bidirectional)`);
  if (skipped.length > 0) {
    console.log(`Skipped folders : ${skipped.length}`);
    for (const s of skipped) {
      console.log(`  - ${s.folder}: ${s.reason}`);
    }
  }
}

main();
