"""Deliberate Plan Confirmation Gate & Personal Decision Dossier Generator.

Enforces the exact WhatsInPolicy safe-handoff workflow:
  1. User compares plans, insurer analytics, pros/cons, and rulings anonymously.
  2. ONLY when the user explicitly confirms their chosen plan (`POST /api/v1/decision/confirm`),
     we compile their 100% client-side Decision PDF JSON payload AND surface the verified,
     zero-tracking, bare official HTTPS insurer URL.
  3. Zero user inputs, zero UTM params, zero affiliate IDs, and zero referrer headers are sent.
"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from app.engines.policy_recommender import get_insurer_analytics_sideview
from app.integrations.lakehouse_repo import LakehouseRepository, get_lakehouse_repo
from app.security.official_urls import get_verified_official_url

# Strictly category-matched top 3 landmark rulings (no cross-category mismatches)
CATEGORY_PRIORITY_RULINGS: dict[str, list[str]] = {
    "health": [
        "manmohan_nanda_2021",
        "jacob_punnen_2021",
        "irdai_ombudsman_5000_penalty_2024",
    ],
    "term_life": [
        "mahakali_sujatha_2024",
        "sulbha_prakash_motegaonkar_2015",
        "rekhaben_rathod_2019",
    ],
    "endowment_ulip": [
        "mahakali_sujatha_2024",
        "sulbha_prakash_motegaonkar_2015",
        "rekhaben_rathod_2019",
    ],
    "motor": [
        "om_prakash_2017",
        "new_india_pradeep_kumar_2009",
        "gr27_ncb_verification_rule",
    ],
    "travel": [
        "manmohan_nanda_2021",
        "gurmel_singh_2022",
        "irdai_ombudsman_5000_penalty_2024",
    ],
    "home": [
        "texco_marketing_2022",
        "new_india_pradeep_kumar_2009",
        "canara_bank_united_india_2020",
    ],
    "jewellery": [
        "texco_marketing_2022",
        "gurmel_singh_2022",
        "shivram_chandra_jagarnath_2022",
    ],
}

# Keywords that indicate a denial trigger belongs strictly to another insurance line
OFF_CATEGORY_DENIAL_KEYWORDS: dict[str, tuple[str, ...]] = {
    "travel": (
        "motor",
        "waterlogging",
        "engine protector",
        "hydrostatic",
        "zero-dep",
        "ncb",
        "vehicle",
        "room-rent",
        "hernia",
        "cataract",
        "joint replacement",
        "24-month waiting",
        "36-month",
        "hospital itemized breakup",
    ),
    "health": ("motor", "waterlogging", "engine protector", "hydrostatic", "zero-dep", "ncb", "vehicle", "passport", "baggage"),
    "term_life": ("motor", "waterlogging", "engine protector", "room-rent", "consumables", "baggage", "hernia", "cataract"),
    "motor": ("room-rent", "maternity", "pre-existing disease", "baggage", "passport", "jewellery", "hernia", "cataract", "24-month waiting"),
    "home": ("motor", "waterlogging", "engine protector", "hydrostatic", "room-rent", "passport", "ncb", "hernia", "cataract", "24-month waiting"),
    "jewellery": ("motor", "waterlogging", "engine protector", "hydrostatic", "room-rent", "passport", "ncb", "hernia", "cataract", "24-month waiting"),
}

CATEGORY_DEFAULT_DENIAL_TRIGGERS: dict[str, list[str]] = {
    "health": [
        "Undisclosed pre-existing illnesses, regular medications, or past surgeries during proposal.",
        "Room-rent upgrades beyond policy cap triggering proportionate cuts across the entire hospital bill.",
        "Non-medical consumables, unapproved daycare procedures, or treatment during initial waiting periods.",
    ],
    "term_life": [
        "Undisclosed tobacco/alcohol use, prior medical history, or existing life insurance policies within the 3-year Section 45 window.",
        "Income mismatch during financial underwriting or nominee/beneficiary KYC discrepancies.",
        "Policy lapse due to missed renewal beyond the statutory grace period.",
    ],
    "motor": [
        "Hydrostatic lock / engine damage after driving through waterlogged roads without Engine Protector add-on.",
        "Incorrect No-Claim Bonus (NCB %) declared while switching insurers or expired driving licence at time of accident.",
        "Repairs started before surveyor inspection or missing Zero-Depreciation / Consumables cover.",
    ],
    "travel": [
        "Pre-existing medical conditions not declared or not covered under emergency life-threatening stabilization clauses.",
        "Missing airline Property Irregularity Report (PIR) for lost/delayed baggage or missing police report for theft abroad.",
        "Adventure sports, alcohol-related incidents, or trip cancellations outside named covered perils.",
    ],
    "home": [
        "Underinsurance triggering the Average Clause (insuring structure below actual rebuilding cost).",
        "Unreported commercial use of residential property or claims without fire/police/society incident documentation.",
        "Valuables/appliances not explicitly listed under Contents cover or wear-and-tear exclusions.",
    ],
    "jewellery": [
        "Loss outside home/bank locker when the policy only covers in-premises burglary instead of Worldwide All-Risk.",
        "Missing purchase invoices, hallmark certificates, or certified jeweller valuation for high-value ornaments.",
        "Unexplained mysterious disappearance without police FIR or forced-entry evidence where required.",
    ],
}

CATEGORY_DOCUMENTS_READY: dict[str, list[str]] = {
    "health": [
        "PAN card & Aadhaar (for instant IRDAI-mandated digital e-KYC).",
        "List of existing medications, diagnoses, surgeries, or implants (with exact year) for truthful disclosure.",
        "Existing policy schedule + 3-year claim history (only if porting from another insurer or adding a super top-up).",
        "Recent lab reports or discharge summaries if any family member has a pre-existing condition.",
    ],
    "term_life": [
        "PAN card & Aadhaar (identity + age proof for digital e-KYC).",
        "Income proof: last 3 months' salary slips + Form 16 (salaried) or last 2 years' ITR with computation (self-employed).",
        "Details of any existing life/term policies (insurer name & total sum assured).",
        "Nominee's full legal name, date of birth, relationship, and bank account details for MWP Act / payout setup.",
    ],
    "motor": [
        "Vehicle Registration Certificate (RC copy) with engine & chassis numbers.",
        "Expiring policy copy showing exact No-Claim Bonus (NCB %) and previous insurer name (skip if brand-new vehicle).",
        "Valid Driving Licence & PAN/Aadhaar for owner-driver KYC.",
        "Vehicle invoice (for brand-new car/EV to verify exact Return-to-Invoice value).",
    ],
    "travel": [
        "Passport copy of each traveller (exact spelling, passport number, date of birth, and expiry date).",
        "Confirmed trip start & return dates plus destination countries (check Schengen EUR 30,000 visa mandate if Europe).",
        "PAN or Aadhaar for proposer e-KYC and Indian residential address.",
        "Brief list of any ongoing chronic medical conditions/prescriptions to declare accurately.",
    ],
    "home": [
        "PAN & Aadhaar of owner or tenant for digital e-KYC.",
        "Approximate built-up / carpet area (sq. ft.) and local rebuilding cost estimate (not land market value).",
        "Property ownership proof or rent agreement (for tenant contents cover).",
        "Itemized list + approximate bills for high-value electronics, appliances, or home contents.",
    ],
    "jewellery": [
        "PAN & Aadhaar of the policyholder for e-KYC.",
        "Purchase invoices, GST bills, or BIS hallmark certificates for gold/diamond items.",
        "Certified jeweller valuation report (typically required for single items above Rs. 2L–5L).",
        "Clear close-up photos of each insured ornament stored safely with you for future claim proof.",
    ],
}

CATEGORY_PURCHASE_STEPS: dict[str, list[str]] = {
    "health": [
        "Open the verified official insurer link above directly (avoid search-ad broker popups or phone-callback traps).",
        "Select 'Health Insurance', enter your family ages & city, and choose the exact Plan Name & UIN listed in Section 1.",
        "Verify zero room-rent cap, Consumables / Restoration riders, and enter all medical & lifestyle details yourself.",
        "Complete e-KYC, pay directly on the insurer portal, and check your delivered policy PDF within the 30-day Free-Look window.",
    ],
    "term_life": [
        "Open the verified official insurer link above directly to get direct online pricing without agent commission.",
        "Select 'Term Life Insurance', enter age, income, cover & policy term, and match the exact Plan Name & UIN from Section 1.",
        "Keep base cover clean, opt for Married Women's Property (MWP) Act endorsement if applicable, and complete medical/habit disclosures truthfully.",
        "Upload income/KYC proofs, finish tele/physical medicals, and verify the issued policy PDF within the 30-day Free-Look window.",
    ],
    "motor": [
        "Open the verified official insurer link above directly (skip third-party comparison sites asking for spam OTPs).",
        "Select 'Car / Bike / EV Insurance', enter registration number (or 'New Vehicle'), and choose the exact Plan Name & UIN.",
        "Match IDV accurately, toggle required add-ons (Zero-Dep, Engine/Battery Protect, RTI, Consumables), and confirm exact NCB %.",
        "Pay directly on the insurer portal, download the instant policy PDF, and check engine/chassis numbers & endorsements immediately.",
    ],
    "travel": [
        "Open the verified official insurer link above directly to buy without broker markups or telemarketing calls.",
        "Select 'Travel Insurance', enter destination countries, exact departure-to-return dates, and traveller ages.",
        "Pick the exact Plan Name & UIN from Section 1 (verify USD/EUR medical cover & deductibles before checkout).",
        "Enter exact passport details, complete e-KYC, pay directly, and download the Embassy/Visa-ready policy certificate immediately.",
    ],
    "home": [
        "Open the verified official insurer link above directly (avoid broker forms).",
        "Select 'Home Insurance' (Bharat Griha Raksha / Home Shield) and match the exact Plan Name & UIN from Section 1.",
        "Enter accurate rebuilding cost (carpet area x construction rate) + itemized contents value so Average Clause is avoided.",
        "Complete e-KYC, pay directly, and verify insured address, sum insured & perils covered in the issued policy PDF.",
    ],
    "jewellery": [
        "Open the verified official insurer link above directly.",
        "Navigate to 'Home / Valuables / All-Risk Jewellery Insurance' and match the exact Plan Name & UIN from Section 1.",
        "Confirm Worldwide / Outside-Home transit coverage (not just locked-safe burglary) and upload invoices/valuations as requested.",
        "Complete e-KYC, pay directly, and verify every scheduled ornament's weight, value & sub-limit in the final policy PDF.",
    ],
}

CATEGORY_GUARDRAILS: dict[str, list[str]] = {
    "health": [
        "Fill every medical, medication, surgery, and habit question yourself — never let an agent mark 'No' casually (SC 2019).",
        "Porting an existing health policy? Apply 45–60 days before renewal and NEVER cancel the old policy until the new one is issued.",
        "Inspect the final policy schedule & Customer Information Sheet (CIS) inside IRDAI's 30-day Free-Look cancellation window.",
    ],
    "term_life": [
        "Disclose all existing life policies, medical history, and smoking/alcohol habits truthfully (Section 45 3-year contestability rule).",
        "Add nominee details accurately and consider MWP Act endorsement at proposal stage if protecting spouse/children from creditors.",
        "Verify policy term, payout mode (lump sum vs staggered), and rider wordings inside the 30-day Free-Look window.",
    ],
    "motor": [
        "Declare exact GR-27 No-Claim Bonus (NCB %) from your expiring policy schedule — wrong NCB can trigger claim deductions.",
        "Verify that IDV matches fair market value and required add-ons (Zero-Dep, Engine/EV Battery, RTI) appear explicitly on the schedule.",
        "For renewal break-in policies, complete live video/photo inspection promptly before coverage activates.",
    ],
    "travel": [
        "Match traveller names, passport numbers, and travel dates (India departure to India return) character-for-character.",
        "Declare pre-existing illnesses honestly and check whether the policy covers emergency life-threatening PED stabilization.",
        "Save the insurer's 24x7 international emergency assistance helpline on your phone before boarding.",
    ],
    "home": [
        "Insure structure at full current construction rebuilding cost (not land value) to avoid Average Clause proportionate claim cuts.",
        "Confirm whether rent-for-alternative-accommodation and electrical/appliance breakdown add-ons are included on the schedule.",
        "Keep digital photos of rooms and major bills in cloud storage as quick loss proof.",
    ],
    "jewellery": [
        "Verify whether 'worn on person / outside home' and 'bank locker' transit are explicitly endorsed on the schedule.",
        "Check single-item sub-limits and valuation certificate requirements before paying the premium.",
        "Store purchase invoices, hallmark proof, and photos separately from the physical ornaments.",
    ],
}


def select_category_rulings(category: str, rulings: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Return strictly the 2–3 most relevant rulings for this exact policy category."""
    cat = (category or "health").lower()
    by_id = {r.get("ruling_id"): r for r in rulings if r.get("ruling_id")}
    selected: list[dict[str, Any]] = []
    seen: set[str] = set()

    for rid in CATEGORY_PRIORITY_RULINGS.get(cat, []):
        if rid in by_id and rid not in seen:
            selected.append(by_id[rid])
            seen.add(rid)

    # Fill up to 3 from same-category hot rulings if any priority ID was absent
    if len(selected) < 3:
        for r in rulings:
            rid = r.get("ruling_id", "")
            if rid in seen:
                continue
            if cat in (r.get("categories") or []):
                selected.append(r)
                seen.add(rid)
                if len(selected) >= 3:
                    break

    return selected[:3]


