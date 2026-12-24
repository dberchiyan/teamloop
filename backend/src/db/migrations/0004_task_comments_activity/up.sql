CREATE TABLE task_comments (
  id UUID CONSTRAINT pk_task_comments PRIMARY KEY DEFAULT uuidv7(),
  tenant_id UUID NOT NULL CONSTRAINT fk_task_comments_tenant_id REFERENCES tenants(id) ON DELETE RESTRICT,
  task_id UUID NOT NULL,
  author_id UUID,
  body VARCHAR(2000) NOT NULL,
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_task_comments_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT fk_task_comments_tenant_task FOREIGN KEY (tenant_id, task_id) REFERENCES tasks (tenant_id, id) ON DELETE CASCADE,
  CONSTRAINT fk_task_comments_tenant_author FOREIGN KEY (tenant_id, author_id) REFERENCES users (tenant_id, id) ON DELETE SET NULL (author_id)
);

CREATE INDEX idx_task_comments_task ON task_comments (tenant_id, task_id, created_at);
CREATE INDEX idx_task_comments_author ON task_comments (tenant_id, author_id);

ALTER TABLE task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_comments FORCE ROW LEVEL SECURITY;

CREATE POLICY pol_task_comments_tenant_isolation ON task_comments
  USING (
    current_setting('app.system_bypass', true) = 'on'
    OR tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.system_bypass', true) = 'on'
    OR tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
  );

CREATE TABLE task_activities (
  id UUID CONSTRAINT pk_task_activities PRIMARY KEY DEFAULT uuidv7(),
  tenant_id UUID NOT NULL CONSTRAINT fk_task_activities_tenant_id REFERENCES tenants(id) ON DELETE RESTRICT,
  task_id UUID NOT NULL,
  actor_id UUID,
  action VARCHAR(40) NOT NULL CONSTRAINT ck_task_activities_action CHECK (
    action IN (
      'created',
      'status_changed',
      'priority_changed',
      'assignee_changed',
      'due_date_changed',
      'title_changed',
      'description_changed'
    )
  ),
  from_value VARCHAR(240),
  to_value VARCHAR(240),
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_task_activities_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT fk_task_activities_tenant_task FOREIGN KEY (tenant_id, task_id) REFERENCES tasks (tenant_id, id) ON DELETE CASCADE,
  CONSTRAINT fk_task_activities_tenant_actor FOREIGN KEY (tenant_id, actor_id) REFERENCES users (tenant_id, id) ON DELETE SET NULL (actor_id)
);

CREATE INDEX idx_task_activities_task ON task_activities (tenant_id, task_id, created_at);
CREATE INDEX idx_task_activities_actor ON task_activities (tenant_id, actor_id);

ALTER TABLE task_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_activities FORCE ROW LEVEL SECURITY;

CREATE POLICY pol_task_activities_tenant_isolation ON task_activities
  USING (
    current_setting('app.system_bypass', true) = 'on'
    OR tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.system_bypass', true) = 'on'
    OR tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
  );

SELECT set_config('app.system_bypass', 'on', true);

INSERT INTO task_activities (id, tenant_id, task_id, actor_id, action, from_value, to_value, created_at)
SELECT
  v.id::uuid,
  v.tenant_id::uuid,
  v.task_id::uuid,
  v.actor_id::uuid,
  v.action,
  v.from_value,
  v.to_value,
  v.created_at::timestamptz
