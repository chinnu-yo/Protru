# Paytm SafePay × ProTru — AI-Verified Milestone Escrow

> **Turning informal handshakes into guaranteed payouts.**

**Paytm SafePay × ProTru** is a local-first, AI-verified milestone escrow prototype built as a native **Paytm Wallet (PPI) & UPI Reserve Pay** module. It combines **Gemini 2.5 Flash** dynamic milestone scoping, a **Pre-AI file-type gate + strict deliverable auditing** (URLs, CSV, JSON, PDF, DOCX, TXT/MD, ZIP, and Images), **Anti-Theft redacted/watermarked buyer previews**, **48-hour anti-ghosting auto-release**, **overdue deadline controls**, and an **AI Co-Judge Dispute Desk** with role-locked admin arbitration — all backed locally by **SQLite (`backend/protru.db`)**.

---

## Table of Contents

- [Demo & Screenshots](#-demo--screenshots)
- [Core Features](#-core-features)
- [Agreement & Milestone State Machines](#-agreement--milestone-state-machines)
- [Tech Stack & Design System](#-tech-stack--design-system)
- [Project Structure](#-project-structure)
- [Setup & Installation](#-setup--installation)
  - [1. Prerequisites](#1-prerequisites)
  - [2. Environment Variables](#2-environment-variables)
  - [3. Backend Setup (FastAPI + SQLite)](#3-backend-setup-fastapi--sqlite)
  - [4. Frontend Setup (Next.js)](#4-frontend-setup-nextjs)
- [Seeded Accounts & End-to-End Demo Walkthrough](#-seeded-accounts--end-to-end-demo-walkthrough)
- [REST API Reference](#-rest-api-reference)
- [Internal Documentation](#-internal-documentation)

---

## 📸 Demo & Screenshots

> **Upload Instructions:** Save your screenshots inside [`docs/screenshots/`](./docs/screenshots/) using the filenames below (or drag-and-drop images directly into this section on GitHub).

### 1. Landing Page & Interactive Escrow Preview (`/`)
<!-- Replace with your screenshot: docs/screenshots/01-landing-page.png -->
![Landing Page](docs/screenshots/01-landing-page.png)
*Paytm SafePay × ProTru hero section, 3-step protocol architecture, and live Reserve Pay milestone preview card.*

### 2. Client / Freelancer Auth Split-Screen (`/auth`)
<!-- Replace with your screenshot: docs/screenshots/02-auth-page.png -->
![Authentication Page](docs/screenshots/02-auth-page.png)
*Dual-role Sign In & Register flow with 1-click prefill for seeded `@demo_creator`, `@alex`, and `@priya_studio` accounts.*

### 3. Paytm SafePay Workspace & Wallet Strip (`/dashboard`)
<!-- Replace with your screenshot: docs/screenshots/03-dashboard-wallet.png -->
![Dashboard and Wallet Strip](docs/screenshots/03-dashboard-wallet.png)
*Live SQLite balances (`Paytm Wallet (PPI) Balance`, `UPI Reserve Pay Locked`, `Total Settled Payouts`), auto-sync polling, and tabbed agreement ledger.*

### 4. Simulated Paytm Wallet & UPI Reserve Pay Modal
<!-- Replace with your screenshot: docs/screenshots/04-add-funds-modal.png -->
![Paytm Wallet Load Modal](docs/screenshots/04-add-funds-modal.png)
*Simulated Paytm Wallet (PPI) and UPI Reserve Pay funding modal generating `PTM_WLT_...` ledger references.*

### 5. Dynamic AI Agreement & Milestone Architect (Gemini 2.5 Flash)
<!-- Replace with your screenshot: docs/screenshots/05-ai-contract-drawer.png -->
![AI Agreement and Milestone Drawer](docs/screenshots/05-ai-contract-drawer.png)
*Converts English or Hinglish briefs into 1–4 weighted milestones (summing to 100%) with accurate deliverable types (`CSV`, `UI_IMAGE`, `PDF`, `URL`, etc.), binary criteria, and Paytm Reserve Lock confirmation (`PTM_ESC_...`).*

### 6. Freelancer Accept/Decline, Deliverable Submission & AI Audit
<!-- Replace with your screenshot: docs/screenshots/06-contract-lifecycle.png -->
![Milestone Audit and Lifecycle](docs/screenshots/06-contract-lifecycle.png)
*Freelancer Accept/Decline offer banner, multi-format submission form, strict Gemini 2.5 Flash audit scores (`<80` Flagged vs. `≥80` Passed), and 48-hour countdown + `Simulate 48h Expiry` demo control.*

### 7. Anti-Theft Protected Buyer Preview & Overdue Deadline Controls
<!-- Replace with your screenshot: docs/screenshots/08-protected-preview-and-overdue.png -->
![Protected Buyer Preview and Overdue Controls](docs/screenshots/08-protected-preview-and-overdue.png)
*Watermarked low-res image preview / masked CSV table before payment release (download locked with HTTP 403), unlocked **Download Original Deliverable** after `RELEASED`, and `OVERDUE` buyer controls (`Extend +3 Days` / `Close & Refund`).*

### 8. Separate Arbitrator Sign-In (`/admin/login`)
<!-- Replace with your screenshot: docs/screenshots/09-admin-login.png -->
![Admin Arbitrator Sign-In](docs/screenshots/09-admin-login.png)
*Dedicated role-locked Dispute Desk authentication portal (`role === 'admin'`), isolated from regular user login.*

### 9. Admin Dispute Desk — AI Co-Judge & 0–100% Split (`/admin`)
<!-- Replace with your screenshot: docs/screenshots/07-admin-dispute-desk.png -->
![Admin Dispute Resolution Desk](docs/screenshots/07-admin-dispute-desk.png)
*Live SQLite `DISPUTED` queue featuring Gemini Co-Judge recommendations, complaint/evidence breakdown, and an interactive 0–100% escrow split slider.*

---

## ✨ Core Features

- **Paytm Wallet (PPI) & UPI Reserve Pay Simulation:**
  - Every balance, reserve lock (`PTM_ESC_<id>`), wallet load (`PTM_WLT_<ref>`), payout (`PTM_REL_<id>`), and refund (`PTM_REF_<id>`) is persisted atomically in SQLite with an immutable `Transaction` ledger.
- **Dynamic AI Milestone Architect (`gemini-2.5-flash`):**
  - Accepts rough English or Hinglish project briefs and optional INR budgets.
  - Dynamically generates **1 milestone (100%)** for simple single-deliverable tasks (e.g., a `.csv` dataset or `.png` logo) or **2–4 milestones** for multi-stage projects, always summing to **100%** and exact INR totals.
  - Supports accurate `deliverable_type` tags (`CSV`, `JSON`, `PDF`, `DOCX`, `TXT`, `UI_IMAGE`, `CODE_ZIP`, `URL`, `VIDEO`), `deadline_days`, and 3–4 objective binary `acceptance_criteria` per milestone.
- **Freelancer Accept / Decline Gate (`PENDING_ACCEPTANCE`):**
  - Newly funded contracts lock buyer funds immediately and enter `PENDING_ACCEPTANCE`.
  - Freelancers cannot submit deliverables until they click **Accept Project & Start Work** (which transitions to `ACTIVE` and computes `due_at` timestamps) — or **Decline & Refund Client** (which sets `DECLINED` and atomically refunds the buyer).
- **Pre-AI File-Type Gate & Strict Gemini Multimodal Auditing:**
  - **Pre-AI Gate:** Compares the uploaded file extension against the milestone's expected deliverable type (and resolves explicit format requests in milestone text). Wrong file types (e.g., uploading `.csv` to a `UI_IMAGE` milestone) fail immediately with `score: 0`, `passed: false`, and `AI_FLAGGED`.
  - **Real Content Extraction & Multimodal Audit:** Scrapes live URLs (`httpx` + `BeautifulSoup`), decodes UTF-8 `.csv`/`.json`/`.txt`/`.md`, inspects `.zip` file trees + source files, reads `.docx`/`.pdf` text (`python-docx`, `pypdf`), and passes raw **PDF & Image bytes** (`Part.from_bytes`) directly to `gemini-2.5-flash`.
  - **Zero Fake Passing:** Completely removes offline auto-pass heuristics. If Gemini is unavailable or `GEMINI_API_KEY` is missing, the endpoint restores the milestone's previous status and returns a clean **HTTP 503** error.
  - **Strict `>= 80` Threshold:** Scores `< 80` keep funds locked in `AI_FLAGGED` with missing requirements highlighted; scores `>= 80` (with all critical criteria met) move to `AWAITING_BUYER` and start a **48-hour auto-release countdown** (plus a **Simulate 48h Expiry** demo button).
- **Anti-Theft Protected Buyer Preview (Backend-Enforced):**
  - While `status !== 'RELEASED'`, buyers never receive `download_url`, raw `submission_url`, or unredacted file contents, and `GET /api/milestones/{id}/download` returns **HTTP 403**.
  - Buyers instead inspect a redacted `protected_preview`:
    - **Images:** Low-res JPEG watermarked with `"PAYTM SAFEPAY • ESCROW PREVIEW"` via Pillow (`GET /api/milestones/{id}/preview-image`).
    - **CSV / JSON / TXT:** Row counts, headers/keys, and masked cell samples (e.g., `Aar****ta`).
    - **PDF / ZIP / URL:** Page/file counts or masked host domain + AI summary.
  - Once `RELEASED`, **Download Original Deliverable** / full URL access unlocks automatically.
- **Deadline-Miss Simulation & Overdue Buyer Controls:**
  - Demo control **Simulate Missed Deadline** shifts `due_at` into the past and sets status to `OVERDUE`.
  - Buyers can **Extend Deadline (+3 Days)** (returns to `LOCKED`), **Close & Refund to Paytm Wallet** (atomic refund), or **Escalate to Dispute Desk** if partial work was submitted.
- **Role-Locked Dispute Desk & AI Arbitration Co-Judge:**
  - Raising a dispute automatically invokes Gemini 2.5 Flash as an **AI Arbitration Co-Judge**, generating `{ suggested_freelancer_pct, suggested_buyer_pct, reasoning, key_facts }`.
  - Only users with `role === 'admin'` (via `/admin/login`) see the **Dispute Desk** link or can access `/admin` and `/api/admin/*` endpoints (regular users get `403 Forbidden` on the backend and an Access Denied screen on the frontend).
  - Human admins settle disputes using a **0–100% split slider** pre-filled with the AI Co-Judge recommendation.

---

## 🔄 Agreement & Milestone State Machines

### Agreement Lifecycle
```mermaid
stateDiagram-v2
    [*] --> PENDING_ACCEPTANCE : Buyer locks Paytm Reserve funds
    PENDING_ACCEPTANCE --> ACTIVE : Freelancer accepts (sets due_at)
    PENDING_ACCEPTANCE --> DECLINED : Freelancer declines (Atomic Refund)
    ACTIVE --> COMPLETED : All milestones RELEASED
    ACTIVE --> DISPUTED : Any milestone DISPUTED
    DISPUTED --> RESOLVED : Admin settles 0-100% split
```

### Milestone Lifecycle
```mermaid
stateDiagram-v2
    [*] --> LOCKED : Agreement accepted
    LOCKED --> AI_AUDITING : Freelancer submits URL / File / Notes
    AI_AUDITING --> AI_FLAGGED : Pre-AI Gate reject OR score < 80
    AI_FLAGGED --> AI_AUDITING : Freelancer fixes & resubmits
    AI_AUDITING --> AWAITING_BUYER : Score >= 80 (48h timer starts)
    AWAITING_BUYER --> RELEASED : Buyer approves OR 48h expiry / Simulate Expiry
    LOCKED --> OVERDUE : Deadline missed / Simulate Missed Deadline
    OVERDUE --> LOCKED : Buyer extends deadline (+3 days)
    OVERDUE --> REFUNDED : Buyer closes & refunds
    AWAITING_BUYER --> DISPUTED : Buyer raises dispute (+ AI Co-Judge)
    AI_FLAGGED --> DISPUTED : Buyer raises dispute (+ AI Co-Judge)
    OVERDUE --> DISPUTED : Buyer escalates partial work
    DISPUTED --> RESOLVED : Admin confirms 0-100% split
```

---

## 🛠 Tech Stack & Design System

### Backend (`/backend`)
- **Framework:** Python 3.11+, FastAPI `0.115.6`, Uvicorn `0.34.0`
- **Database & ORM:** SQLite (`backend/protru.db`) with SQLAlchemy `2.0.36` (auto-created + lightweight schema checks on startup)
- **Auth & Security:** JWT (`python-jose`), `bcrypt`, role-based access (`role: "user" | "admin"`)
- **AI Engine:** `google-genai` SDK (`gemini-2.5-flash` with Pydantic structured JSON schemas & multimodal `Part.from_bytes`)
- **Extractors & Media:** `httpx`, `beautifulsoup4`, `pypdf`, `python-docx`, `pillow`, `zipfile`

### Frontend (`/frontend`)
- **Framework:** Next.js `16.4.6` (App Router), React `19.3.0`, TypeScript `5`
- **Styling & Icons:** Tailwind CSS v4, Lucide React (`lucide-react`)
- **Visual Direction (Paytm SafePay × ProTru):**
  - **Palette:** `#FAFAFA` canvas, `#FFFFFF` elevated surfaces (`1px solid #E4E4E7`), `#09090B` primary ink, **Paytm Navy (`#002970`)**, **Paytm Cyan (`#00BAF2`)**, plus semantic status badges (Amber `#D97706`, Emerald `#059669`, Rose `#DC2626`).
  - **Typography:** `Space Grotesk` (headings), `Inter` (body), `JetBrains Mono` (`tabular-nums` for INR figures & Paytm reference IDs).

---

## 📁 Project Structure

```text
Protru/
├── backend/
│   ├── routers/
│   │   ├── admin.py             # POST /api/admin/login, GET /api/admin/disputes, POST /api/admin/disputes/{id}/resolve (role=admin)
│   │   ├── ai.py                # POST /api/ai/generate-contract
│   │   ├── auth.py              # Register, login, /users/me, /users/search + JWT/require_admin guards
│   │   ├── contracts.py         # /api/contracts & /api/agreements CRUD, accept/decline, anti-theft serialization
│   │   ├── milestones.py        # Submit/audit, watermarked preview, gated download, approve, simulate-expiry, overdue controls, dispute
│   │   └── wallet.py            # Simulated Paytm Wallet & UPI Reserve Pay top-up & transactions
│   ├── services/
│   │   ├── ai_contract.py       # Gemini 2.5 Flash dynamic 1-4 milestone agreement generator
│   │   └── ai_auditor.py        # Pre-AI file gate, URL/file extractors, strict Gemini auditor, protected previews, AI Co-Judge
│   ├── uploads/                 # Local uploaded deliverables (for watermarked preview & gated download)
│   ├── database.py              # Deterministic SQLite engine (backend/protru.db)
│   ├── main.py                  # FastAPI entry point, CORS, startup migrations & seeding
│   ├── models.py                # User, Transaction, Contract, Milestone SQLAlchemy models
│   ├── seed_demo.py             # Standalone SQLite demo seeder (users, agreements, milestones, disputes)
│   ├── requirements.txt         # Python dependencies
│   ├── .env.example             # Environment variable template
│   └── .env                     # Local secrets (gitignored)
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx         # Landing page (/)
│   │   │   ├── auth/page.tsx    # Client / Freelancer Login & Register (/auth)
│   │   │   ├── dashboard/page.tsx # Paytm SafePay workspace + 8s auto-sync (/dashboard)
│   │   │   ├── admin/login/page.tsx # Dedicated Arbitrator Sign-In (/admin/login)
│   │   │   ├── admin/page.tsx   # Role-guarded Dispute Desk (/admin)
│   │   │   ├── layout.tsx       # Google Fonts & Paytm SafePay metadata
│   │   │   └── globals.css      # Tailwind v4 Paytm Navy/Cyan theme tokens
│   │   ├── components/
│   │   │   ├── dashboard/       # WalletStrip, AddFundsModal, CreateContractDrawer, ContractCard, DisputeModal
│   │   │   └── ui/              # Navbar (admin-aware), StatusBadge
│   │   ├── lib/                 # API client (api.ts -> http://127.0.0.1:8000/api) & auth.ts
│   │   └── types/               # TypeScript interfaces
│   ├── next.config.ts
│   └── package.json
├── docs/
│   ├── project.md
│   ├── api_contracts.md
│   ├── design.md
│   ├── agent_instructions.md
│   └── screenshots/             # Folder for uploaded demo screenshots
├── .gitignore
└── README.md
```

---

## 🚀 Setup & Installation

### 1. Prerequisites
- **Python 3.11+** (tested with Python 3.12)
- **Node.js 18+** (or 20+ LTS) and **npm**
- **Google Gemini API key** (`GEMINI_API_KEY`) for live `gemini-2.5-flash` contract scoping, deliverable auditing, and Dispute Desk Co-Judge arbitration.

---

### 2. Environment Variables

Create `backend/.env` from `backend/.env.example`:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:

```env
GEMINI_API_KEY=your_gemini_api_key_here
JWT_SECRET_KEY=change-me-in-production
```

*(Optional)* The frontend defaults to `http://127.0.0.1:8000/api` in `frontend/src/lib/api.ts`. To override it, create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
```

---

### 3. Backend Setup (FastAPI + SQLite)

From the project root:

```bash
cd backend

# Create virtual environment
python -m venv venv

# Install dependencies directly into the venv
# Windows (PowerShell):
.\venv\Scripts\python.exe -m pip install -r requirements.txt
# macOS / Linux:
# ./venv/bin/python -m pip install -r requirements.txt

# (Optional) Reset and seed realistic demo contracts, milestones & disputes into protru.db:
.\venv\Scripts\python.exe seed_demo.py

# Start the FastAPI server on 127.0.0.1:8000 (avoids Windows WinError 10013 socket errors)
.\venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

Verify the backend is running:
- **API Health:** `http://127.0.0.1:8000/api/health`
- **Interactive Swagger Docs:** `http://127.0.0.1:8000/docs`

---

### 4. Frontend Setup (Next.js)

Open a second terminal from the project root:

```bash
cd frontend

# Install Node dependencies
npm install

# Start the development server on port 3000
npm run dev
```

Open **`http://localhost:3000`** in your browser. (Backend CORS allows both `http://localhost:3000` and `http://127.0.0.1:3000`.)

---

## 🧪 Seeded Accounts & End-to-End Demo Walkthrough

Running `seed_demo.py` populates SQLite with 4 accounts and 2 realistic multi-milestone Indian freelance contracts (`₹12,000` D2C Skincare Landing Page & Hinglish Ad Copy, and `₹25,000` Fintech Brand Identity & UI Kit):

| Username | Email | Password | Role | Seeded State |
| --- | --- | --- | --- | --- |
| `demo_creator` | `demo@protru.in` | `password123` | `user` (Client) | `₹45,000` available, `₹33,000` locked in Paytm Reserve |
| `alex` | `alex@protru.in` | `123456` | `user` (Freelancer) | `₹6,500` available, `₹4,000` earned, active M2 & M3 milestones |
| `priya_studio` | `priya@protru.in` | `123456` | `user` (Studio) | `₹1,500` available, `AI_FLAGGED` & `DISPUTED` milestones |
| `protru_admin` | `admin@protru.in` | `admin123` | `admin` (Arbitrator) | Separate login at `/admin/login` for Dispute Desk |

### Suggested Live Demo Script
1. **Dynamic AI Scoping + Paytm Reserve Lock (as `@demo_creator`):**
   - Sign in on `/auth` using the 1-click `@demo_creator` button.
   - Click **Load Paytm Wallet** to demonstrate simulated `PTM_WLT_...` top-ups, or open **Create AI Milestone Contract**.
   - Test a single-deliverable brief (e.g., *"Need a CSV of 4 Bengaluru SaaS founders with name, company, role, and LinkedIn URL for ₹3,000"*) → Gemini generates **1 milestone (100%)** labeled `CSV`. Lock funds in `PTM_ESC_...` (`PENDING_ACCEPTANCE`).
2. **Freelancer Accept & Strict AI Auditing (as `@alex`):**
   - Sign in as `@alex` (`alex@protru.in` / `123456`), click **Accept Project & Start Work**, then test:
     - **Wrong file / unrelated content:** Upload an unrelated PDF or wrong file type → immediately `AI_FLAGGED` (`0–15/100`).
     - **Valid deliverable:** Upload a matching `.csv` / `.pdf` / `.png` / URL → Gemini scores `≥ 80` and transitions to `AWAITING_BUYER` with a live 48h countdown.
3. **Anti-Theft Protected Preview & Release (as `@demo_creator`):**
   - Switch back to `@demo_creator` (auto-refreshes every 8s or click **Refresh**).
   - Inspect the **Protected Escrow Preview** (masked CSV columns/rows or watermarked low-res image, zero download button).
   - Click **Approve & Release** (or **Simulate 48h Expiry**) → status becomes `RELEASED`, `@alex`'s Paytm Wallet is credited, and **Download Original Deliverable** unlocks.
4. **Overdue Deadline Controls (as `@demo_creator`):**
   - On a `LOCKED` milestone, click **Simulate Missed Deadline** → flips to `OVERDUE`. Test **Extend Deadline (+3 Days)** or **Close & Refund to Paytm Wallet**.
5. **Role-Locked Dispute Desk & AI Co-Judge (`/admin/login` → `/admin`):**
   - Sign in at `http://localhost:3000/admin/login` with `admin@protru.in` / `admin123`.
   - Review the seeded `DISPUTED` milestone (`M2: Component Library & Brand Deck PDF`), inspect the Gemini Co-Judge's `65% / 35%` suggestion, adjust the **0–100% split slider**, and click **Confirm Custom Split**.

---

## 📡 REST API Reference

Base URL: `http://127.0.0.1:8000/api`  
Protected routes accept `Authorization: Bearer <token>` (or `X-User-Id` header fallback for local testing; `/preview-image` and `/download` also accept `?token=<jwt>`).

| Category | Method & Endpoint | Description |
| --- | --- | --- |
| **Auth** | `POST /api/auth/register` | Register a new `role="user"` account and return JWT |
| **Auth** | `POST /api/auth/login` | Authenticate user and return JWT + profile (`role`) |
| **Users** | `GET /api/users/me` | Fetch current user profile & Paytm Wallet balances |
| **Users** | `GET /api/users/search?username=...` | Verify if a target freelancer `@username` exists |
| **Wallet** | `POST /api/wallet/paytm-topup` | Simulate loading INR via Paytm Wallet (PPI) or UPI Reserve Pay (`PTM_WLT_...`) |
| **Wallet** | `POST /api/wallet/demo-topup` | Alias for instant simulated Paytm Wallet credit |
| **Wallet** | `GET /api/wallet/transactions` | Fetch user's simulated Paytm Wallet & Reserve ledger history |
| **AI** | `POST /api/ai/generate-contract` | Generate 1–4 milestone agreement JSON from English/Hinglish brief via Gemini 2.5 Flash |
| **Agreements** | `POST /api/contracts` *(or `/api/agreements`)* | Lock funds in Paytm Reserve (`PTM_ESC_<id>`) in `PENDING_ACCEPTANCE` |
| **Agreements** | `GET /api/contracts` *(or `/api/agreements`)* | List `as_buyer` (with anti-theft `protected_preview`) & `as_freelancer` |
| **Agreements** | `POST /api/agreements/{id}/accept` *(or `/api/contracts/...`)* | Freelancer accepts agreement (`ACTIVE`) and starts `due_at` deadlines |
| **Agreements** | `POST /api/agreements/{id}/decline` *(or `/reject`)* | Freelancer declines (`DECLINED`) and atomically refunds buyer |
| **Milestones** | `POST /api/milestones/{id}/submit` *(or `/audit`)* | Freelancer uploads URL/File/Notes → Pre-AI Gate → live Gemini 2.5 Flash audit (503 if unavailable) |
| **Milestones** | `GET /api/milestones/{id}/preview-image` | Serve low-res watermarked JPEG preview for visual deliverables |
| **Milestones** | `GET /api/milestones/{id}/download` | Download original file (`403 Forbidden` to buyer until `RELEASED`) |
| **Milestones** | `POST /api/milestones/{id}/approve` | Buyer approves & releases milestone funds to freelancer's Paytm Wallet |
| **Milestones** | `POST /api/milestones/{id}/simulate-expiry` | Demo helper: simulates 48h window expiry and releases funds (`RELEASED`) |
| **Milestones** | `POST /api/milestones/{id}/simulate-missed-deadline` | Demo helper: shifts `due_at` into the past and flips status to `OVERDUE` |
| **Milestones** | `POST /api/milestones/{id}/extend-deadline` | Buyer extends `OVERDUE` milestone (`extra_days`) back to `LOCKED` |
| **Milestones** | `POST /api/milestones/{id}/close-overdue` | Buyer closes `OVERDUE` milestone (`refund` or `dispute`) |
| **Milestones** | `POST /api/milestones/{id}/dispute` | Escalate milestone to `DISPUTED` and run Gemini AI Co-Judge |
| **Milestones** | `POST /api/milestones/{id}/respond-dispute` | Freelancer submits counter-statement and refreshes AI Co-Judge |
| **Admin** | `POST /api/admin/login` | Dedicated Dispute Desk Admin login (enforces `role == "admin"`) |
| **Admin** | `GET /api/admin/disputes` | List live SQLite `DISPUTED` milestones (`role == "admin"` required) |
| **Admin** | `POST /api/admin/disputes/{id}/resolve` | Confirm 0–100% split (`freelancer_pct`) & settle both wallets (`role == "admin"` required) |

---

## 📚 Internal Documentation

- [`docs/project.md`](./docs/project.md) — Core product identity and user journey
- [`docs/api_contracts.md`](./docs/api_contracts.md) — Base API specification
- [`docs/design.md`](./docs/design.md) — Architectural typography and layout specs
- [`docs/agent_instructions.md`](./docs/agent_instructions.md) — Multi-agent ownership and local rules
