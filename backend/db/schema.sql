-- =========================================================
-- LegalBot Database Schema (full, UUID-based)
-- Run: psql -h <host> -U <user> -d <db> -f backend/db/schema.sql
-- WARNING: The DROP statements below will remove existing tables. Comment them out if migrating manually.
-- =========================================================
CREATE DATABASE legalbot;

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Clean slate to avoid type mismatch (UUID vs integer)
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS request_logs CASCADE;
DROP TABLE IF EXISTS contract_clauses CASCADE;
DROP TABLE IF EXISTS contract_versions CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS customers CASCADE;

-- Users (DB-backed auth)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT,
  role TEXT NOT NULL DEFAULT 'CS', -- CS / LEGAL / ADMIN
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Customers (external_id maps to upstream system)
CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  external_id TEXT UNIQUE NOT NULL,
  name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Contract Versions (one row per customer/contract_ref/version)
CREATE TABLE contract_versions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  contract_ref TEXT NOT NULL,
  version TEXT NOT NULL,
  effective_from DATE NOT NULL,
  effective_to DATE,
  status TEXT NOT NULL DEFAULT 'active',    -- active / archived / draft / superseded
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT contract_versions_unique_ref UNIQUE (customer_id, contract_ref, version),
  CONSTRAINT contract_versions_effective_range_chk CHECK (effective_to IS NULL OR effective_to >= effective_from)
);
CREATE INDEX contract_versions_customer_ref_idx
  ON contract_versions (customer_id, contract_ref, status, effective_from);

-- Contract Clauses (chunks for RAG)
CREATE TABLE contract_clauses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  contract_version_id UUID NOT NULL REFERENCES contract_versions(id) ON DELETE CASCADE,
  clause_id TEXT NOT NULL,
  title TEXT,
  body TEXT NOT NULL,
  visibility_tag TEXT NOT NULL DEFAULT 'VK', -- VK / EK / Internal
  tags TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT contract_clauses_unique_clause UNIQUE (contract_version_id, clause_id)
);
CREATE INDEX contract_clauses_contract_idx ON contract_clauses (contract_version_id);
CREATE INDEX contract_clauses_tags_gin_idx ON contract_clauses USING GIN (tags);

-- Request Logs (analysis history)
CREATE TABLE request_logs (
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
CREATE INDEX request_logs_customer_idx ON request_logs (customer_id, created_at DESC);
CREATE INDEX request_logs_contract_version_idx ON request_logs (contract_version_id);

-- Audit Logs (optional but recommended)
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor TEXT,
  actor_role TEXT,
  action TEXT NOT NULL,
  payload JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX audit_logs_actor_idx ON audit_logs (actor, created_at DESC);
CREATE INDEX audit_logs_action_idx ON audit_logs (action, created_at DESC);
