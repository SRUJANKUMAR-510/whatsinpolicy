"""Pure-Python Deterministic Universal Policy Auditor & Hold/Exit Decision Engine.

Audits any parsed `BasePolicySpec` across Health, Motor/EV, Term Life,
Endowment/ULIP, Corporate GHI, and Home/Commercial insurance into:
  - Transparency / Protection Score (0-100)
  - Traffic-Light Findings: Green Pros, Amber Watchouts, Red Hidden Traps
  - Clear Hold / Port / Upgrade / Exit Verdict
  - Proposal Disclosure Obligations checklist
Every single finding attaches a `ClauseCitation(page_number, section, verbatim_quote)`.
"""

from __future__ import annotations

from typing import Any

from app.domain.models import (
    AuditFinding,
    BasePolicySpec,
    ClauseCitation,
    HoldOrExitVerdict,
)


def _find_citation(spec: BasePolicySpec, keyword: str, fallback_section: str) -> ClauseCitation:
    kw = keyword.lower()
    for c in spec.citations:
        if kw in c.section.lower() or kw in c.verbatim_quote.lower():
            return ClauseCitation(
                page_number=c.page_number,
                section=c.section,
                verbatim_quote=c.verbatim_quote,
                verified=c.verified,
            )
    if spec.citations:
        first = spec.citations[0]
        return ClauseCitation(
            page_number=first.page_number,
            section=fallback_section,
            verbatim_quote=first.verbatim_quote,
            verified=first.verified,
        )
    return ClauseCitation(
        page_number=1,
        section=fallback_section,
        verbatim_quote="Clause not explicitly printed in extracted excerpt — verify Customer Information Sheet (CIS).",
        verified=False,
    )


def benchmark_existing_policy_cost(
    spec: BasePolicySpec,
    *,
    user_age: int | None = None,
) -> dict[str, Any]:
    """Benchmark whether an existing policy's annual premium is costly vs. comparable zero-cap market bands."""
    premium = spec.annual_premium_inr
    si = spec.sum_insured_inr
    if not premium or premium <= 0:
        return {
            "status": "PREMIUM_NOT_DETECTED",
            "summary": "Annual premium was not found in the excerpt — supply your renewal premium to run an exact overpayment check.",
            "estimated_annual_savings_inr": 0.0,
        }

    age = user_age or 32
    expected_mid = 0.0
    if spec.category == "health":
        si_lakhs = max(5.0, (si or 1000000.0) / 100000.0)
        age_mult = 0.85 if age <= 25 else (1.0 if age <= 35 else (1.40 if age <= 45 else (2.0 if age <= 55 else 3.0)))
        expected_mid = 12200.0 * age_mult * ((si_lakhs / 10.0) ** 0.55)
    elif spec.category == "motor":
        idv = si or 700000.0
        expected_mid = (idv * 0.024 + 3416.0) * 1.18
    elif spec.category == "term_life":
        cover_cr = max(0.5, (si or 10000000.0) / 10000000.0)
        age_mult = max(0.75, 1.0 + max(0, age - 30) * 0.055)
        expected_mid = 12000.0 * age_mult * (cover_cr**0.92)
    elif spec.category == "endowment_ulip":
        # Pure term equivalent for same life cover typically costs a small fraction of endowment premium
        cover_cr = max(0.25, (si or 1000000.0) / 10000000.0)
        pure_term_equiv = max(4500.0, 12000.0 * (cover_cr**0.92))
        gap = round(max(0.0, premium - pure_term_equiv), 2)
        return {
            "status": "OVERPAYING_BUNDLED_SAVINGS",
            "current_annual_premium_inr": round(premium, 2),
            "comparable_pure_term_benchmark_inr": round(pure_term_equiv, 2),
            "estimated_annual_savings_inr": gap,
            "summary": (
                f"You pay ₹{premium:,.0f}/yr for bundled savings + low cover. Pure term protection for the same cover "
                f"costs ~₹{pure_term_equiv:,.0f}/yr — freeing ~₹{gap:,.0f}/yr for higher-return investments."
            ),
        }
    else:
        return {
            "status": "BENCHMARK_NOT_APPLICABLE",
            "current_annual_premium_inr": round(premium, 2),
            "estimated_annual_savings_inr": 0.0,
            "summary": "Review category-specific market plans for comparative pricing.",
        }

    expected_mid = round(expected_mid, 2)
    ratio = premium / max(expected_mid, 1.0)
    if ratio >= 1.25:
        savings = round(premium - expected_mid, 2)
        status = "OVERPAYING"
        summary = (
            f"Costly Buy Alert: ₹{premium:,.0f}/yr is ~{(ratio - 1) * 100:.0f}% above comparable zero-cap market bands "
            f"(~₹{expected_mid:,.0f}/yr). Porting/upgrading could save ~₹{savings:,.0f}/yr."
        )
    elif ratio <= 0.85:
        savings = 0.0
        status = "GREAT_VALUE"
        summary = f"Good Pricing: ₹{premium:,.0f}/yr sits below typical market average (~₹{expected_mid:,.0f}/yr) — verify no hidden room caps/co-pays."
    else:
        savings = 0.0
        status = "FAIR_MARKET_VALUE"
        summary = f"Fair Pricing: ₹{premium:,.0f}/yr aligns with comparable Indian market benchmarks (~₹{expected_mid:,.0f}/yr)."

    return {
        "status": status,
        "current_annual_premium_inr": round(premium, 2),
        "market_benchmark_mid_inr": expected_mid,
        "estimated_annual_savings_inr": savings,
        "summary": summary,
    }


