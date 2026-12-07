import { Moon, Sun } from 'lucide-react';
import type { MouseEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { useThemeMode } from '../hooks/use-theme-mode';

/** STY-13: 44px circular Talmo theme button triggering circular ViewTransition reveal from click point. */
export const ThemeToggle = (): ReactNode => {
  const { t } = useTranslation('common');
  const { mode, toggle } = useThemeMode();

  const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
    const rect = event.currentTarget.getBoundingClientRect();
    toggle({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={t('actions.toggleTheme')}
      className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-raised text-fg app-hairline shadow-card transition-colors hover:bg-surface-2 active:scale-[0.96]"
    >
      {mode === 'dark' ? (
        <Sun className="h-[19px] w-[19px]" strokeWidth={1.7} aria-hidden="true" />
      ) : (
        <Moon className="h-[19px] w-[19px]" strokeWidth={1.7} aria-hidden="true" />
      )}
    </button>
  );
};
