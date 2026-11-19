# Protru — Protocol for Trust (MVP Prototype)

## 1. Core Identity & Mission
- **Project Name:** Protru (Protocol for Trust)
- **Tagline:** Turning informal handshakes into guaranteed payouts.
- **Objective:** A functional, local-first peer-to-peer escrow web application demonstrating AI-powered contract scoping, wallet funding via Razorpay Test Mode, milestone escrow locking, release requests, and admin dispute resolution.

## 2. Tech Stack & Constraints
- **Frontend:** Next.js 14+ (App Router), TypeScript, Tailwind CSS, Lucide Icons.
- **Backend:** Python 3.11+, FastAPI, SQLAlchemy (Async or Sync), SQLite (`protru.db`), Pydantic v2.
- **Payments:** Razorpay Python SDK & Checkout.js (Test Mode).
- **AI Engine:** `google-genai` Python SDK using `gemini-3.8-flash` (with structured JSON output).
- **Auth:** Simple JWT or Session-based auth (`username`, `email`, `password`). Every user has dual-role capabilities (can act as Buyer or Freelancer on any transaction).

## 3. Core User Journey & State Machine
1. **Onboarding:** User visits the Protru Landing Page -> Registers (`username`, `email`, `password`) -> Lands on Dashboard (`available_balance: 0`, `escrow_locked: 0`).
2. **Wallet Top-up:** User clicks **Add Funds** -> Enters INR amount -> Completes Razorpay Test Mode popup -> Backend verifies signature -> `available_balance` increases immediately.
3. **AI Contract Creation:**
   - Buyer enters raw project requirements in plain text + target Freelancer `@username`.
   - Gemini AI converts the text into a structured contract (`title`, `scope_summary`, `deliverables[]`, `deadline`, `amount_inr`).
   - Buyer reviews/edits fields and clicks **Sign & Lock Funds**.
   - System checks `buyer.available_balance >= amount_inr`, deducts `amount_inr` from `buyer.available_balance`, adds it to `buyer.escrow_locked`, and creates contract in `PENDING_ACCEPTANCE` state.
4. **Freelancer Acceptance:**
   - Freelancer sees contract under **Incoming Requests** -> Clicks **Accept Contract** (`IN_PROGRESS`) or **Reject** (refunds Buyer's `available_balance`).
5. **External Execution & Payout Request:**
   - Work happens externally (off-platform).
   - Once finished, Freelancer clicks **Request Fund Release** -> State changes to `RELEASE_REQUESTED`.
6. **Approval or Admin Dispute:**
   - **Approve & Release:** Buyer clicks **Approve & Release** -> `buyer.escrow_locked` decreases by `amount_inr`, `freelancer.available_balance` increases by `amount_inr` -> State: `COMPLETED`.
   - **Raise Issue:** Buyer clicks **Raise Dispute** -> Enters reason -> State changes to `DISPUTED`.
   - **Admin Resolution:** Any user can switch to or access `/admin` (or Admin Dispute tab) to resolve `DISPUTED` contracts by clicking **Release to Freelancer** or **Refund to Buyer**.