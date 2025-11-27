const { query } = require("../config/db");

async function createUser({ email, passwordHash, name, role = "CS" }) {
  const sql = `
    INSERT INTO users (email, password_hash, name, role)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (email) DO NOTHING
    RETURNING id, email, name, role, created_at;
  `;
  const result = await query(sql, [email, passwordHash, name || null, role]);
  return result.rows[0];
}

async function findUserByEmail(email) {
  const sql = `SELECT * FROM users WHERE email = $1 LIMIT 1;`;
  const result = await query(sql, [email]);
  return result.rows[0];
}

module.exports = {
  createUser,
  findUserByEmail,
};
