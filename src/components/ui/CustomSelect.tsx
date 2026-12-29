import * as React from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

interface CustomSelectProps<T extends string> {
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
  align?: 'left' | 'right';
}

export default function CustomSelect<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  align = 'left',
}: CustomSelectProps<T>) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const selected = options.find((o) => o.value === value) ?? options[0];

  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative inline-block">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="type-meta inline-flex h-8 items-center gap-1.5 rounded-full border px-3 font-medium cursor-pointer transition-colors hover:border-[var(--hairline-strong)]"
        style={{
          borderColor: open ? 'var(--sky-border)' : 'var(--hairline)',
          background: 'var(--surface)',
          color: 'var(--body)',
        }}
      >
        <span className="whitespace-nowrap">{selected?.label}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          style={{ color: 'var(--muted)' }}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute top-full mt-1.5 z-50 min-w-[132px] overflow-hidden rounded-xl border p-1 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
          style={{
            borderColor: 'var(--hairline-strong)',
            background: 'var(--surface)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] cursor-pointer transition-colors hover:bg-[var(--canvas-soft)]"
                style={{
                  color: active ? 'var(--sky-ink)' : 'var(--body)',
                  background: active ? 'var(--sky-surface)' : undefined,
                  fontWeight: active ? 600 : 400,
                }}
              >
                <span className="whitespace-nowrap">{opt.label}</span>
                {active && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
