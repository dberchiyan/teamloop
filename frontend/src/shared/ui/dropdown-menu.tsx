import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

import { cn } from '../lib/cn';

export const DropdownMenu = ({
  modal = false,
  ...props
}: ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Root>): ReactNode => (
  <DropdownMenuPrimitive.Root modal={modal} {...props} />
);
export const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;

export const DropdownMenuContent = ({
  className,
  sideOffset = 8,
  align = 'end',
  ...props
}: ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>): ReactNode => (
  <DropdownMenuPrimitive.Portal>
    <DropdownMenuPrimitive.Content
      sideOffset={sideOffset}
      align={align}
      className={cn('z-[70] min-w-[13.75rem] p-1.5 app-popover', className)}
      {...props}
    />
  </DropdownMenuPrimitive.Portal>
);

export const DropdownMenuItem = ({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item>): ReactNode => (
  <DropdownMenuPrimitive.Item
    className={cn(
      'flex h-[38px] cursor-pointer items-center gap-2.5 rounded-[9px] px-2.5 text-card-title text-fg outline-none select-none transition-colors data-[highlighted]:bg-surface-2 data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      className,
    )}
    {...props}
  />
);

export const DropdownMenuSeparator = ({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>): ReactNode => (
  <DropdownMenuPrimitive.Separator className={cn('my-1 h-px bg-line', className)} {...props} />
);

export const DropdownMenuLabel = ({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label>): ReactNode => (
  <DropdownMenuPrimitive.Label className={cn('px-2.5 py-1.5', className)} {...props} />
);
