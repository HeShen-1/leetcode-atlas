import * as React from 'react';
import { motion } from 'motion/react';
import { Math as KatexMath } from '../../ui/Math';

export interface SequenceDP2DStageProps {
  s: string;
  t: string;
  dp: number[][];
  activeI: number | null;
  activeJ: number | null;
  isMatch: boolean;
  skipSource: [number, number] | null;
  matchSource: [number, number] | null;
  transitionTex: string | null;
  isReturn: boolean;
}

export default function SequenceDP2DStage({
  s,
  t,
  dp,
  activeI,
  activeJ,
  isMatch,
  skipSource,
  matchSource,
  transitionTex,
  isReturn,
}: SequenceDP2DStageProps) {
  const m = s.length;
  const n = t.length;

  const isSkipSrc = (r: number, c: number) =>
    skipSource !== null && skipSource[0] === r && skipSource[1] === c;
  const isMatchSrc = (r: number, c: number) =>
    matchSource !== null && matchSource[0] === r && matchSource[1] === c;

  return (
    <div className="flex-1 flex flex-col justify-center gap-4">
      {/* Live Transition Formula Band */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 min-h-[44px]"
        style={{
          borderColor: isReturn
            ? 'var(--emerald-border)'
            : isMatch
              ? 'var(--sky-border)'
              : 'var(--hairline)',
          background: isReturn
            ? 'var(--emerald-surface)'
            : isMatch
              ? 'var(--sky-surface)'
              : 'var(--canvas-soft)',
        }}
      >
        <span className="text-[12.5px] font-medium" style={{ color: 'var(--muted)' }}>
          当前状态转移
        </span>
        <div
          className="text-[13.5px] overflow-x-auto"
          style={{ color: isReturn ? 'var(--emerald-ink)' : 'var(--ink)' }}
        >
          {transitionTex ? (
            <KatexMath tex={transitionTex} />
          ) : (
            <span className="font-mono text-[12.5px]" style={{ color: 'var(--ghost)' }}>
              等待初始化第 0 列
            </span>
          )}
        </div>
      </div>

      {/* 2D DP Matrix */}
      <div className="overflow-x-auto">
        <table
          className="mx-auto border-separate border-spacing-1 font-mono text-[13px] tabular-nums select-none"
          data-dp-matrix="true"
        >
          <thead>
            <tr>
              <th
                className="h-9 w-12 rounded-lg text-[11.5px] font-medium"
                style={{ color: 'var(--ghost)' }}
              >
                s \ t
              </th>
              <th
                className="h-9 w-12 rounded-lg border text-[12px] font-medium"
                style={{
                  borderColor: 'var(--hairline)',
                  background: 'var(--canvas-soft)',
                  color: 'var(--muted)',
                }}
              >
                ∅
              </th>
              {t.split('').map((ch, j) => {
                const activeCol = activeJ === j + 1;
                return (
                  <th
                    key={`col-${j}`}
                    className="h-9 w-12 rounded-lg border text-[13px] font-semibold transition-colors"
                    style={{
                      borderColor: activeCol ? 'var(--sky-border)' : 'var(--hairline)',
                      background: activeCol ? 'var(--sky-surface)' : 'var(--canvas-soft)',
                      color: activeCol ? 'var(--sky-ink)' : 'var(--ink)',
                    }}
                  >
                    {ch}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {Array.from({ length: m + 1 }, (_, i) => {
              const rowChar = i === 0 ? '∅' : s[i - 1];
              const activeRow = activeI === i;
              return (
                <tr key={`row-${i}`}>
                  <th
                    className="h-10 w-12 rounded-lg border text-[13px] font-semibold transition-colors"
                    style={{
                      borderColor: activeRow ? 'var(--sky-border)' : 'var(--hairline)',
                      background: activeRow ? 'var(--sky-surface)' : 'var(--canvas-soft)',
                      color: activeRow ? 'var(--sky-ink)' : i === 0 ? 'var(--muted)' : 'var(--ink)',
                    }}
                  >
                    {rowChar}
                  </th>

                  {Array.from({ length: n + 1 }, (_, j) => {
                    const val = dp[i]?.[j] ?? 0;
                    const isActive = activeI === i && activeJ === j;
                    const skip = isSkipSrc(i, j);
                    const match = isMatchSrc(i, j);
                    const isBaseCol = j === 0 && activeI === null && activeJ === 0;
                    const unreachable = j > i;

                    let borderColor = 'var(--hairline)';
                    let bg = 'var(--surface)';
                    let color = val > 0 ? 'var(--ink)' : 'var(--ghost)';
                    let borderStyle: React.CSSProperties['borderStyle'] = 'solid';

                    if (isActive && isReturn) {
                      borderColor = 'var(--emerald-border)';
                      bg = 'var(--emerald-surface)';
                      color = 'var(--emerald-ink)';
                    } else if (isActive) {
                      borderColor = 'var(--sky-border)';
                      bg = 'var(--sky-surface)';
                      color = 'var(--sky-ink)';
                    } else if (match) {
                      borderColor = 'var(--emerald-border)';
                      bg = 'var(--emerald-surface)';
                      color = 'var(--emerald-ink)';
                    } else if (skip) {
                      borderColor = 'var(--pink-border)';
                      bg = 'var(--pink-surface)';
                      borderStyle = 'dashed';
                      color = 'var(--pink-ink)';
                    } else if (isBaseCol) {
                      borderColor = 'var(--sky-border)';
                      bg = 'var(--sky-surface)';
                      color = 'var(--sky-ink)';
                    } else if (unreachable) {
                      bg = 'var(--canvas-soft)';
                      color = 'var(--ghost)';
                    }

                    return (
                      <td key={`cell-${i}-${j}`} className="p-0">
                        <motion.div
                          animate={{ scale: isActive ? 1.07 : 1 }}
                          transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                          className="relative flex h-10 w-12 items-center justify-center rounded-lg border font-semibold transition-colors"
                          style={{
                            borderColor,
                            borderStyle,
                            background: bg,
                            color,
                            opacity: unreachable ? 0.45 : 1,
                          }}
                        >
                          <span>{val}</span>
                          {skip && (
                            <span
                              className="absolute -top-1.5 -right-1 rounded px-1 text-[9px] leading-tight"
                              style={{ background: 'var(--pink-border)', color: '#ffffff' }}
                            >
                              ↓
                            </span>
                          )}
                          {match && (
                            <span
                              className="absolute -top-1.5 -right-1 rounded px-1 text-[9px] leading-tight"
                              style={{ background: 'var(--emerald-border)', color: '#ffffff' }}
                            >
                              ↘
                            </span>
                          )}
                        </motion.div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
