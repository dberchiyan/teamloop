import type { UserRole } from '@teamloop/contracts';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ReactNode } from 'react';

import { cn } from '../lib/cn';
import { getInitials } from '../lib/initials';

const avatarVariants = cva(
  'relative inline-flex shrink-0 items-center justify-center rounded-full font-bold select-none',
  {
    variants: {
      size: {
        xs: 'h-5 w-5 text-micro',
        sm: 'h-[26px] w-[26px] text-micro',
        md: 'h-[34px] w-[34px] text-caption',
        nav: 'h-[42px] w-[42px] text-body-sm',
        lg: 'h-12 w-12 text-h4',
      },
      roleTone: {
        project_manager: 'bg-[var(--role-pm)] text-[var(--role-pm-ink)]',
        developer: 'bg-[var(--role-dev)] text-[var(--role-dev-ink)]',
        qa: 'bg-[var(--role-qa)] text-[var(--role-qa-ink)]',
      },
    },
    defaultVariants: {
      size: 'md',
      roleTone: 'developer',
    },
  },
);

export interface AvatarProps extends VariantProps<typeof avatarVariants> {
  readonly name: string;
  readonly role?: UserRole;
  readonly isOnline?: boolean;
  readonly className?: string;
}

/** STY-15: Monochrome Talmo circular initials avatar mapped to team role with optional presence dot. */
export const Avatar = ({
  name,
  role = 'developer',
  size = 'md',
  isOnline = false,
  className,
}: AvatarProps): ReactNode => (
  <span aria-hidden="true" title={name} className={cn(avatarVariants({ size, roleTone: role }), className)}>
    {getInitials(name)}
    {isOnline ? (
      <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full bg-good ring-2 ring-surface" />
    ) : null}
  </span>
);

export interface AvatarStackProps {
  readonly members: readonly { readonly id: string; readonly fullName: string; readonly role: UserRole }[];
  readonly maxVisible?: number;
  readonly isOnInkCard?: boolean;
}

const DEFAULT_MAX_VISIBLE = 4;

/** Overlapping Talmo avatar stack with overflow counter. */
export const AvatarStack = ({
  members,
  maxVisible = DEFAULT_MAX_VISIBLE,
  isOnInkCard = false,
}: AvatarStackProps): ReactNode => {
  const visible = members.slice(0, maxVisible);
  const overflow = Math.max(0, members.length - visible.length);
  const ringClass = isOnInkCard
    ? 'ring-2 ring-ink-card shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22)]'
    : 'ring-2 ring-surface';

  return (
    <div className="flex items-center -space-x-2">
      {visible.map((member) => (
        <Avatar key={member.id} name={member.fullName} role={member.role} size="sm" className={ringClass} />
      ))}
      {overflow > 0 ? (
        <span
          className={cn(
            'inline-flex h-[26px] w-[26px] items-center justify-center rounded-full text-micro font-bold',
            isOnInkCard ? 'bg-ink-card-track text-ink-card-fg' : 'bg-well text-fg',
            ringClass,
          )}
        >
          +{overflow}
        </span>
      ) : null}
    </div>
  );
};
