import type { ReactNode } from 'react';

/** Talmo-inspired 40px circular brand mark. */
export const BrandMark = (): ReactNode => (
  <span
    aria-hidden="true"
    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-brand-ink shadow-cta"
  >
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1">
      <path
        d="M5.5 8.5h13M12 8.5v9.5M7.5 14.5c1.2 1.8 2.8 2.8 4.5 2.8s3.3-1 4.5-2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </span>
);
