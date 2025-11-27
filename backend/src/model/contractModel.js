const { query } = require("../config/db");

async function upsertContractVersion(contractVersion) {
  const {
    id,
    customerUuid,
    contractRef,
    version,
    effectiveFrom,
    effectiveTo,
    status = "active",
  } = contractVersion;

  const sql = `
    INSERT INTO contract_versions
      (id, customer_id, contract_ref, version, effective_from, effective_to, status)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    ON CONFLICT (customer_id, contract_ref, version)
    DO UPDATE
      SET effective_from = EXCLUDED.effective_from,
          effective_to = EXCLUDED.effective_to,
          status = EXCLUDED.status
    RETURNING *;
  `;

  const values = [
    id,
    customerUuid,
    contractRef,
    version,
    effectiveFrom,
    effectiveTo,
    status,
  ];
  const result = await query(sql, values);
  return result.rows[0];
}

async function insertClause(clause) {
  const { id, contractVersionId, clauseId, title, body, visibilityTag, tags } = clause;

  const sql = `
    INSERT INTO contract_clauses (id, contract_version_id, clause_id, title, body, visibility_tag, tags)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    ON CONFLICT (contract_version_id, clause_id)
    DO UPDATE SET title = EXCLUDED.title, body = EXCLUDED.body, visibility_tag = EXCLUDED.visibility_tag, tags = EXCLUDED.tags
    RETURNING *;
  `;

  const result = await query(sql, [
    id,
    contractVersionId,
    clauseId,
    title,
    body,
    visibilityTag,
    tags || null,
  ]);
  return result.rows[0];
}

async function findActiveContractVersion(customerUuid) {
  const sql = `
    SELECT * FROM contract_versions
    WHERE customer_id = $1 AND status = 'active'
    ORDER BY effective_from DESC NULLS LAST, created_at DESC
    LIMIT 1;
  `;
  const result = await query(sql, [customerUuid]);
  return result.rows[0];
}

async function findContractVersionById(id) {
  const sql = `SELECT * FROM contract_versions WHERE id = $1 LIMIT 1;`;
  const result = await query(sql, [id]);
  return result.rows[0];
}

async function listClauses(contractVersionId) {
  const sql = `SELECT * FROM contract_clauses WHERE contract_version_id = $1 ORDER BY clause_id ASC;`;
  const result = await query(sql, [contractVersionId]);
  return result.rows;
}

async function saveRequestLog(log) {
  const {
    id,
    customerUuid,
    requestText,
    requestContext,
    contractVersionId,
    responseSummary,
    actor,
    actorRole,
  } = log;

  const sql = `
    INSERT INTO request_logs (id, customer_id, request_text, request_context, contract_version_id, response_summary, actor, actor_role)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *;
  `;

  const result = await query(sql, [
    id,
    customerUuid,
    requestText,
    requestContext ? JSON.stringify(requestContext) : null,
    contractVersionId,
    responseSummary ? JSON.stringify(responseSummary) : null,
    actor || null,
    actorRole || null,
  ]);
  return result.rows[0];
}

module.exports = {
  upsertContractVersion,
  insertClause,
  findActiveContractVersion,
  findContractVersionById,
  listClauses,
  saveRequestLog,
};
