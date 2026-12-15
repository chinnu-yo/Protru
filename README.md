# Protru — Protocol for Trust

> **Turning informal handshakes into guaranteed payouts.**

Protru is a local-first, peer-to-peer escrow web application that combines **AI-powered contract scoping** (Google Gemini), **wallet funding via Razorpay Test Mode**, **deterministic milestone escrow locking**, and **neutral dispute arbitration**.

---

## Table of Contents

- [Demo & Screenshots](#-demo--screenshots)
- [Core Features](#-core-features)
- [Escrow State Machine](#-escrow-state-machine)
- [Tech Stack & Design System](#-tech-stack--design-system)
- [Project Structure](#-project-structure)
- [Setup & Installation](#-setup--installation)
  - [1. Prerequisites](#1-prerequisites)
  - [2. Environment Variables](#2-environment-variables)
  - [3. Backend Setup (FastAPI + SQLite)](#3-backend-setup-fastapi--sqlite)
  - [4. Frontend Setup (Next.js)](#4-frontend-setup-nextjs)
- [Seeded Accounts & Quick Testing Walkthrough](#-seeded-accounts--quick-testing-walkthrough)
- [REST API Reference](#-rest-api-reference)
- [Internal Documentation](#-internal-documentation)

---

## 📸 Demo & Screenshots

> **Upload Instructions:** Place your screenshots inside [`docs/screenshots/`](./docs/screenshots/) using the filenames below (or drag-and-drop images directly into this section on GitHub).

### 1. Landing Page & Interactive Escrow Preview (`/`)
<!-- Replace with your screenshot: docs/screenshots/01-landing-page.png -->
![Landing Page](docs/screenshots/01-landing-page.png)
*Hero section, architectural 3-step workflow (`AI Scopes Terms` → `Vault Locks Funds` → `Instant Release`), and live contract preview.*

### 2. Authentication Split-Screen (`/auth`)
<!-- Replace with your screenshot: docs/screenshots/02-auth-page.png -->
![Authentication Page](docs/screenshots/02-auth-page.png)
*Login and registration flow with dual-role capabilities (every user can act as both Client/Buyer and Freelancer).*

### 3. Main Dashboard & Wallet Strip (`/dashboard`)
<!-- Replace with your screenshot: docs/screenshots/03-dashboard-wallet.png -->
![Dashboard and Wallet Strip](docs/screenshots/03-dashboard-wallet.png)
*Real-time wallet balances (`Available Balance`, `Locked in Escrow`, `Total Earned`) and tabbed contract ledger.*

### 4. Wallet Top-Up — Razorpay Test Mode & Demo Fallback
<!-- Replace with your screenshot: docs/screenshots/04-add-funds-modal.png -->
![Add Funds Modal](docs/screenshots/04-add-funds-modal.png)
*Razorpay Checkout.js Test Mode integration with HMAC-SHA256 signature verification and instant Quick Demo Top-Up fallback.*

### 5. AI Contract Generator Drawer (Gemini 2.5 Flash)
<!-- Replace with your screenshot: docs/screenshots/05-ai-contract-drawer.png -->
![AI Contract Drawer](docs/screenshots/05-ai-contract-drawer.png)
*Converts plain-English requirements into structured deliverables, deadlines, and INR milestones before locking funds in escrow.*

### 6. Milestone Lifecycle & Release Approval
<!-- Replace with your screenshot: docs/screenshots/06-contract-lifecycle.png -->
![Contract Lifecycle](docs/screenshots/06-contract-lifecycle.png)
*Freelancer acceptance, release requests, and buyer payout approval or dispute escalation.*

### 7. Admin Dispute Resolution Desk (`/admin`)
<!-- Replace with your screenshot: docs/screenshots/07-admin-dispute-desk.png -->
![Admin Dispute Resolution Desk](docs/screenshots/07-admin-dispute-desk.png)
*Arbitration queue displaying `DISPUTED` contracts with one-click **Award Freelancer** or **Refund Buyer** settlement.*

---

## ✨ Core Features

- **Dual-Role Accounts:** Every registered user can operate as either a **Buyer (Client)** or a **Freelancer** across different contracts without switching account types.
- **AI-Scoped Contracts (`gemini-2.5-flash`):** Buyers enter plain-text project requirements and a target `@username`. Google Gemini generates a structured JSON contract (`title`, `scope_summary`, `deliverables[]`, `deadline`, `amount_inr`) with a deterministic regex-based fallback if `GEMINI_API_KEY` is omitted or rate-limited.
- **Razorpay Test Mode + Demo Top-Up:** Fund wallets via Razorpay Checkout.js (`POST /api/wallet/create-order` + `POST /api/wallet/verify-payment` using HMAC-SHA256) or use the instant `POST /api/wallet/demo-topup` fallback for offline/live demos.
- **Atomic Escrow Ledger:** Creating a contract verifies `available_balance >= amount_inr`, transfers funds into `escrow_locked`, and records immutable `Transaction` ledger entries (`topup`, `demo_topup`, `escrow_lock`, `release`, `refund`).
- **Dispute Resolution Desk:** Buyers can escalate `IN_PROGRESS` or `RELEASE_REQUESTED` contracts to `DISPUTED` with a reason; `/admin` allows final arbitration between buyer and freelancer.

---

## 🔄 Escrow State Machine

```mermaid
stateDiagram-v2
    [*] --> PENDING_ACCEPTANCE : Buyer signs & locks funds
    PENDING_ACCEPTANCE --> IN_PROGRESS : Freelancer accepts
    PENDING_ACCEPTANCE --> REJECTED : Freelancer rejects (Refunds Buyer)
    IN_PROGRESS --> RELEASE_REQUESTED : Freelancer requests payout
    IN_PROGRESS --> DISPUTED : Buyer raises dispute
    RELEASE_REQUESTED --> COMPLETED : Buyer approves & releases funds
    RELEASE_REQUESTED --> DISPUTED : Buyer raises dispute
    DISPUTED --> RESOLVED_FREELANCER : Admin awards Freelancer
    DISPUTED --> RESOLVED_BUYER : Admin refunds Buyer
```

---

## 🛠 Tech Stack & Design System

### Backend (`/backend`)
- **Framework:** Python 3.11+, FastAPI, Uvicorn
- **Database & ORM:** SQLite (`protru.db`) with SQLAlchemy 2.0 (tables auto-created on startup)
- **Validation & Auth:** Pydantic v2 (`pydantic[email]`), JWT (`python-jose`), `bcrypt`
- **AI Engine:** `google-genai` SDK (`gemini-2.5-flash` with Pydantic structured JSON schema)
- **Payments:** Official `razorpay` Python SDK

### Frontend (`/frontend`)
- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling & Icons:** Tailwind CSS v4, Lucide React (`lucide-react`)
- **Payments UI:** Razorpay Checkout (`https://checkout.razorpay.com/v1/checkout.js`)
- **Visual Direction (Anti-Slop Fintech Precision):**
  - **Palette:** `#FAFAFA` canvas, `#FFFFFF` card surfaces (`1px solid #E4E4E7`), `#09090B` primary ink, `#2563EB` Trust Cobalt CTA, plus semantic status badges (Amber `#D97706`, Emerald `#059669`, Rose `#DC2626`).
  - **Typography:** `Space Grotesk` (headings), `Inter` (UI body), `JetBrains Mono` (`tabular-nums` for INR figures & contract IDs).

---

## 📁 Project Structure

```text
Protru/
├── backend/
│   ├── routers/
│   │   ├── admin.py             # GET /api/admin/disputes, POST /api/admin/disputes/{id}/resolve
│   │   ├── ai.py                # POST /api/ai/generate-contract
│   │   ├── auth.py              # Register, login, /users/me, /users/search + JWT/X-User-Id auth
│   │   ├── contracts.py         # Escrow contract creation & state transitions
│   │   └── wallet.py            # Razorpay order creation, HMAC verification, demo top-up
│   ├── services/
│   │   └── ai_contract.py       # Gemini 2.5 Flash structured generator + deterministic fallback
│   ├── database.py              # SQLite engine & SessionLocal dependency
│   ├── main.py                  # FastAPI entry point, CORS, lifespan seeding
│   ├── models.py                # User, Transaction, Contract, ContractStatus models
│   ├── requirements.txt         # Python dependencies
│   ├── .env.example             # Environment variable template
│   └── .env                     # Local secrets (gitignored)
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx         # Landing page (/)
│   │   │   ├── auth/page.tsx    # Login / Register split screen (/auth)
│   │   │   ├── dashboard/page.tsx # Wallet strip, tabs & contract ledger (/dashboard)
│   │   │   ├── admin/page.tsx   # Admin Dispute Resolution Desk (/admin)
│   │   │   ├── layout.tsx       # Google Fonts + Razorpay Checkout.js script
│   │   │   └── globals.css      # Tailwind v4 theme tokens
│   │   ├── components/
│   │   │   ├── dashboard/       # WalletStrip, AddFundsModal, CreateContractDrawer, ContractCard, DisputeModal
│   │   │   └── ui/              # Navbar, StatusBadge
│   │   ├── lib/                 # API client (api.ts) & localStorage auth helpers (auth.ts)
│   │   └── types/               # TypeScript definitions
│   ├── next.config.ts
│   └── package.json
├── docs/
│   ├── project.md               # Product vision & user journey
│   ├── api_contracts.md         # Shared REST API specification
│   ├── design.md                # UI/UX design tokens & page specs
│   ├── agent_instructions.md    # Multi-agent ownership & runtime rules
│   └── screenshots/             # Folder for uploaded demo screenshots
├── .gitignore
└── README.md
```

---

## 🚀 Setup & Installation

### 1. Prerequisites
- **Python 3.11+** (tested with Python 3.12)
- **Node.js 18+** (or 20+ LTS) and **npm**
- *(Optional)* A **Google Gemini API key** for live AI contract scoping (falls back cleanly if omitted)
- *(Optional)* **Razorpay Test Mode keys** (`rzp_test_...`) for live checkout testing (Quick Demo Top-Up works without keys)

---

### 2. Environment Variables

Create `backend/.env` from `backend/.env.example`:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:

```env
GEMINI_API_KEY=your_gemini_api_key_here
RAZORPAY_KEY_ID=rzp_test_your_key_here
RAZORPAY_KEY_SECRET=your_razorpay_secret_here
JWT_SECRET_KEY=change-me-in-production
```

*(Optional)* For the frontend, `src/lib/api.ts` defaults to `http://localhost:8000/api`. If your backend runs on a different host/port, create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

---

### 3. Backend Setup (FastAPI + SQLite)

From the project root:

```bash
cd backend

# Create and activate a virtual environment
python -m venv venv

# Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# macOS / Linux:
# source venv/bin/activate

# Install dependencies
python -m pip install -r requirements.txt

# Start the FastAPI server on port 8000
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

On startup, FastAPI automatically creates the SQLite tables in `protru.db` and seeds default test accounts.

Verify the backend is running:
- **API Health:** `http://localhost:8000/api/health`
- **Interactive Swagger Docs:** `http://localhost:8000/docs`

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

Open **`http://localhost:3000`** in your browser. (CORS on the backend is pre-configured for `http://localhost:3000`.)

---

## 🧪 Seeded Accounts & Quick Testing Walkthrough

When the backend boots, two test accounts are seeded automatically into SQLite:

| Username | Email | Password | Role in Demo |
| --- | --- | --- | --- |
| `alex` | `alex@protru.in` | `123456` | Default test freelancer |
| `demo_creator` | `demo@protru.in` | `password123` | Default demo creator |

### End-to-End Local Flow
1. **Sign Up / Log In as Buyer:** Visit `http://localhost:3000/auth` and register a new user (or log in with `demo@protru.in` / `password123`).
2. **Fund Wallet:** On `/dashboard`, click **Add Funds**, enter an amount (e.g., `₹5,000`), and complete either **Razorpay Test Mode** or **Quick Demo Top-Up**.
3. **Create AI Contract:** Click **+ Create AI Contract**, enter `@alex` as the freelancer handle, write a plain-text prompt (e.g., *"Need a 60s promo video edited with captions by Friday for 2500 rupees"*), click **Generate with AI**, review the structured terms, and click **Sign & Lock Funds**.
4. **Deliver & Request Release:** Log in as `alex@protru.in` (`123456`), open the **As Freelancer (Incoming)** tab, click **Accept Contract**, and then **Request Release**.
5. **Approve or Dispute:** Switch back to the Buyer account to click **Approve & Release** (credits `alex`'s `available_balance` and `total_earned`), or click **Raise Dispute** and resolve it at `http://localhost:3000/admin`.

---

## 📡 REST API Reference

Base URL: `http://localhost:8000/api`  
Protected routes accept `Authorization: Bearer <token>` (or `X-User-Id` header fallback for local testing).

| Category | Method & Endpoint | Description |
| --- | --- | --- |
| **Auth** | `POST /api/auth/register` | Register a new user and return JWT + user profile |
| **Auth** | `POST /api/auth/login` | Authenticate with email/password and return JWT |
| **Users** | `GET /api/users/me` | Fetch current user profile & balances |
| **Users** | `GET /api/users/search?username=...` | Verify if a target freelancer `@username` exists |
| **Wallet** | `POST /api/wallet/create-order` | Create a Razorpay order (paise) for wallet top-up |
| **Wallet** | `POST /api/wallet/verify-payment` | Verify Razorpay HMAC signature and credit wallet |
| **Wallet** | `POST /api/wallet/demo-topup` | Instant demo wallet credit fallback |
| **AI** | `POST /api/ai/generate-contract` | Generate structured contract JSON from raw text via Gemini 2.5 Flash |
| **Contracts** | `POST /api/contracts` | Lock buyer funds and create contract (`PENDING_ACCEPTANCE`) |
| **Contracts** | `GET /api/contracts` | List contracts split into `as_buyer` and `as_freelancer` |
| **Contracts** | `POST /api/contracts/{id}/accept` | Freelancer accepts (`IN_PROGRESS`) |
| **Contracts** | `POST /api/contracts/{id}/reject` | Freelancer rejects & refunds buyer (`REJECTED`) |
| **Contracts** | `POST /api/contracts/{id}/request-release` | Freelancer requests payout (`RELEASE_REQUESTED`) |
| **Contracts** | `POST /api/contracts/{id}/approve-release` | Buyer approves payout to freelancer (`COMPLETED`) |
| **Contracts** | `POST /api/contracts/{id}/dispute` | Buyer raises dispute with reason (`DISPUTED`) |
| **Admin** | `GET /api/admin/disputes` | List all contracts in `DISPUTED` state |
| **Admin** | `POST /api/admin/disputes/{id}/resolve` | Resolve dispute in favor of `"freelancer"` or `"buyer"` |

---

## 📚 Internal Documentation

- [`docs/project.md`](./docs/project.md) — Core identity, stack constraints, and user journey
- [`docs/api_contracts.md`](./docs/api_contracts.md) — Endpoint schemas and state transition contracts
- [`docs/design.md`](./docs/design.md) — Color tokens, typography, and component layout specs
- [`docs/agent_instructions.md`](./docs/agent_instructions.md) — Multi-agent boundaries and startup rules
