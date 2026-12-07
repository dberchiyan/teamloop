import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import type { ReactNode } from 'react';

export const TooltipProvider = TooltipPrimitive.Provider;

export interface TooltipProps {
  readonly content: string;
  readonly children: ReactNode;
  readonly disabled?: boolean;
}

/** A11Y-2: Accessible Radix Tooltip for compact icon-only controls. */
export const Tooltip = ({ content, children, disabled = false }: TooltipProps): ReactNode => {
  if (disabled) {
    return <>{children}</>;
  }
  return (
    <TooltipPrimitive.Root delayDuration={250}>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          sideOffset={8}
          className="z-[80] rounded-[9px] bg-ink-card px-2.5 py-1 text-[0.75rem] font-semibold text-ink-card-fg shadow-lg"
        >
          {content}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
};
