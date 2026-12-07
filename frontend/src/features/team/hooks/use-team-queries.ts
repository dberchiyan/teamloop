import {
  useMutation,
  type UseMutationResult,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import type {
  CreateMemberRequest,
  CreateTeamRequest,
  MemberListResponse,
  MemberResponse,
  TeamListResponse,
  TeamResponse,
  UpdateMemberRequest,
  UpdateTeamRequest,
  UserRole,
} from '@teamloop/contracts';

import type { ApiError } from '@/shared/api/api-error';

import { teamApi } from '../api/team-api';
import { memberKeys, teamKeys } from './query-keys';

export const useTeamsQuery = (): UseQueryResult<TeamListResponse, ApiError> =>
  useQuery<TeamListResponse, ApiError>({
    queryKey: teamKeys.list(),
    queryFn: ({ signal }) => teamApi.listTeams(signal),
  });

export const useMembersQuery = (params?: {
  readonly role?: UserRole;
  readonly search?: string;
}): UseQueryResult<MemberListResponse, ApiError> =>
  useQuery<MemberListResponse, ApiError>({
    queryKey: memberKeys.list(params),
    queryFn: ({ signal }) => teamApi.listMembers(params, signal),
  });

export const useCreateTeamMutation = (): UseMutationResult<TeamResponse, ApiError, CreateTeamRequest> => {
  const queryClient = useQueryClient();
  return useMutation<TeamResponse, ApiError, CreateTeamRequest>({
    mutationFn: (body) => teamApi.createTeam(body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.all });
      void queryClient.invalidateQueries({ queryKey: memberKeys.all });
    },
  });
};

export const useUpdateTeamMutation = (): UseMutationResult<
  TeamResponse,
  ApiError,
  { readonly teamId: string; readonly body: UpdateTeamRequest }
> => {
  const queryClient = useQueryClient();
  return useMutation<TeamResponse, ApiError, { readonly teamId: string; readonly body: UpdateTeamRequest }>({
    mutationFn: ({ teamId, body }) => teamApi.updateTeam(teamId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.all });
    },
  });
};

export const useDeleteTeamMutation = (): UseMutationResult<null, ApiError, string> => {
  const queryClient = useQueryClient();
  return useMutation<null, ApiError, string>({
    mutationFn: async (teamId) => {
      await teamApi.deleteTeam(teamId);
      return null;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.all });
      void queryClient.invalidateQueries({ queryKey: memberKeys.all });
    },
  });
};

export const useAddTeamMemberMutation = (): UseMutationResult<
  TeamResponse,
  ApiError,
  { readonly teamId: string; readonly memberId: string }
> => {
  const queryClient = useQueryClient();
  return useMutation<TeamResponse, ApiError, { readonly teamId: string; readonly memberId: string }>({
    mutationFn: ({ teamId, memberId }) => teamApi.addTeamMember(teamId, { memberId }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.all });
      void queryClient.invalidateQueries({ queryKey: memberKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
};

export const useRemoveTeamMemberMutation = (): UseMutationResult<
  null,
  ApiError,
  { readonly teamId: string; readonly memberId: string }
> => {
  const queryClient = useQueryClient();
  return useMutation<null, ApiError, { readonly teamId: string; readonly memberId: string }>({
    mutationFn: async ({ teamId, memberId }) => {
      await teamApi.removeTeamMember(teamId, memberId);
      return null;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.all });
      void queryClient.invalidateQueries({ queryKey: memberKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
};

export const useCreateMemberMutation = (): UseMutationResult<MemberResponse, ApiError, CreateMemberRequest> => {
  const queryClient = useQueryClient();
  return useMutation<MemberResponse, ApiError, CreateMemberRequest>({
    mutationFn: (body) => teamApi.createMember(body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: memberKeys.all });
    },
  });
};

export const useUpdateMemberMutation = (): UseMutationResult<
  MemberResponse,
  ApiError,
  { readonly memberId: string; readonly body: UpdateMemberRequest }
> => {
  const queryClient = useQueryClient();
  return useMutation<MemberResponse, ApiError, { readonly memberId: string; readonly body: UpdateMemberRequest }>({
    mutationFn: ({ memberId, body }) => teamApi.updateMember(memberId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: memberKeys.all });
      void queryClient.invalidateQueries({ queryKey: teamKeys.all });
    },
  });
};

export const useDeleteMemberMutation = (): UseMutationResult<null, ApiError, string> => {
  const queryClient = useQueryClient();
  return useMutation<null, ApiError, string>({
    mutationFn: async (memberId) => {
      await teamApi.deleteMember(memberId);
      return null;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: memberKeys.all });
      void queryClient.invalidateQueries({ queryKey: teamKeys.all });
    },
  });
};
