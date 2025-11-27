/* Seed helper to create a customer record and issue admin/user JWTs.
 * Usage:
 *   node scripts/createAccounts.js \
 *     --customerId acme-001 \
 *     --customerName "ACME Corp" \
 *     --adminEmail admin@company.com \
 *     --userEmail agent@company.com
 */
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const { pool } = require("../src/config/db");
const { upsertCustomer } = require("../src/model/customerModel");
const { issueToken } = require("../src/services/authService");
const { registerUser } = require("../src/services/userService");

function getArg(flag, fallback) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) return process.argv[idx + 1];
  return fallback;
}

async function main() {
  const customerId = getArg("--customerId", "demo-customer");
  const customerName = getArg("--customerName", "Demo Customer");
  const adminEmail = getArg("--adminEmail", "admin@example.com");
  const userEmail = getArg("--userEmail", "agent@example.com");
  const adminPassword = getArg("--adminPassword", "Admin123!");
  const userPassword = getArg("--userPassword", "Agent123!");

  console.log("Seeding customer...");
  const customer = await upsertCustomer({ externalId: customerId, name: customerName });
  console.log("Customer upserted:", { id: customer.id, externalId: customer.external_id, name: customer.name });

  console.log("Seeding users...");
  await registerUser({ email: adminEmail, password: adminPassword, name: "Admin", role: "ADMIN" }).catch(() => {});
  await registerUser({ email: userEmail, password: userPassword, name: "Agent", role: "CS" }).catch(() => {});

  const adminToken = issueToken({ email: adminEmail, name: "Admin", role: "ADMIN" }).token;
  const userToken = issueToken({ email: userEmail, name: "Agent", role: "CS" }).token;

  console.log("\nJWT tokens (copy for API calls):");
  console.log("ADMIN:", adminToken);
  console.log("USER :", userToken);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
