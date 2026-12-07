import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

import { cn } from '../lib/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap transition-all duration-150 select-none cursor-pointer disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary: 'rounded-pill bg-brand text-brand-ink shadow-cta hover:bg-brand-strong',
        secondary: 'rounded-pill bg-raised text-fg app-hairline-2 hover:bg-surface-2',
        subtle: 'rounded-[11px] bg-surface-2 text-fg app-hairline hover:bg-well',
        ghost: 'rounded-[11px] text-muted hover:bg-surface-3 hover:text-fg',
        danger: 'rounded-pill bg-bad-soft text-bad app-hairline hover:bg-bad hover:text-brand-ink',
        icon: 'rounded-full bg-raised text-fg app-hairline shadow-card hover:bg-surface-2',
        iconInk: 'rounded-full bg-brand text-brand-ink shadow-cta hover:bg-brand-strong',
      },
      size: {
        sm: 'h-9 px-3.5 text-[0.8125rem]',
        md: 'h-10 px-4 text-[0.84375rem]',
        lg: 'h-11 px-5 text-[0.875rem]',
        icon: 'h-11 w-11 p-0',
        iconSm: 'h-8 w-8 p-0 rounded-full',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  readonly asChild?: boolean;
}

/** STY-11: Radix Slot-capable button matching Talmo Studio pill & icon control styles. */
export const Button = ({
  className,
  variant,
  size,
  asChild = false,
  type = 'button',
  ...props
}: ButtonProps): ReactNode => {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp type={asChild ? undefined : type} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  );
};
