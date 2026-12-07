import type {
  AddTeamMemberRequest,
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

import { apiClient, unwrap } from '@/shared/api/client';

/** QRY-11: Team and workspace member API endpoints. */
export const teamApi = {
  async listTeams(signal?: AbortSignal): Promise<TeamListResponse> {
    const res = await apiClient.GET('/api/v1/teams', { ...(signal ? { signal } : {}) });
    return unwrap(res);
  },

  async createTeam(body: CreateTeamRequest): Promise<TeamResponse> {
    const res = await apiClient.POST('/api/v1/teams', { body });
    return unwrap(res);
  },

  async updateTeam(teamId: string, body: UpdateTeamRequest): Promise<TeamResponse> {
    const res = await apiClient.PATCH('/api/v1/teams/{teamId}', {
      params: { path: { teamId } },
      body: {
        version: body.version,
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
      },
    });
    return unwrap(res);
  },

  async deleteTeam(teamId: string): Promise<void> {
    const res = await apiClient.DELETE('/api/v1/teams/{teamId}', {
      params: { path: { teamId } },
    });
    unwrap(res);
  },

  async addTeamMember(teamId: string, body: AddTeamMemberRequest): Promise<TeamResponse> {
    const res = await apiClient.POST('/api/v1/teams/{teamId}/members', {
      params: { path: { teamId } },
      body,
    });
    return unwrap(res);
  },

  async removeTeamMember(teamId: string, memberId: string): Promise<void> {
    const res = await apiClient.DELETE('/api/v1/teams/{teamId}/members/{memberId}', {
      params: { path: { teamId, memberId } },
    });
    unwrap(res);
  },

  async listMembers(
    params?: { readonly role?: UserRole; readonly search?: string },
    signal?: AbortSignal,
  ): Promise<MemberListResponse> {
    const res = await apiClient.GET('/api/v1/members', {
      params: {
        query: {
          page: 1,
          size: 100,
          ...(params?.role ? { role: params.role } : {}),
          ...(params?.search ? { search: params.search } : {}),
        },
      },
      ...(signal ? { signal } : {}),
    });
    return unwrap(res);
  },

  async createMember(body: CreateMemberRequest): Promise<MemberResponse> {
    const res = await apiClient.POST('/api/v1/members', { body });
    return unwrap(res);
  },

  async updateMember(memberId: string, body: UpdateMemberRequest): Promise<MemberResponse> {
    const res = await apiClient.PATCH('/api/v1/members/{memberId}', {
      params: { path: { memberId } },
      body: {
        version: body.version,
        ...(body.fullName !== undefined ? { fullName: body.fullName } : {}),
        ...(body.role !== undefined ? { role: body.role } : {}),
        ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
      },
    });
    return unwrap(res);
  },

  async deleteMember(memberId: string): Promise<void> {
    const res = await apiClient.DELETE('/api/v1/members/{memberId}', {
      params: { path: { memberId } },
    });
    unwrap(res);
  },
} as const;
