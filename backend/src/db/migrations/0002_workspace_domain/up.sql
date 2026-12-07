CREATE TABLE teams (
  id UUID CONSTRAINT pk_teams PRIMARY KEY DEFAULT uuidv7(),
  tenant_id UUID NOT NULL CONSTRAINT fk_teams_tenant_id REFERENCES tenants(id) ON DELETE RESTRICT,
  name VARCHAR(80) NOT NULL,
  description VARCHAR(500) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
  created_by UUID,
  updated_by UUID,
  version INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT uq_teams_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT uq_teams_tenant_id_name UNIQUE (tenant_id, name)
);

CREATE INDEX idx_teams_tenant_id ON teams (tenant_id);

ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams FORCE ROW LEVEL SECURITY;

CREATE POLICY pol_teams_tenant_isolation ON teams
  USING (
    current_setting('app.system_bypass', true) = 'on'
    OR tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.system_bypass', true) = 'on'
    OR tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
  );

CREATE TABLE team_members (
  tenant_id UUID NOT NULL CONSTRAINT fk_team_members_tenant_id REFERENCES tenants(id) ON DELETE RESTRICT,
  team_id UUID NOT NULL,
  user_id UUID NOT NULL,
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
  created_by UUID,
  CONSTRAINT pk_team_members PRIMARY KEY (tenant_id, team_id, user_id),
  CONSTRAINT fk_team_members_tenant_team FOREIGN KEY (tenant_id, team_id) REFERENCES teams (tenant_id, id) ON DELETE CASCADE,
  CONSTRAINT fk_team_members_tenant_user FOREIGN KEY (tenant_id, user_id) REFERENCES users (tenant_id, id) ON DELETE CASCADE
);

CREATE INDEX idx_team_members_tenant_user ON team_members (tenant_id, user_id);

ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members FORCE ROW LEVEL SECURITY;

CREATE POLICY pol_team_members_tenant_isolation ON team_members
  USING (
    current_setting('app.system_bypass', true) = 'on'
    OR tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.system_bypass', true) = 'on'
    OR tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
  );

CREATE TABLE products (
  id UUID CONSTRAINT pk_products PRIMARY KEY DEFAULT uuidv7(),
  tenant_id UUID NOT NULL CONSTRAINT fk_products_tenant_id REFERENCES tenants(id) ON DELETE RESTRICT,
  team_id UUID NOT NULL,
  code VARCHAR(8) NOT NULL,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(1000) NOT NULL DEFAULT '',
  status VARCHAR(32) NOT NULL DEFAULT 'active' CONSTRAINT ck_products_status CHECK (status IN ('active', 'paused', 'archived')),
  task_seq INTEGER NOT NULL DEFAULT 0 CONSTRAINT ck_products_task_seq CHECK (task_seq >= 0),
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
  created_by UUID,
  updated_by UUID,
  version INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT uq_products_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT uq_products_tenant_id_code UNIQUE (tenant_id, code),
  CONSTRAINT fk_products_tenant_team FOREIGN KEY (tenant_id, team_id) REFERENCES teams (tenant_id, id) ON DELETE RESTRICT
);

CREATE INDEX idx_products_tenant_team ON products (tenant_id, team_id);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE products FORCE ROW LEVEL SECURITY;

CREATE POLICY pol_products_tenant_isolation ON products
  USING (
    current_setting('app.system_bypass', true) = 'on'
    OR tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.system_bypass', true) = 'on'
    OR tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
  );

CREATE TABLE tasks (
  id UUID CONSTRAINT pk_tasks PRIMARY KEY DEFAULT uuidv7(),
  tenant_id UUID NOT NULL CONSTRAINT fk_tasks_tenant_id REFERENCES tenants(id) ON DELETE RESTRICT,
  product_id UUID NOT NULL,
  number INTEGER NOT NULL CONSTRAINT ck_tasks_number CHECK (number >= 1),
  title VARCHAR(180) NOT NULL,
  description VARCHAR(4000) NOT NULL DEFAULT '',
  status VARCHAR(32) NOT NULL DEFAULT 'backlog' CONSTRAINT ck_tasks_status CHECK (status IN ('backlog', 'todo', 'in_progress', 'in_review', 'done')),
  priority VARCHAR(32) NOT NULL DEFAULT 'medium' CONSTRAINT ck_tasks_priority CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  position INTEGER NOT NULL DEFAULT 0 CONSTRAINT ck_tasks_position CHECK (position >= 0),
  assignee_id UUID,
  due_on DATE,
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
  created_by UUID,
  updated_by UUID,
  version INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT uq_tasks_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT uq_tasks_tenant_product_number UNIQUE (tenant_id, product_id, number),
  CONSTRAINT fk_tasks_tenant_product FOREIGN KEY (tenant_id, product_id) REFERENCES products (tenant_id, id) ON DELETE CASCADE,
  CONSTRAINT fk_tasks_tenant_assignee FOREIGN KEY (tenant_id, assignee_id) REFERENCES users (tenant_id, id) ON DELETE SET NULL (assignee_id)
);

CREATE INDEX idx_tasks_board ON tasks (tenant_id, product_id, status, position);
CREATE INDEX idx_tasks_assignee ON tasks (tenant_id, assignee_id);

ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks FORCE ROW LEVEL SECURITY;

CREATE POLICY pol_tasks_tenant_isolation ON tasks
  USING (
    current_setting('app.system_bypass', true) = 'on'
    OR tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.system_bypass', true) = 'on'
    OR tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
  );
