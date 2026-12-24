ALTER TABLE tasks
  ADD COLUMN type VARCHAR(16) NOT NULL DEFAULT 'task' CONSTRAINT ck_tasks_type CHECK (type IN ('task', 'story')),
  ADD COLUMN parent_id UUID;

ALTER TABLE tasks
  ADD CONSTRAINT ck_tasks_story_no_parent CHECK (type <> 'story' OR parent_id IS NULL),
  ADD CONSTRAINT ck_tasks_no_self_parent CHECK (parent_id IS NULL OR parent_id <> id),
  ADD CONSTRAINT fk_tasks_tenant_parent FOREIGN KEY (tenant_id, parent_id) REFERENCES tasks (tenant_id, id) ON DELETE SET NULL (parent_id);

CREATE INDEX idx_tasks_parent ON tasks (tenant_id, parent_id);
CREATE INDEX idx_tasks_type ON tasks (tenant_id, product_id, type);

ALTER TABLE task_activities DROP CONSTRAINT ck_task_activities_action;

ALTER TABLE task_activities
  ADD CONSTRAINT ck_task_activities_action CHECK (
    action IN (
      'created',
      'status_changed',
      'priority_changed',
      'assignee_changed',
      'due_date_changed',
      'title_changed',
      'description_changed',
      'type_changed',
      'parent_changed'
    )
  );

SELECT set_config('app.system_bypass', 'on', true);

INSERT INTO tasks (id, tenant_id, product_id, number, type, parent_id, title, description, status, priority, position, assignee_id, due_on, created_at, updated_at, created_by, updated_by, version)
SELECT
  v.id::uuid,
  v.tenant_id::uuid,
  v.product_id::uuid,
  v.number,
  'story',
  NULL,
  v.title,
  v.description,
  v.status,
  v.priority,
  v.position,
  v.assignee_id::uuid,
  v.due_on::date,
  v.created_at::timestamptz,
  v.updated_at::timestamptz,
  v.created_by::uuid,
  v.updated_by::uuid,
  0
FROM (
  VALUES
    (
      '0194b8c0-0000-7000-8000-000000008001',
      '0194b8c0-0000-7000-8000-000000000001',
      '0194b8c0-0000-7000-8000-000000000301',
      11,
      'Q4 Time-Off & Shift Operations',
      'End-to-end story uniting PTO delegation, leap-year carryover verification, and interactive shift swaps.',
      'in_progress',
      'high',
      2,
      '0194b8c0-0000-7000-8000-000000000101',
      '2026-12-18',
      '2026-11-16T08:30:00.000Z',
      '2026-12-06T15:30:00.000Z',
      '0194b8c0-0000-7000-8000-000000000101',
      '0194b8c0-0000-7000-8000-000000000101'
    ),
    (
      '0194b8c0-0000-7000-8000-000000008002',
      '0194b8c0-0000-7000-8000-000000000001',
      '0194b8c0-0000-7000-8000-000000000302',
      9,
      'Real-Time Superchart Engine',
      'Story tracking persistent drawing layers, Binance stream recovery, and timeframe switching.',
      'in_progress',
      'high',
      1,
      '0194b8c0-0000-7000-8000-000000000105',
      '2026-12-16',
      '2026-11-17T09:00:00.000Z',
      '2026-12-06T17:00:00.000Z',
      '0194b8c0-0000-7000-8000-000000000105',
      '0194b8c0-0000-7000-8000-000000000105'
    ),
    (
      '0194b8c0-0000-7000-8000-000000008003',
      '0194b8c0-0000-7000-8000-000000000001',
      '0194b8c0-0000-7000-8000-000000000303',
      9,
      'Clinical Encounter Security & Handoff',
      'Story coordinating SOAP note validation, zero-cache PHI headers, and workstation idle locks.',
      'in_progress',
      'urgent',
      2,
      '0194b8c0-0000-7000-8000-000000000108',
      '2026-12-14',
      '2026-11-19T09:30:00.000Z',
      '2026-12-06T16:15:00.000Z',
      '0194b8c0-0000-7000-8000-000000000108',
      '0194b8c0-0000-7000-8000-000000000108'
    ),
    (
      '0194b8c0-0000-7000-8000-000000008004',
      '0194b8c0-0000-7000-8000-000000000001',
      '0194b8c0-0000-7000-8000-000000000304',
      9,
      'Lease Lifecycle & Viewing Automation',
      'Story grouping renewal state guards, broker slot conflict detection, and maintenance triage.',
      'in_progress',
      'high',
      2,
      '0194b8c0-0000-7000-8000-000000000108',
      '2026-12-15',
      '2026-11-25T10:00:00.000Z',
      '2026-12-06T16:40:00.000Z',
      '0194b8c0-0000-7000-8000-000000000108',
      '0194b8c0-0000-7000-8000-000000000108'
    )
) AS v(id, tenant_id, product_id, number, title, description, status, priority, position, assignee_id, due_on, created_at, updated_at, created_by, updated_by)
WHERE EXISTS (
  SELECT 1 FROM products p WHERE p.tenant_id = v.tenant_id::uuid AND p.id = v.product_id::uuid
)
ON CONFLICT (tenant_id, product_id, number) DO NOTHING;

