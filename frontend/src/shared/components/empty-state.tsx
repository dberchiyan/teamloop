import type { ReactNode } from 'react';

export interface EmptyStateProps {
  readonly icon: ReactNode;
  readonly title: string;
  readonly description: string;
  readonly action?: ReactNode;
}

/** ARCH-35: Talmo Studio empty state with 52px circular raised icon well. */
export const EmptyState = ({ icon, title, description, action }: EmptyStateProps): ReactNode => (
  <div className="flex flex-col items-center justify-center rounded-lg px-5 py-10 text-center app-card">
    <div className="mb-3.5 inline-flex h-[52px] w-[52px] items-center justify-center rounded-full bg-raised text-fg app-hairline shadow-task">
      {icon}
    </div>
    <h2 className="text-h4 text-fg">{title}</h2>
    <p className="text-body-sm mt-1.5 max-w-[36ch] text-muted">{description}</p>
    {action ? <div className="mt-5">{action}</div> : null}
  </div>
);
