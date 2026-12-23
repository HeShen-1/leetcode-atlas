import * as React from 'react';
import { motion } from 'motion/react';
import { ChevronDown, AlertTriangle, FileText } from 'lucide-react';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../ui/collapsible';
import { Math, MathText } from '../ui/Math';
import type { FlagshipMeta } from '../../data/flagships';

interface FlagshipLadderProps {
  meta: FlagshipMeta;
  children: React.ReactNode;
}

const REVEAL_TRANSITION = {
  duration: 0.45,
  ease: [0.22, 1, 0.36, 1] as const,
};

export default function FlagshipLadder({ meta, children }: FlagshipLadderProps) {
  const [statementOpen, setStatementOpen] = React.useState(false);

  return (
    <div>
      {/* 01 -> 03 Vertical Centered Reading Column (max-w-3xl) */}
      <div className="mx-auto max-w-3xl px-5 sm:px-8 py-12 sm:py-14">
        <div className="relative pl-8 sm:pl-10 space-y-12">
          {/* Quiet Vertical Drafting Rail */}
          <div
            className="pointer-events-none absolute left-[11px] top-2 bottom-2 w-px"
            style={{ background: 'var(--hairline)' }}
            aria-hidden="true"
          />

          {meta.ladder.map((step) => (
            <motion.section
              key={step.number}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={REVEAL_TRANSITION}
              className="relative"
              data-ladder-step={step.number}
            >
              {/* Step Number Node */}
              <span
                className="absolute -left-8 sm:-left-10 top-0.5 flex h-6 w-6 items-center justify-center rounded-full border font-mono text-[12px] font-medium tabular-nums"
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

              <div className="space-y-3.5">
                <div
                  className="type-meta font-medium"
                  style={{
                    color:
                      step.number === '03'
                        ? 'var(--sky-ink)'
                        : step.number === '02'
                          ? 'var(--pink-ink)'
                          : 'var(--muted)',
                  }}
                >
                  {step.tag}
                </div>

                <h2 className="type-h2">
                  <MathText text={step.title} />
                </h2>

                <p className="type-body">
                  <MathText text={step.lead} />
                </p>

                {step.formula && (
                  <div
                    className="my-5 border px-5 py-4"
                    style={{
                      borderColor: 'var(--hairline)',
                      background: 'var(--canvas-soft)',
                    }}
                  >
                    <Math tex={step.formula} display />
                    {step.formulaCaption && (
                      <p className="mt-2.5 type-meta" style={{ color: 'var(--muted)' }}>
                        <MathText text={step.formulaCaption} />
                      </p>
                    )}
                  </div>
                )}

                {step.bullets.length > 0 && (
                  <ul className="space-y-2 type-body">
                    {step.bullets.map((b, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span
                          className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ background: 'var(--hairline-strong)' }}
                          aria-hidden="true"
                        />
                        <span>
                          <MathText text={b} />
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </motion.section>
          ))}
        </div>
      </div>

      {/* Stage 04: Full-Width Split-Screen Breakout (Left Animation · Right JetBrains Debugger) */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.05 }}
        transition={REVEAL_TRANSITION}
        className="border-y"
        style={{
          borderColor: 'var(--hairline)',
          background: 'var(--canvas)',
        }}
        data-ladder-step="04"
        id="interactive-workbench"
      >
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-10 py-10 sm:py-12 space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className="inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-[12px] font-medium tabular-nums"
                style={{
                  background: 'var(--ink)',
                  color: 'var(--ink-inverse)',
                }}
              >
                04
              </span>
              <h2 className="type-h2">互动动画与单步调试</h2>
            </div>
            <span className="type-meta" style={{ color: 'var(--muted)' }}>
              按 ← / → 单步执行，Space 播放或暂停
            </span>
          </div>

          {children}
        </div>
      </motion.section>

      {/* Below Stage 04: Return to Centered max-w-3xl Reading Column */}
      <div className="mx-auto max-w-3xl px-5 sm:px-8 divide-y" style={{ borderColor: 'var(--hairline)' }}>
        {/* Collapsible Original Problem Statement & Examples */}
        <div className="py-7">
          <Collapsible open={statementOpen} onOpenChange={setStatementOpen}>
            <CollapsibleTrigger asChild>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 py-1 text-left cursor-pointer"
                data-statement-toggle="true"
              >
                <div className="flex items-center gap-2.5">
                  <FileText className="h-4 w-4" style={{ color: 'var(--muted)' }} />
                  <span className="type-h2 !text-[16px]">原题描述与样例</span>
                </div>
                <div className="flex items-center gap-1.5 type-meta" style={{ color: 'var(--muted)' }}>
                  <span>{statementOpen ? '收起' : '展开'}</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform duration-200 ${
                      statementOpen ? 'rotate-180' : ''
                    }`}
                  />
                </div>
              </button>
            </CollapsibleTrigger>

            <CollapsibleContent className="pt-5 space-y-5">
              <div className="space-y-2.5 type-body">
                {meta.statement.description.map((para, idx) => (
                  <p key={idx}>
                    <MathText text={para} />
                  </p>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {meta.statement.examples.map((ex, idx) => (
                  <div
                    key={idx}
                    className="border p-4 space-y-1.5 type-meta"
                    style={{
                      borderColor: 'var(--hairline)',
                      background: 'var(--canvas-soft)',
                    }}
                  >
                    <div className="font-semibold" style={{ color: 'var(--ink)' }}>
                      示例 {idx + 1}
                    </div>
                    <div className="font-mono" style={{ color: 'var(--body)' }}>
                      输入：{ex.input}
                    </div>
                    <div className="font-mono" style={{ color: 'var(--emerald-ink)' }}>
                      输出：{ex.output}
                    </div>
                    {ex.explanation && (
                      <p className="pt-1 leading-relaxed" style={{ color: 'var(--muted)' }}>
                        <MathText text={ex.explanation} />
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 type-meta" style={{ color: 'var(--muted)' }}>
                <span className="font-medium" style={{ color: 'var(--ink)' }}>
                  约束条件：
                </span>
                {meta.statement.constraints.map((c, idx) => (
                  <span
                    key={idx}
                    className="border px-2.5 py-0.5"
                    style={{
                      borderColor: 'var(--hairline)',
                      background: 'var(--canvas-soft)',
                    }}
                  >
                    <MathText text={c} />
                  </span>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>

        {/* Structured Complexity & Edge Cases */}
        <div className="py-9 space-y-5" style={{ borderColor: 'var(--hairline)' }}>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="type-h2">复杂度与边界</h2>
            <div className="flex items-center gap-5 type-meta" style={{ color: 'var(--body)' }}>
              <span>
                时间 <Math tex={meta.timeTex} />
              </span>
              <span>
                空间 <Math tex={meta.spaceTex} />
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
                className="grid grid-cols-1 sm:grid-cols-[190px_minmax(0,1fr)] gap-2 sm:gap-5 px-4 py-4"
                style={{ borderColor: 'var(--hairline)' }}
              >
                <div
                  className="flex items-start gap-2 type-meta font-medium"
                  style={{ color: 'var(--pink-ink)' }}
                >
                  <AlertTriangle className="h-3.5 w-3.5 mt-1 shrink-0" />
                  <span>
                    <MathText text={pf.label} />
                  </span>
                </div>
                <p className="type-body !text-[14.5px]">
                  <MathText text={pf.detail} />
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
