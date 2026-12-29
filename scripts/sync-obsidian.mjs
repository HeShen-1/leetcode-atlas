#!/usr/bin/env node
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONTENT = 'src/content/problems';
const DEMOS = 'public/demos';
const ASSETS = 'public/assets/problems';
const PROBLEMS = 'src/data/problems.json';
const TAGS = 'src/data/tags.json';
const GRAPH = 'src/data/graph.json';
const OUTPUT_DIRS = [CONTENT, DEMOS, ASSETS];
const OUTPUT_FILES = [PROBLEMS, TAGS, GRAPH];

function parseArgs(argv) {
  let source = process.env.OBSIDIAN_LEETCODE_DIR || '';
  let allowDelete;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--') continue;
    if (arg === '--source' || arg.startsWith('--source=')) {
      source = arg === '--source' ? argv[++i] : arg.slice('--source='.length);
      if (!source?.trim() || source.startsWith('--')) throw new Error('--source 需要指定源目录');
    } else if (arg.startsWith('--allow-delete=')) {
      allowDelete = arg.slice('--allow-delete='.length);
    } else {
      throw new Error(`未知参数 ${arg}`);
    }
  }
  if (!source) {
    source = path.join(os.homedir(), 'ObsidianNote', 'work', 'leetcode');
  }
  return { source: path.resolve(source), allowDelete };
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
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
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

const TAG_ALIASES = new Map([
  ['堆', '堆（优先队列）'],
  ['区间dp', '区间 DP'],
]);

function normalizeTag(rawTag) {
  const trimmed = String(rawTag || '').trim();
  if (!trimmed) return '';
  return TAG_ALIASES.get(trimmed) || trimmed;
}

