SELECT set_config('app.system_bypass', 'on', true);

DELETE FROM tasks
WHERE id IN (
  '0194b8c0-0000-7000-8000-000000008001'::uuid,
  '0194b8c0-0000-7000-8000-000000008002'::uuid,
  '0194b8c0-0000-7000-8000-000000008003'::uuid,
  '0194b8c0-0000-7000-8000-000000008004'::uuid
);

DELETE FROM task_activities WHERE action IN ('type_changed', 'parent_changed');

ALTER TABLE task_activities DROP CONSTRAINT IF EXISTS ck_task_activities_action;

ALTER TABLE task_activities
  ADD CONSTRAINT ck_task_activities_action CHECK (
    action IN (
      'created',
      'status_changed',
      'priority_changed',
      'assignee_changed',
      'due_date_changed',
      'title_changed',
      'description_changed'
    )
  );

DROP INDEX IF EXISTS idx_tasks_type;
DROP INDEX IF EXISTS idx_tasks_parent;

ALTER TABLE tasks
  DROP CONSTRAINT IF EXISTS fk_tasks_tenant_parent,
  DROP CONSTRAINT IF EXISTS ck_tasks_no_self_parent,
  DROP CONSTRAINT IF EXISTS ck_tasks_story_no_parent,
  DROP CONSTRAINT IF EXISTS ck_tasks_type,
  DROP COLUMN IF EXISTS parent_id,
  DROP COLUMN IF EXISTS type;
