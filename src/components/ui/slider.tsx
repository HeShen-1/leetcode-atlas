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
    className={`relative flex w-full touch-none select-none items-center ${className}`}
    {...props}
  >
    <SliderPrimitive.Track
      className={`relative h-1.5 w-full grow overflow-hidden rounded-full bg-[#353b45] ${trackClassName}`}
    >
      <SliderPrimitive.Range
        className={`absolute h-full bg-[#00a6f4] transition-[width] duration-75 ${rangeClassName}`}
      />
    </SliderPrimitive.Track>
    <SliderPrimitive.Thumb
      className={`block h-3.5 w-3.5 rounded-full border-2 border-[#00a6f4] bg-[#282c34] shadow-sm transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00a6f4]/50 disabled:pointer-events-none disabled:opacity-50 cursor-grab active:cursor-grabbing ${thumbClassName}`}
    />
  </SliderPrimitive.Root>
));
Slider.displayName = 'Slider';
