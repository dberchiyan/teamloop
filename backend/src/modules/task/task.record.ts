import {
  type TaskPriority,
  TaskPrioritySchema,
  type TaskStatus,
  TaskStatusSchema,
  type TaskType,
  TaskTypeSchema,
  type UserRole,
  UserRoleSchema,
} from '@teamloop/contracts';
import { and, eq, ilike, or, type SQL, sql } from 'drizzle-orm';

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
  readonly type: TaskType;
  readonly parentId: string | null;
  readonly parentKey: string | null;
  readonly parentTitle: string | null;
  readonly title: string;
  readonly description: string;
  readonly status: TaskStatus;
  readonly priority: TaskPriority;
  readonly position: number;
  readonly assignee: TaskAssigneeRecord | null;
  readonly dueOn: string | null;
  readonly createdBy: string | null;
  readonly commentCount: number;
  readonly checklistTotal: number;
  readonly checklistCompleted: number;
  readonly childTotal: number;
  readonly childDone: number;
  readonly version: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface TaskChildRecord {
  readonly id: string;
  readonly key: string;
  readonly title: string;
  readonly status: TaskStatus;
  readonly priority: TaskPriority;
  readonly assignee: TaskAssigneeRecord | null;
}

export interface TaskFilter {
  readonly type?: TaskType;
  readonly parentId?: string;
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
  type: tasks.type,
  parentId: tasks.parentId,
  parentNumber: sql<
    number | null
  >`(SELECT pt.number FROM tasks pt WHERE pt.tenant_id = ${tasks.tenantId} AND pt.id = ${tasks.parentId})`,
  parentTitle: sql<
    string | null
  >`(SELECT pt.title FROM tasks pt WHERE pt.tenant_id = ${tasks.tenantId} AND pt.id = ${tasks.parentId})`,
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
  commentCount: sql<number>`(SELECT COUNT(*)::int FROM task_comments tc WHERE tc.tenant_id = ${tasks.tenantId} AND tc.task_id = ${tasks.id})`,
  checklistTotal: sql<number>`(SELECT COUNT(*)::int FROM task_checklist_items tci WHERE tci.tenant_id = ${tasks.tenantId} AND tci.task_id = ${tasks.id})`,
  checklistCompleted: sql<number>`(SELECT COUNT(*)::int FROM task_checklist_items tci WHERE tci.tenant_id = ${tasks.tenantId} AND tci.task_id = ${tasks.id} AND tci.is_completed = TRUE)`,
  childTotal: sql<number>`(SELECT COUNT(*)::int FROM tasks ct WHERE ct.tenant_id = ${tasks.tenantId} AND ct.parent_id = ${tasks.id})`,
  childDone: sql<number>`(SELECT COUNT(*)::int FROM tasks ct WHERE ct.tenant_id = ${tasks.tenantId} AND ct.parent_id = ${tasks.id} AND ct.status = 'done')`,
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
  readonly type: string;
  readonly parentId: string | null;
  readonly parentNumber: number | null;
  readonly parentTitle: string | null;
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
  readonly commentCount: number;
  readonly checklistTotal: number;
  readonly checklistCompleted: number;
  readonly childTotal: number;
  readonly childDone: number;
  readonly version: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** DATA-7: Pure SQL filter builder for product board task queries. */
export const taskWhere = (tenantId: string, productId: string, filter: TaskFilter): SQL | undefined => {
  const conditions: SQL[] = [eq(tasks.tenantId, tenantId), eq(tasks.productId, productId)];
  if (filter.type) {
    conditions.push(eq(tasks.type, filter.type));
  }
  if (filter.parentId) {
    conditions.push(eq(tasks.parentId, filter.parentId));
  }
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
  type: TaskTypeSchema.parse(row.type),
  parentId: row.parentId,
  parentKey: row.parentNumber !== null ? `${row.productCode}-${row.parentNumber}` : null,
  parentTitle: row.parentTitle,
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
  commentCount: row.commentCount,
  checklistTotal: row.checklistTotal,
  checklistCompleted: row.checklistCompleted,
  childTotal: row.childTotal,
  childDone: row.childDone,
  version: row.version,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});
