"""
Protru — Demo Seeding Script (Paytm SafePay x ProTru).
Run `python seed_demo.py` inside backend/ to reset protru.db with the latest
milestone schema and realistic Indian freelance escrow contracts.
"""

from datetime import datetime, timedelta, timezone

from database import Base, SessionLocal, engine
from models import (
    Contract,
    ContractStatus,
    Milestone,
    MilestoneStatus,
    Transaction,
    User,
)
from routers.auth import _hash_password


def seed_database(reset: bool = True) -> None:
    if reset:
        Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    now = datetime.now(timezone.utc)

    try:
        # 1. Seed Users (Paytm Wallet + Reserve Pay balances + Dedicated Admin)
        buyer = User(
            username="demo_creator",
            email="demo@protru.in",
            hashed_password=_hash_password("password123"),
            role="user",
            available_balance=45000.0,
            escrow_locked=33000.0,  # 5k + 3k (Contract 1) + 10k + 15k (Contract 2)
            total_earned=0.0,
        )
        alex = User(
            username="alex",
            email="alex@protru.in",
            hashed_password=_hash_password("123456"),
            role="user",
            available_balance=6500.0,
            escrow_locked=0.0,
            total_earned=4000.0,
        )
        priya = User(
            username="priya_studio",
            email="priya@protru.in",
            hashed_password=_hash_password("123456"),
            role="user",
            available_balance=1500.0,
            escrow_locked=0.0,
            total_earned=0.0,
        )
        admin = User(
            username="protru_admin",
            email="admin@protru.in",
            hashed_password=_hash_password("admin123"),
            role="admin",
            available_balance=0.0,
            escrow_locked=0.0,
            total_earned=0.0,
        )
        db.add_all([buyer, alex, priya, admin])
        db.flush()

        # 2. Contract 1: ₹12,000 D2C Skincare Landing Page & Hinglish Ad Copy
        c1 = Contract(
            buyer_id=buyer.id,
            freelancer_id=alex.id,
            title="D2C Skincare Landing Page & Hinglish Ad Copy",
            scope_summary=(
                "High-converting mobile-first Shopify landing page for an Indian Vitamin-C serum launch, "
                "complete with Hinglish Meta ad copy, dermatologist trust badges, and UPI COD checkout prompts."
            ),
            revision_limit=2,
            deliverables=[
                "M1: Hinglish Ad Copy & Wireframe Spec (33% · ₹4,000)",
                "M2: Live Responsive Landing Page URL (42% · ₹5,000)",
                "M3: Meta Pixel & Ad Creative Handover (25% · ₹3,000)",
            ],
            deadline="7 business days from escrow lock",
            amount_inr=12000.0,
            paytm_ref_id="PTM_ESC_1",
            status=ContractStatus.ACTIVE,
        )
        db.add(c1)
        db.flush()

        c1_m1 = Milestone(
            contract_id=c1.id,
            order_index=1,
            title="M1: Hinglish Ad Copy & Wireframe Spec",
            deliverable_type="DOCX",
            deliverable_description="Submit 3 Hinglish Meta ad hooks, hero section copy, and mobile wireframe flow.",
            acceptance_criteria=[
                "Includes 3 distinct Hinglish ad hooks tailored for Tier-1/Tier-2 Indian buyers",
                "Hero section clearly highlights key ingredients, price in INR, and primary CTA",
                "Zero placeholder or Lorem Ipsum text anywhere in the document",
            ],
            amount_percent=33,
            amount_inr=4000.0,
            deadline_days=3,
            due_at=now - timedelta(days=1),
            review_window_hours=48,
            status=MilestoneStatus.RELEASED,
            submission_notes="Submitted final Hinglish ad hooks + hero wireframe copy doc.",
            submission_content_preview="Hook 1: 'Glowing skin ab ₹499 mein — zero sticky feel!' | Hero CTA: 'Claim 20% Off + Free Paytm Cashback'",
            submitted_at=now - timedelta(days=3),
            ai_score=94,
            ai_audit_report={
                "score": 94,
                "passed": True,
                "checked_items": [
                    {
                        "criterion": "Includes 3 distinct Hinglish ad hooks tailored for Tier-1/Tier-2 Indian buyers",
                        "met": True,
                        "evidence": "Found 3 localized Hinglish hooks referencing INR pricing and humid weather.",
                    },
                    {
                        "criterion": "Hero section clearly highlights key ingredients, price in INR, and primary CTA",
                        "met": True,
                        "evidence": "Hero block specifies 15% Vitamin-C, ₹499 launch price, and primary CTA.",
                    },
                    {
                        "criterion": "Zero placeholder or Lorem Ipsum text anywhere in the document",
                        "met": True,
                        "evidence": "Full production copy verified across all sections.",
                    },
                ],
                "missing_items": [],
                "verdict_summary": "All 3 objective criteria met with localized Indian D2C copy. Funds released to freelancer.",
            },
            released_at=now - timedelta(days=2),
        )

        c1_m2 = Milestone(
            contract_id=c1.id,
            order_index=2,
            title="M2: Live Responsive Landing Page Deployment",
            deliverable_type="URL",
            deliverable_description="Deploy live responsive product page URL with INR pricing, reviews, and FAQ accordion.",
            acceptance_criteria=[
                "Publicly accessible HTTPS landing page URL loads cleanly",
                "Displays INR pricing, ingredient breakdown, and customer testimonials",
                "Includes interactive FAQ or checkout CTA above the fold",
            ],
            amount_percent=42,
            amount_inr=5000.0,
            deadline_days=5,
            due_at=now + timedelta(days=2),
            review_window_hours=48,
            status=MilestoneStatus.AWAITING_BUYER,
            submission_url="https://auraglow-d2c.vercel.app",
            submission_notes="Deployed staging URL with full mobile responsiveness and INR checkout CTA.",
            submission_content_preview="Title: AuraGlow 15% Vitamin-C Serum — ₹499 | Shop Now | Ingredients: Kakadu Plum, Niacinamide | 4.9★ Reviews",
            submitted_at=now - timedelta(hours=4),
            ai_score=89,
            auto_release_at=now + timedelta(hours=44),
            ai_audit_report={
                "score": 89,
                "passed": True,
                "checked_items": [
                    {
                        "criterion": "Publicly accessible HTTPS landing page URL loads cleanly",
                        "met": True,
                        "evidence": "Page title and full product markup extracted cleanly over HTTPS.",
                    },
                    {
                        "criterion": "Displays INR pricing, ingredient breakdown, and customer testimonials",
                        "met": True,
                        "evidence": "Observed ₹499 pricing, Kakadu Plum / Niacinamide breakdown, and verified review section.",
                    },
                    {
                        "criterion": "Includes interactive FAQ or checkout CTA above the fold",
                        "met": True,
                        "evidence": "Primary 'Buy Now via UPI' CTA and 5 FAQ items present.",
                    },
                ],
                "missing_items": [],
                "verdict_summary": "Deliverable passed strict AI audit (89/100). 48-hour buyer review window is active.",
            },
        )

        c1_m3 = Milestone(
            contract_id=c1.id,
            order_index=3,
            title="M3: Meta Pixel & Ad Creative Handover",
            deliverable_type="PDF",
            deliverable_description="Submit conversion tracking setup guide (PDF) and 4 export-ready ad banners.",
            acceptance_criteria=[
                "Documents Meta Pixel Purchase & AddToCart event verification",
                "Includes 4 ad creatives sized for Instagram Reels & Feed",
                "Provides final source handover checklist",
            ],
            amount_percent=25,
            amount_inr=3000.0,
            deadline_days=7,
            due_at=now + timedelta(days=4),
            review_window_hours=48,
            status=MilestoneStatus.LOCKED,
        )

        db.add_all([c1_m1, c1_m2, c1_m3])

        # 3. Contract 2: ₹25,000 Fintech Brand Identity & UI Kit (includes AI_FLAGGED + DISPUTED)
        c2 = Contract(
            buyer_id=buyer.id,
            freelancer_id=priya.id,
            title="Fintech Brand Identity & Paytm-Ready UI Kit",
            scope_summary=(
                "Complete visual identity system, Tailwind CSS design tokens, and interactive Figma/PDF brand book "
                "for an Indian consumer wealth-tech product."
            ),
            revision_limit=2,
            deliverables=[
                "M1: Logo System & Color Token Sheet (40% · ₹10,000)",
                "M2: Component Library & Brand Deck PDF (60% · ₹15,000)",
            ],
            deadline="10 business days from escrow lock",
            amount_inr=25000.0,
            paytm_ref_id="PTM_ESC_2",
            status=ContractStatus.DISPUTED,
            dispute_reason="Brand deck PDF omitted dark-mode accessibility contrast ratios and mobile nav specs.",
        )
        db.add(c2)
        db.flush()

        c2_m1 = Milestone(
            contract_id=c2.id,
            order_index=1,
            title="M1: Logo System & Color Token Sheet",
            deliverable_type="UI_IMAGE",
            deliverable_description="Upload primary logo lockups, monochrome variants, and hex color token sheet.",
            acceptance_criteria=[
                "Includes primary horizontal and icon-only logo variants",
                "Lists exact Hex codes for Primary Navy, Accent Cyan, and semantic status colors",
                "Shows minimum clear-space and contrast usage rules",
                "Free of watermarked stock mockups",
            ],
            amount_percent=40,
            amount_inr=10000.0,
            deadline_days=5,
            due_at=now + timedelta(days=3),
            review_window_hours=48,
            status=MilestoneStatus.AI_FLAGGED,
            submission_notes="Uploaded initial logo sheet draft for quick check.",
            submission_file_name="logo_draft_v1.png",
            submission_content_preview="Submitted draft containing primary wordmark only; semantic status hex table and clear-space rules missing.",
            submitted_at=now - timedelta(hours=12),
            ai_score=62,
            ai_audit_report={
                "score": 62,
                "passed": False,
                "checked_items": [
                    {
                        "criterion": "Includes primary horizontal and icon-only logo variants",
                        "met": True,
                        "evidence": "Both horizontal lockup and square icon mark appear in the layout.",
                    },
                    {
                        "criterion": "Lists exact Hex codes for Primary Navy, Accent Cyan, and semantic status colors",
                        "met": False,
                        "evidence": "Only primary blue hex code is visible; semantic Amber/Emerald/Rose tokens are absent.",
                    },
                    {
                        "criterion": "Shows minimum clear-space and contrast usage rules",
                        "met": False,
                        "evidence": "No clear-space grid or WCAG contrast guide included.",
                    },
                    {
                        "criterion": "Free of watermarked stock mockups",
                        "met": True,
                        "evidence": "Clean vector presentation without stock watermarks.",
                    },
                ],
                "missing_items": [
                    "Exact Hex codes for semantic status colors (Escrow Amber, Verified Emerald, Disputed Rose)",
                    "Minimum clear-space and WCAG contrast usage rules",
                ],
                "verdict_summary": "Score 62/100 (below 80 threshold). Funds remain locked; freelancer must add the missing color tokens and spacing guide.",
            },
        )

        c2_m2 = Milestone(
            contract_id=c2.id,
            order_index=2,
            title="M2: Component Library & Brand Deck PDF",
            deliverable_type="PDF",
            deliverable_description="Deliver complete UI component specs (buttons, cards, modals) and 12-page Brand Deck PDF.",
            acceptance_criteria=[
                "Covers Buttons, Input Fields, Ledger Cards, and Status Badges",
                "Includes typography scale (Space Grotesk + Inter + JetBrains Mono)",
                "Documents WCAG AA contrast ratios for all text/surface pairs",
                "Includes mobile responsive breakpoint rules",
            ],
            amount_percent=60,
            amount_inr=15000.0,
            review_window_hours=48,
            status=MilestoneStatus.DISPUTED,
            submission_file_name="fintech_brand_deck_v2.pdf",
            submission_notes="Uploaded 10-page Brand Deck PDF covering typography, buttons, ledger cards, and badges.",
            submission_content_preview=(
                "Brand Deck v2 (10 pages): Typography System (Space Grotesk, Inter, JetBrains Mono), "
                "Component Specs (Primary CTA, Escrow Ledger Card, Status Pills). Note: Mobile breakpoint grid and dark-mode contrast table omitted."
            ),
            submitted_at=now - timedelta(days=1),
            ai_score=74,
            ai_audit_report={
                "score": 74,
                "passed": False,
                "checked_items": [
                    {
                        "criterion": "Covers Buttons, Input Fields, Ledger Cards, and Status Badges",
                        "met": True,
                        "evidence": "All 4 core UI component groups are specified with padding and border radii.",
                    },
                    {
                        "criterion": "Includes typography scale (Space Grotesk + Inter + JetBrains Mono)",
                        "met": True,
                        "evidence": "Type hierarchy table defines heading, body, and tabular-numeral mono styles.",
                    },
                    {
                        "criterion": "Documents WCAG AA contrast ratios for all text/surface pairs",
                        "met": False,
                        "evidence": "No contrast ratio audit table found in the PDF.",
                    },
                    {
                        "criterion": "Includes mobile responsive breakpoint rules",
                        "met": False,
                        "evidence": "Only desktop 1280px artboards documented; mobile stacking rules missing.",
                    },
                ],
                "missing_items": [
                    "WCAG AA contrast ratio table",
                    "Mobile responsive breakpoint guidelines",
                ],
                "verdict_summary": "Score 74/100. Core visual components and typography were delivered, but contrast table and mobile breakpoints are missing.",
            },
            buyer_complaint=(
                "We needed the WCAG AA contrast matrix and mobile responsive layout specs before handing off to our Next.js engineers. "
                "Only 2 of the 4 acceptance criteria were fully delivered."
            ),
            freelancer_response=(
                "I delivered the entire desktop UI component library, typography scale, and 10-page brand deck. "
                "Happy to complete the mobile breakpoints or accept a proportional payout for the 74% completed work."
            ),
            ai_arbitration={
                "suggested_freelancer_pct": 65,
                "suggested_buyer_pct": 35,
                "reasoning": (
                    "The freelancer delivered substantial, usable work (full component specs and typography scale, scoring 74/100 in the AI audit), "
                    "satisfying 2 of 4 binary criteria. However, omitting WCAG contrast ratios and mobile breakpoints directly blocks engineering handoff, "
                    "justifying a 35% refund to the client."
                ),
                "key_facts": [
                    "AI Audit verified Buttons, Inputs, Ledger Cards, Status Badges, and Typography Scale (74/100)",
                    "WCAG AA contrast documentation and mobile breakpoint rules were omitted",
                    "Freelancer delivered 10-page deck and acknowledged willingness for proportional settlement",
                ],
            },
        )

        db.add_all([c2_m1, c2_m2])

        # 4. Seed Ledger Transactions
        txns = [
            Transaction(
                user_id=buyer.id,
                type="paytm_topup",
                amount=78000.0,
                paytm_ref_id="PTM_WLT_SEED001",
                description="Loaded ₹78,000.00 via Paytm UPI Reserve Pay",
            ),
            Transaction(
                user_id=buyer.id,
                type="paytm_reserve_lock",
                amount=12000.0,
                paytm_ref_id="PTM_ESC_1",
                description="Locked ₹12,000.00 in Paytm UPI Reserve Pay for D2C Skincare Landing Page & Hinglish Ad Copy",
            ),
            Transaction(
                user_id=alex.id,
                type="milestone_release",
                amount=4000.0,
                paytm_ref_id="PTM_REL_1",
                description="Released M1: Hinglish Ad Copy & Wireframe Spec",
            ),
            Transaction(
                user_id=buyer.id,
                type="paytm_reserve_lock",
                amount=25000.0,
                paytm_ref_id="PTM_ESC_2",
                description="Locked ₹25,000.00 in Paytm UPI Reserve Pay for Fintech Brand Identity & Paytm-Ready UI Kit",
            ),
        ]
        db.add_all(txns)
        db.commit()
        print("Seeded Protru Paytm SafePay demo database successfully!")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_database(reset=True)