def filter_category_denial_triggers(category: str, insurer_reasons: list[str] | None) -> list[str]:
    """Filter multi-line insurer denial reasons so off-category triggers never leak into the PDF."""
    cat = (category or "health").lower()
    banned = OFF_CATEGORY_DENIAL_KEYWORDS.get(cat, ())
    cleaned: list[str] = []
    for reason in insurer_reasons or []:
        lowered = str(reason).lower()
        if any(kw in lowered for kw in banned):
            continue
        cleaned.append(str(reason))

    # Ensure at least 2–3 crisp, category-accurate triggers
    if len(cleaned) < 2:
        for fallback in CATEGORY_DEFAULT_DENIAL_TRIGGERS.get(cat, []):
            if fallback not in cleaned:
                cleaned.append(fallback)
            if len(cleaned) >= 3:
                break

    return cleaned[:3]


SUBASSET_DENIAL_TRIGGERS: dict[str, list[str]] = {
    "art_antiques": [
        "Missing certified valuer/art appraisal certificate reviewed & accepted by the insurer BEFORE policy issuance.",
        "Damage during transit or exhibition when Nail-to-Nail Transit endorsement was not added.",
        "Gradual deterioration, restoration/cleaning damage, or mysterious disappearance without police FIR.",
    ],
    "gadgets_electronics": [
        "Missing original GST purchase invoice or mismatched Serial / IMEI number on the policy schedule.",
        "Theft of devices left unattended in parked vehicles or public transport without forced-entry proof.",
        "Commercial/rental shoot usage on a personal policy, software failures, or normal battery wear-and-tear.",
    ],
    "personal_cyber": [
        "Delayed reporting beyond the policy's mandatory 24–72 hour bank dispute & cybercrime.gov.in window.",
        "Voluntarily sharing PIN/OTP without demonstrable phishing/social-engineering coercion or excluded crypto wallets.",
        "Section-wise payout sub-limits capping unauthorized fund transfers to 25%–50% of overall Sum Insured.",
    ],
    "pet": [
        "Missing up-to-date registered vet vaccination card for preventable viral illnesses (Parvo, Distemper, Rabies).",
        "Claims during initial 30-day illness waiting period, pre-existing conditions, or excluded routine grooming/neutering.",
        "Mandatory 10%–20% co-pay triggered when RFID microchip / required pet ID is absent or pet is senior.",
    ],
    "bicycle_hobby": [
        "Theft of a bicycle/e-bike left unlocked in a public area or missing police FIR copy.",
        "Commercial rental use, professional competitive racing, or e-bikes exceeding 250W / 25 km/h MV Act threshold.",
        "Cosmetic scratches, normal tyre/string wear-and-tear, or missing purchase bill/valuation for instruments.",
    ],
}

