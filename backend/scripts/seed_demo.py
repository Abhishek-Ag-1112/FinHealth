"""
Seed script — creates demo data for hackathon demo.

Creates:
- Demo user: demo@msme.com / Demo@1234
- MSME profile: Ramesh Kirana Store
- Active consent for all 4 data sources
- 3 historical scores showing improvement

Run: python -m scripts.seed_demo
"""

import sys
from pathlib import Path
from datetime import datetime, timedelta, timezone

# Add parent to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.database import get_db
from app.services.auth_service import hash_password, generate_totp_secret, get_totp_uri
from app.services.encryption_service import get_encryption_service


def seed():
    """Seed demo data."""
    db = get_db()
    enc = get_encryption_service()

    print("🌱 Seeding demo data...")

    # ── 1. Create demo user ─────────────────────────────

    totp_secret = generate_totp_secret()
    totp_uri = get_totp_uri(totp_secret, "demo@msme.com")

    # Check if user exists
    existing = db.table("users").select("id").eq("email", "demo@msme.com").execute()
    if existing.data:
        user_id = existing.data[0]["id"]
        print(f"  ✓ Demo user already exists: {user_id}")
    else:
        result = db.table("users").insert({
            "email": "demo@msme.com",
            "hashed_password": hash_password("Demo@1234"),
            "role": "MSME_OWNER",
            "totp_secret": totp_secret,
            "is_2fa_enabled": True,
        }).execute()
        user_id = result.data[0]["id"]
        print(f"  ✓ Created demo user: {user_id}")

    print(f"  📱 TOTP Secret: {totp_secret}")
    print(f"  📱 TOTP URI: {totp_uri}")
    print(f"  📧 Email: demo@msme.com")
    print(f"  🔑 Password: Demo@1234")

    # ── 2. Create MSME profile ──────────────────────────

    existing_msme = db.table("msme_profiles").select("id").eq("owner_user_id", user_id).execute()
    if existing_msme.data:
        msme_id = existing_msme.data[0]["id"]
        print(f"  ✓ MSME profile already exists: {msme_id}")
    else:
        pan_encrypted = enc.encrypt("ABCDE1234F")
        result = db.table("msme_profiles").insert({
            "owner_user_id": user_id,
            "business_name": "Ramesh Kirana Store",
            "gstin": "27ABCDE1234F1Z5",
            "pan_encrypted": pan_encrypted,
            "business_type": "retail",
            "is_active": True,
        }).execute()
        msme_id = result.data[0]["id"]
        print(f"  ✓ Created MSME profile: {msme_id}")

    # ── 3. Create consent records ───────────────────────

    now = datetime.now(timezone.utc)
    data_sources = ["AA", "GST", "UPI", "EPFO"]

    for source in data_sources:
        existing_consent = db.table("consent_records").select("id").eq(
            "msme_id", msme_id
        ).eq("data_source", source).eq("status", "ACTIVE").execute()

        if not existing_consent.data:
            db.table("consent_records").insert({
                "msme_id": msme_id,
                "data_source": source,
                "consent_given_at": now.isoformat(),
                "consent_expires_at": (now + timedelta(days=365)).isoformat(),
                "purpose": "Financial health score computation",
                "status": "ACTIVE",
            }).execute()

    print(f"  ✓ Consent records for: {', '.join(data_sources)}")

    # ── 4. Insert historical scores ─────────────────────

    # 3 months of improving scores
    historical_scores = [
        {
            "months_ago": 3,
            "composite_score": 612.50,
            "cash_flow_score": 55.0,
            "gst_compliance_score": 62.0,
            "upi_velocity_score": 48.0,
            "epfo_score": 58.0,
            "debt_ratio_score": 52.0,
            "default_probability": 0.4792,
            "claude_explanation": (
                "Your Financial Health Score of 613 places you in the Medium Risk category. "
                "While this means lenders may require additional documentation, it's a solid "
                "starting point for building credit.\n\n"
                "Your GST compliance (62/100) shows regular filing habits, which lenders "
                "value highly. Your EPFO contributions are also consistent.\n\n"
                "To improve: 1) Increase your UPI transaction volume to demonstrate customer "
                "traction. 2) Reduce your EMI-to-revenue ratio below 25% by paying down "
                "existing loans."
            ),
        },
        {
            "months_ago": 2,
            "composite_score": 685.00,
            "cash_flow_score": 65.0,
            "gst_compliance_score": 72.0,
            "upi_velocity_score": 58.0,
            "epfo_score": 68.0,
            "debt_ratio_score": 62.0,
            "default_probability": 0.3583,
            "claude_explanation": (
                "Your score has improved to 685 — a 72-point jump! You're now in the "
                "Medium Risk category, approaching the Low Risk threshold at 750.\n\n"
                "Your GST compliance has strengthened to 72/100, and cash flow stability "
                "improved significantly. These trends signal growing business health.\n\n"
                "To keep improving: 1) Maintain 100% on-time GST filing for the next 3 months. "
                "2) Diversify your customer base — aim for 20+ unique UPI payers monthly."
            ),
        },
        {
            "months_ago": 1,
            "composite_score": 741.25,
            "cash_flow_score": 76.0,
            "gst_compliance_score": 85.0,
            "upi_velocity_score": 70.0,
            "epfo_score": 75.0,
            "debt_ratio_score": 72.0,
            "default_probability": 0.2646,
            "claude_explanation": (
                "Excellent progress! Your score of 741 puts you just 9 points away from "
                "the Low Risk category. At this level, you'll qualify for competitive "
                "loan rates.\n\n"
                "Your GST compliance (85/100) is now your strongest pillar, and your "
                "cash flow stability has improved by 21 points in 3 months.\n\n"
                "Final push: 1) Keep your bank balance above 2x monthly revenue. "
                "2) File GST before the 11th of each month to hit 90+ compliance."
            ),
        },
    ]

    for score_data in historical_scores:
        computed_at = now - timedelta(days=score_data["months_ago"] * 30)

        db.table("health_scores").insert({
            "msme_id": msme_id,
            "composite_score": score_data["composite_score"],
            "cash_flow_score": score_data["cash_flow_score"],
            "gst_compliance_score": score_data["gst_compliance_score"],
            "upi_velocity_score": score_data["upi_velocity_score"],
            "epfo_score": score_data["epfo_score"],
            "debt_ratio_score": score_data["debt_ratio_score"],
            "default_probability": score_data["default_probability"],
            "shap_values": {
                "gst_compliance_rate": -0.15,
                "emi_to_revenue_ratio": 0.12,
                "upi_inflow_ratio": -0.08,
                "cash_inflow_volatility": 0.06,
                "monthly_revenue": -0.05,
            },
            "claude_explanation": score_data["claude_explanation"],
            "model_version": "v1.0",
            "computed_at": computed_at.isoformat(),
        }).execute()

    print(f"  ✓ Inserted {len(historical_scores)} historical scores (showing improvement)")

    print("\n✅ Demo data seeded successfully!")
    print(f"\n📋 Summary:")
    print(f"   User:     demo@msme.com / Demo@1234")
    print(f"   MSME ID:  {msme_id}")
    print(f"   TOTP:     {totp_secret}")
    print(f"   Scores:   {', '.join(str(s['composite_score']) for s in historical_scores)}")


if __name__ == "__main__":
    seed()
