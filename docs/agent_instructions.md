# Multi-Agent Execution Boundaries & Rules

1. **Strict Directory Ownership (Zero Merge Conflicts):**
   - **Agent 1 (Core Backend & Ledger):** Owns `/backend/main.py`, `/backend/database.py`, `/backend/models.py`, `/backend/routers/auth.py`, `/backend/routers/wallet.py`, `/backend/routers/contracts.py`, `/backend/routers/admin.py`, and `/backend/requirements.txt`.
   - **Agent 2 (Gemini AI Engine):** Owns ONLY `/backend/services/ai_contract.py` and `/backend/routers/ai.py`. Must expose an `APIRouter` named `router` so Agent 1 mounts it cleanly at `/api/ai`.
   - **Agent 3 (Frontend UI):** Owns everything inside `/frontend`. Must strictly adhere to `docs/design.md` and call endpoints defined in `docs/api_contracts.md`.
2. **Environment Variables (`/backend/.env`):**
   - `GEMINI_API_KEY`
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET`
3. **CORS & Ports:**
   - Backend runs on `http://localhost:8000` with CORS enabled for `http://localhost:3000`.
   - Frontend runs on `http://localhost:3000`.
4. **Database Resilience:**
   - Use SQLite (`sqlite:///./protru.db`) with automatic table creation on FastAPI startup (`Base.metadata.create_all`). Seed 1 demo account (`demo_creator` / `demo@protru.in` / `password123`) on startup so the buyer always has a valid `@username` to test against immediately.