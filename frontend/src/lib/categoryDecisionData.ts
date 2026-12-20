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

export const SUBASSET_LABELS: Record<string, string> = {
  jewellery_watches: "Jewellery, Silverware & Luxury Watches",
  art_antiques: "Fine Art, Paintings, Antiques & Collectibles",
  gadgets_electronics: "Portable Electronics & Gadgets",
  personal_cyber: "Personal Cyber & Digital Fraud",
  pet: "Household Pets (Dogs & Cats)",
  bicycle_hobby: "High-Value Bicycles, E-Bikes, Musical & Sports Gear",
};

export const SUBASSET_DENIAL_TRIGGERS: Record<string, string[]> = {
  art_antiques: [
    "Missing certified valuer/art appraisal certificate reviewed & accepted by the insurer BEFORE policy issuance.",
    "Damage during transit or exhibition when Nail-to-Nail Transit endorsement was not added.",
    "Gradual deterioration, restoration/cleaning damage, or mysterious disappearance without police FIR.",
  ],
  gadgets_electronics: [
    "Missing original GST purchase invoice or mismatched Serial / IMEI number on the policy schedule.",
    "Theft of devices left unattended in parked vehicles or public transport without forced-entry proof.",
    "Commercial/rental shoot usage on a personal policy, software failures, or normal battery wear-and-tear.",
  ],
  personal_cyber: [
    "Delayed reporting beyond the policy's mandatory 24-72 hour bank dispute & cybercrime.gov.in window.",
    "Voluntarily sharing PIN/OTP without demonstrable phishing/social-engineering coercion or excluded crypto wallets.",
    "Section-wise payout sub-limits capping unauthorized fund transfers to 25%-50% of overall Sum Insured.",
  ],
  pet: [
    "Missing up-to-date registered vet vaccination card for preventable viral illnesses (Parvo, Distemper, Rabies).",
    "Claims during initial 30-day illness waiting period, pre-existing conditions, or excluded routine grooming/neutering.",
    "Mandatory 10%-20% co-pay triggered when RFID microchip / required pet ID is absent or pet is senior.",
  ],
  bicycle_hobby: [
    "Theft of a bicycle/e-bike left unlocked in a public area or missing police FIR copy.",
    "Commercial rental use, professional competitive racing, or e-bikes exceeding 250W / 25 km/h MV Act threshold.",
    "Cosmetic scratches, normal tyre/string wear-and-tear, or missing purchase bill/valuation for instruments.",
  ],
};

export const SUBASSET_DOCUMENTS_READY: Record<string, string[]> = {
  art_antiques: [
    "PAN & Aadhaar of the policyholder for digital e-KYC.",
    "Certified Appraisal / Valuation Certificate from a recognized art/antique valuer (mandatory for Agreed Value).",
    "Itemized schedule with artist/provenance notes, dimensions, and high-resolution photographs.",
    "Details of home security setup (CCTV, alarm, vault) if total portfolio value is high.",
  ],
  gadgets_electronics: [
    "Original GST purchase invoice showing buyer name, date of purchase, and invoice value.",
    "Exact IMEI number (phones/tablets) or Serial Number (laptops, cameras, lenses, DGCA UIN for drones).",
    "PAN & Aadhaar for proposer e-KYC.",
    "Clear photos/short video of working device condition (for devices older than 30 days).",
  ],
  personal_cyber: [
    "PAN & Aadhaar of proposer (and family members' dates of birth if choosing Family Floater).",
    "Summary of primary bank accounts, cards, and UPI-linked mobile security hygiene (never share passwords or PINs).",
    "Bookmark India's National Cybercrime Helpline (1930) & cybercrime.gov.in for rapid incident reporting.",
    "Existing cyber or home policy details (if checking for overlapping cover).",
  ],
  pet: [
    "Up-to-date registered veterinarian Vaccination Card & recent health/fitness certificate.",
    "Clear front-face & full-body photos of your pet (plus RFID microchip number if already microchipped).",
    "Breed, exact age/date of birth, and honest disclosure of any past surgeries or chronic conditions.",
    "PAN & Aadhaar of the pet parent for digital e-KYC.",
  ],
  bicycle_hobby: [
    "Original GST purchase invoice (or certified appraisal for vintage musical instruments).",
    "Frame Serial Number (for bicycles/e-bikes) or Manufacturer Serial Number (musical/sports gear) + clear photos.",
    "Battery/motor wattage spec sheet for E-Bikes (confirming <=250W / <=25 km/h non-MV-Act category).",
    "PAN & Aadhaar for proposer e-KYC.",
  ],
};

