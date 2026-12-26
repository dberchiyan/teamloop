import { m, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

import { cn } from '../lib/cn';
import { MOTION } from '../lib/motion';

export interface SegmentedOption<T extends string> {
  readonly value: T;
  readonly label: string;
  readonly icon?: ReactNode;
}

export interface SegmentedControlProps<T extends string> {
  readonly layoutId: string;
  readonly value: T;
  readonly onChange: (value: T) => void;
  readonly options: readonly SegmentedOption<T>[];
  readonly ariaLabel: string;
  readonly className?: string;
}

/** MOT-1: Talmo pill segmented control with elastic sliding thumb. */
export const SegmentedControl = <T extends string>({
  layoutId,
  value,
  onChange,
  options,
  ariaLabel,
  className,
}: SegmentedControlProps<T>): ReactNode => {
  const prefersReduced = useReducedMotion();

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn('inline-flex items-center rounded-pill bg-surface-2 p-[3px] app-hairline', className)}
    >
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => {
              onChange(option.value);
            }}
            className={cn(
              'relative inline-flex h-[34px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-pill px-3.5 text-body-sm font-semibold transition-colors',
              isActive ? 'text-fg' : 'text-muted hover:text-fg',
            )}
          >
            {isActive ? (
              <m.span
                layoutId={layoutId}
                transition={prefersReduced ? { duration: 0 } : MOTION.EASE_SPRING_PILL}
                className="absolute inset-0 rounded-pill bg-raised app-hairline shadow-task"
              />
            ) : null}
            <span className="relative z-10 flex items-center gap-1.5">
              {option.icon}
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};