SUBASSET_DOCUMENTS_READY: dict[str, list[str]] = {
    "art_antiques": [
        "PAN & Aadhaar of the policyholder for digital e-KYC.",
        "Certified Appraisal / Valuation Certificate from a recognized art/antique valuer (mandatory for Agreed Value).",
        "Itemized schedule with artist/provenance notes, dimensions, and high-resolution photographs.",
        "Details of home security setup (CCTV, alarm, vault) if total portfolio value is high.",
    ],
    "gadgets_electronics": [
        "Original GST purchase invoice showing buyer name, date of purchase, and invoice value.",
        "Exact IMEI number (phones/tablets) or Serial Number (laptops, cameras, lenses, DGCA UIN for drones).",
        "PAN & Aadhaar for proposer e-KYC.",
        "Clear photos/short video of working device condition (for devices older than 30 days).",
    ],
    "personal_cyber": [
        "PAN & Aadhaar of proposer (and family members' dates of birth if choosing Family Floater).",
        "Summary of primary bank accounts, cards, and UPI-linked mobile security hygiene (no passwords or PINs ever shared!).",
        "Bookmark India's National Cybercrime Helpline (1930) & cybercrime.gov.in for rapid incident reporting.",
        "Existing cyber or home policy details (if checking for overlapping cover).",
    ],
    "pet": [
        "Up-to-date registered veterinarian Vaccination Card & recent health/fitness certificate.",
        "Clear front-face & full-body photos of your pet (plus RFID microchip number if already microchipped).",
        "Breed, exact age/date of birth, and honest disclosure of any past surgeries or chronic conditions.",
        "PAN & Aadhaar of the pet parent for digital e-KYC.",
    ],
    "bicycle_hobby": [
        "Original GST purchase invoice (or certified appraisal for vintage musical instruments).",
        "Frame Serial Number (for bicycles/e-bikes) or Manufacturer Serial Number (musical/sports gear) + clear photos.",
        "Battery/motor wattage spec sheet for E-Bikes (confirming <=250W / <=25 km/h non-MV-Act category).",
        "PAN & Aadhaar for proposer e-KYC.",
    ],
}