function latexToReadable(tex) {
  const LBRACE = '\uE000';
  const RBRACE = '\uE001';
  let s = tex
    .replace(/\\begin\{cases\}([\s\S]*?)\\end\{cases\}/g, '$1')
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\texttt\{([^}]*)\}/g, '$1')
    .replace(/\\mathrm\{([^}]*)\}/g, '$1')
    .replace(/\\mathbf\{([^}]*)\}/g, '$1')
    .replace(/\\mathit\{([^}]*)\}/g, '$1')
    .replace(/\\mathcal\{([^}]*)\}/g, '$1')
    .replace(/\\mathbb\{([^}]*)\}/g, '$1')
    .replace(/\\mathsf\{([^}]*)\}/g, '$1')
    .replace(/\\boldsymbol\{([^}]*)\}/g, '$1')
    .replace(/\\operatorname\{([^}]*)\}/g, '$1')
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)')
    .replace(/\\\{/g, LBRACE)
    .replace(/\\\}/g, RBRACE)
    .replace(/\\#/g, '#')
    .replace(/\\%/g, '%')
    .replace(/\\&/g, '&')
    .replace(/\\_/g, '_')
    .replace(/\\\\/g, '；')
    .replace(/\\left|\\right|\\big|\\Big|\\bigl|\\bigr/g, '')
    .replace(/\\lceil\s*/g, '⌈')
    .replace(/\\rceil/g, '⌉')
    .replace(/\\lfloor\s*/g, '⌊')
    .replace(/\\rfloor/g, '⌋')
    .replace(/\\le\b|\\leq\b/g, '≤')
    .replace(/\\ge\b|\\geq\b/g, '≥')
    .replace(/\\ne\b|\\neq\b/g, '≠')
    .replace(/\\approx\b/g, '≈')
    .replace(/\\equiv\b/g, '≡')
    .replace(/\\times\b/g, '×')
    .replace(/\\cdot\b/g, '·')
    .replace(/\\cdots\b|\\ldots\b|\\dots\b/g, '…')
    .replace(/\\sum\b/g, 'Σ')
    .replace(/\\prod\b/g, 'Π')
    .replace(/\\min\b/g, 'min')
    .replace(/\\max\b/g, 'max')
    .replace(/\\log\b/g, 'log')
    .replace(/\\bmod\b|\\pmod\b/g, ' mod ')
    .replace(/\\alpha\b/g, 'α')
    .replace(/\\beta\b/g, 'β')
    .replace(/\\infty\b/g, '∞')
    .replace(/\\in\b/g, '∈')
    .replace(/\\notin\b/g, '∉')
    .replace(/\\subseteq\b/g, '⊆')
    .replace(/\\subset\b/g, '⊂')
    .replace(/\\cup\b/g, '∪')
    .replace(/\\cap\b/g, '∩')
    .replace(/\\mid\b/g, ' | ')
    .replace(/\\forall\b/g, '∀')
    .replace(/\\exists\b/g, '∃')
    .replace(/\\iff\b|\\Longleftrightarrow\b|\\Leftrightarrow\b/g, '⇔')
    .replace(/\\implies\b|\\Longrightarrow\b|\\Rightarrow\b/g, '⇒')
    .replace(/\\Longleftarrow\b|\\Leftarrow\b/g, '⇐')
    .replace(/\\longleftrightarrow\b|\\leftrightarrow\b/g, '↔')
    .replace(/\\longrightarrow\b|\\to\b|\\rightarrow\b/g, '→')
    .replace(/\\quad\b|\\qquad\b/g, ' ')
    .replace(/\\[,;: ]/g, ' ')
    .replace(/\\!/g, '')
    .replace(/\\[a-zA-Z]+/g, '');

  // Iteratively unwrap remaining TeX grouping braces
  for (let i = 0; i < 4; i++) {
    const next = s.replace(/\{([^{}]*)\}/g, '$1');
    if (next === s) break;
    s = next;
  }

  return s
    .replace(new RegExp(LBRACE, 'g'), '{')
    .replace(new RegExp(RBRACE, 'g'), '}')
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
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    // Skip headings, tables, images, display-math blocks, and bullet lists once we have prose
    if (/^#{1,6}\s/.test(block)) continue;
    if (/^\|/.test(block)) continue;
    if (/^!\[/.test(block)) continue;
    if (/^\$\$[\s\S]*\$\$$/.test(block)) continue;
    if (/^[-*+]\s/.test(block) && candidates.length > 0) continue;
    if (/^\d+\.\s/.test(block) && candidates.length > 0) continue;

    let cleaned = cleanPlainText(block);
    if (cleaned.length < 12) continue;

    const nextBlock = blocks[i + 1] || '';
    const endsWithSentencePunct = /[。！？.!?]$/.test(cleaned);
    if (!endsWithSentencePunct && /^\$\$[\s\S]*\$\$$/.test(nextBlock)) {
      const mathClean = cleanPlainText(nextBlock);
      if (mathClean.length > 0 && mathClean.length <= 65 && !mathClean.includes('&')) {
        cleaned = `${cleaned} ${mathClean}`;
      } else {
        // Drop trailing incomplete lead-in clause before a multi-line display formula
        cleaned = cleaned
          .replace(/[，,;；。][^，,;；。]{0,32}$/, (seg) => (seg.startsWith('。') ? '。' : ''))
          .trim();
        if (cleaned && !/[。！？.!?]$/.test(cleaned)) cleaned += '。';
      }
    } else if (/[：:]$/.test(cleaned)) {
      if (candidates.length > 0 && cleaned.length < 70) {
        break;
      }
      // If followed by bullet list, drop short dangling lead-in clause after a sentence period
      if (/^[-*+]\s/.test(nextBlock) && /[。！？]/.test(cleaned)) {
        cleaned = cleaned.replace(/[。！？][^。！？]{0,24}[：:]$/, '。');
      }
    }

    if (cleaned.length < 12) continue;
    candidates.push(cleaned);
    if (candidates.join(' ').length >= 110 || candidates.length >= 2) break;
  }

  let text = candidates.join(' ').replace(/[：:]\s*$/, '。');
  if (!text) {
    // Fallback to first readable line in section
    const fallback = blocks.map(cleanPlainText).find((t) => t.length >= 10) || '';
    text = fallback;
  }

  // Trim cleanly to ~140 chars at sentence boundary when possible
  const maxLen = 140;
  if (text.length > maxLen) {
    const slice = text.slice(0, maxLen);
    const lastPunct = Math.max(
      slice.lastIndexOf('。'),
      slice.lastIndexOf('；'),
      slice.lastIndexOf('！'),
      slice.lastIndexOf('？')
    );
    if (lastPunct >= 45) {
      text = slice.slice(0, lastPunct + 1);
    } else {
      // Avoid cutting inside an unclosed parenthesis or bracket
      let cut = slice.replace(/[，、,:：\s]+$/, '');
      const lastOpenParen = Math.max(cut.lastIndexOf('('), cut.lastIndexOf('（'), cut.lastIndexOf('['));
      const lastCloseParen = Math.max(cut.lastIndexOf(')'), cut.lastIndexOf('）'), cut.lastIndexOf(']'));
      if (lastOpenParen > lastCloseParen && lastOpenParen >= 45) {
        cut = cut.slice(0, lastOpenParen).replace(/[，、,:：\s]+$/, '');
      }
      text = cut + '…';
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
      if (!fs.statSync(destPath).size) {
        throw new Error(`配图文件为空 ${srcPath}`);
      }
      count++;
    }
  }
  return count;
}

function generate(source, stage) {
  const contentProblemsDir = path.join(stage, CONTENT);
  const dataDir = path.join(stage, 'src', 'data');
  const publicDemosDir = path.join(stage, DEMOS);
  const publicAssetsDir = path.join(stage, ASSETS);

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
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error(`无效题号 ${entry.name}`);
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
      ? [...new Set(data.tags.map(normalizeTag).filter(Boolean))]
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
  if (!rawProblems.length) throw new Error(`源目录没有可同步的题目，拒绝清空题库。请检查 ${source}`);
  if (syncedById.size !== rawProblems.length) throw new Error('源目录存在重复题号，无法安全同步');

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
    for (const targetId of directRelations.get(p.id).keys()) {
      if (!syncedById.has(targetId)) continue;
      const targetMap = mergedRelations.get(targetId);
      if (!targetMap.has(p.id)) {
        const tagHint = p.tags.slice(0, 2).join(' / ');
        targetMap.set(p.id, {
          id: p.id,
          title: p.title,
          reason: tagHint
            ? `反向关联自 #${p.id} ${p.title}（${tagHint}）`
            : `反向关联自 #${p.id} ${p.title}`,
          direct: false,
        });
      }
    }
  }

  let totalAssetDirs = 0;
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

    // Copy interactive HTML demo
    if (p.htmlPath) {
      const destDemoDir = path.join(publicDemosDir, idStr);
      fs.mkdirSync(destDemoDir, { recursive: true });
      fs.copyFileSync(p.htmlPath, path.join(destDemoDir, 'index.html'));
      totalDemosCopied++;
    } else {
      totalProblemsWithoutDemo++;
    }

    // Copy assets to BOTH public/assets/problems/<id>/ and public/demos/<id>/assets/
    let assetCount = 0;
    if (p.assetsSrc) {
      const destNoteAssets = path.join(publicAssetsDir, idStr);
      assetCount = copyDirRecursive(p.assetsSrc, destNoteAssets);
      totalAssetDirs++;
      totalAssetsCopied += assetCount;

      if (p.htmlPath) {
        const destDemoAssets = path.join(publicDemosDir, idStr, 'assets');
        copyDirRecursive(destNoteAssets, destDemoAssets);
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
    if (!cleanBody.trim()) throw new Error(`#${p.id} 笔记正文为空`);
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

  const tagsJson = [...tagMap.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));

  fs.writeFileSync(path.join(stage, PROBLEMS), JSON.stringify(problemsJson, null, 2) + '\n', 'utf-8');
  fs.writeFileSync(path.join(stage, TAGS), JSON.stringify(tagsJson, null, 2) + '\n', 'utf-8');
  fs.writeFileSync(
    path.join(stage, GRAPH),
    JSON.stringify({ nodes: graphNodes, edges: graphEdges }, null, 2) + '\n',
    'utf-8'
  );

  return {
    totalDemosCopied, totalProblemsWithoutDemo, totalAssetsCopied, totalAssetDirs, skipped,
    problems: problemsJson.length, tags: tagsJson.length, edges: graphEdgesSet.size,
  };
}

function printSummary(summary) {
  const { totalDemosCopied, totalProblemsWithoutDemo, totalAssetsCopied, totalAssetDirs, skipped } = summary;
  console.log('=== LeetCode Atlas Sync Complete ===');
  console.log(`Synced problems : ${summary.problems}`);
  console.log(`Interactive demos: ${totalDemosCopied} (missing demo: ${totalProblemsWithoutDemo})`);
  console.log(`Problem images  : ${totalAssetsCopied} files across ${totalAssetDirs} problems`);
  console.log(`Unique tags     : ${summary.tags}`);
  console.log(`Related edges   : ${summary.edges} (bidirectional)`);
  if (skipped.length > 0) {
    console.log(`Skipped folders : ${skipped.length}`);
    for (const s of skipped) {
      console.log(`  - ${s.folder}: ${s.reason}`);
    }
  }
}

function checkOutputPaths(source) {
  // lstat each parent before accessing children so replacements cannot follow a link out of the project.
  for (const dir of ['src', 'src/content', 'src/data', 'public', 'public/assets', ...OUTPUT_DIRS]) {
    const stat = fs.lstatSync(path.join(ROOT_DIR, dir), { throwIfNoEntry: false });
    if (stat && !stat.isDirectory()) throw new Error(`输出路径不是普通目录 ${dir}`);
  }
  for (const file of OUTPUT_FILES) {
    const stat = fs.lstatSync(path.join(ROOT_DIR, file), { throwIfNoEntry: false });
    if (stat && !stat.isFile()) throw new Error(`输出路径不是普通文件 ${file}`);
  }
  const realSource = fs.realpathSync(source);
  for (const dir of OUTPUT_DIRS) {
    const dest = path.join(ROOT_DIR, dir);
    if (realSource === dest || realSource.startsWith(dest + path.sep)) {
      throw new Error(`源目录位于同步输出路径内 ${dir}`);
    }
  }
}

function readIndex(root, name) {
  const file = path.join(root, name);
  if (root === ROOT_DIR && !fs.existsSync(file)) return [];
  const entries = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(entries)) throw new Error(`索引格式错误 ${file}`);
  return entries;
}

