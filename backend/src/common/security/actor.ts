import type { UserRole } from '@teamloop/contracts';

/** CORE-25: Minimal domain identity passed from routes to services (never Principal). */
export interface Actor {
  readonly userId: string;
  readonly tenantId: string;
  readonly role: UserRole;
}
