import { Compass } from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { EmptyState } from '@/shared/components/empty-state';
import { useDocumentTitle } from '@/shared/hooks/use-document-title';
import { MOTION } from '@/shared/lib/motion';
import { PATHS } from '@/shared/lib/paths';
import { Button } from '@/shared/ui/button';

/** Standard 404 page inside the Talmo Studio visual shell. */
export const NotFoundPage = (): ReactNode => {
  const { t } = useTranslation('common');
  const prefersReduced = useReducedMotion();
  useDocumentTitle(t('states.notFoundTitle'));

  return (
    <m.div
      initial={prefersReduced ? false : { opacity: 0, y: 20, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: MOTION.DURATION_CARD, ease: MOTION.EASE_OUT_EXPO }}
      className="mx-auto max-w-md py-16"
    >
      <EmptyState
        icon={<Compass className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />}
        title={t('states.notFoundTitle')}
        description={t('states.notFoundDescription')}
        action={
          <Button variant="primary" size="sm" asChild>
            <Link to={PATHS.HOME}>{t('actions.backToOverview')}</Link>
          </Button>
        }
      />
    </m.div>
  );
};
