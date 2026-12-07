import { Compass } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { EmptyState } from '@/shared/components/empty-state';
import { useDocumentTitle } from '@/shared/hooks/use-document-title';
import { PATHS } from '@/shared/lib/paths';
import { Button } from '@/shared/ui/button';

/** Standard 404 page inside the Talmo Studio visual shell. */
export const NotFoundPage = (): ReactNode => {
  const { t } = useTranslation('common');
  useDocumentTitle(t('states.notFoundTitle'));

  return (
    <div className="mx-auto max-w-md py-16">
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
    </div>
  );
};
