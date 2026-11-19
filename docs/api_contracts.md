# Protru — Shared REST API Contracts (Base URL: `http://localhost:8000/api`)

All protected routes accept `Authorization: Bearer <token>` (or `X-User-Id` header fallback for rapid local testing).

## 1. Auth & Users
- `POST /api/auth/register`
  - Body: `{ "username": "chinmay", "email": "c@test.com", "password": "secret" }`
  - Response `200`: `{ "token": "...", "user": { "id": 1, "username": "chinmay", "email": "c@test.com", "available_balance": 0, "escrow_locked": 0 } }`
- `POST /api/auth/login`
  - Body: `{ "email": "c@test.com", "password": "secret" }`
  - Response `200`: Same as register.
- `GET /api/users/me`
  - Response `200`: `{ "id": 1, "username": "chinmay", "available_balance": 5000.0, "escrow_locked": 1500.0, "total_earned": 0.0 }`
- `GET /api/users/search?username=alex`
  - Response `200`: `{ "exists": true, "id": 2, "username": "alex" }`

## 2. Wallet & Razorpay Test Mode
- `POST /api/wallet/create-order`
  - Body: `{ "amount_inr": 5000 }`
  - Response `200`: `{ "order_id": "order_test_123", "amount": 500000, "currency": "INR", "key_id": "rzp_test_..." }`
- `POST /api/wallet/verify-payment`
  - Body: `{ "razorpay_order_id": "...", "razorpay_payment_id": "...", "razorpay_signature": "...", "amount_inr": 5000 }`
  - Response `200`: `{ "status": "verified", "new_balance": 5000.0 }`
- `POST /api/wallet/demo-topup` *(Fallback if Razorpay key/network fails during live demo)*
  - Body: `{ "amount_inr": 5000 }`
  - Response `200`: `{ "status": "credited", "new_balance": 10000.0 }`

## 3. AI Contract Generator (Gemini)
- `POST /api/ai/generate-contract`
  - Body: `{ "raw_prompt": "Need a 60s promo video edited with captions by Friday for 2500 rupees" }`
  - Response `200`:
    ```json
    {
      "title": "60-Second Promotional Video Edit",
      "scope_summary": "Edit raw footage into a 60-second vertical/horizontal promo reel with synced captions and color grading.",
      "deliverables": [
        "1x 60-second 1080p MP4 master export",
        "Burned-in dynamic captions",
        "Up to 2 rounds of minor revisions"
      ],
      "deadline": "Friday, 6:00 PM",
      "amount_inr": 2500
    }
    ```

## 4. Escrow Contracts & State Transitions
- `POST /api/contracts` *(Buyer signs & locks funds immediately)*
  - Body: `{ "freelancer_username": "alex", "title": "...", "scope_summary": "...", "deliverables": ["..."], "deadline": "...", "amount_inr": 2500 }`
  - Logic: Deducts `amount_inr` from `buyer.available_balance`, adds to `buyer.escrow_locked`, sets status `PENDING_ACCEPTANCE`.
  - Response `201`: Contract object.
- `GET /api/contracts`
  - Response `200`: `{ "as_buyer": [...], "as_freelancer": [...] }`
- `POST /api/contracts/{id}/accept` *(Freelancer accepts -> `IN_PROGRESS`)*
- `POST /api/contracts/{id}/reject` *(Freelancer rejects -> refunds buyer -> `REJECTED`)*
- `POST /api/contracts/{id}/request-release` *(Freelancer finishes external work -> `RELEASE_REQUESTED`)*
- `POST /api/contracts/{id}/approve-release` *(Buyer approves -> transfers `amount_inr` from `buyer.escrow_locked` to `freelancer.available_balance` -> `COMPLETED`)*
- `POST /api/contracts/{id}/dispute` *(Buyer raises issue -> Body: `{ "reason": "..." }` -> `DISPUTED`)*

## 5. Admin Dispute Resolution
- `GET /api/admin/disputes`
  - Response `200`: `[ { "id": 1, "title": "...", "buyer_username": "...", "freelancer_username": "...", "amount_inr": 2500, "dispute_reason": "...", "status": "DISPUTED" } ]`
- `POST /api/admin/disputes/{id}/resolve`
  - Body: `{ "winner": "freelancer" }` *(or `"buyer"`)*
  - Logic: Unlocks `buyer.escrow_locked` and credits either `freelancer.available_balance` or `buyer.available_balance`. Sets status `RESOLVED_FREELANCER` or `RESOLVED_BUYER`.