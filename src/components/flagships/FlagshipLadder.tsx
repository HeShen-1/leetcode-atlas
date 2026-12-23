import * as React from 'react';
import { motion } from 'motion/react';
import { ChevronDown, AlertTriangle, Clock, Cpu, FileText } from 'lucide-react';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../ui/collapsible';
import type { FlagshipMeta } from '../../data/flagships';

interface FlagshipLadderProps {
  meta: FlagshipMeta;
  children: React.ReactNode;
}

function FormulaBlock({ html, caption }: { html: string; caption?: string }) {
  return (
    <div
      className="my-4 border px-4 py-3.5"
      style={{
        borderColor: 'var(--hairline)',
        background: 'var(--canvas-soft)',
      }}
    >
      <div
        className="overflow-x-auto"
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {caption && (
        <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
          {caption}
        </p>
      )}
    </div>
  );
}

const REVEAL_TRANSITION = {
  duration: 0.45,
  ease: [0.22, 1, 0.36, 1] as const,
};

export default function FlagshipLadder({ meta, children }: FlagshipLadderProps) {
  const [statementOpen, setStatementOpen] = React.useState(false);

  return (
    <div className="divide-y" style={{ borderColor: 'var(--hairline)' }}>
      {/* Scroll-Triggered Progressive Thinking Ladder: 01 -> 04 (NO click-to-unlock!) */}
      <div className="px-5 sm:px-8 lg:px-10 py-8 sm:py-10">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span
              className="font-mono text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: 'var(--sky-ink)' }}
            >
              THINKING LADDER · 01 → 04
            </span>
            <span className="text-xs" style={{ color: 'var(--ghost)' }}>
              滚动渐进展开思维推导
            </span>
          </div>
          <span
            className="hidden sm:inline font-mono text-[11px] tabular-nums"
            style={{ color: 'var(--muted)' }}
          >
            时间 {meta.timeComplexity} · 空间 {meta.spaceComplexity}
          </span>
        </div>

        <div className="relative pl-6 sm:pl-9 space-y-10">
          {/* Vertical Drafting Timeline Rail */}
          <div
            className="pointer-events-none absolute left-[7px] sm:left-[11px] top-2 bottom-2 w-px"
            style={{ background: 'var(--hairline)' }}
            aria-hidden="true"
          />

          {/* Steps 01 -> 03 */}
          {meta.ladder.map((step) => (
            <motion.section
              key={step.number}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={REVEAL_TRANSITION}
              className="relative"
              data-ladder-step={step.number}
            >
              {/* Rail Node */}
              <span
                className="absolute -left-6 sm:-left-9 top-1 flex h-4 w-4 sm:h-6 sm:w-6 items-center justify-center rounded-full border font-mono text-[9px] sm:text-[10px] font-semibold tabular-nums"
                style={{
                  background: 'var(--canvas)',
                  borderColor:
                    step.number === '03'
                      ? 'var(--sky-border)'
                      : 'var(--hairline-strong)',
                  color: step.number === '03' ? 'var(--sky-ink)' : 'var(--muted)',
                }}
              >
                {step.number}
              </span>

              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span
                    className="font-mono text-[11px] font-semibold uppercase tracking-wider"
                    style={{
                      color:
                        step.number === '03'
                          ? 'var(--sky-ink)'
                          : step.number === '02'
                            ? 'var(--pink-ink)'
                            : 'var(--muted)',
                    }}
                  >
                    {step.number} · {step.tag}
                  </span>
                </div>

                <h2
                  className="text-lg sm:text-xl font-semibold tracking-tight leading-snug"
                  style={{ color: 'var(--ink)' }}
                >
                  {step.title}
                </h2>

                <p
                  className="text-sm sm:text-[15px] leading-relaxed max-w-3xl"
                  style={{ color: 'var(--body)' }}
                >
                  {step.lead}
                </p>

                {step.formulaHtml && (
                  <FormulaBlock
                    html={step.formulaHtml}
                    caption={step.formulaCaption}
                  />
                )}

                <ul className="space-y-1.5 text-sm leading-relaxed max-w-3xl" style={{ color: 'var(--body)' }}>
                  {step.bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span
                        className="mt-2 h-1 w-1 shrink-0 rounded-full"
                        style={{ background: 'var(--ghost)' }}
                        aria-hidden="true"
                      />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.section>
          ))}

          {/* Step 04: Interactive Animation + JetBrains Full-Lifecycle Debugger */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={REVEAL_TRANSITION}
            className="relative"
            data-ladder-step="04"
            id="interactive-workbench"
          >
            <span
              className="absolute -left-6 sm:-left-9 top-1 flex h-4 w-4 sm:h-6 sm:w-6 items-center justify-center rounded-full font-mono text-[9px] sm:text-[10px] font-semibold tabular-nums"
              style={{
                background: 'var(--ink)',
                color: 'var(--ink-inverse)',
              }}
            >
              04
            </span>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span
                    className="font-mono text-[11px] font-semibold uppercase tracking-wider block"
                    style={{ color: 'var(--sky-ink)' }}
                  >
                    04 · 互动动画 + JETBRAINS 全程单步 DEBUG
                  </span>
                  <h2
                    className="text-lg sm:text-xl font-semibold tracking-tight mt-0.5"
                    style={{ color: 'var(--ink)' }}
                  >
                    可编辑实时沙盒 · 动画与代码逐行同步
                  </h2>
                </div>
                <span className="text-xs" style={{ color: 'var(--muted)' }}>
                  支持改输入实时重算 · 拖动时间轴或按 ← / → 单步
                </span>
              </div>

              {children}
            </div>
          </motion.section>
        </div>
      </div>

      {/* Collapsible Original Problem Statement & Examples (Radix Collapsible) */}
      <div className="px-5 sm:px-8 lg:px-10 py-6" style={{ borderColor: 'var(--hairline)' }}>
        <Collapsible open={statementOpen} onOpenChange={setStatementOpen}>
          <CollapsibleTrigger asChild>
            <button
              type="button"
              className="flex w-full items-center justify-between gap-3 py-1 text-left cursor-pointer group"
              data-statement-toggle="true"
            >
              <div className="flex items-center gap-2.5">
                <FileText className="h-4 w-4" style={{ color: 'var(--muted)' }} />
                <span className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
                  原题描述与样例
                </span>
                <span className="text-xs" style={{ color: 'var(--ghost)' }}>
                  {statementOpen ? '点击收起' : '点击展开查看完整题面与约束'}
                </span>
              </div>
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${
                  statementOpen ? 'rotate-180' : ''
                }`}
                style={{ color: 'var(--muted)' }}
              />
            </button>
          </CollapsibleTrigger>

          <CollapsibleContent className="pt-5 space-y-5">
            <div className="space-y-2 text-sm leading-relaxed" style={{ color: 'var(--body)' }}>
              {meta.statement.description.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {meta.statement.examples.map((ex, idx) => (
                <div
                  key={idx}
                  className="border p-3.5 text-xs space-y-1.5"
                  style={{
                    borderColor: 'var(--hairline)',
                    background: 'var(--canvas-soft)',
                  }}
                >
                  <div className="font-mono font-semibold" style={{ color: 'var(--ink)' }}>
                    示例 {idx + 1}
                  </div>
                  <div className="font-mono" style={{ color: 'var(--body)' }}>
                    输入：{ex.input}
                  </div>
                  <div className="font-mono" style={{ color: 'var(--emerald-ink)' }}>
                    输出：{ex.output}
                  </div>
                  {ex.explanation && (
                    <p className="leading-relaxed pt-1" style={{ color: 'var(--muted)' }}>
                      {ex.explanation}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-mono" style={{ color: 'var(--muted)' }}>
              <span className="font-sans font-medium" style={{ color: 'var(--ink)' }}>
                约束：
              </span>
              {meta.statement.constraints.map((c, idx) => (
                <span
                  key={idx}
                  className="border px-2 py-0.5"
                  style={{
                    borderColor: 'var(--hairline)',
                    background: 'var(--canvas-soft)',
                  }}
                >
                  {c}
                </span>
              ))}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>

      {/* Structured Complexity & Edge-Case Pitfalls */}
      <div className="px-5 sm:px-8 lg:px-10 py-8 space-y-5" style={{ borderColor: 'var(--hairline)' }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold tracking-tight" style={{ color: 'var(--ink)' }}>
            复杂度与易错边界
          </h2>
          <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
            <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--body)' }}>
              <Clock className="h-3.5 w-3.5" style={{ color: 'var(--sky-ink)' }} />
              时间 {meta.timeComplexity}
            </span>
            <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--body)' }}>
              <Cpu className="h-3.5 w-3.5" style={{ color: 'var(--emerald-ink)' }} />
              空间 {meta.spaceComplexity}
            </span>
          </div>
        </div>

        <div
          className="divide-y border"
          style={{ borderColor: 'var(--hairline)', background: 'var(--canvas)' }}
        >
          {meta.pitfalls.map((pf, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 sm:grid-cols-[200px_minmax(0,1fr)] gap-2 sm:gap-5 px-4 py-3.5 text-sm"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <div className="flex items-start gap-2 font-medium" style={{ color: 'var(--pink-ink)' }}>
                <AlertTriangle className="h-3.5 w-3.5 mt-1 shrink-0" />
                <span>{pf.label}</span>
              </div>
              <p className="leading-relaxed" style={{ color: 'var(--body)' }}>
                {pf.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
