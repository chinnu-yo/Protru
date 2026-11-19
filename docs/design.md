# Protru — Design System & UI Guidelines

## 1. Visual Direction (Anti-Slop Fintech Precision)
- **Aesthetic:** Inspired by Stripe, Linear, and Swiss architectural typography. High-contrast, crisp grid borders, generous whitespace, zero generic neon gradients or cluttered cards.
- **Theme:** Light-mode primary workspace (`#FAFAFA` canvas, `#FFFFFF` elevated surfaces) with deep obsidian ink (`#09090B`) and electric cobalt (`#2563EB`) for primary trust actions.

## 2. Color Tokens
- **Canvas Background:** `#FAFAFA`
- **Card / Surface:** `#FFFFFF` with `1px solid #E4E4E7` border
- **Primary Text:** `#09090B` (Zinc-950)
- **Secondary Text:** `#52525B` (Zinc-600)
- **Brand Primary (Trust Cobalt):** `#2563EB` (Hover: `#1D4ED8`)
- **Escrow Locked Status:** `#D97706` text on `#FEF3C7` pill badge
- **Verified / Released Status:** `#059669` text on `#D1FAE5` pill badge
- **Disputed Status:** `#DC2626` text on `#FEE2E2` pill badge

## 3. Typography
- **Display & Headings:** `Space Grotesk` (tight tracking `-0.02em`, bold weights)
- **Body & UI:** `Inter`
- **Financial Figures & Contract IDs:** `JetBrains Mono` (tabular numerals `tabular-nums` for all INR balances)

## 4. Required Pages & Components
1. **Landing Page (`/`):**
   - Top Navbar: **Protru** geometric wordmark + `Sign In` / `Get Started` buttons.
   - Hero Section: *"Turn Informal Handshakes into Guaranteed Payouts"* + interactive visual preview of an AI-locked escrow contract.
   - How It Works (3 architectural columns): `01. AI Scopes Terms` -> `02. Vault Locks Funds` -> `03. Instant Release`.
   - Live Stats Bar: `44% Scam Reduction`, `0% Marketplace Commission`, `Instant UPI/Wallet Settlement`.
2. **Auth Page (`/auth`):** Clean split-screen layout with Toggle between Login and Register (`username`, `email`, `password`).
3. **Main Dashboard (`/dashboard`):**
   - **Top Header:** User `@username` pill, **Add Funds (Razorpay)** primary CTA, and link to **Admin Dispute Desk (`/admin`)**.
   - **Wallet Strip (3 clean metric blocks):** `Available Balance (₹)`, `Locked in Escrow (₹)`, `Total Earned (₹)`.
   - **Action Bar:** `+ Create AI Contract` button opening a slide-over drawer or modal.
   - **Tabbed Contract Ledger:**
     - *As Client (Outgoing)*
     - *As Freelancer (Incoming)*
     - *Completed & Disputed*
   - **Contract Card Anatomy:** Contract ID (`#PRT-104`), Title, Counterparty `@username`, Amount in `JetBrains Mono`, Status Badge, Expandable AI-generated Deliverables checklist, and contextual Action Buttons (`Accept`, `Request Release`, `Approve & Release`, `Raise Dispute`).
4. **Admin Resolution Desk (`/admin`):**
   - Lists all `DISPUTED` contracts with dispute reason, buyer/freelancer usernames, locked amount, and two resolution triggers: **Award Freelancer** vs. **Refund Buyer**.