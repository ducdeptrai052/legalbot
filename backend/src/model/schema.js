const { query } = require("../config/db");

const statements = [
  `CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`,
  `
    CREATE TABLE IF NOT EXISTS customers (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      external_id TEXT UNIQUE NOT NULL,
      name TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `,
  `
    CREATE TABLE IF NOT EXISTS contract_versions (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      contract_ref TEXT NOT NULL,
      version TEXT NOT NULL,
      effective_from DATE NOT NULL,
      effective_to DATE,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      CONSTRAINT contract_versions_unique_ref UNIQUE (customer_id, contract_ref, version),
      CONSTRAINT contract_versions_effective_range_chk CHECK (effective_to IS NULL OR effective_to >= effective_from)
    );
  `,
  `CREATE INDEX IF NOT EXISTS contract_versions_customer_ref_idx ON contract_versions (customer_id, contract_ref, status, effective_from);`,
  `
    CREATE TABLE IF NOT EXISTS contract_clauses (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      contract_version_id UUID NOT NULL REFERENCES contract_versions(id) ON DELETE CASCADE,
      clause_id TEXT NOT NULL,
      title TEXT,
      body TEXT NOT NULL,
      visibility_tag TEXT NOT NULL DEFAULT 'VK',
      tags TEXT[],
      created_at TIMESTAMPTZ DEFAULT NOW(),
      CONSTRAINT contract_clauses_unique_clause UNIQUE (contract_version_id, clause_id)
    );
  `,
  `CREATE INDEX IF NOT EXISTS contract_clauses_contract_idx ON contract_clauses (contract_version_id);`,
  `CREATE INDEX IF NOT EXISTS contract_clauses_tags_gin_idx ON contract_clauses USING GIN (tags);`,
  `
    CREATE TABLE IF NOT EXISTS request_logs (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      request_text TEXT NOT NULL,
      request_context JSONB,
      contract_version_id UUID REFERENCES contract_versions(id),
      response_summary JSONB,
      actor TEXT,
      actor_role TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `,
  `CREATE INDEX IF NOT EXISTS request_logs_customer_idx ON request_logs (customer_id, created_at DESC);`,
  `CREATE INDEX IF NOT EXISTS request_logs_contract_version_idx ON request_logs (contract_version_id);`,
  `
    CREATE TABLE IF NOT EXISTS audit_logs (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      actor TEXT,
      actor_role TEXT,
      action TEXT NOT NULL,
      payload JSONB,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `,
  `CREATE INDEX IF NOT EXISTS audit_logs_actor_idx ON audit_logs (actor, created_at DESC);`,
  `CREATE INDEX IF NOT EXISTS audit_logs_action_idx ON audit_logs (action, created_at DESC);`,
];

async function initSchema() {
  for (const statement of statements) {
    // eslint-disable-next-line no-await-in-loop
    await query(statement);
  }
}

module.exports = {
  initSchema,
};
