const { ingestClause, getActiveContract, getClauses } = require("../services/contractService");

async function ingest(req, res, next) {
  try {
    const result = await ingestClause(req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

async function activeContract(req, res, next) {
  try {
    const { customerId } = req.params;
    const contract = await getActiveContract(customerId);
    if (!contract) {
      return res.status(404).json({ error: "No active contract found" });
    }
    const clauses = await getClauses(contract.id);
    return res.json({ contract, clauses });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  ingest,
  activeContract,
};
