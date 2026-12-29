import * as React from 'react';
import * as SliderPrimitive from '@radix-ui/react-slider';

export interface SliderProps
  extends React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> {
  trackClassName?: string;
  rangeClassName?: string;
  thumbClassName?: string;
}

export const Slider = React.forwardRef<
  React.ComponentRef<typeof SliderPrimitive.Root>,
  SliderProps
>(({ className = '', trackClassName = '', rangeClassName = '', thumbClassName = '', ...props }, ref) => (
  <SliderPrimitive.Root
    ref={ref}
    className={`relative flex w-full touch-none select-none items-center py-1.5 ${className}`}
    {...props}
  >
    <SliderPrimitive.Track
      className={`relative h-1.5 w-full grow overflow-hidden rounded-full ${trackClassName}`}
      style={{ background: 'var(--hairline)' }}
    >
      <SliderPrimitive.Range
        className={`absolute h-full rounded-full transition-[width] duration-75 ${rangeClassName}`}
        style={{ background: 'var(--code-accent)' }}
      />
    </SliderPrimitive.Track>
    <SliderPrimitive.Thumb
      className={`block h-3.5 w-3.5 rounded-full border-2 shadow-sm transition-transform hover:scale-120 focus-visible:outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50 cursor-grab active:cursor-grabbing ${thumbClassName}`}
      style={{
        background: 'var(--surface)',
        borderColor: 'var(--code-accent)',
      }}
    />
  </SliderPrimitive.Root>
));
Slider.displayName = 'Slider';
