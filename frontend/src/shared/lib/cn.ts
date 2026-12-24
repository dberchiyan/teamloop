import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * STY-4: Register custom typography scale and `@theme` tokens so `tailwind-merge`
 * resolves them in the right class groups instead of treating `.text-*` scale classes
 * as text-color overrides (which would otherwise strip `text-brand-ink`, `text-fg`, etc.).
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        'display',
        'h1',
        'h2',
        'h3',
        'h4',
        'body',
        'body-sm',
        'label',
        'caption',
        'micro',
        'card-title',
        'story-title',
        'code-pill',
        'wordmark',
        'metric',
        'metric-sm',
      ],
      radius: ['task', 'pill'],
      shadow: ['card', 'task', 'task-hover', 'cta'],
      container: ['page'],
    },
  },
});

/** STY-4: Merge Tailwind classes cleanly without cascade conflicts. */
export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));
