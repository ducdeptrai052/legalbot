const { v4: uuidv4 } = require("uuid");
const {
  upsertContractVersion,
  insertClause,
  findActiveContractVersion,
  findContractVersionById,
  listClauses,
  saveRequestLog,
} = require("../model/contractModel");
const { upsertCustomer, findCustomerByExternalId } = require("../model/customerModel");
const { embedText } = require("./embeddingService");
const { upsertVector } = require("./qdrantService");

function mapContractVersion(row, customer) {
  if (!row) return null;
  return {
    id: row.id,
    customerId: row.customer_id,
    contractRef: row.contract_ref,
    version: row.version,
    effectiveFrom: row.effective_from,
    effectiveTo: row.effective_to,
    status: row.status,
    createdAt: row.created_at,
    customer,
  };
}

function mapClause(row) {
  if (!row) return null;
  return {
    id: row.id,
    contractVersionId: row.contract_version_id,
    clauseId: row.clause_id,
    title: row.title,
    body: row.body,
    visibilityTag: row.visibility_tag,
    tags: row.tags || [],
    createdAt: row.created_at,
  };
}

async function ingestClause(payload) {
  const {
    customerId,
    customerName,
    contractRef,
    version,
    clauseId,
    title,
    body,
    effectiveFrom,
    effectiveTo,
    status,
    visibilityTag = "VK",
    tags,
  } = payload;

  if (!customerId || !contractRef || !version || !clauseId || !body || !effectiveFrom) {
    const error = new Error("Missing required fields for clause ingestion");
    error.status = 400;
    throw error;
  }

  const customer = await upsertCustomer({
    externalId: customerId,
    name: customerName,
  });

  const contractVersion = await upsertContractVersion({
    id: payload.contractVersionId || uuidv4(),
    customerUuid: customer.id,
    contractRef,
    version,
    effectiveFrom,
    effectiveTo: effectiveTo || null,
    status: status || "active",
  });

  const clauseRow = await insertClause({
    id: uuidv4(),
    contractVersionId: contractVersion.id,
    clauseId,
    title: title || null,
    body,
    visibilityTag,
    tags,
  });

  const vector = await embedText(`${title ? `${title}\n` : ""}${body}`);

  await upsertVector({
    id: clauseRow.id,
    vector,
    payload: {
      contractVersionId: contractVersion.id,
      contractRef,
      customerExternalId: customer.external_id,
      version,
      clauseId,
      title,
      visibilityTag,
      tags,
      body,
    },
  });

  return {
    customer,
    contractVersion: mapContractVersion(contractVersion, {
      id: customer.id,
      externalId: customer.external_id,
      name: customer.name,
    }),
    clause: mapClause(clauseRow),
  };
}

async function getActiveContract(customerExternalId) {
  if (!customerExternalId) {
    const error = new Error("Customer external ID is required");
    error.status = 400;
    throw error;
  }
  const customer = await findCustomerByExternalId(customerExternalId);
  if (!customer) return null;

  const row = await findActiveContractVersion(customer.id);
  return mapContractVersion(row, {
    id: customer.id,
    externalId: customer.external_id,
    name: customer.name,
  });
}

async function getContractVersion(contractVersionId) {
  const row = await findContractVersionById(contractVersionId);
  return mapContractVersion(row);
}

async function getClauses(contractVersionId) {
  const rows = await listClauses(contractVersionId);
  return rows.map(mapClause);
}

async function logRequest({
  id,
  customerUuid,
  requestText,
  requestContext,
  contractVersionId,
  responseSummary,
  actor,
  actorRole,
}) {
  return saveRequestLog({
    id,
    customerUuid,
    requestText,
    requestContext,
    contractVersionId,
    responseSummary,
    actor,
    actorRole,
  });
}

module.exports = {
  ingestClause,
  getActiveContract,
  getContractVersion,
  getClauses,
  logRequest,
};
