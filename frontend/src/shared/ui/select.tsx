import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '../lib/cn';

export interface SelectOption {
  readonly value: string;
  readonly label: string;
  readonly icon?: ReactNode;
}

export interface SelectProps {
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  readonly options: readonly SelectOption[];
  readonly placeholder?: string;
  readonly ariaLabel?: string;
  readonly id?: string;
  readonly size?: 'sm' | 'md';
  readonly disabled?: boolean;
  readonly className?: string;
}

/** STY-11 & A11Y-2: Accessible Radix Select styled with Talmo raised trigger & popover surface. */
export const Select = ({
  value,
  onValueChange,
  options,
  placeholder,
  ariaLabel,
  id,
  size = 'md',
  disabled = false,
  className,
}: SelectProps): ReactNode => (
  <SelectPrimitive.Root value={value} onValueChange={onValueChange} disabled={disabled}>
    <SelectPrimitive.Trigger
      id={id}
      aria-label={ariaLabel}
      className={cn(
        'inline-flex w-full cursor-pointer items-center justify-between gap-2 rounded-[11px] bg-raised px-3 font-semibold text-fg app-hairline-2 transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-brand disabled:pointer-events-none disabled:opacity-50 [&>span]:truncate',
        size === 'sm' ? 'h-9 text-[0.8125rem]' : 'h-11 text-[0.875rem]',
        className,
      )}
    >
      <SelectPrimitive.Value placeholder={placeholder} />
      <SelectPrimitive.Icon asChild>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.7} aria-hidden="true" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>

    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        position="popper"
        sideOffset={6}
        className="z-[70] min-w-[var(--radix-select-trigger-width)] overflow-hidden p-1.5 app-popover"
      >
        <SelectPrimitive.Viewport className="max-h-64 space-y-0.5">
          {options.map((option) => (
            <SelectPrimitive.Item
              key={option.value}
              value={option.value}
              className="relative flex h-9 cursor-pointer items-center justify-between gap-2 rounded-[9px] px-2.5 text-[0.84375rem] font-semibold text-fg outline-none select-none data-[highlighted]:bg-surface-2 data-[state=checked]:bg-surface-3"
            >
              <span className="flex items-center gap-2 truncate">
                {option.icon}
                <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
              </span>
              <SelectPrimitive.ItemIndicator>
                <Check className="h-3.5 w-3.5 text-fg" strokeWidth={2} aria-hidden="true" />
              </SelectPrimitive.ItemIndicator>
            </SelectPrimitive.Item>
          ))}
        </SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  </SelectPrimitive.Root>
);
