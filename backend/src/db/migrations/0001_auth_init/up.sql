CREATE TABLE tenants (
  id UUID CONSTRAINT pk_tenants PRIMARY KEY DEFAULT uuidv7(),
  name VARCHAR(120) NOT NULL,
  slug VARCHAR(120) NOT NULL CONSTRAINT uq_tenants_slug UNIQUE,
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
  version INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE users (
  id UUID CONSTRAINT pk_users PRIMARY KEY DEFAULT uuidv7(),
  tenant_id UUID NOT NULL CONSTRAINT fk_users_tenant_id REFERENCES tenants(id) ON DELETE RESTRICT,
  email VARCHAR(254) NOT NULL CONSTRAINT uq_users_email UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(32) NOT NULL CONSTRAINT ck_users_role CHECK (role IN ('project_manager', 'developer', 'qa')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
  created_by UUID,
  updated_by UUID,
  version INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT uq_users_tenant_id_id UNIQUE (tenant_id, id)
);

CREATE INDEX idx_users_tenant_id ON users (tenant_id);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE users FORCE ROW LEVEL SECURITY;

CREATE POLICY pol_users_tenant_isolation ON users
  USING (
    current_setting('app.system_bypass', true) = 'on'
    OR tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.system_bypass', true) = 'on'
    OR tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
  );

CREATE TABLE sessions (
  id UUID CONSTRAINT pk_sessions PRIMARY KEY DEFAULT uuidv7(),
  tenant_id UUID NOT NULL CONSTRAINT fk_sessions_tenant_id REFERENCES tenants(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL,
  token_hash CHAR(64) NOT NULL CONSTRAINT uq_sessions_token_hash UNIQUE,
  csrf_token_hash CHAR(64) NOT NULL,
  ip VARCHAR(64) NOT NULL DEFAULT '',
  user_agent VARCHAR(256) NOT NULL DEFAULT '',
  last_seen_at TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ(3) NOT NULL,
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
  CONSTRAINT fk_sessions_tenant_user FOREIGN KEY (tenant_id, user_id) REFERENCES users (tenant_id, id) ON DELETE CASCADE
);

CREATE INDEX idx_sessions_tenant_user ON sessions (tenant_id, user_id);
CREATE INDEX idx_sessions_expires_at ON sessions (expires_at);

ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions FORCE ROW LEVEL SECURITY;

CREATE POLICY pol_sessions_tenant_isolation ON sessions
  USING (
    current_setting('app.system_bypass', true) = 'on'
    OR tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.system_bypass', true) = 'on'
    OR tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
  );

CREATE TABLE rate_limits (
  key VARCHAR(255) CONSTRAINT pk_rate_limits PRIMARY KEY,
  points INTEGER NOT NULL DEFAULT 0,
  expire BIGINT
);

CREATE INDEX idx_rate_limits_expire ON rate_limits (expire);
