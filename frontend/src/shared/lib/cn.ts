import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** STY-4: Merge Tailwind classes cleanly without cascade conflicts. */
export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));
