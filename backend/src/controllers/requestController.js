const { v4: uuidv4 } = require("uuid");
const { retrieveRelevantClauses } = require("../services/ragService");
const { orchestrateAgents } = require("../services/agentService");
const { logRequest } = require("../services/contractService");

async function analyze(req, res, next) {
  try {
    const { customerId, message, context } = req.body;
    if (!customerId || !message) {
      return res.status(400).json({ error: "customerId and message are required" });
    }

    const { contractVersion, clauses } = await retrieveRelevantClauses(customerId, message);
    const orchestration = await orchestrateAgents({
      requestText: message,
      clauses,
      contractVersion,
    });

    const actor = req.user?.email || req.user?.sub || null;
    const actorRole = req.user?.role || null;

    const log = await logRequest({
      id: uuidv4(),
      customerUuid: contractVersion.customerId || contractVersion.customer?.id,
      requestText: message,
      requestContext: context || {},
      contractVersionId: contractVersion.id,
      responseSummary: {
        citations: orchestration.citations,
        legal: orchestration.legal,
        compliance: orchestration.compliance,
      },
      actor,
      actorRole,
    });

    return res.json({
      contractVersion,
      clauses,
      responses: orchestration,
      logId: log.id,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  analyze,
};
