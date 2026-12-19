import type { ReactNode } from 'react';

/** Geometric Teamloop squircle emblem with interlocking continuous loop ribbons. */
export const BrandMark = (): ReactNode => (
  <span
    aria-hidden="true"
    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-card text-ink-card-fg shadow-cta ring-1 ring-ink-card-line"
  >
    <svg viewBox="0 0 32 32" className="h-8 w-8" fill="none">
      <path
        d="M9.5 19.25V13.75C9.5 10.85 11.85 8.5 14.75 8.5H22.5"
        stroke="currentColor"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M22.5 12.75V18.25C22.5 21.15 20.15 23.5 17.25 23.5H9.5"
        className="stroke-ink-card-accent"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="13" y="14.7" width="6" height="2.6" rx="1.3" fill="currentColor" />
    </svg>
  </span>
);
