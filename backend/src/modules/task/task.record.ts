import {
  type TaskPriority,
  TaskPrioritySchema,
  type TaskStatus,
  TaskStatusSchema,
  type UserRole,
  UserRoleSchema,
} from '@teamloop/contracts';
import { and, eq, ilike, or, type SQL } from 'drizzle-orm';

import { users } from '#db/schema/auth.schema.js';
import { products } from '#db/schema/product.schema.js';
import { tasks } from '#db/schema/task.schema.js';

export interface TaskAssigneeRecord {
  readonly id: string;
  readonly fullName: string;
  readonly role: UserRole;
}

export interface TaskRecord {
  readonly id: string;
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly number: number;
  readonly key: string;
  readonly title: string;
  readonly description: string;
  readonly status: TaskStatus;
  readonly priority: TaskPriority;
  readonly position: number;
  readonly assignee: TaskAssigneeRecord | null;
  readonly dueOn: string | null;
  readonly createdBy: string | null;
  readonly version: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface TaskFilter {
  readonly status?: TaskStatus;
  readonly priority?: TaskPriority;
  readonly assigneeId?: string;
  readonly search?: string;
}

export const taskColumns = {
  id: tasks.id,
  productId: tasks.productId,
  productCode: products.code,
  productName: products.name,
  number: tasks.number,
  title: tasks.title,
  description: tasks.description,
  status: tasks.status,
  priority: tasks.priority,
  position: tasks.position,
  assigneeId: users.id,
  assigneeFullName: users.fullName,
  assigneeRole: users.role,
  dueOn: tasks.dueOn,
  createdBy: tasks.createdBy,
  version: tasks.version,
  createdAt: tasks.createdAt,
  updatedAt: tasks.updatedAt,
};

export interface TaskSelectRow {
  readonly id: string;
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly number: number;
  readonly title: string;
  readonly description: string;
  readonly status: string;
  readonly priority: string;
  readonly position: number;
  readonly assigneeId: string | null;
  readonly assigneeFullName: string | null;
  readonly assigneeRole: string | null;
  readonly dueOn: string | null;
  readonly createdBy: string | null;
  readonly version: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** DATA-7: Pure SQL filter builder for product board task queries. */
export const taskWhere = (tenantId: string, productId: string, filter: TaskFilter): SQL | undefined => {
  const conditions: SQL[] = [eq(tasks.tenantId, tenantId), eq(tasks.productId, productId)];
  if (filter.status) {
    conditions.push(eq(tasks.status, filter.status));
  }
  if (filter.priority) {
    conditions.push(eq(tasks.priority, filter.priority));
  }
  if (filter.assigneeId) {
    conditions.push(eq(tasks.assigneeId, filter.assigneeId));
  }
  if (filter.search) {
    const pattern = `%${filter.search}%`;
    const searchCond = or(ilike(tasks.title, pattern), ilike(tasks.description, pattern));
    if (searchCond) {
      conditions.push(searchCond);
    }
  }
  return and(...conditions);
};

/** CORE-23: Pure mapper converting joined Drizzle task projection rows into TaskRecord. */
export const toTaskRecord = (row: TaskSelectRow): TaskRecord => ({
  id: row.id,
  productId: row.productId,
  productCode: row.productCode,
  productName: row.productName,
  number: row.number,
  key: `${row.productCode}-${row.number}`,
  title: row.title,
  description: row.description,
  status: TaskStatusSchema.parse(row.status),
  priority: TaskPrioritySchema.parse(row.priority),
  position: row.position,
  assignee:
    row.assigneeId && row.assigneeFullName && row.assigneeRole
      ? {
          id: row.assigneeId,
          fullName: row.assigneeFullName,
          role: UserRoleSchema.parse(row.assigneeRole),
        }
      : null,
  dueOn: row.dueOn,
  createdBy: row.createdBy,
  version: row.version,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});