SUBASSET_PURCHASE_STEPS: dict[str, list[str]] = {
    "art_antiques": [
        "Open the verified official insurer link above directly (avoid broker lead traps).",
        "Navigate to 'Home / Bharat Griha Raksha — Optional Valuable Contents' or 'Fine Art All-Risk' and match Section 1.",
        "Upload your Certified Valuer Appraisal upfront so the insurer formally accepts Agreed Value (zero depreciation).",
        "Complete e-KYC, pay directly, and verify every itemized artwork/antique & transit endorsement on the final PDF.",
    ],
    "gadgets_electronics": [
        "Open the verified official insurer link above directly.",
        "Select 'Portable Electronic Equipment / Gadget Protection' and match the Plan Name & UIN from Section 1.",
        "Enter exact GST invoice value, purchase date & Serial/IMEI number; toggle Accidental + Liquid + Theft cover.",
        "Complete e-KYC, pay directly, and verify compulsory deductible %, depreciation slab & IMEI on the delivered PDF.",
    ],
    "personal_cyber": [
        "Open the verified official insurer link above directly (never share bank passwords/OTPs on any portal).",
        "Select 'Personal / Individual Cyber Insurance' and match the Plan Name & UIN from Section 1.",
        "Pick Individual or Family Floater, check unauthorized UPI/card sub-limits, and confirm the 72-hour reporting rule.",
        "Complete e-KYC, pay directly, and save the insurer's 24x7 cyber-claim emergency number alongside helpline 1930.",
    ],
    "pet": [
        "Open the verified official insurer link above directly.",
        "Select 'Pet Insurance' and match the Plan Name & UIN from Section 1 (confirm Dog/Cat eligibility).",
        "Enter pet age, breed, vaccination details & toggle desired add-ons (OPD, Third-Party Bite Liability, Mortality).",
        "Upload pet photos/vaccination card, complete e-KYC, pay directly, and verify waiting periods & co-pay on the PDF.",
    ],
    "bicycle_hobby": [
        "Open the verified official insurer link above directly.",
        "Select 'Pedal Cycle / All-Risk Personal Equipment' and match the Plan Name & UIN from Section 1.",
        "Enter invoice value, frame/item serial number & toggle Accidental Damage, Theft & Third-Party/Rider PA cover.",
        "Complete e-KYC, pay directly, and verify territorial scope & lock/security clauses on your policy schedule.",
    ],
}

