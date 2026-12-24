import type { ReactNode } from 'react';

/** Geometric Teamloop squircle emblem matching the landing site mark. */
export const BrandMark = (): ReactNode => (
  <span aria-hidden="true" className="app-brand-mark">
    <svg viewBox="0 0 32 32" className="h-[1.85rem] w-[1.85rem]" fill="none">
      <path
        className="app-brand-mark-ribbon-primary"
        d="M9.5 19.25V13.75C9.5 10.85 11.85 8.5 14.75 8.5H22.5"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="app-brand-mark-ribbon-accent"
        d="M22.5 12.75V18.25C22.5 21.15 20.15 23.5 17.25 23.5H9.5"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect className="app-brand-mark-core" x="13" y="14.7" width="6" height="2.6" rx="1.3" />
    </svg>
  </span>
);
