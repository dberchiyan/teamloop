import { ArrowRight, FolderKanban, LayoutGrid, Search, Users } from 'lucide-react';
import { type KeyboardEvent, type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { useProductsQuery } from '@/features/products';
import { useTeamsQuery } from '@/features/team';
import { cn } from '@/shared/lib/cn';
import { PATHS, productBoardPath } from '@/shared/lib/paths';
import { Dialog } from '@/shared/ui/dialog';

export interface CommandPaletteProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

interface FinderItem {
  readonly id: string;
  readonly group: 'goTo' | 'products' | 'teams';
  readonly label: string;
  readonly meta?: string;
  readonly to: string;
}

/** Talmo Studio ⌘K Command Palette / Finder with keyboard navigation. */
export const CommandPalette = ({ open, onOpenChange }: CommandPaletteProps): ReactNode => {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const productsQuery = useProductsQuery();
  const teamsQuery = useTeamsQuery();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onOpenChange]);

  const baseItems: FinderItem[] = [
    { id: 'nav-overview', group: 'goTo', label: t('nav.overview'), to: PATHS.HOME },
    { id: 'nav-products', group: 'goTo', label: t('nav.products'), to: PATHS.PRODUCTS },
    { id: 'nav-board', group: 'goTo', label: t('nav.board'), to: PATHS.BOARD },
    { id: 'nav-team', group: 'goTo', label: t('nav.team'), to: PATHS.TEAM },
    ...(productsQuery.data?.items ?? []).map((p) => ({
      id: `product-${p.id}`,
      group: 'products' as const,
      label: p.name,
      meta: `${p.code} · ${p.teamName}`,
      to: productBoardPath(p.id),
    })),
    ...(teamsQuery.data?.items ?? []).map((team) => ({
      id: `team-${team.id}`,
      group: 'teams' as const,
      label: team.name,
      meta: `${team.members.length}`,
      to: PATHS.TEAM,
    })),
  ];

  const normalized = query.trim().toLowerCase();
  const filtered =
    normalized.length === 0
      ? baseItems
      : baseItems.filter(
          (item) =>
            item.label.toLowerCase().includes(normalized) || (item.meta?.toLowerCase().includes(normalized) ?? false),
        );

  const safeIndex = Math.min(activeIndex, Math.max(0, filtered.length - 1));

  const selectItem = (item: FinderItem): void => {
    onOpenChange(false);
    setQuery('');
    void navigate(item.to);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (filtered.length === 0 ? 0 : (prev + 1) % filtered.length));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (filtered.length === 0 ? 0 : (prev - 1 + filtered.length) % filtered.length));
    } else if (event.key === 'Enter' && filtered[safeIndex]) {
      event.preventDefault();
      selectItem(filtered[safeIndex]);
    }
  };

  const groups: readonly ('products' | 'goTo' | 'teams')[] = ['products', 'goTo', 'teams'];

  return (
    <Dialog open={open} onOpenChange={onOpenChange} variant="finder" title={t('actions.search')}>
      <div className="flex h-[60px] items-center gap-3 border-b border-line px-5">
        <Search className="h-[19px] w-[19px] shrink-0 text-muted" strokeWidth={1.7} aria-hidden="true" />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder={t('finder.placeholder')}
          aria-label={t('finder.placeholder')}
          className="w-full bg-transparent text-[1.0625rem] font-semibold text-fg outline-none placeholder:text-muted"
        />
        <span className="app-kbd">{t('finder.escHint')}</span>
      </div>

      <div className="max-h-[52dvh] overflow-y-auto p-3">
        {filtered.length === 0 ? (
          <p className="py-8 text-center text-[0.875rem] font-semibold text-muted">{t('finder.empty')}</p>
        ) : (
          groups.map((group) => {
            const items = filtered.filter((item) => item.group === group);
            if (items.length === 0) {
              return null;
            }
            return (
              <div key={group} className="mb-3 last:mb-0">
                <div className="text-label px-2.5 pb-1.5 text-muted">{t(`finder.${group}`)}</div>
                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const flatIndex = filtered.findIndex((entry) => entry.id === item.id);
                    const isActive = flatIndex === safeIndex;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onMouseEnter={() => {
                            setActiveIndex(flatIndex);
                          }}
                          onClick={() => {
                            selectItem(item);
                          }}
                          className={cn(
                            'flex w-full cursor-pointer items-center justify-between gap-3 rounded-[11px] px-3 py-2.5 text-left transition-colors',
                            isActive ? 'bg-brand text-brand-ink' : 'text-fg hover:bg-surface-2',
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            {group === 'products' ? (
                              <FolderKanban className="h-4 w-4 shrink-0" strokeWidth={1.7} aria-hidden="true" />
                            ) : group === 'teams' ? (
                              <Users className="h-4 w-4 shrink-0" strokeWidth={1.7} aria-hidden="true" />
                            ) : (
                              <LayoutGrid className="h-4 w-4 shrink-0" strokeWidth={1.7} aria-hidden="true" />
                            )}
                            <span className="truncate text-[0.875rem] font-semibold">{item.label}</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-2 text-[0.75rem] font-semibold opacity-75">
                            {item.meta ? <span>{item.meta}</span> : null}
                            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })
        )}
      </div>

      <div className="flex items-center justify-between border-t border-line bg-surface-2 px-5 py-2.5 text-[0.75rem] font-semibold text-muted">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="app-kbd">↑↓</span>
            {t('finder.moveHint')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="app-kbd">↵</span>
            {t('finder.openHint')}
          </span>
        </div>
        <span>Teamloop</span>
      </div>
    </Dialog>
  );
};