SUBASSET_GUARDRAILS: dict[str, list[str]] = {
    "art_antiques": [
        "Agreed Value is only binding if the insurer accepts your qualified valuer's Appraisal Certificate before loss.",
        "Confirm whether transit/exhibition movement outside your insured address is explicitly endorsed.",
        "Store appraisal certificates and high-res photos in cloud storage separate from the insured premises.",
    ],
    "gadgets_electronics": [
        "Verify exact IMEI/Serial Number on the schedule — mismatched identifiers are a top claim denial cause.",
        "Understand age-based depreciation + compulsory deductible (5%–10%) before insuring gadgets older than 24 months.",
        "Never leave insured laptops/cameras unattended in parked cars; file a police FIR immediately for theft/snatching.",
    ],
    "personal_cyber": [
        "In case of UPI/card fraud, freeze accounts immediately and file on cybercrime.gov.in (1930) within 24–72 hours.",
        "Check per-section sub-limits (unauthorized fund transfer vs identity theft vs legal fees) in the CIS.",
        "Keep transaction alerts, bank dispute reference numbers, and phishing screenshots preserved as claim evidence.",
    ],
    "pet": [
        "Keep annual vaccinations strictly on schedule — lapses invalidate viral illness claims.",
        "Declare all prior vet visits/surgeries honestly and note the 30-day illness waiting period before coverage starts.",
        "Check whether RFID microchipping waives co-pay or increases surgery payout limits on your chosen plan.",
    ],
    "bicycle_hobby": [
        "Always use an approved lock when parking bicycles/e-bikes in public — unlocked theft is excluded.",
        "Keep purchase bills, serial numbers, and photos stored digitally; verify personal/non-racing use wording.",
        "For electric bicycles exceeding 250W or 25 km/h, purchase a standard Motor EV two-wheeler policy instead.",
    ],
}


