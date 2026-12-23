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
    className={`relative flex w-full touch-none select-none items-center py-1 ${className}`}
    {...props}
  >
    <SliderPrimitive.Track
      className={`relative h-[3px] w-full grow overflow-hidden rounded-full bg-[#353b45] ${trackClassName}`}
    >
      <SliderPrimitive.Range
        className={`absolute h-full bg-[#61afef] transition-[width] duration-75 ${rangeClassName}`}
      />
    </SliderPrimitive.Track>
    <SliderPrimitive.Thumb
      className={`block h-2.5 w-2.5 rounded-full bg-[#61afef] ring-2 ring-[#21252b] transition-transform hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#61afef]/50 disabled:pointer-events-none disabled:opacity-50 cursor-grab active:cursor-grabbing ${thumbClassName}`}
    />
  </SliderPrimitive.Root>
));
Slider.displayName = 'Slider';
