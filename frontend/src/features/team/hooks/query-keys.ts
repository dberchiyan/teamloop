import type { UserRole } from '@teamloop/contracts';

export const teamKeys = {
  all: ['teams'] as const,
  list: () => [...teamKeys.all, 'list'] as const,
};

export const memberKeys = {
  all: ['members'] as const,
  list: (params?: { readonly role?: UserRole; readonly search?: string }) =>
    [...memberKeys.all, 'list', params ?? {}] as const,
};
