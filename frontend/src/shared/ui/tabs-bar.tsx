import { m, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

import { cn } from '../lib/cn';
import { MOTION } from '../lib/motion';

export interface TabItem<T extends string> {
  readonly value: T;
  readonly label: string;
  readonly count?: number;
}

export interface TabsBarProps<T extends string> {
  readonly layoutId: string;
  readonly value: T;
  readonly onChange: (value: T) => void;
  readonly items: readonly TabItem<T>[];
  readonly ariaLabel: string;
}

/** MOT-1: Talmo horizontal underline tabs with animated 2px solid ink indicator. */
export const TabsBar = <T extends string>({
  layoutId,
  value,
  onChange,
  items,
  ariaLabel,
}: TabsBarProps<T>): ReactNode => {
  const prefersReduced = useReducedMotion();

  return (
    <div role="tablist" aria-label={ariaLabel} className="mb-5 flex items-center gap-1 border-b border-line">
      {items.map((item) => {
        const isActive = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => {
              onChange(item.value);
            }}
            className={cn(
              'relative inline-flex h-[42px] cursor-pointer items-center gap-2 px-3 text-[0.84375rem] font-semibold transition-colors',
              isActive ? 'text-fg' : 'text-muted hover:text-fg',
            )}
          >
            <span>{item.label}</span>
            {item.count !== undefined ? (
              <span
                className={cn(
                  'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[0.6875rem] font-bold',
                  isActive ? 'bg-brand text-brand-ink' : 'bg-well text-fg',
                )}
              >
                {item.count}
              </span>
            ) : null}
            {isActive ? (
              <m.span
                layoutId={layoutId}
                transition={prefersReduced ? { duration: 0 } : MOTION.EASE_SPRING_PILL}
                className="absolute right-1 bottom-0 left-1 h-0.5 rounded-full bg-fg"
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );
};
