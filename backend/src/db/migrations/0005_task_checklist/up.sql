CREATE TABLE task_checklist_items (
  id UUID CONSTRAINT pk_task_checklist_items PRIMARY KEY DEFAULT uuidv7(),
  tenant_id UUID NOT NULL CONSTRAINT fk_task_checklist_items_tenant_id REFERENCES tenants(id) ON DELETE RESTRICT,
  task_id UUID NOT NULL,
  title VARCHAR(180) NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  position INTEGER NOT NULL DEFAULT 0 CONSTRAINT ck_task_checklist_items_position CHECK (position >= 0),
  created_by UUID,
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_task_checklist_items_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT fk_task_checklist_items_tenant_task FOREIGN KEY (tenant_id, task_id) REFERENCES tasks (tenant_id, id) ON DELETE CASCADE,
  CONSTRAINT fk_task_checklist_items_tenant_creator FOREIGN KEY (tenant_id, created_by) REFERENCES users (tenant_id, id) ON DELETE SET NULL (created_by)
);

CREATE INDEX idx_task_checklist_items_task ON task_checklist_items (tenant_id, task_id, position, created_at);

ALTER TABLE task_checklist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_checklist_items FORCE ROW LEVEL SECURITY;

CREATE POLICY pol_task_checklist_items_tenant_isolation ON task_checklist_items
  USING (
    current_setting('app.system_bypass', true) = 'on'
    OR tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.system_bypass', true) = 'on'
    OR tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
  );

SELECT set_config('app.system_bypass', 'on', true);

INSERT INTO task_checklist_items (id, tenant_id, task_id, title, is_completed, position, created_by, created_at, updated_at)
SELECT
  v.id::uuid,
  v.tenant_id::uuid,
  v.task_id::uuid,
  v.title,
  v.is_completed,
  v.position,
  v.created_by::uuid,
  v.created_at::timestamptz,
  v.created_at::timestamptz
FROM (
  VALUES
    ('0194b8c0-0000-7000-8000-000000007001', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000001003', 'Verify Dec 31 -> Jan 1 rollover boundary', TRUE, 0, '0194b8c0-0000-7000-8000-000000000104', '2026-12-04T10:00:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000007002', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000001003', 'Check Feb 29 leap-year proration for 0.6 FTE', TRUE, 1, '0194b8c0-0000-7000-8000-000000000104', '2026-12-04T10:05:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000007003', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000001003', 'Confirm negative carryover clamps to 0 hours', TRUE, 2, '0194b8c0-0000-7000-8000-000000000104', '2026-12-05T11:00:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000007004', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000001003', 'PM sign-off on staging release notes', FALSE, 3, '0194b8c0-0000-7000-8000-000000000101', '2026-12-06T12:15:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000007005', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000001004', 'Drag-and-drop shift reassignment preview', TRUE, 0, '0194b8c0-0000-7000-8000-000000000103', '2026-12-04T14:00:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000007006', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000001004', 'Overtime threshold warning badge', TRUE, 1, '0194b8c0-0000-7000-8000-000000000103', '2026-12-05T16:00:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000007007', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000001004', 'Enforce 11-hour rest period check', FALSE, 2, '0194b8c0-0000-7000-8000-000000000103', '2026-12-06T15:32:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000007008', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000001004', 'QA cross-browser check on Safari and Chrome', FALSE, 3, '0194b8c0-0000-7000-8000-000000000104', '2026-12-06T15:40:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000007009', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000002003', 'Jittered exponential backoff (500ms -> 15s)', TRUE, 0, '0194b8c0-0000-7000-8000-000000000106', '2026-12-05T13:00:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000007010', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000002003', 'Deduplicate open kline timestamp on reconnect', TRUE, 1, '0194b8c0-0000-7000-8000-000000000106', '2026-12-06T14:10:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000007011', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000002003', 'Verify OHLCV HUD recovers after 3 dropped frames', TRUE, 2, '0194b8c0-0000-7000-8000-000000000107', '2026-12-06T17:00:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000007012', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000003004', 'Warning dialog opens 2 minutes before idle timeout', TRUE, 0, '0194b8c0-0000-7000-8000-000000000110', '2026-12-05T12:00:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000007013', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000003004', 'Stay Signed In refreshes server session cleanly', TRUE, 1, '0194b8c0-0000-7000-8000-000000000110', '2026-12-06T16:15:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000007014', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000003004', 'Verify keyboard focus trap in shared kiosk mode', FALSE, 2, '0194b8c0-0000-7000-8000-000000000112', '2026-12-06T16:25:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000007015', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000004003', 'Confirm 409 conflict on concurrent landlord edit', TRUE, 0, '0194b8c0-0000-7000-8000-000000000113', '2026-12-05T15:00:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000007016', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000004003', 'Block double-signing race via row version lock', TRUE, 1, '0194b8c0-0000-7000-8000-000000000113', '2026-12-06T15:02:00.000Z'),
    ('0194b8c0-0000-7000-8000-000000007017', '0194b8c0-0000-7000-8000-000000000001', '0194b8c0-0000-7000-8000-000000004003', 'Check renewal email audit log entry', FALSE, 2, '0194b8c0-0000-7000-8000-000000000113', '2026-12-06T15:08:00.000Z')
) AS v(id, tenant_id, task_id, title, is_completed, position, created_by, created_at)
WHERE EXISTS (
  SELECT 1 FROM tasks t WHERE t.tenant_id = v.tenant_id::uuid AND t.id = v.task_id::uuid
)
ON CONFLICT (id) DO NOTHING;
