import { m, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

import { usePageHeadingFocus } from '../hooks/use-page-heading-focus';
import { MOTION } from '../lib/motion';

export interface PageHeaderProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly actions?: ReactNode;
}

/** ARCH-36 & MOT-1: Talmo Studio page header with split-word reveal and organic highlighter bar. */
export const PageHeader = ({ title, subtitle, actions }: PageHeaderProps): ReactNode => {
  const headingRef = usePageHeadingFocus();
  const prefersReduced = useReducedMotion();
  const words = title.split(' ');

  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-h1 relative inline-flex flex-wrap gap-x-2 text-fg outline-none"
        >
          <span className="relative inline-flex flex-wrap gap-x-2">
            {words.map((word, index) => (
              <span key={`${word}-${index}`} className="inline-block overflow-hidden pb-1">
                <m.span
                  className="inline-block"
                  initial={prefersReduced ? false : { y: '105%', rotate: 4 }}
                  animate={{ y: 0, rotate: 0 }}
                  transition={{
                    duration: 0.6,
                    delay: index * MOTION.STAGGER_WORD,
                    ease: MOTION.EASE_OUT_EXPO,
                  }}
                >
                  {word}
                </m.span>
              </span>
            ))}
            <m.span
              aria-hidden="true"
              className="app-phead-mark"
              initial={prefersReduced ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.55, delay: 0.12, ease: MOTION.EASE_OUT_EXPO }}
            />
          </span>
        </h1>
        {subtitle ? <p className="text-body-sm mt-1.5 text-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">{actions}</div> : null}
    </header>
  );
};
