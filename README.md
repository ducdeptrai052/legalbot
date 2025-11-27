# LegalBot (Backend + Frontend)

LegalBot là hệ thống kiểm soát trả lời khách hàng theo hợp đồng. Repo này gồm:
- Backend (Express + PostgreSQL + Qdrant + OpenAI)
- Frontend (React + Vite)
- docker-compose để chạy tất cả dịch vụ.

## Yêu cầu
- Docker & Docker Compose
- OpenAI API key (cho embedding/chat)
- (Tùy chọn) Node.js 18+ nếu muốn chạy ngoài Docker

## Thiết lập nhanh (đề xuất dùng Docker)
1. Sao chép file môi trường:
   - Backend: `cp backend/.env.example backend/.env` rồi điền:
     - `OPENAI_API_KEY`
     - `JWT_SECRET`
     - Thông tin PG/Qdrant nếu khác mặc định
   - Frontend: `cp frontend/.env.example frontend/.env` (thường giữ `VITE_API_BASE_URL=http://localhost:3000/api`)

2. Khởi động dịch vụ:
   ```bash
   docker-compose up --build
   ```
   Dịch vụ: backend (3000), frontend (5173), Postgres (5432), Qdrant (6333).

3. Khởi tạo schema (nếu không dùng auto-init):
   ```bash
   # Tự tạo DB + schema bằng psql meta-commands
   psql -h localhost -U postgres -f backend/db/init.sql
   # Hoặc nếu DB đã tồn tại, chỉ apply schema:
   psql -h localhost -U postgres -d legalbot -f backend/db/schema.sql
   # hoặc
   type backend/db/schema.sql | docker compose exec -T db psql -U postgres -d legalbot
   ```

4. Tạo tài khoản & customer (tùy chọn):
   ```bash
   node backend/scripts/createAccounts.js \
     --customerId acme-001 \
     --customerName "ACME Corp" \
     --adminEmail admin@company.com \
     --userEmail agent@company.com
   ```
   Script tạo customer, user (ADMIN/CS) và in JWT mẫu.

5. Dòng chảy thử:
   - Lấy JWT: `POST /api/auth/register` (email/password) hoặc `/api/auth/login`
   - Ingest clause: `POST /api/contracts/clauses` (Bearer token) với `customerId` (external_id), `contractRef`, `version`, `clauseId`, `body`, `effectiveFrom`
   - Phân tích yêu cầu: `POST /api/requests/analyze` với `customerId` + `message`
   - Mở UI: http://localhost:5173

## Chạy thủ công (không Docker)
- Backend: `cd backend && npm install && npm run dev`
- Frontend: `cd frontend && npm install && npm run dev -- --host`
Đảm bảo Postgres và Qdrant đang chạy, `.env` trỏ đúng host/port.

## Lưu ý khi push Git
- Không commit file `.env` thật; chỉ `.env.example`.
- `.gitignore` đã bỏ qua `node_modules`, build, log, và `.env`.