function checkChanges(stage, summary, { source, allowDelete }) {
  const next = new Map(readIndex(stage, PROBLEMS).map((p) => [p.id, p]));
  if (next.size !== summary.problems || readIndex(stage, TAGS).length !== summary.tags) {
    throw new Error('生成的索引与源题目不一致');
  }
  for (const p of next.values()) {
    const note = path.join(stage, CONTENT, `${p.id}.md`);
    const demo = path.join(stage, DEMOS, String(p.id), 'index.html');
    if (!fs.statSync(note).size || (p.hasDemo && !fs.readFileSync(demo, 'utf8').trim())) {
      throw new Error(`#${p.id} 生成的文件为空`);
    }
  }

  // An interrupted older sync may have lost files but retained their index entries.
  const old = readIndex(ROOT_DIR, PROBLEMS);
  const ids = new Set(old.map((p) => p.id));
  for (const tag of readIndex(ROOT_DIR, TAGS)) {
    for (const id of tag.problemIds) ids.add(id);
  }
  const removed = [];
  for (const id of ids) {
    if (!next.has(id)) removed.push(`题目 #${id}`);
  }
  for (const p of old) {
    const replacement = next.get(p.id);
    if (!replacement) continue;
    if (p.hasDemo && !replacement.hasDemo) removed.push(`演示 #${p.id}`);
    if (p.hasAssets && !replacement.hasAssets) removed.push(`配图 #${p.id}`);
  }

  // Compare files even inside retained problems. Keep unrelated files in place
  // in the new tree, e.g. public/demos/README.md or a hand-written demo helper.
  const digest = createHash('sha256').update(source);
  function compare(relative) {
    const current = path.join(ROOT_DIR, relative);
    const candidate = path.join(stage, relative);
    const stat = fs.lstatSync(current, { throwIfNoEntry: false });
    if (!stat) return;
    if (stat.isDirectory()) {
      for (const name of fs.readdirSync(current).sort()) compare(`${relative}/${name}`);
      return;
    }
    if (!stat.isFile()) throw new Error(`拒绝替换链接或特殊文件 ${relative}`);
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return;
    if (!/^src\/content\/problems\/\d+\.md$/.test(relative) &&
        !/^public\/demos\/\d+\/(index\.html$|assets\/)/.test(relative) &&
        !/^public\/assets\/problems\/\d+\//.test(relative)) {
      fs.mkdirSync(path.dirname(candidate), { recursive: true });
      fs.copyFileSync(current, candidate);
      return;
    }
    removed.push(relative);
    digest.update(String(stat.size)).update('\0').update(fs.readFileSync(current));
  }
  for (const output of OUTPUT_DIRS) compare(output);
  if (!removed.length) return;

  const token = digest.update(JSON.stringify(removed)).digest('hex').slice(0, 16);
  console.error(`源目录 ${source}，题目 ${ids.size} → ${next.size}，以下内容将删除：`);
  for (const item of removed) console.error(`  - ${item}`);
  if (allowDelete !== token) {
    const quoted = source.replaceAll("'", "'\\''");
    throw new Error(`已阻止删除。请检查源目录是否完整，确认清单无误后才可执行\npnpm sync -- --source '${quoted}' --allow-delete=${token}`);
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!fs.statSync(args.source).isDirectory()) throw new Error(`源路径不是目录 ${args.source}`);
  checkOutputPaths(args.source);
  const work = path.join(ROOT_DIR, '.sync-obsidian');
  const stage = path.join(work, 'next');
  // A second writer or an interrupted replacement must not overwrite backups.
  if (fs.existsSync(work)) throw new Error(`另有同步正在运行或上次同步未完成，请检查 ${work}`);
  fs.mkdirSync(work);
  const undo = [];
  let cleanup = true;
  let summary;
  try {
    summary = generate(args.source, stage);
    checkChanges(stage, summary, args);
    for (const output of [...OUTPUT_DIRS, ...OUTPUT_FILES]) {
      const current = path.join(ROOT_DIR, output);
      const candidate = path.join(stage, output);
      const backup = path.join(work, 'previous', output);
      if (fs.existsSync(current)) {
        fs.mkdirSync(path.dirname(backup), { recursive: true });
        fs.renameSync(current, backup);
        undo.push(() => fs.renameSync(backup, current));
      }
      fs.mkdirSync(path.dirname(current), { recursive: true });
      fs.renameSync(candidate, current);
      undo.push(() => fs.renameSync(current, candidate));
    }
  } catch (error) {
    for (const restore of undo.reverse()) {
      try {
        restore();
      } catch (failure) {
        cleanup = false;
        console.error(`回滚失败，已保留备份，请手动检查 ${work}。`, failure.message);
      }
    }
    throw error;
  } finally {
    if (cleanup) {
      try {
        fs.rmSync(work, { recursive: true, force: true });
      } catch (error) {
        console.error(`无法清理临时目录，请检查 ${work}。`, error.message);
      }
    }
  }
  printSummary(summary);
}

try {
  main();
} catch (error) {
  console.error(`同步失败：${error.message}`);
  process.exitCode = 1;
}
