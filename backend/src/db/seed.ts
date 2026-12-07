import { PRODUCT_STATUSES, TASK_PRIORITIES, TASK_STATUSES, USER_ROLES } from '@teamloop/contracts';
import { eq } from 'drizzle-orm';

import { loadConfig } from '../common/config/env.js';
import { createDrizzleDb, createPgPool } from '../common/db/pool.js';
import { TxHost } from '../common/db/tx-host.js';
import { createLogger } from '../common/observability/logger.js';
import { PasswordHasher } from '../common/security/password-hasher.js';
import { tenants, users } from './schema/auth.schema.js';
import { products } from './schema/product.schema.js';
import { tasks } from './schema/task.schema.js';
import { teamMembers, teams } from './schema/team.schema.js';

const DEMO_PASSWORD = 'Password123!';
const DEMO_TENANT_SLUG = 'teamloop-studio';

const runSeed = async (): Promise<void> => {
  const config = loadConfig();
  if (config.APP_ENV !== 'dev') {
    throw new Error('MIG-7: Seed can only run when APP_ENV=dev.');
  }

  const logger = createLogger(config);
  const pool = createPgPool(config);
  const db = createDrizzleDb(pool, config, logger);
  const txHost = new TxHost(db);
  const hasher = new PasswordHasher();

  try {
    const passwordHash = await hasher.hash(DEMO_PASSWORD);
    const now = new Date();

    await txHost.runSystem(async () => {
      const [existingTenant] = await txHost.db
        .select({ id: tenants.id })
        .from(tenants)
        .where(eq(tenants.slug, DEMO_TENANT_SLUG))
        .limit(1);

      if (existingTenant) {
        console.log('Demo workspace already seeded; skipping.');
        return;
      }

      const [tenant] = await txHost.db
        .insert(tenants)
        .values({ name: 'Teamloop Studio', slug: DEMO_TENANT_SLUG, createdAt: now, updatedAt: now })
        .returning({ id: tenants.id });

      if (!tenant) {
        throw new Error('Failed to seed tenant.');
      }

      const seededUsers = await txHost.db
        .insert(users)
        .values([
          {
            tenantId: tenant.id,
            email: 'pm@teamloop.dev',
            fullName: 'Marta Koval',
            passwordHash,
            role: USER_ROLES.PROJECT_MANAGER,
            isActive: true,
            createdAt: now,
            updatedAt: now,
          },
          {
            tenantId: tenant.id,
            email: 'dev@teamloop.dev',
            fullName: 'Taras Melnyk',
            passwordHash,
            role: USER_ROLES.DEVELOPER,
            isActive: true,
            createdAt: now,
            updatedAt: now,
          },
          {
            tenantId: tenant.id,
            email: 'qa@teamloop.dev',
            fullName: 'Olena Savchenko',
            passwordHash,
            role: USER_ROLES.QA,
            isActive: true,
            createdAt: now,
            updatedAt: now,
          },
          {
            tenantId: tenant.id,
            email: 'dev2@teamloop.dev',
            fullName: 'Dmytro Bondar',
            passwordHash,
            role: USER_ROLES.DEVELOPER,
            isActive: true,
            createdAt: now,
            updatedAt: now,
          },
        ])
        .returning({ id: users.id, email: users.email });

      const userByEmail = new Map(seededUsers.map((u) => [u.email, u.id]));
      const pmId = userByEmail.get('pm@teamloop.dev') ?? '';
      const devId = userByEmail.get('dev@teamloop.dev') ?? '';
      const qaId = userByEmail.get('qa@teamloop.dev') ?? '';
      const dev2Id = userByEmail.get('dev2@teamloop.dev') ?? '';

      const [coreTeam, growthTeam] = await txHost.db
        .insert(teams)
        .values([
          {
            tenantId: tenant.id,
            name: 'Core Platform',
            description: 'API architecture, design system, and realtime workflow engine.',
            createdAt: now,
            updatedAt: now,
            createdBy: pmId,
            updatedBy: pmId,
          },
          {
            tenantId: tenant.id,
            name: 'Mobile & Growth',
            description: 'Customer onboarding, notifications, and mobile workspace.',
            createdAt: now,
            updatedAt: now,
            createdBy: pmId,
            updatedBy: pmId,
          },
        ])
        .returning({ id: teams.id });

      if (!coreTeam || !growthTeam) {
        throw new Error('Failed to seed teams.');
      }

      await txHost.db.insert(teamMembers).values([
        { tenantId: tenant.id, teamId: coreTeam.id, userId: pmId, createdAt: now, createdBy: pmId },
        { tenantId: tenant.id, teamId: coreTeam.id, userId: devId, createdAt: now, createdBy: pmId },
        { tenantId: tenant.id, teamId: coreTeam.id, userId: qaId, createdAt: now, createdBy: pmId },
        { tenantId: tenant.id, teamId: growthTeam.id, userId: pmId, createdAt: now, createdBy: pmId },
        { tenantId: tenant.id, teamId: growthTeam.id, userId: dev2Id, createdAt: now, createdBy: pmId },
        { tenantId: tenant.id, teamId: growthTeam.id, userId: qaId, createdAt: now, createdBy: pmId },
      ]);

      const [studioProduct, mobileProduct] = await txHost.db
        .insert(products)
        .values([
          {
            tenantId: tenant.id,
            teamId: coreTeam.id,
            code: 'TLP',
            name: 'Teamloop Web Studio',
            description: 'Architectural team workspace, Kanban delivery board, and command palette.',
            status: PRODUCT_STATUSES.ACTIVE,
            taskSeq: 7,
            createdAt: now,
            updatedAt: now,
            createdBy: pmId,
            updatedBy: pmId,
          },
          {
            tenantId: tenant.id,
            teamId: growthTeam.id,
            code: 'MOB',
            name: 'Teamloop Companion',
            description: 'Mobile check-ins, instant task capture, and sprint digests.',
            status: PRODUCT_STATUSES.ACTIVE,
            taskSeq: 3,
            createdAt: now,
            updatedAt: now,
            createdBy: pmId,
            updatedBy: pmId,
          },
        ])
        .returning({ id: products.id });

      if (!studioProduct || !mobileProduct) {
        throw new Error('Failed to seed products.');
      }

      await txHost.db.insert(tasks).values([
        {
          tenantId: tenant.id,
          productId: studioProduct.id,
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
          tenantId: tenant.id,
          productId: studioProduct.id,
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
          tenantId: tenant.id,
          productId: studioProduct.id,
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
          tenantId: tenant.id,
          productId: studioProduct.id,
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
          tenantId: tenant.id,
          productId: studioProduct.id,
          number: 5,
          title: 'Build ⌘K command palette across products and board tasks',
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
          tenantId: tenant.id,
          productId: studioProduct.id,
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
          tenantId: tenant.id,
          productId: studioProduct.id,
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
          tenantId: tenant.id,
          productId: mobileProduct.id,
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
          tenantId: tenant.id,
          productId: mobileProduct.id,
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
          tenantId: tenant.id,
          productId: mobileProduct.id,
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
      ]);

      console.log('Seeded demo workspace: pm@teamloop.dev / dev@teamloop.dev / qa@teamloop.dev');
    });
  } finally {
    await pool.end();
  }
};

await runSeed();