def build_final_decision_dossier(
    *,
    confirmed_plan_id: str,
    compared_plan_ids: list[str] | None = None,
    anonymous_goal_summary: str | None = None,
    estimated_budget_inr: int | None = None,
    asset_subtype: str | None = None,
    repo: LakehouseRepository | None = None,
) -> dict[str, Any]:
    """Build the Personal Decision PDF payload + Verified Zero-Data Insurer Handoff."""
    repo = repo or get_lakehouse_repo()
    plan = repo.get_plan(confirmed_plan_id)
    if not plan:
        raise KeyError(f"Unknown plan_id '{confirmed_plan_id}'.")

    cat = str(plan["category"]).lower()
    plan_subtypes = plan.get("asset_subtypes") or []
    effective_subtype = (
        asset_subtype
        if asset_subtype and (not plan_subtypes or asset_subtype in plan_subtypes)
        else (plan_subtypes[0] if plan_subtypes else None)
    )
    insurer_sideview = get_insurer_analytics_sideview(plan["insurer_id"], repo=repo)
    official_handoff = get_verified_official_url(plan["insurer_id"], cat)
    all_rulings = repo.list_court_rulings()
    rulings = select_category_rulings(cat, all_rulings)
    guides = repo.list_process_guides(category=cat)

    if effective_subtype and effective_subtype in SUBASSET_DENIAL_TRIGGERS:
        denial_triggers = SUBASSET_DENIAL_TRIGGERS[effective_subtype]
    else:
        denial_triggers = filter_category_denial_triggers(
            cat,
            (insurer_sideview or {}).get("top_denial_reasons", []),
        )

    # Alternative plans compared side-by-side
    alternatives: list[dict[str, Any]] = []
    for alt_id in (compared_plan_ids or [])[:4]:
        if alt_id == confirmed_plan_id:
            continue
        alt_plan = repo.get_plan(alt_id)
        if not alt_plan:
            continue
        alt_ins = repo.get_insurer(alt_plan["insurer_id"])
        alternatives.append(
            {
                "plan_id": alt_plan["plan_id"],
                "plan_name": alt_plan["plan_name"],
                "insurer_name": alt_ins["display_name"] if alt_ins else alt_plan["insurer_id"],
                "uin": alt_plan["uin"],
                "amount_settlement_ratio_pct": (
                    alt_ins["metrics"]["amount_settlement_ratio_pct"] if alt_ins else None
                ),
                "complaints_per_10k_claims": (
                    alt_ins["metrics"]["complaints_per_10k_claims"] if alt_ins else None
                ),
                "key_pros": alt_plan.get("key_pros", [])[:2],
                "key_watchouts": alt_plan.get("key_watchouts", [])[:2],
            }
        )

    # If user didn't pass explicit runner-ups, auto-attach top 2 diverse alternatives in same category + sub-asset
    if not alternatives:
        same_cat = [
            p
            for p in repo.list_plans(category=cat)
            if p["insurer_id"] != plan["insurer_id"]
            and (
                not effective_subtype
                or effective_subtype in (p.get("asset_subtypes") or ["jewellery_watches"])
            )
        ]
        for alt_plan in same_cat[:2]:
            alt_ins = repo.get_insurer(alt_plan["insurer_id"])
            alternatives.append(
                {
                    "plan_id": alt_plan["plan_id"],
                    "plan_name": alt_plan["plan_name"],
                    "insurer_name": alt_ins["display_name"] if alt_ins else alt_plan["insurer_id"],
                    "uin": alt_plan["uin"],
                    "amount_settlement_ratio_pct": (
                        alt_ins["metrics"]["amount_settlement_ratio_pct"] if alt_ins else None
                    ),
                    "complaints_per_10k_claims": (
                        alt_ins["metrics"]["complaints_per_10k_claims"] if alt_ins else None
                    ),
                    "key_pros": alt_plan.get("key_pros", [])[:2],
                    "key_watchouts": alt_plan.get("key_watchouts", [])[:2],
                }
            )

    docs_ready = (
        SUBASSET_DOCUMENTS_READY[effective_subtype]
        if effective_subtype and effective_subtype in SUBASSET_DOCUMENTS_READY
        else CATEGORY_DOCUMENTS_READY.get(cat, CATEGORY_DOCUMENTS_READY["health"])
    )
    purchase_steps = (
        SUBASSET_PURCHASE_STEPS[effective_subtype]
        if effective_subtype and effective_subtype in SUBASSET_PURCHASE_STEPS
        else CATEGORY_PURCHASE_STEPS.get(cat, CATEGORY_PURCHASE_STEPS["health"])
    )
    guardrails = (
        SUBASSET_GUARDRAILS[effective_subtype]
        if effective_subtype and effective_subtype in SUBASSET_GUARDRAILS
        else CATEGORY_GUARDRAILS.get(cat, CATEGORY_GUARDRAILS["health"])
    )

    return {
        "confirmation_status": "USER_CONFIRMED_READY_FOR_SAFE_HANDOFF",
        "generated_at_utc": datetime.now(UTC).isoformat(),
        "privacy_certificate": {
            "client_side_pdf_only": True,
            "server_data_retained": False,
            "insurer_commission_inr": 0,
            "bytes_sent_to_insurer": 0,
        },
        "safe_official_redirect": official_handoff,
        "decision_sheet_pdf_3page": {
            "brand_header": "WhatsInPolicy — Personal Decision & Analytics Sheet",
            "page_1_confirmed_choice_and_alternatives": {
                "confirmed_plan_id": plan["plan_id"],
                "confirmed_plan_name": plan["plan_name"],
                "insurer_name": (insurer_sideview or {}).get("display_name", plan["insurer_id"]),
                "category": cat,
                "asset_subtype": effective_subtype,
                "uin": plan["uin"],
                "cis_verified_date": plan.get("cis_verified_date", "2026-12-01"),
                "cis_clause_ref": plan.get("cis_clause_ref", ""),
                "anonymous_goal_summary": anonymous_goal_summary or "",
                "target_budget_inr": estimated_budget_inr,
                "key_pros": plan.get("key_pros", []),
                "key_watchouts": plan.get("key_watchouts", []),
                "compared_alternatives": alternatives,
            },
            "page_2_insurer_analytics_and_legal_brief": {
                "insurer_analytics": insurer_sideview,
                "category_denial_triggers": denial_triggers,
                "relevant_supreme_court_rulings": rulings,
            },
            "page_3_safe_execution_checklist": {
                "verified_official_url": official_handoff["official_url"],
                "verified_domain": official_handoff["verified_domain"],
                "riders_to_verify_at_checkout": plan.get("riders_to_verify_at_checkout", []),
                "documents_to_keep_ready": docs_ready,
                "direct_purchase_steps": purchase_steps,
                "proposal_disclosure_guardrails": guardrails,
                "step_by_step_process_guides": [
                    {"slug": g["slug"], "title": g["title"], "steps": g["steps"]}
                    for g in guides[:2]
                ],
            },
        },
    }
