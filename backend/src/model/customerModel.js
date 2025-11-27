const { query } = require("../config/db");

async function upsertCustomer({ externalId, name }) {
  if (!externalId) {
    const error = new Error("externalId is required");
    error.status = 400;
    throw error;
  }

  const sql = `
    INSERT INTO customers (external_id, name)
    VALUES ($1, $2)
    ON CONFLICT (external_id)
    DO UPDATE SET name = COALESCE(EXCLUDED.name, customers.name)
    RETURNING *;
  `;
  const result = await query(sql, [externalId, name || null]);
  return result.rows[0];
}

async function findCustomerByExternalId(externalId) {
  const sql = `SELECT * FROM customers WHERE external_id = $1 LIMIT 1;`;
  const result = await query(sql, [externalId]);
  return result.rows[0];
}

module.exports = {
  upsertCustomer,
  findCustomerByExternalId,
};