FROM (
  VALUES
    ('0194b8c0-0000-7000-8000-000000005001', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000001003', '0194b8c0-0000-7000-8000-000000000104', 'created', NULL, 'todo', '2026-11-22T10:00:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000005002', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000001003', '0194b8c0-0000-7000-8000-000000000101', 'priority_changed', 'high', 'urgent', '2026-11-29T13:20:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000005003', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000001003', '0194b8c0-0000-7000-8000-000000000104', 'status_changed', 'in_progress', 'in_review', '2026-12-06T12:10:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000005004', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000001004', '0194b8c0-0000-7000-8000-000000000101', 'created', NULL, 'backlog', '2026-11-25T14:00:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000005005', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000001004', '0194b8c0-0000-7000-8000-000000000103', 'status_changed', 'todo', 'in_progress', '2026-12-06T15:30:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000005006', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000002003', '0194b8c0-0000-7000-8000-000000000106', 'created', NULL, 'todo', '2026-11-23T14:00:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000005007', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000002003', '0194b8c0-0000-7000-8000-000000000105', 'assignee_changed', 'Devon Hayes', 'Tessa Morales', '2026-12-05T11:00:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000005008', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000002003', '0194b8c0-0000-7000-8000-000000000107', 'status_changed', 'in_progress', 'in_review', '2026-12-06T17:00:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000005009', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000003004', '0194b8c0-0000-7000-8000-000000000108', 'created', NULL, 'todo', '2026-11-28T11:00:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000005010', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000003004', '0194b8c0-0000-7000-8000-000000000110', 'status_changed', 'todo', 'in_progress', '2026-12-06T16:15:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000005011', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000004003', '0194b8c0-0000-7000-8000-000000000111', 'created', NULL, 'todo', '2026-11-26T10:00:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000005012', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000004003', '0194b8c0-0000-7000-8000-000000000113', 'status_changed', 'in_progress', 'in_review', '2026-12-06T15:00:00.000Z')
) AS v(id, tenant_id, task_id, actor_id, action, from_value, to_value, created_at)
WHERE EXISTS (
  SELECT 1 FROM tasks t WHERE t.tenant_id = v.tenant_id::uuid AND t.id = v.task_id::uuid
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO task_comments (id, tenant_id, task_id, author_id, body, created_at, updated_at)
SELECT
  v.id::uuid,
  v.tenant_id::uuid,
  v.task_id::uuid,
  v.author_id::uuid,
  v.body,
  v.created_at::timestamptz,
  v.created_at::timestamptz
FROM (
  VALUES
    ('0194b8c0-0000-7000-8000-000000006001', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000001003', '0194b8c0-0000-7000-8000-000000000102', 'Added Feb 29 accrual fixture and capped negative balance rollover at 0 hours.', '2026-12-05T15:40:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000006002', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000001003', '0194b8c0-0000-7000-8000-000000000104', 'Playwright boundary suite is green across UTC-8 and UTC+1. Ready for final PM sign-off.', '2026-12-06T12:12:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000006003', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000001004', '0194b8c0-0000-7000-8000-000000000103', 'Drag-and-drop swap preview works; wiring the 11-hour rest-period validation badge next.', '2026-12-06T15:35:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000006004', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000002003', '0194b8c0-0000-7000-8000-000000000106', 'Switched reconnect timer to jittered exponential backoff (500ms -> 15s) and deduped open candle timestamps.', '2026-12-06T14:20:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000006005', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000002003', '0194b8c0-0000-7000-8000-000000000107', 'Simulated 3 consecutive packet drops on BTCUSDT 1m stream — zero duplicate bars observed.', '2026-12-06T17:05:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000006006', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000003004', '0194b8c0-0000-7000-8000-000000000110', 'Countdown warning triggers at T-120s and resets cleanly after any authenticated API call.', '2026-12-06T16:20:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000006007', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000004003', '0194b8c0-0000-7000-8000-000000000113', 'Verified concurrent PATCH returns 409 CONCURRENT_MODIFICATION without partial state mutation.', '2026-12-06T15:05:00.000Z')
) AS v(id, tenant_id, task_id, author_id, body, created_at)
WHERE EXISTS (
  SELECT 1 FROM tasks t WHERE t.tenant_id = v.tenant_id::uuid AND t.id = v.task_id::uuid
)
ON CONFLICT (id) DO NOTHING;
