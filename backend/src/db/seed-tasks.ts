import { TASK_PRIORITIES, TASK_STATUSES } from '@teamloop/contracts';

export interface SeedTaskInput {
  readonly tenantId: string;
  readonly studioProductId: string;
  readonly mobileProductId: string;
  readonly pmId: string;
  readonly devId: string;
  readonly dev2Id: string;
  readonly qaId: string;
  readonly now: Date;
}

/** MIG-7: Build fictional dev seed tasks for the local Teamloop Studio demo workspace. */
export const buildSeedTasks = ({
  tenantId,
  studioProductId,
  mobileProductId,
  pmId,
  devId,
  dev2Id,
  qaId,
  now,
}: SeedTaskInput): {
  readonly tenantId: string;
  readonly productId: string;
  readonly number: number;
  readonly title: string;
  readonly description: string;
  readonly status: (typeof TASK_STATUSES)[keyof typeof TASK_STATUSES];
  readonly priority: (typeof TASK_PRIORITIES)[keyof typeof TASK_PRIORITIES];
  readonly position: number;
  readonly assigneeId: string | null;
  readonly dueOn: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly createdBy: string;
  readonly updatedBy: string;
}[] => [
  {
    tenantId,
    productId: studioProductId,
    number: 1,
    title: 'Define OKLCH warm-stone palette and dark theme reveal',
    description: 'Match light and dark tokens with inset hairline borders and circular ViewTransition.',
    status: TASK_STATUSES.DONE,
    priority: TASK_PRIORITIES.HIGH,
    position: 0,
    assigneeId: devId,
    dueOn: '2026-12-10',
    createdAt: now,
    updatedAt: now,
    createdBy: pmId,
    updatedBy: devId,
  },
  {
    tenantId,
    productId: studioProductId,
    number: 2,
    title: 'Verify role-based policies and RLS tenant isolation',
    description: 'Run automated API checks for foreign tenant 404 and non-team 403.',
    status: TASK_STATUSES.IN_REVIEW,
    priority: TASK_PRIORITIES.URGENT,
    position: 0,
    assigneeId: qaId,
    dueOn: '2026-12-12',
    createdAt: now,
    updatedAt: now,
    createdBy: qaId,
    updatedBy: qaId,
  },
  {
    tenantId,
    productId: studioProductId,
    number: 3,
    title: 'Implement Kanban drag-and-drop with FLIP reflow',
    description: 'Smooth tilt on pickup, drop zone highlight, optimistic reorder with rollback.',
    status: TASK_STATUSES.IN_PROGRESS,
    priority: TASK_PRIORITIES.HIGH,
    position: 0,
    assigneeId: devId,
    dueOn: '2026-12-14',
    createdAt: now,
    updatedAt: now,
    createdBy: devId,
    updatedBy: devId,
  },
  {
    tenantId,
    productId: studioProductId,
    number: 4,
    title: 'Add keyboard navigation and focus restoration in task drawer',
    description: 'Ensure Escape closes detached drawer and restores trigger focus cleanly.',
    status: TASK_STATUSES.IN_PROGRESS,
    priority: TASK_PRIORITIES.MEDIUM,
    position: 1,
    assigneeId: qaId,
    dueOn: '2026-12-15',
    createdAt: now,
    updatedAt: now,
    createdBy: pmId,
    updatedBy: pmId,
  },
  {
    tenantId,
    productId: studioProductId,
    number: 5,
    title: 'Build command palette across products and board tasks',
    description: 'Support arrow key movement, Enter jump, and quick navigation shortcuts.',
    status: TASK_STATUSES.TODO,
    priority: TASK_PRIORITIES.MEDIUM,
    position: 0,
    assigneeId: devId,
    dueOn: '2026-12-18',
    createdAt: now,
    updatedAt: now,
    createdBy: pmId,
    updatedBy: pmId,
  },
  {
    tenantId,
    productId: studioProductId,
    number: 6,
    title: 'Audit WCAG 2.2 AA contrast across badges and ink cards',
    description: 'Validate 4.5:1 text contrast in both light stone and deep dark modes.',
    status: TASK_STATUSES.TODO,
    priority: TASK_PRIORITIES.LOW,
    position: 1,
    assigneeId: qaId,
    dueOn: '2026-12-20',
    createdAt: now,
    updatedAt: now,
    createdBy: qaId,
    updatedBy: qaId,
  },
  {
    tenantId,
    productId: studioProductId,
    number: 7,
    title: 'Explore sprint velocity sparkline breakdown per team',
    description: 'Collect weekly completion snapshots for overview telemetry.',
    status: TASK_STATUSES.BACKLOG,
    priority: TASK_PRIORITIES.LOW,
    position: 0,
    assigneeId: null,
    dueOn: null,
    createdAt: now,
    updatedAt: now,
    createdBy: pmId,
    updatedBy: pmId,
  },
  {
    tenantId,
    productId: mobileProductId,
    number: 1,
    title: 'Design bottom sheet swipe-to-dismiss interaction',
    description: 'Snap back with spring physics below threshold; dismiss cleanly above.',
    status: TASK_STATUSES.IN_PROGRESS,
    priority: TASK_PRIORITIES.HIGH,
    position: 0,
    assigneeId: dev2Id,
    dueOn: '2026-12-16',
    createdAt: now,
    updatedAt: now,
    createdBy: pmId,
    updatedBy: dev2Id,
  },
  {
    tenantId,
    productId: mobileProductId,
    number: 2,
    title: 'Test offline retry banner on flaky mobile networks',
    description: 'Verify graceful recovery without stale state duplication.',
    status: TASK_STATUSES.TODO,
    priority: TASK_PRIORITIES.MEDIUM,
    position: 0,
    assigneeId: qaId,
    dueOn: '2026-12-19',
    createdAt: now,
    updatedAt: now,
    createdBy: qaId,
    updatedBy: qaId,
  },
  {
    tenantId,
    productId: mobileProductId,
    number: 3,
    title: 'Draft push notification digest cadence',
    description: 'Morning summary for assigned tasks due within 48 hours.',
    status: TASK_STATUSES.BACKLOG,
    priority: TASK_PRIORITIES.LOW,
    position: 0,
    assigneeId: null,
    dueOn: null,
    createdAt: now,
    updatedAt: now,
    createdBy: pmId,
    updatedBy: pmId,
  },
];
