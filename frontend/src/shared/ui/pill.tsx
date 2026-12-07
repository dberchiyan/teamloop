import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes, ReactNode } from 'react';

import { cn } from '../lib/cn';

const pillVariants = cva(
  'inline-flex h-6 items-center gap-1.5 rounded-[7px] px-2.5 text-[0.75rem] font-semibold whitespace-nowrap',
  {
    variants: {
      tone: {
        neutral: 'bg-surface-3 text-fg',
        good: 'bg-good-soft text-good',
        warn: 'bg-warn-soft text-warn',
        bad: 'bg-bad-soft text-bad',
        info: 'bg-info-soft text-info',
        ink: 'bg-brand text-brand-ink',
      },
    },
    defaultVariants: {
      tone: 'neutral',
    },
  },
);

const dotToneMap = {
  neutral: 'bg-fg',
  good: 'bg-good',
  warn: 'bg-warn',
  bad: 'bg-bad',
  info: 'bg-info',
  ink: 'bg-brand-ink',
} as const;

export interface PillProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof pillVariants> {
  readonly hasDot?: boolean;
}

/** STY-15: Talmo Studio status & category pill with optional 6x6 rounded-square dot. */
export const Pill = ({ className, tone = 'neutral', hasDot = false, children, ...props }: PillProps): ReactNode => {
  const safeTone = tone ?? 'neutral';
  return (
    <span className={cn(pillVariants({ tone: safeTone }), className)} {...props}>
      {hasDot ? <span aria-hidden="true" className={cn('h-1.5 w-1.5 rounded-[2px]', dotToneMap[safeTone])} /> : null}
      {children}
    </span>
  );
};
