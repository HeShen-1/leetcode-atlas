import { motion } from 'motion/react';
import { Math as KatexMath } from '../../ui/Math';

export type MathStateTone = 'neutral' | 'sky' | 'pink' | 'emerald';

export interface BitStripRow {
  label: string;
  bits: string;
  highlightIndices?: number[];
  tone?: MathStateTone;
  note?: string;
}

export interface StateMetricCard {
  label: string;
  value: string;
  sub?: string;
  tone?: MathStateTone;
}

export interface LinearChipItem {
  value: string;
  sub?: string;
  tone?: MathStateTone;
  pointer?: string;
}

export interface MathStateStageProps {
  /** Optional headline KaTeX equation or transformation step */
  equationTex?: string | null;
  equationLabel?: string;
  /** Optional binary bit strips for bitmask / XOR / parity problems */
  bitRows?: BitStripRow[];
  /** Optional linear state strip (array / digits / timeline) */
  sequence?: LinearChipItem[];
  /** Live state cards / key-value register table */
  cards?: StateMetricCard[];
  isReturn?: boolean;
}

function toneStyles(tone: MathStateTone = 'neutral') {
  if (tone === 'sky') {
    return {
      border: 'var(--sky-border)',
      bg: 'var(--sky-surface)',
      ink: 'var(--sky-ink)',
    };
  }
  if (tone === 'pink') {
    return {
      border: 'var(--pink-border)',
      bg: 'var(--pink-surface)',
      ink: 'var(--pink-ink)',
    };
  }
  if (tone === 'emerald') {
    return {
      border: 'var(--emerald-border)',
      bg: 'var(--emerald-surface)',
      ink: 'var(--emerald-ink)',
    };
  }
  return {
    border: 'var(--hairline)',
    bg: 'var(--surface)',
    ink: 'var(--ink)',
  };
}

export default function MathStateStage({
  equationTex,
  equationLabel = '核心推导',
  bitRows = [],
  sequence = [],
  cards = [],
  isReturn = false,
}: MathStateStageProps) {
  return (
    <div className="flex-1 flex flex-col justify-center gap-4" data-math-state-stage="true">
      {/* Key Equation / Transform Card */}
      {equationTex && (
        <motion.div
          key={equationTex}
          initial={{ opacity: 0.7, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3"
          style={{
            borderColor: isReturn ? 'var(--emerald-border)' : 'var(--sky-border)',
            background: isReturn ? 'var(--emerald-surface)' : 'var(--sky-surface)',
          }}
        >
          <span
            className="text-[12.5px] font-medium"
            style={{ color: isReturn ? 'var(--emerald-ink)' : 'var(--sky-ink)' }}
          >
            {equationLabel}
          </span>
          <div
            className="text-[14px] overflow-x-auto"
            style={{ color: isReturn ? 'var(--emerald-ink)' : 'var(--ink)' }}
          >
            <KatexMath tex={equationTex} />
          </div>
        </motion.div>
      )}

      {/* Optional Sequence / Array / Digit Strip */}
      {sequence.length > 0 && (
        <div className="overflow-x-auto py-1">
          <div className="mx-auto flex w-fit items-start gap-2">
            {sequence.map((item, idx) => {
              const st = toneStyles(item.tone);
              return (
                <div key={idx} className="flex flex-col items-center min-w-[54px]">
                  <motion.div
                    animate={{ y: item.tone && item.tone !== 'neutral' ? -3 : 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    className="flex h-[68px] w-full flex-col items-center justify-center rounded-xl border-2 px-2.5 transition-colors"
                    style={{
                      borderColor: st.border,
                      borderStyle: item.tone === 'pink' ? 'dashed' : 'solid',
                      background: st.bg,
                    }}
                  >
                    <span
                      className="font-mono text-[18px] font-bold tabular-nums leading-none"
                      style={{ color: 'var(--ink)' }}
                    >
                      {item.value}
                    </span>
                    {item.sub !== undefined && (
                      <span
                        className="mt-1.5 font-mono text-[11px] tabular-nums leading-none"
                        style={{ color: item.tone && item.tone !== 'neutral' ? st.ink : 'var(--muted)' }}
                      >
                        {item.sub}
                      </span>
                    )}
                  </motion.div>
                  <div className="mt-1.5 h-5 flex items-center justify-center">
                    {item.pointer && (
                      <span
                        className="rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold leading-none"
                        style={{
                          background: item.tone === 'emerald' ? 'var(--emerald-border)' : 'var(--sky-border)',
                          color: '#ffffff',
                        }}
                      >
                        {item.pointer}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Optional Binary Bit Strips */}
      {bitRows.length > 0 && (
        <div
          className="rounded-xl border p-3.5 space-y-2.5 overflow-x-auto"
          style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
        >
          {bitRows.map((row, rIdx) => {
            const hl = new Set(row.highlightIndices ?? []);
            const st = toneStyles(row.tone ?? 'sky');
            return (
              <div key={rIdx} className="flex items-center justify-between gap-3 font-mono text-[12.5px]">
                <span className="min-w-[68px] font-medium" style={{ color: 'var(--muted)' }}>
                  {row.label}
                </span>
                <div className="flex items-center gap-1">
                  {row.bits.split('').map((bit, bIdx) => {
                    const active = hl.has(bIdx);
                    return (
                      <span
                        key={bIdx}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border font-semibold tabular-nums"
                        style={{
                          borderColor: active ? st.border : 'var(--hairline)',
                          background: active ? st.bg : 'var(--surface)',
                          color: active ? st.ink : bit === '1' ? 'var(--ink)' : 'var(--ghost)',
                        }}
                      >
                        {bit}
                      </span>
                    );
                  })}
                </div>
                {row.note && (
                  <span className="text-[12px] tabular-nums" style={{ color: 'var(--muted)' }}>
                    {row.note}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Live State Register Cards */}
      {cards.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {cards.map((card, idx) => {
            const st = toneStyles(card.tone);
            return (
              <motion.div
                key={`${card.label}-${idx}`}
                animate={{ scale: card.tone && card.tone !== 'neutral' ? 1.01 : 1 }}
                transition={{ duration: 0.16 }}
                className="rounded-xl border px-3.5 py-2.5"
                style={{
                  borderColor: st.border,
                  borderStyle: card.tone === 'pink' ? 'dashed' : 'solid',
                  background: st.bg,
                }}
              >
                <div className="font-mono text-[11.5px]" style={{ color: 'var(--muted)' }}>
                  {card.label}
                </div>
                <div
                  className="mt-1 font-mono text-[16px] font-bold tabular-nums truncate"
                  style={{ color: card.tone && card.tone !== 'neutral' ? st.ink : 'var(--ink)' }}
                >
                  {card.value}
                </div>
                {card.sub && (
                  <div className="mt-0.5 text-[11.5px] truncate" style={{ color: 'var(--muted)' }}>
                    {card.sub}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