UPDATE products
SET task_seq = GREATEST(task_seq, 11)
WHERE tenant_id = '0194b8c0-0000-7000-8000-000000000001'::uuid
  AND id = '0194b8c0-0000-7000-8000-000000000301'::uuid;

UPDATE products
SET task_seq = GREATEST(task_seq, 9)
WHERE tenant_id = '0194b8c0-0000-7000-8000-000000000001'::uuid
  AND id IN (
    '0194b8c0-0000-7000-8000-000000000302'::uuid,
    '0194b8c0-0000-7000-8000-000000000303'::uuid,
    '0194b8c0-0000-7000-8000-000000000304'::uuid
  );

UPDATE tasks
SET parent_id = '0194b8c0-0000-7000-8000-000000008001'::uuid
WHERE tenant_id = '0194b8c0-0000-7000-8000-000000000001'::uuid
  AND id IN (
    '0194b8c0-0000-7000-8000-000000001001'::uuid,
    '0194b8c0-0000-7000-8000-000000001003'::uuid,
    '0194b8c0-0000-7000-8000-000000001004'::uuid
  )
  AND EXISTS (SELECT 1 FROM tasks s WHERE s.id = '0194b8c0-0000-7000-8000-000000008001'::uuid);

UPDATE tasks
SET parent_id = '0194b8c0-0000-7000-8000-000000008002'::uuid
WHERE tenant_id = '0194b8c0-0000-7000-8000-000000000001'::uuid
  AND id IN (
    '0194b8c0-0000-7000-8000-000000002001'::uuid,
    '0194b8c0-0000-7000-8000-000000002003'::uuid,
    '0194b8c0-0000-7000-8000-000000002004'::uuid
  )
  AND EXISTS (SELECT 1 FROM tasks s WHERE s.id = '0194b8c0-0000-7000-8000-000000008002'::uuid);

UPDATE tasks
SET parent_id = '0194b8c0-0000-7000-8000-000000008003'::uuid
WHERE tenant_id = '0194b8c0-0000-7000-8000-000000000001'::uuid
  AND id IN (
    '0194b8c0-0000-7000-8000-000000003001'::uuid,
    '0194b8c0-0000-7000-8000-000000003002'::uuid,
    '0194b8c0-0000-7000-8000-000000003004'::uuid
  )
  AND EXISTS (SELECT 1 FROM tasks s WHERE s.id = '0194b8c0-0000-7000-8000-000000008003'::uuid);

UPDATE tasks
SET parent_id = '0194b8c0-0000-7000-8000-000000008004'::uuid
WHERE tenant_id = '0194b8c0-0000-7000-8000-000000000001'::uuid
  AND id IN (
    '0194b8c0-0000-7000-8000-000000004003'::uuid,
    '0194b8c0-0000-7000-8000-000000004004'::uuid,
    '0194b8c0-0000-7000-8000-000000004005'::uuid
  )
  AND EXISTS (SELECT 1 FROM tasks s WHERE s.id = '0194b8c0-0000-7000-8000-000000008004'::uuid);
