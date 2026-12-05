"""Indian Insurance Market Pulse & 3-Tier IRDAI Claim Dispute Escalation Engine."""

from __future__ import annotations

from typing import Any

from app.integrations.lakehouse_repo import LakehouseRepository, get_lakehouse_repo


def get_market_pulse_feed(
    category: str = "all",
    repo: LakehouseRepository | None = None,
) -> dict[str, Any]:
    """Return latest 2024-2026 IRDAI regulatory & market shifts with consumer impact badges."""
    repo = repo or get_lakehouse_repo()
    updates = repo.list_market_pulse(category=category)
    return {
        "category_filter": category,
        "data_source": repo.backend_source,
        "total_updates": len(updates),
        "updates": updates,
    }


def generate_dispute_escalation_dossier(payload: dict[str, Any]) -> dict[str, Any]:
    """Generate a structured 3-Tier IRDAI Claim Escalation Dossier (GRO -> Bima Bharosa -> Ombudsman)."""
    insurer = payload["insurer_name"]
    category = payload.get("policy_category", "health")
    claim_amount = float(payload["claim_amount_inr"])
    reason = payload["rejection_or_deduction_reason"]
    tier = payload.get("dispute_tier", "tier1_gro")
    clause = payload.get("cited_policy_clause") or "Customer Information Sheet (CIS) & Policy Schedule Coverage Clause"
    days_since = int(payload.get("days_since_rejection", 10))
    discharge_delay_hours = payload.get("discharge_delay_hours")

    # Determine statutory SLA citations
    statutory_citations = [
        "IRDAI (Protection of Policyholders' Interests) Regulations, 2024",
    ]
    if category == "health":
        statutory_citations.append(
            "IRDAI Master Circular on Health Insurance Business (May 2024): 1-hour cashless pre-auth, 3-hour final discharge approval, 60-month moratorium cap."
        )
    if discharge_delay_hours is not None and float(discharge_delay_hours) > 3.0:
        statutory_citations.append(
            f"DISCHARGE PENALTY TRIGGERED: Discharge delayed by {float(discharge_delay_hours):.1f} hours (>3-hour IRDAI limit). "
            "Extra hospital overstay charges MUST be borne by the insurer from shareholder funds."
        )

    ombudsman_eligible = claim_amount <= 5000000 and days_since <= 365
    tier_metadata = {
        "tier1_gro": {
            "authority": f"Grievance Redressal Officer (GRO) — {insurer}",
            "sla_ack_days": 3,
            "sla_resolution_days": 14,
            "cost_inr": 0,
            "portal": f"Official GRO email / grievance portal of {insurer}",
        },
        "tier2_bima_bharosa": {
            "authority": "IRDAI Bima Bharosa (Integrated Grievance Management System)",
            "sla_ack_days": 3,
            "sla_resolution_days": 30,
            "cost_inr": 0,
            "portal": "https://bimabharosa.irdai.gov.in | Toll-Free: 155255 / 1800-4254-732",
        },
        "tier3_ombudsman": {
            "authority": "Office of the Insurance Ombudsman (Council for Insurance Ombudsmen / Bima Lokpal)",
            "sla_ack_days": 7,
            "sla_resolution_days": 90,
            "cost_inr": 0,
            "portal": "https://www.cioins.co.in (Free filing; binding award up to ₹50,00,000; ₹5,000/day insurer delay penalty after 30 days)",
        },
    }[tier]

    draft_subject = (
        f"Formal Grievance / Reconsideration Request — Unjustified {category.title()} Claim "
        f"Rejection/Deduction of ₹{claim_amount:,.0f} ([INSERT_POLICY_NO] / [INSERT_CLAIM_NO])"
    )

    draft_letter = f"""To,
{tier_metadata["authority"]}

Subject: {draft_subject}

Dear Sir / Madam,

I am writing to formally contest the rejection / partial deduction of my {category} insurance claim amounting to ₹{claim_amount:,.0f} under Policy No. [INSERT_POLICY_NO] (Claim No. [INSERT_CLAIM_NO]).

1. SUMMARY OF DISPUTED REASON:
The insurer/TPA has cited: "{reason}"

2. POLICY & REGULATORY GROUNDS FOR RECONSIDERATION:
- Relevant Policy Clause: {clause}
- Regulatory Mandate: {"; ".join(statutory_citations)}
- The denial/deduction fails to establish a valid exclusion backed by objective clinical/surveyor evidence under the governing Customer Information Sheet (CIS) and IRDAI 2024 Master Circular.

3. RELIEF SOUGHT:
- Re-evaluate and settle the legitimate claim amount of ₹{claim_amount:,.0f} in full within {tier_metadata["sla_resolution_days"]} days.
- Provide a written, clause-cited itemized justification for every rupee withheld, failing which I shall escalate this matter immediately to {"IRDAI Bima Bharosa (155255) and the Insurance Ombudsman (Bima Lokpal)" if tier == "tier1_gro" else "the Insurance Ombudsman / Consumer Disputes Redressal Commission"}.

Yours faithfully,
[INSERT_NAME_LOCALLY_BEFORE_SENDING]
Policy No.: [INSERT_POLICY_NO]
Claim No.: [INSERT_CLAIM_NO]
Date: [INSERT_DATE]
"""

    checklist = [
        "Copy of Policy Schedule + Customer Information Sheet (CIS)",
        "Written Rejection / Partial Deduction Letter with claim reference number",
        "Itemized Hospital Final Bill + Discharge Summary + Treating Doctor's Certificate (or Motor Surveyor Report & Workshop Estimate)",
        "Proof of prior GRO representation & 14/30-day lapse (required before Tier 2 / Tier 3 escalation)",
        "Cancelled cheque / NEFT bank details for claim payout",
    ]

    return {
        "dispute_tier": tier,
        "authority_details": tier_metadata,
        "ombudsman_eligibility": {
            "eligible": ombudsman_eligible,
            "max_claim_cap_inr": 5000000,
            "filing_window_days": 365,
            "note": (
                "Eligible for free, binding Insurance Ombudsman adjudication (up to ₹50L within 1 year of rejection)."
                if ombudsman_eligible
                else (
                    "Claim exceeds ₹50 lakh Ombudsman cap — escalate via IRDAI Bima Bharosa + National/State Consumer Commission (NCDRC/SCDRC)."
                    if claim_amount > 5000000
                    else "Over 1 year elapsed since rejection — verify limitation exception or consult Consumer Commission."
                )
            ),
        },
        "statutory_citations_applied": statutory_citations,
        "draft_subject": draft_subject,
        "draft_letter_template": draft_letter.strip(),
        "evidence_bundle_checklist": checklist,
        "privacy_note": "Notice placeholders like [INSERT_POLICY_NO] — fill personal identifiers locally before emailing so zero PII touches WhatsInPolicy servers.",
    }