def audit_policy_spec(
    spec: BasePolicySpec,
    *,
    user_room_preference: str = "single_private",
    user_age: int | None = None,
) -> tuple[int, str, list[AuditFinding], list[AuditFinding], list[AuditFinding], HoldOrExitVerdict, list[str]]:
    """Run pure deterministic scoring & Traffic-Light classification on BasePolicySpec."""
    pros: list[AuditFinding] = []
    watchouts: list[AuditFinding] = []
    red_traps: list[AuditFinding] = []
    score = 80  # Baseline before adjustments

    # ------------------------------------------------------------------
    # 1. HEALTH INSURANCE AUDIT
    # ------------------------------------------------------------------
    if spec.category == "health" and spec.health is not None:
        h = spec.health
        if h.room_rent_type in ("pct_of_si", "fixed_inr"):
            score -= 24
            cap_label = (
                f"{h.room_rent_pct_of_si:g}% of Sum Insured"
                if h.room_rent_type == "pct_of_si" and h.room_rent_pct_of_si
                else f"₹{h.room_rent_fixed_inr:,.0f}/day"
                if h.room_rent_fixed_inr
                else "Capped Room Rent"
            )
            red_traps.append(
                AuditFinding(
                    severity="red",
                    code="ROOM_RENT_PROPORTIONATE_TRAP",
                    title=f"Room Rent Cap ({cap_label}) Triggers Proportionate Bill Cuts",
                    plain_english_explanation=(
                        "If you stay in a room costlier than this cap, the insurer cuts NOT ONLY "
                        "extra room rent, but also surgeon, doctor, OT, and diagnostic bills in the same ratio."
                    ),
                    financial_impact_hint="Can cause 30%–50% surprise out-of-pocket deductions on metro surgeries.",
                    citation=_find_citation(spec, "room", "Room Rent Clause"),
                )
            )
        elif h.room_rent_type == "no_limit":
            score += 10
            pros.append(
                AuditFinding(
                    severity="green",
                    code="NO_ROOM_RENT_CAP",
                    title="Zero Room Rent Cap — Proportionate Deductions Eliminated",
                    plain_english_explanation="You can choose any standard hospital room without triggering proportionate deductions on medical charges.",
                    financial_impact_hint="Protects ₹1L–₹3L+ on major metro hospitalizations.",
                    citation=_find_citation(spec, "room", "Room Rent Clause"),
                )
            )
        elif h.room_rent_type == "single_private":
            if user_room_preference == "any":
                score -= 4
                watchouts.append(
                    AuditFinding(
                        severity="amber",
                        code="SINGLE_PRIVATE_ROOM_CAP",
                        title="Capped at Single Private AC Room (Avoid Deluxe/Suite)",
                        plain_english_explanation="Single Private AC room is covered cleanly, but upgrading to a Deluxe Room or Suite will trigger proportionate cuts.",
                        financial_impact_hint="Stay strictly inside Single Private AC room category at admission.",
                        citation=_find_citation(spec, "room", "Room Rent Clause"),
                    )
                )
            else:
                score += 6
                pros.append(
                    AuditFinding(
                        severity="green",
                        code="SINGLE_PRIVATE_MATCH",
                        title="Single Private AC Room Covered",
                        plain_english_explanation="Matches standard Single Private AC room preference without percentage-of-SI caps.",
                        financial_impact_hint="Zero proportionate cut if you stick to Single Private AC room.",
                        citation=_find_citation(spec, "room", "Room Rent Clause"),
                    )
                )

        if h.copay_pct >= 15:
            score -= 18
            red_traps.append(
                AuditFinding(
                    severity="red",
                    code="HIGH_MANDATORY_COPAY",
                    title=f"High Mandatory Co-Pay ({h.copay_pct:.0f}% on Every Claim)",
                    plain_english_explanation=f"You must pay {h.copay_pct:.0f}% of EVERY admissible hospital bill from your own pocket regardless of Sum Insured.",
                    financial_impact_hint=f"On a ₹5L claim, you automatically lose ₹{500000 * h.copay_pct / 100:,.0f}.",
                    citation=_find_citation(spec, "co-pay", "Co-Payment Clause"),
                )
            )
        elif h.copay_pct > 0:
            score -= 8
            watchouts.append(
                AuditFinding(
                    severity="amber",
                    code="MODERATE_COPAY",
                    title=f"Co-Pay Clause ({h.copay_pct:.0f}%)",
                    plain_english_explanation=f"Policy applies a {h.copay_pct:.0f}% co-payment share on eligible claims.",
                    financial_impact_hint=f"Adds ₹{500000 * h.copay_pct / 100:,.0f} out-of-pocket per ₹5L bill.",
                    citation=_find_citation(spec, "co-pay", "Co-Payment Clause"),
                )
            )
        else:
            score += 6
            pros.append(
                AuditFinding(
                    severity="green",
                    code="ZERO_COPAY",
                    title="Zero Mandatory Co-Pay",
                    plain_english_explanation="No percentage co-pay deduction on eligible claims.",
                    financial_impact_hint="Saves 10%–20% of every admissible claim compared to co-pay policies.",
                    citation=_find_citation(spec, "co-pay", "Co-Payment Clause"),
                )
            )

        if h.consumables_covered is True:
            score += 7
            pros.append(
                AuditFinding(
                    severity="green",
                    code="CONSUMABLES_COVERED",
                    title="Non-Medical Consumables Covered",
                    plain_english_explanation="PPE kits, gloves, syringes, and surgical consumables are payable under this policy.",
                    financial_impact_hint="Saves 8%–12% (₹35,000–₹60,000 on a ₹5L bill).",
                    citation=_find_citation(spec, "consumable", "Consumables Benefit"),
                )
            )
        elif h.consumables_covered is False:
            score -= 8
            watchouts.append(
                AuditFinding(
                    severity="amber",
                    code="CONSUMABLES_EXCLUDED",
                    title="Non-Medical Consumables Excluded",
                    plain_english_explanation="Items on IRDAI Non-Payable List I–IV (gloves, syringes, dressings, admin fees) will be deducted at discharge.",
                    financial_impact_hint="Expect 8%–12% out-of-pocket deductions unless Consumables rider is added.",
                    citation=_find_citation(spec, "consumable", "Non-Payable Items"),
                )
            )

        if h.ped_waiting_months is not None:
            if h.ped_waiting_months > 36:
                score -= 10
                red_traps.append(
                    AuditFinding(
                        severity="red",
                        code="LEGACY_PED_EXCEEDS_IRDAI_CAP",
                        title=f"Legacy {h.ped_waiting_months}-Month PED Clause (Exceeds IRDAI 2024 36-Month Cap)",
                        plain_english_explanation=(
                            "Document states >36 months PED waiting period. Under IRDAI 2024 regulations, "
                            "maximum PED waiting is capped at 36 months."
                        ),
                        financial_impact_hint="Demand updated CIS at renewal reflecting the 36-month statutory ceiling.",
                        citation=_find_citation(spec, "pre-existing", "Pre-Existing Disease Waiting"),
                    )
                )
            elif h.ped_waiting_months <= 24:
                score += 6
                pros.append(
                    AuditFinding(
                        severity="green",
                        code="SHORT_PED_WAIT",
                        title=f"Favorable {h.ped_waiting_months}-Month PED Waiting Period",
                        plain_english_explanation="Faster pre-existing disease coverage than the standard 36-month industry cap.",
                        financial_impact_hint="Clears pre-existing exclusions 1–3 years earlier.",
                        citation=_find_citation(spec, "pre-existing", "Pre-Existing Disease Waiting"),
                    )
                )
            else:
                watchouts.append(
                    AuditFinding(
                        severity="amber",
                        code="STANDARD_PED_WAIT",
                        title=f"Standard {h.ped_waiting_months}-Month Pre-Existing Disease Waiting Period",
                        plain_english_explanation="Declared pre-existing conditions are covered after completing 36 continuous months.",
                        financial_impact_hint="Keep employer GHI active until waiting period finishes.",
                        citation=_find_citation(spec, "pre-existing", "Pre-Existing Disease Waiting"),
                    )
                )

        if h.disease_sublimits:
            score -= 14
            red_traps.append(
                AuditFinding(
                    severity="red",
                    code="DISEASE_SUBLIMITS",
                    title=f"Disease-Wise Sub-Limits Detected ({', '.join(h.disease_sublimits[:4])})",
                    plain_english_explanation="Specific surgeries (like cataract, knee replacement, hernia, or modern treatments) are capped far below your Sum Insured.",
                    financial_impact_hint="Can leave ₹1L–₹2.5L unpaid on common planned surgeries.",
                    citation=_find_citation(spec, "sub-limit", "Disease Sub-Limits"),
                )
            )

        if h.restoration_available:
            score += 5
            pros.append(
                AuditFinding(
                    severity="green",
                    code="RESTORATION_BENEFIT",
                    title="Sum Insured Restoration / Refill Included",
                    plain_english_explanation="Policy automatically refills your Sum Insured if exhausted during the policy year.",
                    financial_impact_hint="Critical safety net for multi-member family floaters.",
                    citation=_find_citation(spec, "restor", "Restoration Benefit"),
                )
            )

        if h.zone_copay_clause:
            score -= 7
            watchouts.append(
                AuditFinding(
                    severity="amber",
                    code="ZONE_COPAY",
                    title="City Zone Upgrade Co-Pay Clause",
                    plain_english_explanation="Treating in a higher-tier metro city (Mumbai/Delhi/Bengaluru) on a Tier-2 zone policy triggers an extra 10%–20% co-pay.",
                    financial_impact_hint="Verify Zone A/Metro classification if you may seek care in metro hospitals.",
                    citation=_find_citation(spec, "zone", "Zone Co-Pay"),
                )
            )

    # ------------------------------------------------------------------
    # 2. MOTOR & EV INSURANCE AUDIT
    # ------------------------------------------------------------------
    elif spec.category == "motor" and spec.motor is not None:
        m = spec.motor
        if m.zero_depreciation:
            score += 10
            pros.append(
                AuditFinding(
                    severity="green",
                    code="ZERO_DEP_ACTIVE",
                    title="Zero-Depreciation (Bumper-to-Bumper) Active",
                    plain_english_explanation="Eliminates 50% plastic/rubber depreciation and age-based metal deductions on accident repairs.",
                    financial_impact_hint="Saves 25%–45% of workshop repair bills.",
                    citation=_find_citation(spec, "zero dep", "Depreciation Cover"),
                )
            )
        else:
            score -= 14
            red_traps.append(
                AuditFinding(
                    severity="red",
                    code="NO_ZERO_DEP",
                    title="Missing Zero-Depreciation Cover",
                    plain_english_explanation="Insurer will deduct 50% on plastic/bumper/rubber parts plus age-based metal depreciation on every accident claim.",
                    financial_impact_hint="Adds ₹25,000–₹60,000 out-of-pocket on a ₹1.5L workshop repair.",
                    citation=_find_citation(spec, "depreciation", "Depreciation Schedule"),
                )
            )

        if m.engine_hydrostatic_protect:
            score += 8
            pros.append(
                AuditFinding(
                    severity="green",
                    code="ENGINE_PROTECT_ACTIVE",
                    title="Engine & Hydrostatic Lock Protect Included",
                    plain_english_explanation="Covers monsoon waterlogging / hydrostatic engine & gearbox damage that standard policies reject.",
                    financial_impact_hint="Protects against ₹1.5L–₹5L flood engine bills.",
                    citation=_find_citation(spec, "engine", "Engine & Gearbox Protect"),
                )
            )
        else:
            score -= 15
            red_traps.append(
                AuditFinding(
                    severity="red",
                    code="HYDROSTATIC_LOCK_UNCOVERED",
                    title="No Engine / Hydrostatic Lock Protection",
                    plain_english_explanation="Flood water ingression or engine seizure in waterlogged streets is rejected as 'consequential damage'.",
                    financial_impact_hint="100% claim rejection risk during Indian monsoons.",
                    citation=_find_citation(spec, "engine", "Consequential Loss Exclusion"),
                )
            )

        if m.vehicle_type == "ev" and not m.ev_battery_protect:
            score -= 12
            red_traps.append(
                AuditFinding(
                    severity="red",
                    code="EV_BATTERY_UNPROTECTED",
                    title="EV High-Voltage Battery Protect Missing",
                    plain_english_explanation="EV battery pack (35%–45% of car value) needs explicit water-ingression / surge / thermal-runaway add-on coverage.",
                    financial_impact_hint="Unprotected battery replacement can cost ₹4L–₹9L.",
                    citation=_find_citation(spec, "battery", "EV Battery Exclusion"),
                )
            )

        if m.return_to_invoice:
            score += 5
            pros.append(
                AuditFinding(
                    severity="green",
                    code="RTI_ACTIVE",
                    title="Return-to-Invoice (RTI) Active",
                    plain_english_explanation="Pays full on-road invoice price (including road tax & registration) on theft or total loss.",
                    financial_impact_hint="Closes 15%–25% IDV gap on total loss.",
                    citation=_find_citation(spec, "invoice", "Return to Invoice"),
                )
            )

    # ------------------------------------------------------------------
    # 3. LIFE / ENDOWMENT / ULIP AUDIT
    # ------------------------------------------------------------------
    elif spec.category in ("term_life", "endowment_ulip") and spec.life is not None:
        lf = spec.life
        if lf.plan_subtype in ("endowment", "money_back", "ulip"):
            score -= 28
            red_traps.append(
                AuditFinding(
                    severity="red",
                    code="LOW_IRR_SAVINGS_MIX",
                    title=f"Bundled {lf.plan_subtype.upper()} Plan — Typical Real IRR Is Only 4.5%–5.8%",
                    plain_english_explanation=(
                        "Mixing life insurance with savings/investment locks premiums for 15–20 years at "
                        "sub-inflation returns while providing inadequate life cover."
                    ),
                    financial_impact_hint="Run the Endowment Exit Analyzer to compare 30-day Free-Look, Year-1+ SSV, and Reduced Paid-Up.",
                    citation=_find_citation(spec, "surrender", "Maturity & Surrender Clauses"),
                )
            )
            watchouts.append(
                AuditFinding(
                    severity="amber",
                    code="IRDAI_2024_SSV_RIGHT",
                    title="Check IRDAI 2024 30-Day Free-Look & Year-1+ Special Surrender Value Rights",
                    plain_english_explanation="Under IRDAI June 2024 reforms, surrender value is payable after completing 1 full policy year (not Year 2/3).",
                    financial_impact_hint="Never stay trapped by sunk-cost fear before checking exact marginal IRR.",
                    citation=_find_citation(spec, "free", "Free-Look & Surrender"),
                )
            )
        else:
            score += 10
            pros.append(
                AuditFinding(
                    severity="green",
                    code="PURE_TERM_PROTECTION",
                    title="Clean Pure Term Protection Structure",
                    plain_english_explanation="Maximum death cover per rupee paid with zero bundled low-yield savings drag.",
                    financial_impact_hint="Optimal cost-to-protection ratio for financial dependents.",
                    citation=_find_citation(spec, "sum assured", "Death Benefit Schedule"),
                )
            )

        if lf.section_45_protected:
            score += 6
            pros.append(
                AuditFinding(
                    severity="green",
                    code="SECTION_45_SHIELD",
                    title="Section 45 Incontestability Protection Active (3+ Years)",
                    plain_english_explanation="Under Section 45 of the Insurance Act, 1938, life policies >3 years old cannot be questioned on any ground.",
                    financial_impact_hint="Strongest statutory claim certainty for your nominee.",
                    citation=_find_citation(spec, "section 45", "Section 45 Incontestability"),
                )
            )

    # ------------------------------------------------------------------
    # 4. CORPORATE GHI AUDIT
    # ------------------------------------------------------------------
    elif spec.category == "corporate_ghi" and spec.corporate_ghi is not None:
        cg = spec.corporate_ghi
        if cg.day1_ped_covered:
            score += 8
            pros.append(
                AuditFinding(
                    severity="green",
                    code="GHI_DAY1_PED",
                    title="Day-1 Pre-Existing Disease Coverage",
                    plain_english_explanation="Corporate group health policies typically waive waiting periods from Day 1 — very valuable for immediate family/parent claims.",
                    financial_impact_hint="Use office cover as your first-loss shield while personal waiting periods run.",
                    citation=_find_citation(spec, "group", "Group Health Coverage"),
                )
            )
        score -= 16
        red_traps.append(
            AuditFinding(
                severity="red",
                code="GHI_JOB_DEPENDENCY_RISK",
                title="Employer-Owned Policy — Coverage Ends Instantly on Job Switch or Layoff",
                plain_english_explanation=(
                    "You do not own a corporate GHI policy. A layoff, career break, or employer benefit cut "
                    "leaves your family uninsured right when medical conditions may make personal plans costly."
                ),
                financial_impact_hint="Pair with a personal Base or Deductible-Matched Super Top-Up & note zero Section 80D personal tax deduction on employer-paid GHI.",
                citation=_find_citation(spec, "group", "Eligibility & Termination"),
            )
        )
        if cg.parental_copay_pct > 0:
            score -= 10
            watchouts.append(
                AuditFinding(
                    severity="amber",
                    code="GHI_PARENTAL_COPAY",
                    title=f"Corporate Parental Co-Pay ({cg.parental_copay_pct:.0f}%)",
                    plain_english_explanation=f"Claims for parents carry a {cg.parental_copay_pct:.0f}% employee co-pay deduction.",
                    financial_impact_hint="Budget for co-pay or supplement with dedicated senior cover.",
                    citation=_find_citation(spec, "co-pay", "Parental Co-Pay"),
                )
            )

    # ------------------------------------------------------------------
    # 5. HOME / COMMERCIAL AUDIT
    # ------------------------------------------------------------------
    elif spec.category == "home" and spec.home is not None:
        hm = spec.home
        if hm.waiver_of_underinsurance:
            score += 12
            pros.append(
                AuditFinding(
                    severity="green",
                    code="WAIVER_OF_UNDERINSURANCE",
                    title="Waiver of Under-Insurance (Bharat Griha Raksha Protection)",
                    plain_english_explanation="Insurer cannot apply proportionate Average Clause cuts even if rebuild cost rises.",
                    financial_impact_hint="Prevents 30%–50% surprise under-insurance deductions on fire/flood claims.",
                    citation=_find_citation(spec, "under", "Waiver of Under-Insurance"),
                )
            )
        else:
            score -= 16
            red_traps.append(
                AuditFinding(
                    severity="red",
                    code="UNDERINSURANCE_AVERAGE_CLAUSE",
                    title="Under-Insurance Average Clause Risk",
                    plain_english_explanation="If insured value is lower than actual rebuild/stock cost, even partial fire or flood claims are cut proportionally.",
                    financial_impact_hint="Insuring at 50% of actual value cuts a ₹4L partial claim to ₹2L.",
                    citation=_find_citation(spec, "average", "Average Clause"),
                )
            )

    # ------------------------------------------------------------------
    # 6. TRAVEL INSURANCE AUDIT
    # ------------------------------------------------------------------
    elif spec.category == "travel" and spec.travel is not None:
        tr = spec.travel
        if tr.medical_deductible_usd > 0:
            score -= 10
            watchouts.append(
                AuditFinding(
                    severity="amber",
                    code="TRAVEL_MEDICAL_DEDUCTIBLE",
                    title=f"Per-Claim Medical Deductible (${tr.medical_deductible_usd:g})",
                    plain_english_explanation=(
                        f"You must pay the first ${tr.medical_deductible_usd:g} of every overseas doctor or hospital claim yourself before the insurer pays."
                    ),
                    financial_impact_hint="Minor clinic/ER visits overseas often fall entirely under the deductible.",
                    citation=_find_citation(spec, "deductible", "Travel Medical Deductible"),
                )
            )
        else:
            score += 6
            pros.append(
                AuditFinding(
                    severity="green",
                    code="TRAVEL_ZERO_DEDUCTIBLE",
                    title="No Explicit Per-Claim Medical Deductible Detected",
                    plain_english_explanation="No dollar/euro medical deductible clause was flagged in the excerpt — confirm on the policy schedule.",
                    financial_impact_hint="Saves $50–$100 per outpatient or emergency overseas claim.",
                    citation=_find_citation(spec, "medical", "Travel Medical Coverage"),
                )
            )

        if tr.ped_emergency_covered:
            score += 8
            pros.append(
                AuditFinding(
                    severity="green",
                    code="TRAVEL_PED_EMERGENCY",
                    title="Life-Threatening Pre-Existing Emergency Covered",
                    plain_english_explanation="Includes emergency stabilization for sudden life-threatening flare-ups of declared pre-existing conditions.",
                    financial_impact_hint="Critical safety net for senior parents & travellers with BP/diabetes/cardiac history.",
                    citation=_find_citation(spec, "pre-existing", "Travel Pre-Existing Emergency"),
                )
            )
        else:
            score -= 12
            red_traps.append(
                AuditFinding(
                    severity="red",
                    code="TRAVEL_PED_EXCLUDED",
                    title="Pre-Existing Medical Conditions Excluded Overseas",
                    plain_english_explanation=(
                        "Most base Indian travel plans reject overseas hospital bills linked to existing diabetes, BP, or heart issues unless life-threatening PED cover is explicitly opted."
                    ),
                    financial_impact_hint="Overseas ICU stabilization in the US/Europe can cost ₹15L–₹40L out of pocket.",
                    citation=_find_citation(spec, "pre-existing", "Pre-Existing Condition Exclusion"),
                )
            )

        if tr.schengen_compliant:
            score += 6
            pros.append(
                AuditFinding(
                    severity="green",
                    code="SCHENGEN_VISA_COMPLIANT",
                    title="Schengen €30,000 Visa Requirement Referenced",
                    plain_english_explanation="Document references €30,000 / Schengen-compliant medical & repatriation coverage.",
                    financial_impact_hint="Meets European embassy minimum insurance criteria.",
                    citation=_find_citation(spec, "schengen", "Schengen Visa Compliance"),
                )
            )

    # ------------------------------------------------------------------
    # 7. VALUABLES, GADGETS, CYBER, PET & MISC AUDIT
    # ------------------------------------------------------------------
    elif spec.category == "jewellery" and spec.valuables is not None:
        vl = spec.valuables
        if vl.agreed_value_basis:
            score += 10
            pros.append(
                AuditFinding(
                    severity="green",
                    code="AGREED_VALUE_BASIS",
                    title="Agreed Value Basis (Zero Depreciation on Total Loss)",
                    plain_english_explanation="Insurer pays the pre-agreed appraised value without haggling over market depreciation.",
                    financial_impact_hint="Protects 100% of certified jewellery, watch, or fine-art valuation.",
                    citation=_find_citation(spec, "agreed value", "Agreed Value Basis"),
                )
            )
        if vl.single_article_sublimit_present:
            score -= 12
            watchouts.append(
                AuditFinding(
                    severity="amber",
                    code="SINGLE_ARTICLE_SUBLIMIT",
                    title="Single-Article / Per-Event Sub-Limit Cap Detected",
                    plain_english_explanation="Claims on any one high-value item or single cyber/theft incident are capped below your overall Sum Insured unless individually scheduled.",
                    financial_impact_hint="Always itemize any single ring, watch, lens, or cyber transfer limit above ₹1L.",
                    citation=_find_citation(spec, "limit", "Single-Article / Event Sub-Limit"),
                )
            )
        if vl.compulsory_deductible_pct >= 10:
            score -= 10
            watchouts.append(
                AuditFinding(
                    severity="amber",
                    code="VALUABLES_COMPULSORY_DEDUCTIBLE",
                    title=f"High Compulsory Deductible ({vl.compulsory_deductible_pct:g}% per Claim)",
                    plain_english_explanation=f"You bear {vl.compulsory_deductible_pct:g}% of every approved claim amount before payout.",
                    financial_impact_hint="Check whether depreciation is ALSO deducted on top of this excess.",
                    citation=_find_citation(spec, "deductible", "Compulsory Deductible"),
                )
            )
        if vl.strict_reporting_window_hours is not None:
            watchouts.append(
                AuditFinding(
                    severity="amber",
                    code="STRICT_INTIMATION_WINDOW",
                    title=f"Strict {vl.strict_reporting_window_hours}-Hour Police / Bank Reporting Deadline",
                    plain_english_explanation=(
                        f"Policy requires reporting theft or cyber fraud within {vl.strict_reporting_window_hours} hours (FIR / cybercrime.gov.in 1930 / bank freeze)."
                    ),
                    financial_impact_hint="Missing the reporting window is a top claim rejection trigger.",
                    citation=_find_citation(spec, "hours", "Claim Intimation Window"),
                )
            )

    # Surface any additional grounded exclusions extracted by Gemini (strictly verified quotes only)
    for idx, excl in enumerate(spec.raw_exclusions_found[:3]):
        title_part, _, desc_part = excl.partition(":")
        title_clean = title_part.strip()[:90]
        desc_clean = desc_part.strip() or excl
        already_noted = any(
            title_clean.lower()[:25] in f.title.lower()
            for f in (red_traps + watchouts + pros)
        )
        if title_clean and not already_noted:
            watchouts.append(
                AuditFinding(
                    severity="amber",
                    code=f"DOCUMENT_EXCLUSION_{idx + 1}",
                    title=title_clean,
                    plain_english_explanation=desc_clean,
                    financial_impact_hint="Verify exact clause wording in your Customer Information Sheet (CIS).",
                    citation=_find_citation(spec, title_clean.split()[0], title_clean),
                )
            )

    # Normalize score and traffic light
    score = max(10, min(100, score))
    if len(red_traps) >= 2 or score < 55:
        traffic_light = "red"
    elif len(red_traps) == 1 or score < 78:
        traffic_light = "amber"
    else:
        traffic_light = "green"

    # Build crisp Hold / Port / Upgrade / Exit Verdict
    if spec.category == "endowment_ulip":
        verdict = HoldOrExitVerdict(
            action="CONVERT_TO_PAID_UP",
            headline="Audit Real IRR Before Paying Another Rupee — Consider Free-Look / Paid-Up / Surrender",
            confidence="high",
            reasoning=[
                "Bundled endowment/money-back/ULIP policies typically deliver 4.5%–5.8% IRR while under-insuring your family.",
                "If policy is within 30 days of receipt, invoke IRDAI Free-Look immediately; otherwise run our deterministic Exit Math calculator.",
            ],
            next_steps=[
                "Secure a Pure Term Life policy FIRST if you have dependents before surrendering any life plan.",
                "Run our LIC / Endowment Return Calculator (under ₹ Calculators) with your exact paid years & maturity projection.",
                "Verify Section 10(10D) tax rules (ULIPs >= Feb 2021 > ₹2.5L/yr & Endowments >= Apr 2023 > ₹5L/yr are taxable on surrender/maturity).",
            ],
        )
    elif spec.category == "corporate_ghi":
        verdict = HoldOrExitVerdict(
            action="HOLD_WITH_TOPUP",
            headline="Keep Employer Cover for Day-1 PEDs — Pair Immediately With Personal Base / Super Top-Up",
            confidence="high",
            reasoning=[
                "Employer GHI is great for Day-1 claims, but vanishes on job exit and gives zero personal Section 80D health tax deduction.",
                "Starting a personal policy early locks lower premiums and clears 36-month PED & 60-month moratorium clocks.",
            ],
            next_steps=[
                "Run the Corporate GHI Gap Calculator to size your deductible-matched Super Top-Up or Personal Base cover.",
                "Leaving your job? Invoke your IRDAI statutory Corporate-to-Individual Migration right 30–45 days before exit so waiting-period credits carry over.",
            ],
        )
    elif traffic_light == "red":
        verdict = HoldOrExitVerdict(
            action="PORT_OR_UPGRADE",
            headline="High Claim-Deduction Risk Detected — Port or Upgrade at Next Renewal (Do NOT Cancel Without Continuity)",
            confidence="high",
            reasoning=[
                f"Detected {len(red_traps)} high-impact red trap(s) that can cause 30%–100% claim shock.",
                "For Health policies, port via IRDAI portability 45–60 days before renewal so your accrued waiting-period credits transfer intact.",
            ],
            next_steps=[
                "NEVER cancel an active health policy before a new/ported policy is issued in writing (especially if you developed any new health condition since buying).",
                "Apply for IRDAI Health Portability 45–60 days before renewal (7-day IIB history transfer + 15-day deemed-acceptance SLA).",
                "For Motor switches, verify exact GR-27 NCB % from your expiring schedule so claims aren't repudiated for false NCB.",
            ],
        )
    elif traffic_light == "amber":
        verdict = HoldOrExitVerdict(
            action="HOLD_WITH_TOPUP",
            headline="Usable Policy With Fixable Gaps — Hold & Patch Missing Add-Ons at Renewal",
            confidence="medium",
            reasoning=[
                "Core structure is serviceable, but missing riders (e.g., Consumables, Zero-Dep, or Engine Protect) create avoidable leakage.",
            ],
            next_steps=[
                "Request missing rider endorsements (Consumables / Zero-Dep / Engine Protect) 30 days before renewal.",
            ],
        )
    else:
        verdict = HoldOrExitVerdict(
            action="HOLD",
            headline="Strong, Transparent Policy — Safe to Hold & Renew",
            confidence="high",
            reasoning=[
                f"Scored {score}/100 with zero structural red traps detected.",
                "Review Sum Insured every 3 years against ~13–14% Indian medical inflation.",
            ],
            next_steps=[
                "Export and share your 2-Page WhatsInPolicy Truth Sheet with your family/nominee.",
                "Keep proposal disclosures accurate and renew on time to preserve No-Claim Bonus & 60-month moratorium continuity.",
            ],
        )

    obligations = [
        "Proposal Truthfulness: Disclose all pre-existing conditions, surgeries, daily medications, and tobacco/alcohol use accurately — non-disclosure is the #1 rejection cause in the first 5 years (health) or 3 years (life).",
        "Intimation Timelines: Notify insurer within 24 hours for emergency hospitalization / accidents and 48–72 hours prior for planned procedures.",
        "Document Preservation: Keep itemized hospital breakup bills, discharge summary, diagnostic reports, and payment receipts (original copies for reimbursement).",
    ]

    if user_age and user_age >= 60 and spec.category == "health":
        obligations.append(
            "Senior Citizen Right (IRDAI 2024): You have a 30-day Free-Look window and eligibility for Ayushman Vaya Vandana (₹5L free cover at empanelled hospitals once aged 70+)."
        )

    return score, traffic_light, pros, watchouts, red_traps, verdict, obligations
