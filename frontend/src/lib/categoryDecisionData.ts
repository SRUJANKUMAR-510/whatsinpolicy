/**
 * Shared Category-Specific Decision Kit Metadata (Single Source of Truth)
 *
 * Used by both `api.ts` (offline/instant fallback) and `pdfExporter.ts` (defense-in-depth
 * sanitization) so every Decision PDF strictly matches the selected insurance category:
 *  - Only 2-3 most relevant court rulings for that exact policy type
 *  - Zero cross-category denial triggers (e.g., never Motor waterlogging on a Travel PDF)
 *  - Evergreen category-accurate documents checklist & direct official purchase steps
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

export const CATEGORY_PRIORITY_RULINGS: Record<string, string[]> = {
  health: [
    "manmohan_nanda_2021",
    "jacob_punnen_2021",
    "irdai_ombudsman_5000_penalty_2024",
  ],
  term_life: [
    "mahakali_sujatha_2024",
    "sulbha_prakash_motegaonkar_2015",
    "rekhaben_rathod_2019",
  ],
  endowment_ulip: [
    "mahakali_sujatha_2024",
    "sulbha_prakash_motegaonkar_2015",
    "rekhaben_rathod_2019",
  ],
  motor: [
    "om_prakash_2017",
    "new_india_pradeep_kumar_2009",
    "gr27_ncb_verification_rule",
  ],
  travel: [
    "manmohan_nanda_2021",
    "gurmel_singh_2022",
    "irdai_ombudsman_5000_penalty_2024",
  ],
  home: [
    "texco_marketing_2022",
    "new_india_pradeep_kumar_2009",
    "canara_bank_united_india_2020",
  ],
  jewellery: [
    "texco_marketing_2022",
    "gurmel_singh_2022",
    "shivram_chandra_jagarnath_2022",
  ],
};

const OFF_CATEGORY_DENIAL_KEYWORDS: Record<string, string[]> = {
  travel: [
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
  ],
  health: [
    "motor",
    "waterlogging",
    "engine protector",
    "hydrostatic",
    "zero-dep",
    "ncb",
    "vehicle",
    "passport",
    "baggage",
  ],
  term_life: [
    "motor",
    "waterlogging",
    "engine protector",
    "room-rent",
    "consumables",
    "baggage",
    "hernia",
    "cataract",
  ],
  motor: [
    "room-rent",
    "maternity",
    "pre-existing disease",
    "baggage",
    "passport",
    "jewellery",
    "hernia",
    "cataract",
    "24-month waiting",
  ],
  home: [
    "motor",
    "waterlogging",
    "engine protector",
    "hydrostatic",
    "room-rent",
    "passport",
    "ncb",
    "hernia",
    "cataract",
    "24-month waiting",
  ],
  jewellery: [
    "motor",
    "waterlogging",
    "engine protector",
    "hydrostatic",
    "room-rent",
    "passport",
    "ncb",
    "hernia",
    "cataract",
    "24-month waiting",
  ],
};

export const CATEGORY_DEFAULT_DENIAL_TRIGGERS: Record<string, string[]> = {
  health: [
    "Undisclosed pre-existing illnesses, regular medications, or past surgeries during proposal.",
    "Room-rent upgrades beyond policy cap triggering proportionate cuts across the entire hospital bill.",
    "Non-medical consumables, unapproved daycare procedures, or treatment during initial waiting periods.",
  ],
  term_life: [
    "Undisclosed tobacco/alcohol use, prior medical history, or existing life insurance policies within the 3-year Section 45 window.",
    "Income mismatch during financial underwriting or nominee/beneficiary KYC discrepancies.",
    "Policy lapse due to missed renewal beyond the statutory grace period.",
  ],
  motor: [
    "Hydrostatic lock / engine damage after driving through waterlogged roads without Engine Protector add-on.",
    "Incorrect No-Claim Bonus (NCB %) declared while switching insurers or expired driving licence at time of accident.",
    "Repairs started before surveyor inspection or missing Zero-Depreciation / Consumables cover.",
  ],
  travel: [
    "Pre-existing medical conditions not declared or not covered under emergency life-threatening stabilization clauses.",
    "Missing airline Property Irregularity Report (PIR) for lost/delayed baggage or missing police report for theft abroad.",
    "Adventure sports, alcohol-related incidents, or trip cancellations outside named covered perils.",
  ],
  home: [
    "Underinsurance triggering the Average Clause (insuring structure below actual rebuilding cost).",
    "Unreported commercial use of residential property or claims without fire/police/society incident documentation.",
    "Valuables/appliances not explicitly listed under Contents cover or wear-and-tear exclusions.",
  ],
  jewellery: [
    "Loss outside home/bank locker when the policy only covers in-premises burglary instead of Worldwide All-Risk.",
    "Missing purchase invoices, hallmark certificates, or certified jeweller valuation for high-value ornaments.",
    "Unexplained mysterious disappearance without police FIR or forced-entry evidence where required.",
  ],
};

export const CATEGORY_DOCUMENTS_READY: Record<string, string[]> = {
  health: [
    "PAN card & Aadhaar (for instant IRDAI-mandated digital e-KYC).",
    "List of existing medications, diagnoses, surgeries, or implants (with exact year) for truthful disclosure.",
    "Existing policy schedule + 3-year claim history (only if porting or adding a super top-up).",
    "Recent lab reports or discharge summaries if any family member has a pre-existing condition.",
  ],
  term_life: [
    "PAN card & Aadhaar (identity + age proof for digital e-KYC).",
    "Income proof: last 3 months' salary slips + Form 16 (salaried) or last 2 years' ITR with computation (self-employed).",
    "Details of any existing life/term policies (insurer name & total sum assured).",
    "Nominee's full legal name, date of birth, relationship, and bank details for MWP Act / payout setup.",
  ],
  motor: [
    "Vehicle Registration Certificate (RC copy) with engine & chassis numbers.",
    "Expiring policy copy showing exact No-Claim Bonus (NCB %) and previous insurer name (skip if brand-new vehicle).",
    "Valid Driving Licence & PAN/Aadhaar for owner-driver KYC.",
    "Vehicle invoice (for brand-new car/EV to verify exact Return-to-Invoice value).",
  ],
  travel: [
    "Passport copy of each traveller (exact spelling, passport number, date of birth, and expiry date).",
    "Confirmed trip start & return dates plus destination countries (check Schengen EUR 30,000 visa mandate if Europe).",
    "PAN or Aadhaar for proposer e-KYC and Indian residential address.",
    "Brief list of any ongoing chronic medical conditions/prescriptions to declare accurately.",
  ],
  home: [
    "PAN & Aadhaar of owner or tenant for digital e-KYC.",
    "Approximate built-up / carpet area (sq. ft.) and local rebuilding cost estimate (not land market value).",
    "Property ownership proof or rent agreement (for tenant contents cover).",
    "Itemized list + approximate bills for high-value electronics, appliances, or home contents.",
  ],
  jewellery: [
    "PAN & Aadhaar of the policyholder for e-KYC.",
    "Purchase invoices, GST bills, or BIS hallmark certificates for gold/diamond items.",
    "Certified jeweller valuation report (typically required for single items above Rs. 2L-5L).",
    "Clear close-up photos of each insured ornament stored safely with you for future claim proof.",
  ],
};

export const CATEGORY_PURCHASE_STEPS: Record<string, string[]> = {
  health: [
    "Open the verified official insurer link above directly (avoid search-ad broker popups or phone-callback traps).",
    "Select 'Health Insurance', enter your family ages & city, and choose the exact Plan Name & UIN listed in Section 1.",
    "Verify zero room-rent cap, Consumables / Restoration riders, and enter all medical & lifestyle details yourself.",
    "Complete e-KYC, pay directly on the insurer portal, and check your delivered policy PDF within the 30-day Free-Look window.",
  ],
  term_life: [
    "Open the verified official insurer link above directly to get direct online pricing without agent commission.",
    "Select 'Term Life Insurance', enter age, income, cover & policy term, and match the exact Plan Name & UIN from Section 1.",
    "Keep base cover clean, opt for Married Women's Property (MWP) Act endorsement if applicable, and complete disclosures truthfully.",
    "Upload income/KYC proofs, finish tele/physical medicals, and verify the issued policy PDF within the 30-day Free-Look window.",
  ],
  motor: [
    "Open the verified official insurer link above directly (skip third-party comparison sites asking for spam OTPs).",
    "Select 'Car / Bike / EV Insurance', enter registration number (or 'New Vehicle'), and choose the exact Plan Name & UIN.",
    "Match IDV accurately, toggle required add-ons (Zero-Dep, Engine/Battery Protect, RTI, Consumables), and confirm exact NCB %.",
    "Pay directly on the insurer portal, download the instant policy PDF, and check engine/chassis numbers & endorsements immediately.",
  ],
  travel: [
    "Open the verified official insurer link above directly to buy without broker markups or telemarketing calls.",
    "Select 'Travel Insurance', enter destination countries, exact departure-to-return dates, and traveller ages.",
    "Pick the exact Plan Name & UIN from Section 1 (verify USD/EUR medical cover & deductibles before checkout).",
    "Enter exact passport details, complete e-KYC, pay directly, and download the Embassy/Visa-ready policy certificate immediately.",
  ],
  home: [
    "Open the verified official insurer link above directly (avoid broker forms).",
    "Select 'Home Insurance' (Bharat Griha Raksha / Home Shield) and match the exact Plan Name & UIN from Section 1.",
    "Enter accurate rebuilding cost (carpet area x construction rate) + itemized contents value so Average Clause is avoided.",
    "Complete e-KYC, pay directly, and verify insured address, sum insured & perils covered in the issued policy PDF.",
  ],
  jewellery: [
    "Open the verified official insurer link above directly.",
    "Navigate to 'Home / Valuables / All-Risk Jewellery Insurance' and match the exact Plan Name & UIN from Section 1.",
    "Confirm Worldwide / Outside-Home transit coverage (not just locked-safe burglary) and upload invoices/valuations as requested.",
    "Complete e-KYC, pay directly, and verify every scheduled ornament's weight, value & sub-limit in the final policy PDF.",
  ],
};

export const CATEGORY_GUARDRAILS: Record<string, string[]> = {
  health: [
    "Fill every medical, medication, surgery, and habit question yourself - never let an agent mark 'No' casually (SC 2019).",
    "Porting an existing health policy? Apply 45-60 days before renewal and NEVER cancel the old policy until the new one is issued.",
    "Inspect the final policy schedule & Customer Information Sheet (CIS) inside IRDAI's 30-day Free-Look cancellation window.",
  ],
  term_life: [
    "Disclose all existing life policies, medical history, and smoking/alcohol habits truthfully (Section 45 3-year contestability rule).",
    "Add nominee details accurately and consider MWP Act endorsement at proposal stage if protecting spouse/children from creditors.",
    "Verify policy term, payout mode (lump sum vs staggered), and rider wordings inside the 30-day Free-Look window.",
  ],
  motor: [
    "Declare exact GR-27 No-Claim Bonus (NCB %) from your expiring policy schedule - wrong NCB can trigger claim deductions.",
    "Verify that IDV matches fair market value and required add-ons (Zero-Dep, Engine/EV Battery, RTI) appear explicitly on the schedule.",
    "For renewal break-in policies, complete live video/photo inspection promptly before coverage activates.",
  ],
  travel: [
    "Match traveller names, passport numbers, and travel dates (India departure to India return) character-for-character.",
    "Declare pre-existing illnesses honestly and check whether the policy covers emergency life-threatening PED stabilization.",
    "Save the insurer's 24x7 international emergency assistance helpline on your phone before boarding.",
  ],
  home: [
    "Insure structure at full current construction rebuilding cost (not land value) to avoid Average Clause proportionate claim cuts.",
    "Confirm whether rent-for-alternative-accommodation and electrical/appliance breakdown add-ons are included on the schedule.",
    "Keep digital photos of rooms and major bills in cloud storage as quick loss proof.",
  ],
  jewellery: [
    "Verify whether 'worn on person / outside home' and 'bank locker' transit are explicitly endorsed on the schedule.",
    "Check single-item sub-limits and valuation certificate requirements before paying the premium.",
    "Store purchase invoices, hallmark proof, and photos separately from the physical ornaments.",
  ],
};

export function selectCategoryRulings(category: string, allRulings: any[]): any[] {
  const cat = (category || "health").toLowerCase();
  const byId = new Map<string, any>();
  for (const r of allRulings || []) {
    if (r?.ruling_id) byId.set(r.ruling_id, r);
  }

  const picked: any[] = [];
  const seen = new Set<string>();

  for (const rid of CATEGORY_PRIORITY_RULINGS[cat] || []) {
    const found = byId.get(rid);
    if (found && !seen.has(rid)) {
      picked.push(found);
      seen.add(rid);
    }
  }

  if (picked.length < 3) {
    for (const r of allRulings || []) {
      const rid = r?.ruling_id || r?.case_name || "";
      if (seen.has(rid)) continue;
      if (!r?.categories || r.categories.includes(cat)) {
        picked.push(r);
        seen.add(rid);
        if (picked.length >= 3) break;
      }
    }
  }

  return picked.slice(0, 3);
}

export function filterCategoryDenialTriggers(
  category: string,
  insurerReasons: string[] | undefined | null
): string[] {
  const cat = (category || "health").toLowerCase();
  const banned = OFF_CATEGORY_DENIAL_KEYWORDS[cat] || [];
  const cleaned: string[] = [];

  for (const raw of insurerReasons || []) {
    const text = String(raw || "").trim();
    if (!text) continue;
    const lowered = text.toLowerCase();
    if (banned.some((kw) => lowered.includes(kw))) continue;
    cleaned.push(text);
  }

  if (cleaned.length < 2) {
    for (const fallback of CATEGORY_DEFAULT_DENIAL_TRIGGERS[cat] || CATEGORY_DEFAULT_DENIAL_TRIGGERS.health) {
      if (!cleaned.includes(fallback)) {
        cleaned.push(fallback);
      }
      if (cleaned.length >= 3) break;
    }
  }

  return cleaned.slice(0, 3);
}