export const SUBASSET_PURCHASE_STEPS: Record<string, string[]> = {
  art_antiques: [
    "Open the verified official insurer link above directly (avoid broker lead traps).",
    "Navigate to 'Home / Bharat Griha Raksha - Optional Valuable Contents' or 'Fine Art All-Risk' and match Section 1.",
    "Upload your Certified Valuer Appraisal upfront so the insurer formally accepts Agreed Value (zero depreciation).",
    "Complete e-KYC, pay directly, and verify every itemized artwork/antique & transit endorsement on the final PDF.",
  ],
  gadgets_electronics: [
    "Open the verified official insurer link above directly.",
    "Select 'Portable Electronic Equipment / Gadget Protection' and match the Plan Name & UIN from Section 1.",
    "Enter exact GST invoice value, purchase date & Serial/IMEI number; toggle Accidental + Liquid + Theft cover.",
    "Complete e-KYC, pay directly, and verify compulsory deductible %, depreciation slab & IMEI on the delivered PDF.",
  ],
  personal_cyber: [
    "Open the verified official insurer link above directly (never share bank passwords/OTPs on any portal).",
    "Select 'Personal / Individual Cyber Insurance' and match the Plan Name & UIN from Section 1.",
    "Pick Individual or Family Floater, check unauthorized UPI/card sub-limits, and confirm the 72-hour reporting rule.",
    "Complete e-KYC, pay directly, and save the insurer's 24x7 cyber-claim emergency number alongside helpline 1930.",
  ],
  pet: [
    "Open the verified official insurer link above directly.",
    "Select 'Pet Insurance' and match the Plan Name & UIN from Section 1 (confirm Dog/Cat eligibility).",
    "Enter pet age, breed, vaccination details & toggle desired add-ons (OPD, Third-Party Bite Liability, Mortality).",
    "Upload pet photos/vaccination card, complete e-KYC, pay directly, and verify waiting periods & co-pay on the PDF.",
  ],
  bicycle_hobby: [
    "Open the verified official insurer link above directly.",
    "Select 'Pedal Cycle / All-Risk Personal Equipment' and match the Plan Name & UIN from Section 1.",
    "Enter invoice value, frame/item serial number & toggle Accidental Damage, Theft & Third-Party/Rider PA cover.",
    "Complete e-KYC, pay directly, and verify territorial scope & lock/security clauses on your policy schedule.",
  ],
};

export const SUBASSET_GUARDRAILS: Record<string, string[]> = {
  art_antiques: [
    "Agreed Value is only binding if the insurer accepts your qualified valuer's Appraisal Certificate before loss.",
    "Confirm whether transit/exhibition movement outside your insured address is explicitly endorsed.",
    "Store appraisal certificates and high-res photos in cloud storage separate from the insured premises.",
  ],
  gadgets_electronics: [
    "Verify exact IMEI/Serial Number on the schedule - mismatched identifiers are a top claim denial cause.",
    "Understand age-based depreciation + compulsory deductible (5%-10%) before insuring gadgets older than 24 months.",
    "Never leave insured laptops/cameras unattended in parked cars; file a police FIR immediately for theft/snatching.",
  ],
  personal_cyber: [
    "In case of UPI/card fraud, freeze accounts immediately and file on cybercrime.gov.in (1930) within 24-72 hours.",
    "Check per-section sub-limits (unauthorized fund transfer vs identity theft vs legal fees) in the CIS.",
    "Keep transaction alerts, bank dispute reference numbers, and phishing screenshots preserved as claim evidence.",
  ],
  pet: [
    "Keep annual vaccinations strictly on schedule - lapses invalidate viral illness claims.",
    "Declare all prior vet visits/surgeries honestly and note the 30-day illness waiting period before coverage starts.",
    "Check whether RFID microchipping waives co-pay or increases surgery payout limits on your chosen plan.",
  ],
  bicycle_hobby: [
    "Always use an approved lock when parking bicycles/e-bikes in public - unlocked theft is excluded.",
    "Keep purchase bills, serial numbers, and photos stored digitally; verify personal/non-racing use wording.",
    "For electric bicycles exceeding 250W or 25 km/h, purchase a standard Motor EV two-wheeler policy instead.",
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
