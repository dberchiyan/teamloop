import { USER_ROLE_VALUES, type UserRole } from '@teamloop/contracts';
import { useSearchParams } from 'react-router';
import { z } from 'zod';

export type TeamTab = 'teams' | 'people';

const MAX_SEARCH_LENGTH = 100;

const TeamUrlSchema = z.object({
  tab: z.enum(['teams', 'people']).catch('teams'),
  role: z.enum(['all', ...USER_ROLE_VALUES]).catch('all'),
  q: z.string().max(MAX_SEARCH_LENGTH).catch(''),
});

export interface UseTeamParamsResult {
  readonly activeTab: TeamTab;
  readonly roleFilter: UserRole | 'all';
  readonly search: string;
  readonly setTab: (tab: TeamTab) => void;
  readonly setRoleFilter: (role: UserRole | 'all') => void;
  readonly setSearch: (q: string) => void;
}

/** Zod-backed URL state hook for Team tabs, member search, and role filter. */
export const useTeamParams = (): UseTeamParamsResult => {
  const [searchParams, setSearchParams] = useSearchParams();
  const parsed = TeamUrlSchema.parse({
    tab: searchParams.get('tab') ?? undefined,
    role: searchParams.get('role') ?? undefined,
    q: searchParams.get('q') ?? undefined,
  });

  const update = (tab: TeamTab, role: UserRole | 'all', q: string): void => {
    const next = new URLSearchParams();
    if (tab !== 'teams') {
      next.set('tab', tab);
    }
    if (role !== 'all') {
      next.set('role', role);
    }
    if (q.length > 0) {
      next.set('q', q);
    }
    setSearchParams(next, { replace: true });
  };

  return {
    activeTab: parsed.tab,
    roleFilter: parsed.role,
    search: parsed.q,
    setTab: (tab) => {
      update(tab, parsed.role, parsed.q);
    },
    setRoleFilter: (role) => {
      update(parsed.tab, role, parsed.q);
    },
    setSearch: (q) => {
      update(parsed.tab, parsed.role, q);
    },
  };
};
