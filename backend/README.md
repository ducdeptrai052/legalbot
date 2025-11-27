# LegalBot API (Backend)

Express + PostgreSQL + Qdrant service for LegalBot. Provides contract ingestion, RAG retrieval, and multi-agent responses with citations.

## Stack
- Node.js 18 (Express, JWT, pg, morgan, cors)
- PostgreSQL (raw SQL)
- Qdrant (vector DB, HTTP API)
- OpenAI `text-embedding-3-small` + chat model (default `gpt-4o-mini`)
- Docker/Docker Compose

## Quick start
1. Copy env template:
   ```bash
   cp .env.example .env
   ```
   Set `OPENAI_API_KEY`, `JWT_SECRET`, and any custom DB/Qdrant hosts.

2. Install deps (optional if using Docker only):
   ```bash
   npm install
   ```

3. Run services:
   ```bash
   docker-compose up --build
   ```
   Services: `backend` (port 3000), `db` (Postgres 5432), `qdrant` (6333), `frontend` (5173).

4. Initialize database schema (if not relying on auto-init):
   ```bash
   psql -h localhost -U postgres -d legalbot -f backend/db/schema.sql
   # or
   type backend/db/schema.sql | docker compose exec -T db psql -U postgres -d legalbot
   ```
   The app also runs schema init on startup via `src/model/schema.js`.
   Full schema includes `customers`, `contract_versions`, `contract_clauses` (visibility/tags), `request_logs`, `audit_logs`.

## Environment
Key variables (see `.env`):
- `PORT` (default 3000)
- `JWT_SECRET`
- `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` or `DATABASE_URL`
- `OPENAI_API_KEY`, `OPENAI_CHAT_MODEL`, `OPENAI_EMBEDDING_MODEL`
- `QDRANT_URL`, `QDRANT_API_KEY`, `QDRANT_COLLECTION`, `QDRANT_VECTOR_SIZE`
- `ALLOWED_ORIGINS` (CSV, e.g. `http://localhost:5173`)

## NPM scripts
- `npm run dev` – start with nodemon (local)
- `npm start` – start with node (production)

### Seeding admin/customer
Create a customer row and emit JWTs for admin/agent:
```bash
node scripts/createAccounts.js \
  --customerId acme-001 \
  --customerName "ACME Corp" \
  --adminEmail admin@company.com \
  --userEmail agent@company.com
```
Copy the printed tokens and use them as Bearer tokens in API calls.

## API overview (prefix `/api`)
- `GET /health` – status
- `POST /auth/login` – issue JWT (body: `{ "email": "agent@company.com" }`)
- `POST /auth/register` – create user with password (body: `{ "email","password","name","role" }`)
- `POST /auth/logout` – stateless logout (client deletes token)
- `POST /contracts/clauses` – ingest clause (auth required; requires `effectiveFrom`, `customerId` (external ID), `visibilityTag`)
- `GET /contracts/active/:customerId` – fetch active contract + clauses (auth, `customerId` is external ID)
- `POST /requests/analyze` – run RAG + agents for a customer message (auth; logs actor/role)

### Sample requests
Get token:
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{ "email": "agent@company.com" }'
```

Ingest clause:
```bash
curl -X POST http://localhost:3000/api/contracts/clauses \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{
    "customerId": "acme-001",
    "contractRef": "MSA-2025",
    "version": "v1.0",
    "clauseId": "3.2.a",
    "title": "Refund window",
    "body": "Refunds limited to 20% for SLA breach within 30 days."
  }'
```

Analyze customer request:
```bash
curl -X POST http://localhost:3000/api/requests/analyze \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{
    "customerId": "acme-001",
    "message": "Please refund the full invoice because of delay."
  }'
```

## Notes for partners
- Qdrant collection auto-creates with `QDRANT_COLLECTION`/`QDRANT_VECTOR_SIZE`.
- All responses must be cited; clauses are retrieved from Qdrant with filters on `customerId` and `contractVersionId`.
- JWT is stateless; integrate with your identity provider by swapping the login flow if needed.
