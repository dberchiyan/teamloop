import { AlertTriangle, RotateCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '../ui/button';

export interface ErrorStateProps {
  readonly title?: string;
  readonly description?: string;
  readonly onRetry?: () => void;
}

/** ARCH-35: Accessible error state with retry affordance. */
export const ErrorState = ({ title, description, onRetry }: ErrorStateProps): ReactNode => {
  const { t } = useTranslation('common');

  return (
    <div role="alert" className="flex flex-col items-center justify-center rounded-lg px-5 py-10 text-center app-card">
      <div className="mb-3.5 inline-flex h-[52px] w-[52px] items-center justify-center rounded-full bg-bad-soft text-bad">
        <AlertTriangle className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />
      </div>
      <h2 className="text-h4 text-fg">{title ?? t('states.errorTitle')}</h2>
      <p className="text-body-sm mt-1.5 max-w-[38ch] text-muted">{description ?? t('states.errorDescription')}</p>
      {onRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry} className="mt-5">
          <RotateCw className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
          {t('actions.retry')}
        </Button>
      ) : null}
    </div>
  );
};
