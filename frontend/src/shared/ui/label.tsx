import * as LabelPrimitive from '@radix-ui/react-label';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

import { cn } from '../lib/cn';

export type LabelProps = ComponentPropsWithoutRef<typeof LabelPrimitive.Root>;

/** A11Y-4: Accessible form label backed by Radix Label. */
export const Label = ({ className, ...props }: LabelProps): ReactNode => (
  <LabelPrimitive.Root className={cn('text-label block text-muted select-none', className)} {...props} />
);
