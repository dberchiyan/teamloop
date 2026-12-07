import {
  useMutation,
  type UseMutationResult,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import type { AuthUser, LoginRequest, RegisterRequest } from '@teamloop/contracts';

import type { ApiError } from '@/shared/api/api-error';

import { type AccessPart, roleHasAccess } from '../access';
import { authApi } from '../api/auth-api';
import { authKeys } from './query-keys';

const AUTH_STALE_MS = 60_000;

/** NAV-3: Current signed-in user query (null = signed out). */
export const useCurrentUser = (): UseQueryResult<AuthUser | null, ApiError> =>
  useQuery<AuthUser | null, ApiError>({
    queryKey: authKeys.me(),
    queryFn: ({ signal }) => authApi.me(signal),
    staleTime: AUTH_STALE_MS,
    retry: false,
  });

/** ARCH-37: Evaluate cosmetic UI permissions against the centralised ACCESS registry. */
export const useAccess = (): { readonly canAccess: (part: AccessPart) => boolean } => {
  const { data: user } = useCurrentUser();
  return {
    canAccess: (part: AccessPart) => roleHasAccess(user?.role, part),
  };
};

export const useLoginMutation = (): UseMutationResult<AuthUser, ApiError, LoginRequest> => {
  const queryClient = useQueryClient();
  return useMutation<AuthUser, ApiError, LoginRequest>({
    mutationFn: (body) => authApi.login(body),
    onSuccess: (user) => {
      queryClient.clear();
      queryClient.setQueryData(authKeys.me(), user);
    },
  });
};

export const useRegisterMutation = (): UseMutationResult<AuthUser, ApiError, RegisterRequest> => {
  const queryClient = useQueryClient();
  return useMutation<AuthUser, ApiError, RegisterRequest>({
    mutationFn: (body) => authApi.register(body),
    onSuccess: (user) => {
      queryClient.clear();
      queryClient.setQueryData(authKeys.me(), user);
    },
  });
};

export const useLogoutMutation = (): UseMutationResult<null, ApiError, undefined> => {
  const queryClient = useQueryClient();
  return useMutation<null, ApiError, undefined>({
    mutationFn: async () => {
      await authApi.logout();
      return null;
    },
    onSettled: () => {
      queryClient.clear();
      queryClient.setQueryData(authKeys.me(), null);
    },
  });
};
