import { useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { getLastApiActivityAt, subscribeApiActivity } from '@/shared/api/client';
import { PATHS } from '@/shared/lib/paths';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';

import { authKeys } from '../hooks/query-keys';
import { useCurrentUser, useLogoutMutation } from '../hooks/use-auth-queries';

const MS_PER_MINUTE = 60_000;
const WARNING_LEAD_MS = 120_000;
const MIN_WARNING_RATIO = 0.2;
const CHECK_INTERVAL_MS = 15_000;

/** NAV-3 & FE-01 #12: Warn signed-in users before idle session expiry and allow extending via /auth/me. */
export const IdleSessionWarning = (): ReactNode => {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: user } = useCurrentUser();
  const logoutMutation = useLogoutMutation();

  const [isOpen, setIsOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const idleTimeoutMinutes = user?.idleTimeoutMinutes;

  useEffect(() => {
    if (!idleTimeoutMinutes || idleTimeoutMinutes <= 0) {
      return;
    }

    const timeoutMs = idleTimeoutMinutes * MS_PER_MINUTE;
    const leadMs = Math.min(WARNING_LEAD_MS, Math.round(timeoutMs * MIN_WARNING_RATIO));
    const warnAfterMs = Math.max(CHECK_INTERVAL_MS, timeoutMs - leadMs);

    const evaluate = (lastActivityMs: number): void => {
      const elapsed = Date.now() - lastActivityMs;
      setIsOpen(elapsed >= warnAfterMs);
    };

    const unsubscribe = subscribeApiActivity((timestampMs) => {
      evaluate(timestampMs);
    });
    const timer = window.setInterval(() => {
      evaluate(getLastApiActivityAt());
    }, CHECK_INTERVAL_MS);

    return () => {
      unsubscribe();
      window.clearInterval(timer);
    };
  }, [idleTimeoutMinutes]);

  if (!user) {
    return null;
  }

  const handleStaySignedIn = async (): Promise<void> => {
    setIsRefreshing(true);
    try {
      await queryClient.refetchQueries({ queryKey: authKeys.me(), exact: true });
      setIsOpen(false);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSignOut = async (): Promise<void> => {
    setIsOpen(false);
    await logoutMutation.mutateAsync(undefined);
    void navigate(PATHS.LOGIN, { replace: true });
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          void handleStaySignedIn();
        }
      }}
      title={t('idle.title')}
      description={t('idle.description')}
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={isRefreshing || logoutMutation.isPending}
            onClick={() => {
              void handleSignOut();
            }}
          >
            {t('idle.signOut')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={isRefreshing || logoutMutation.isPending}
            onClick={() => {
              void handleStaySignedIn();
            }}
          >
            {isRefreshing ? t('idle.stayingSignedIn') : t('idle.staySignedIn')}
          </Button>
        </div>
      }
    >
      <p className="text-body-sm text-muted">{t('idle.description')}</p>
    </Dialog>
  );
};
