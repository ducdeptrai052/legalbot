const { embedText } = require("./embeddingService");
const { searchSimilar } = require("./qdrantService");
const { getActiveContract, getClauses } = require("./contractService");

async function retrieveRelevantClauses(customerExternalId, requestText) {
  if (!customerExternalId || !requestText) {
    const error = new Error("customerId and requestText are required");
    error.status = 400;
    throw error;
  }

  const contractVersion = await getActiveContract(customerExternalId);
  if (!contractVersion) {
    const error = new Error("No active contract found for this customer");
    error.status = 404;
    throw error;
  }

  const vector = await embedText(requestText);

  const filter = {
    must: [
      { key: "customerExternalId", match: { value: customerExternalId } },
      { key: "contractVersionId", match: { value: contractVersion.id } },
    ],
  };

  const hits = await searchSimilar(vector, filter, 6);

  if (!hits.length) {
    const error = new Error("No clauses indexed for this customer/version");
    error.status = 404;
    throw error;
  }

  let fallbackClauses = [];
  if (hits.some((hit) => !hit.payload?.body)) {
    fallbackClauses = await getClauses(contractVersion.id);
  }
  const fallbackByClauseId = new Map(fallbackClauses.map((c) => [c.clauseId, c]));

  const clauses = hits.map((hit) => {
    const payload = hit.payload || {};
    const fallback = fallbackByClauseId.get(payload.clauseId);
    return {
      id: hit.id,
      clauseId: payload.clauseId || fallback?.clauseId,
      title: payload.title || fallback?.title,
      body: payload.body || fallback?.body,
      visibilityTag: payload.visibilityTag || fallback?.visibilityTag,
      tags: payload.tags || fallback?.tags,
      score: hit.score,
    };
  });

  return { contractVersion, clauses };
}

module.exports = {
  retrieveRelevantClauses,
};
