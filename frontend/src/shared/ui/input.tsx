import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';

import { cn } from '../lib/cn';

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

/** STY-12 & RESP-5: Talmo Studio text input with 11px radius and inset hairline border. */
export const Input = ({ className, ...props }: InputProps): ReactNode => (
  <input
    className={cn(
      'h-11 w-full rounded-[11px] bg-raised px-3.5 text-base sm:text-[0.875rem] font-medium text-fg placeholder:text-muted app-hairline-2 transition-shadow focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50',
      className,
    )}
    {...props}
  />
);

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

/** STY-12: Multi-line textarea aligned with Talmo input surfaces. */
export const Textarea = ({ className, ...props }: TextareaProps): ReactNode => (
  <textarea
    className={cn(
      'min-h-24 w-full resize-y rounded-[11px] bg-raised px-3.5 py-2.5 text-base sm:text-[0.875rem] font-medium text-fg placeholder:text-muted app-hairline-2 transition-shadow focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50',
      className,
    )}
    {...props}
  />
);
