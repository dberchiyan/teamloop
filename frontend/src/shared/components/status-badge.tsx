import type { TaskPriority, TaskStatus, UserRole } from '@teamloop/contracts';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Pill } from '../ui/pill';

export interface StatusDotProps {
  readonly status: TaskStatus;
}

/** Talmo geometric monochrome status dot across all 5 workflow columns. */
export const StatusDot = ({ status }: StatusDotProps): ReactNode => {
  if (status === 'backlog') {
    return (
      <svg viewBox="0 0 14 14" className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true">
        <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.4 2.2" />
      </svg>
    );
  }
  if (status === 'todo') {
    return (
      <svg viewBox="0 0 14 14" className="h-3.5 w-3.5 shrink-0 text-fg" aria-hidden="true">
        <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.7" />
      </svg>
    );
  }
  if (status === 'in_progress') {
    return (
      <svg viewBox="0 0 14 14" className="h-3.5 w-3.5 shrink-0 text-fg" aria-hidden="true">
        <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <path d="M7 2a5 5 0 0 1 0 10V2Z" fill="currentColor" />
      </svg>
    );
  }
  if (status === 'in_review') {
    return (
      <svg viewBox="0 0 14 14" className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true">
        <circle cx="7" cy="7" r="5.5" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 14 14" className="h-3.5 w-3.5 shrink-0 text-fg" aria-hidden="true">
      <circle cx="7" cy="7" r="5.5" fill="currentColor" />
      <path
        d="M4.6 7.1 6.3 8.8 9.5 5.4"
        fill="none"
        stroke="var(--accent-ink)"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

const priorityToneMap = {
  low: 'neutral',
  medium: 'info',
  high: 'warn',
  urgent: 'bad',
} as const;

export interface PriorityPillProps {
  readonly priority: TaskPriority;
}

/** STY-15: Priority pill combining text and semantic tone (never colour alone, A11Y-6). */
export const PriorityPill = ({ priority }: PriorityPillProps): ReactNode => {
  const { t } = useTranslation('common');
  return (
    <Pill tone={priorityToneMap[priority]} hasDot={priority === 'urgent' || priority === 'high'}>
      {t(`priorities.${priority}`)}
    </Pill>
  );
};

const roleToneMap = {
  project_manager: 'ink',
  developer: 'neutral',
  qa: 'info',
} as const;

export interface RolePillProps {
  readonly role: UserRole;
  readonly isCompact?: boolean;
}

/** STY-15: Role badge for project_manager, developer, and qa. */
export const RolePill = ({ role, isCompact = false }: RolePillProps): ReactNode => {
  const { t } = useTranslation('common');
  return (
    <Pill tone={roleToneMap[role]} hasDot={!isCompact}>
      {isCompact ? t(`rolesShort.${role}`) : t(`roles.${role}`)}
    </Pill>
  );
};
