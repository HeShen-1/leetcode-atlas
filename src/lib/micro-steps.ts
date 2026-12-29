export interface MacroFrame {
  step: number;
  desc: string;
  descCodes: string[];
  hlLineText: string;
  hlLineRatio: number | null;
}

export interface MicroStep {
  index: number;
  macroStep: number;
  macroTotal: number;
  subIndex: number;
  subTotal: number;
  lineNum: number;
  isReturn: boolean;
  macroDesc: string;
  lineNote: string;
}

interface ParsedLine {
  lineNum: number;
  indent: number;
  norm: string;
  comment: string;
  isLoop: boolean;
  isBranch: boolean;
  isReturn: boolean;
  isSentinelReturn: boolean;
}

export function normalizeCodeLine(line: string): string {
  return line
    .replace(/#.*$/, '')
    .replace(/\/\/.*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractInlineComment(line: string): string {
  const py = line.match(/#\s*(.+)$/);
  if (py && !line.trimStart().startsWith('#include')) return py[1].trim();
  const slash = line.match(/\/\/\s*(.+)$/);
  if (slash) return slash[1].trim();
  return '';
}

function isFuncSignature(norm: string): boolean {
  return (
    /^(def\s+|func\s+|public\s+|private\s+|int\s+|long\s+|bool\s+|boolean\s+|string\s+|String\s+|vector<|List<|void\s+)/.test(
      norm
    ) && /\(.*\)/.test(norm)
  );
}

function isBoilerplateLine(norm: string): boolean {
  if (!norm) return true;
  if (
    /^(class\s|public\s+class|import\s|from\s|package\s|#include|using\s+namespace|\{|\};?$|public:|private:|\}$|\)\s*\{?$)/.test(
      norm
    )
  ) {
    return true;
  }
  return false;
}

function parseLines(rawCode: string): ParsedLine[] {
  const rawLines = rawCode.split('\n');
  const parsed: ParsedLine[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const raw = rawLines[i];
    const norm = normalizeCodeLine(raw);
    if (isBoilerplateLine(norm) || isFuncSignature(norm)) continue;

    const indent = raw.match(/^(\s*)/)?.[1].length ?? 0;
    const isReturn = /\breturn\b/.test(norm);
    const isSentinelReturn =
      /^return\s+(\[\]|0|-1|None|null|false|new\s+int\[\]\{\}|nil|\{\});?$/.test(norm);

    parsed.push({
      lineNum: i + 1,
      indent,
      norm,
      comment: extractInlineComment(raw),
      isLoop: /^(for|while)\b/.test(norm),
      isBranch: /^(if|elif|else\s+if|else)\b/.test(norm),
      isReturn,
      isSentinelReturn,
    });
  }
  return parsed;
}

function describeLine(line: ParsedLine): string {
  if (line.comment) return line.comment;
  if (line.isReturn) return '返回当前结果';
  if (line.isLoop) return `循环控制：${line.norm.replace(/[:{]\s*$/, '')}`;
  if (line.isBranch) return `条件分支：${line.norm.replace(/[:{]\s*$/, '')}`;
  if (/\+=|-=|\+\+|--/.test(line.norm)) return `更新状态：${line.norm}`;
  if (/=/.test(line.norm)) return `赋值计算：${line.norm}`;
  return `执行语句：${line.norm}`;
}

function extractCjkAndIdents(text: string): string[] {
  const tokens: string[] = [];
  for (const m of text.matchAll(/[a-zA-Z_][a-zA-Z0-9_]{1,}/g)) {
    tokens.push(m[0].toLowerCase());
  }
  for (const m of text.matchAll(/[\u4e00-\u9fff]{2,4}/g)) {
    const w = m[0];
    tokens.push(w);
    if (w.length >= 2) tokens.push(w.slice(0, 2));
  }
  return tokens;
}

function matchExactLine(rawLines: string[], hlLineText: string): number | null {
  if (!hlLineText) return null;
  const targetNorm = normalizeCodeLine(hlLineText);
  if (targetNorm.length < 4) return null;

  const exactIdx = rawLines.findIndex((l) => normalizeCodeLine(l) === targetNorm);
  if (exactIdx !== -1) return exactIdx + 1;

  const partialIdx = rawLines.findIndex((l) => {
    const n = normalizeCodeLine(l);
    return n.length >= 4 && (n.includes(targetNorm) || targetNorm.includes(n));
  });
  return partialIdx !== -1 ? partialIdx + 1 : null;
}

/**
 * Partition loop body lines into logical sub-blocks (e.g., 4 spiral directions in #59).
 */
function splitIntoSubBlocks(loopBody: ParsedLine[]): ParsedLine[][] {
  if (loopBody.length === 0) return [];
  const minIndent = Math.min(...loopBody.map((l) => l.indent));
  const blocks: ParsedLine[][] = [];
  let current: ParsedLine[] = [];
  let currentHasControl = false;

  for (const line of loopBody) {
    const isTopControl = line.indent === minIndent && (line.isLoop || line.isBranch);
    if (isTopControl && currentHasControl && current.length > 0) {
      blocks.push(current);
      current = [line];
      currentHasControl = true;
    } else {
      current.push(line);
      if (isTopControl) currentHasControl = true;
    }
  }
  if (current.length > 0) blocks.push(current);
  return blocks;
}

/**
 * Resolve the single headline active line for Macro ("关键步") mode.
 */
export function resolveMacroActiveLine(
  rawCode: string,
  frame: MacroFrame,
  macroTotal: number
): number {
  const rawLines = rawCode.split('\n');
  const parsed = parseLines(rawCode);
  if (parsed.length === 0) return 1;

  // Tier 1: Exact text match from demo #code-pre .ln.hl
  const exact = matchExactLine(rawLines, frame.hlLineText);
  if (exact !== null) return exact;

  // Tier 2: Relative ratio from demo #code-pre .ln.hl (for Java/C++/Go)
  if (frame.hlLineRatio !== null) {
    const idx = Math.round(frame.hlLineRatio * (parsed.length - 1));
    return parsed[Math.max(0, Math.min(parsed.length - 1, idx))].lineNum;
  }

  const returnLines = parsed.filter((l) => l.isReturn);
  const meaningfulReturns = returnLines.filter((l) => !l.isSentinelReturn);
  const firstLoopIdx = parsed.findIndex((l) => l.isLoop);
  const loopPool = firstLoopIdx !== -1 ? parsed.slice(firstLoopIdx) : parsed;

  if (frame.step <= 0 || /^(初始|初始化|准备|建表|预处理)/.test(frame.desc)) {
    const init = parsed.find((l) => !l.isLoop && !l.isBranch && !l.isReturn);
    return (init ?? parsed[0]).lineNum;
  }

  const isHitOrReturn =
    /(命中|返回|答案|找到|完成|结束|return)/i.test(frame.desc) ||
    (macroTotal > 1 && frame.step >= macroTotal - 1);
  if (isHitOrReturn && returnLines.length > 0) {
    if (/(命中|找到)/.test(frame.desc) && meaningfulReturns.length > 0) {
      return meaningfulReturns[0].lineNum;
    }
    return (meaningfulReturns[meaningfulReturns.length - 1] ?? returnLines[returnLines.length - 1]).lineNum;
  }

  // Score by comments, identifiers, and semantics
  const descTokens = new Set(extractCjkAndIdents(frame.desc));
  for (const c of frame.descCodes) {
    for (const t of extractCjkAndIdents(c)) descTokens.add(t);
  }
  const writeHint = /(写入|存入|记录|加入|压栈|入栈|入队|更新|赋值|累加|移动|扩张|收缩|填)/.test(frame.desc);
  const condHint = /(检查|判断|比较|不在|存在|满足|超过|小于|大于|冲突|重复|切分|查补数)/.test(frame.desc);

  let bestLine = -1;
  let bestScore = 0;
  for (const l of loopPool) {
    let score = 0;
    const hay = `${l.norm} ${l.comment}`.toLowerCase();
    for (const tok of descTokens) {
      if (hay.includes(tok)) score += tok.length >= 2 ? 2.5 : 1;
    }
    if (writeHint && /=|\+=|-=|push|append|put|insert|add|set|pop|erase/i.test(l.norm) && !l.isBranch && !l.isLoop && !l.isReturn) {
      score += 2.5;
    }
    if (condHint && l.isBranch) score += 2.5;
    if (score > bestScore) {
      bestScore = score;
      bestLine = l.lineNum;
    }
  }
  if (bestLine !== -1 && bestScore >= 2.5) return bestLine;

  const core = loopPool.filter((l) => !l.isReturn);
  const fallback = core.length > 0 ? core : loopPool;
  return fallback[(frame.step - 1) % fallback.length].lineNum;
}

/**
 * Expand all macro animation frames into a fine-grained line-by-line MicroStep[] timeline.
 * Animation stays waiting on `macroStep` while code walks every line belonging to that frame.
 */
export function buildMicroTimeline(
  rawCode: string,
  macroFrames: MacroFrame[]
): MicroStep[] {
  const rawLines = rawCode.split('\n');
  const parsed = parseLines(rawCode);
  const macroTotal = macroFrames.length;
  if (macroTotal === 0) return [];
  if (parsed.length === 0) {
    return macroFrames.map((f, i) => ({
      index: i,
      macroStep: f.step,
      macroTotal,
      subIndex: 0,
      subTotal: 1,
      lineNum: 1,
      isReturn: i === macroTotal - 1,
      macroDesc: f.desc,
      lineNote: f.desc,
    }));
  }

  const firstLoopIdx = parsed.findIndex((l) => l.isLoop);
  const firstBranchIdx = parsed.findIndex((l) => l.isBranch);
  const controlStart = firstLoopIdx !== -1 ? firstLoopIdx : firstBranchIdx !== -1 ? firstBranchIdx : parsed.length;

  const initLines = parsed.slice(0, controlStart).filter((l) => !l.isReturn);
  const outerLoop = firstLoopIdx !== -1 ? parsed[firstLoopIdx] : null;
  const returnLines = parsed.filter((l) => l.isReturn);
  const meaningfulReturns = returnLines.filter((l) => !l.isSentinelReturn);
  const finalReturn = meaningfulReturns[meaningfulReturns.length - 1] ?? returnLines[returnLines.length - 1] ?? parsed[parsed.length - 1];

  // Collect loop body lines (strictly indented deeper than outerLoop, excluding final outer return)
  let loopBody: ParsedLine[] = [];
  if (outerLoop) {
    for (let i = firstLoopIdx + 1; i < parsed.length; i++) {
      const l = parsed[i];
      if (l.indent <= outerLoop.indent) break;
      loopBody.push(l);
    }
  } else {
    loopBody = parsed.slice(controlStart).filter((l) => l.lineNum !== finalReturn.lineNum);
  }

  const subBlocks = splitIntoSubBlocks(loopBody);
  const microSteps: MicroStep[] = [];
  let rrSubIdx = 0;

  for (let mIdx = 0; mIdx < macroFrames.length; mIdx++) {
    const frame = macroFrames[mIdx];
    const isFirst = mIdx === 0;
    const isLast = mIdx === macroFrames.length - 1;
    let chosenLines: ParsedLine[] = [];

    if (isFirst && initLines.length > 0) {
      // Walk every initialization line one by one!
      chosenLines = initLines;
    } else if (isLast) {
      // Final frame: walk into the return statement
      if (/(命中|找到)/.test(frame.desc) && outerLoop && subBlocks.length <= 1) {
        const hitReturn = meaningfulReturns[0] ?? finalReturn;
        const preHit = loopBody.filter((l) => l.lineNum < hitReturn.lineNum && !l.isReturn);
        chosenLines = [outerLoop, ...preHit, hitReturn];
      } else {
        chosenLines = [finalReturn];
      }
    } else {
      // Intermediate animation frame
      const exactLn = matchExactLine(rawLines, frame.hlLineText);
      const isEarlyHit = /(命中|找到)/.test(frame.desc) && meaningfulReturns.length > 0;

      if (isEarlyHit && subBlocks.length <= 1) {
        const hitReturn = meaningfulReturns[0];
        const preHit = loopBody.filter((l) => l.lineNum < hitReturn.lineNum && !l.isReturn);
        chosenLines = outerLoop ? [outerLoop, ...preHit, hitReturn] : [...preHit, hitReturn];
      } else if (subBlocks.length >= 2) {
        // Multi-block algorithm (like #59 Spiral Matrix 4 directions!):
        // Match the sub-block whose comments/identifiers align with this animation frame.
        let matchedIdx = -1;

        if (exactLn !== null) {
          matchedIdx = subBlocks.findIndex((b) => b.some((l) => l.lineNum === exactLn));
        }

        if (matchedIdx === -1) {
          const descTokens = extractCjkAndIdents(`${frame.desc} ${frame.descCodes.join(' ')}`);
          let bestScore = 0;
          subBlocks.forEach((blk, bIdx) => {
            const blkText = blk.map((l) => `${l.norm} ${l.comment}`).join(' ').toLowerCase();
            let score = 0;
            for (const tok of descTokens) {
              if (blkText.includes(tok)) score += tok.length >= 2 ? 3 : 1;
            }
            if (score > bestScore) {
              bestScore = score;
              matchedIdx = bIdx;
            }
          });
        }

        if (matchedIdx === -1) {
          matchedIdx = rrSubIdx % subBlocks.length;
        }
        rrSubIdx = (matchedIdx + 1) % subBlocks.length;

        const blk = subBlocks[matchedIdx];
        // Prepend outer loop check on the first block of a round
        chosenLines = outerLoop && matchedIdx === 0 ? [outerLoop, ...blk] : blk;
      } else {
        // Single-body loop or recursion: step through each executable statement cleanly
        const bodyNoReturn = loopBody.filter((l) => !l.isReturn);
        if (exactLn !== null) {
          const exactObj = parsed.find((l) => l.lineNum === exactLn);
          if (exactObj) {
            // Include the condition/loop header leading up to exactLn when appropriate
            const header = outerLoop && outerLoop.lineNum < exactObj.lineNum ? [outerLoop] : [];
            const siblings = bodyNoReturn.filter(
              (l) => l.lineNum <= exactObj.lineNum && l.lineNum >= exactObj.lineNum - 2
            );
            const combined = [...header, ...siblings];
            if (!combined.some((l) => l.lineNum === exactObj.lineNum)) combined.push(exactObj);
            chosenLines = combined;
          }
        }
        if (chosenLines.length === 0) {
          chosenLines = outerLoop
            ? [outerLoop, ...(bodyNoReturn.length > 0 ? bodyNoReturn : loopBody)]
            : bodyNoReturn.length > 0
              ? bodyNoReturn
              : [parsed[Math.min(mIdx, parsed.length - 1)]];
        }
      }
    }

    // Deduplicate consecutive identical line numbers
    const uniqueLines: ParsedLine[] = [];
    for (const l of chosenLines) {
      if (uniqueLines.length === 0 || uniqueLines[uniqueLines.length - 1].lineNum !== l.lineNum) {
        uniqueLines.push(l);
      }
    }
    if (uniqueLines.length === 0) {
      uniqueLines.push(parsed[Math.min(mIdx, parsed.length - 1)]);
    }

    for (let sIdx = 0; sIdx < uniqueLines.length; sIdx++) {
      const line = uniqueLines[sIdx];
      microSteps.push({
        index: microSteps.length,
        macroStep: frame.step,
        macroTotal,
        subIndex: sIdx,
        subTotal: uniqueLines.length,
        lineNum: line.lineNum,
        isReturn: line.isReturn && (isLast || /(命中|找到|合法|返回)/.test(frame.desc)),
        macroDesc: frame.desc,
        lineNote: describeLine(line),
      });
    }
  }

  return microSteps;
}
