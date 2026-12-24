import { PRODUCT_STATUSES, USER_ROLES } from '@teamloop/contracts';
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
import { buildSeedTasks } from './seed-tasks.js';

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
        logger.info({ slug: DEMO_TENANT_SLUG }, 'Demo workspace already seeded; skipping.');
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

      await txHost.db.insert(tasks).values(
        buildSeedTasks({
          tenantId: tenant.id,
          studioProductId: studioProduct.id,
          mobileProductId: mobileProduct.id,
          pmId,
          devId,
          dev2Id,
          qaId,
          now,
        }),
      );

      logger.info({ tenantId: tenant.id, slug: DEMO_TENANT_SLUG }, 'Seeded local demo workspace');
    });
  } finally {
    await pool.end();
  }
};

await runSeed();
