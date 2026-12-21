/**
 * Pure frontend input validation layer for WhatsInPolicy v4.
 * Tested independently via automated unit tests (`frontend/tests/validators.test.mjs`)
 * so every single input field boundary is verified cleanly before hitting the API.
 */

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateBudgetRange(minStr: string, maxStr: string): ValidationResult {
  const maxNum = Number(maxStr);
  if (!maxStr.trim() || !Number.isFinite(maxNum) || maxNum <= 0) {
    return { valid: false, error: "Please enter a positive maximum annual budget (greater than ₹0)." };
  }
  if (minStr.trim()) {
    const minNum = Number(minStr);
    if (!Number.isFinite(minNum) || minNum <= 0) {
      return { valid: false, error: "Minimum annual budget must be a positive number greater than ₹0." };
    }
    if (minNum > maxNum) {
      return { valid: false, error: "Minimum budget cannot be greater than maximum budget." };
    }
  }
  return { valid: true };
}

export function validateCompareInputs(
  category: string,
  fields: Record<string, string>
): ValidationResult {
  const budgetCheck = validateBudgetRange(fields.budgetMin || "", fields.budgetMax || "");
  if (!budgetCheck.valid) return budgetCheck;

  if (category === "health") {
    const age = Number(fields.age);
    const si = Number(fields.sumInsuredLakhs);
    const fam = fields.familySize?.trim() ? Number(fields.familySize) : 1;
    const corp = fields.existingCorpLakhs?.trim() ? Number(fields.existingCorpLakhs) : 0;
    const ind = fields.existingIndLakhs?.trim() ? Number(fields.existingIndLakhs) : 0;
    if (!Number.isFinite(age) || age < 18 || age > 85) {
      return { valid: false, error: "Applicant age must be between 18 and 85 years." };
    }
    if (fields.eldestMemberAge?.trim()) {
      const eldest = Number(fields.eldestMemberAge);
      if (!Number.isFinite(eldest) || eldest < 18 || eldest > 90) {
        return { valid: false, error: "Eldest covered member age must be between 18 and 90 years." };
      }
      if (eldest < age) {
        return { valid: false, error: "Eldest covered member age cannot be younger than applicant age." };
      }
    }
    if (!Number.isFinite(si) || si <= 0 || si > 500) {
      return {
        valid: false,
        error: "Target Health Cover must be a positive amount in ₹ Lakhs (decimals allowed).",
      };
    }
    if (!Number.isFinite(fam) || fam < 1 || fam > 8) {
      return { valid: false, error: "Members covered must be between 1 and 8." };
    }
    if (!Number.isFinite(corp) || corp < 0 || !Number.isFinite(ind) || ind < 0) {
      return { valid: false, error: "Existing office and personal covers cannot be negative." };
    }
    return { valid: true };
  }

  if (category === "term_life") {
    const age = Number(fields.age);
    const isNonEarning =
      fields.occupationClass === "homemaker_or_other" || fields.occupationClass === "retired_parent";
    const income = fields.annualIncome?.trim() === "" && isNonEarning ? 0 : Number(fields.annualIncome);
    if (!Number.isFinite(age) || age < 18 || age > 65) {
      return { valid: false, error: "Term life applicant age must be between 18 and 65 years." };
    }
    if (!Number.isFinite(income) || income < 0 || (!isNonEarning && income <= 0)) {
      return {
        valid: false,
        error: "Annual income must be greater than ₹0 (Homemakers / Retired Parents may enter ₹0).",
      };
    }
    if (fields.targetCoverCrores?.trim()) {
      const targetCr = Number(fields.targetCoverCrores);
      if (!Number.isFinite(targetCr) || targetCr <= 0 || targetCr > 50) {
        return { valid: false, error: "Optional target cover override must be between 0.1 and 50 ₹ Crores." };
      }
    }
    return { valid: true };
  }

  if (category === "motor") {
    const idv = Number(fields.idvInr);
    const ncb = Number(fields.ncbPct || "0");
    if (!Number.isFinite(idv) || idv <= 0) {
      return { valid: false, error: "Vehicle IDV / value must be greater than ₹0." };
    }
    if (!Number.isFinite(ncb) || ncb < 0 || ncb > 50) {
      return { valid: false, error: "Existing NCB must be between 0% and 50%." };
    }
    return { valid: true };
  }

  if (category === "travel") {
    const age = Number(fields.age);
    const days = Number(fields.tripDays);
    const count = fields.travellersCount?.trim() ? Number(fields.travellersCount) : 1;
    if (!Number.isFinite(age) || age < 1 || age > 85) {
      return { valid: false, error: "Traveller age must be between 1 and 85 years." };
    }
    if (fields.youngestTravellerAge?.trim()) {
      const youngest = Number(fields.youngestTravellerAge);
      if (!Number.isFinite(youngest) || youngest < 1 || youngest > 85) {
        return { valid: false, error: "Youngest traveller age must be between 1 and 85 years." };
      }
      if (youngest > age) {
        return { valid: false, error: "Youngest traveller age cannot exceed eldest traveller age." };
      }
    }
    if (!Number.isFinite(days) || days < 1 || days > 365) {
      return { valid: false, error: "Trip duration must be between 1 and 365 days." };
    }
    if (!Number.isFinite(count) || count < 1 || count > 15) {
      return { valid: false, error: "Number of travellers must be between 1 and 15." };
    }
    return { valid: true };
  }

  if (category === "home") {
    const isTenant = fields.homeCoverageProfile === "tenant_contents" || fields.ownership === "renter";
    const reb = isTenant ? 0 : fields.rebuildValue?.trim() ? Number(fields.rebuildValue) : 0;
    const cont = fields.contentsValue?.trim() ? Number(fields.contentsValue) : 0;
    if (isTenant) {
      if (!Number.isFinite(cont) || cont <= 0) {
        return {
          valid: false,
          error: "Tenant / Contents-Only cover requires a positive Household Contents Value (greater than ₹0).",
        };
      }
      return { valid: true };
    }
    if ((reb <= 0 && cont <= 0) || reb < 0 || cont < 0) {
      return {
        valid: false,
        error: "Enter a positive building rebuilding value and/or contents value (no negatives).",
      };
    }
    return { valid: true };
  }

  if (category === "jewellery") {
    const sub = fields.assetSubtype || "jewellery_watches";
    const val = Number(fields.jewelleryValue);
    if (!Number.isFinite(val) || val <= 0) {
      const labelMap: Record<string, string> = {
        jewellery_watches: "Total declared jewellery, silverware & watch value",
        art_antiques: "Total declared art, antique & collectibles appraisal value",
        gadgets_electronics: "Original GST device invoice value",
        personal_cyber: "Target cyber cover sum insured",
        pet: "Target annual vet cover amount",
        bicycle_hobby: "Asset purchase / declared value",
      };
      return {
        valid: false,
        error: `${labelMap[sub] || "Declared value"} must be greater than ₹0.`,
      };
    }
    if (sub === "jewellery_watches" && fields.singleHighestItemInr?.trim()) {
      const singleMax = Number(fields.singleHighestItemInr);
      if (!Number.isFinite(singleMax) || singleMax <= 0) {
        return { valid: false, error: "Single highest-value item must be greater than ₹0." };
      }
      if (singleMax > val) {
        return {
          valid: false,
          error: "Single highest-value item cannot exceed Total Declared Value.",
        };
      }
    }
    if (sub === "art_antiques" && fields.itemizedPiecesCount?.trim()) {
      const pieces = Number(fields.itemizedPiecesCount);
      if (!Number.isInteger(pieces) || pieces < 1 || pieces > 500) {
        return { valid: false, error: "Number of itemized pieces must be a whole number between 1 and 500." };
      }
    }
    if (sub === "pet") {
      const petAge = Number(fields.petAgeYears);
      if (!Number.isFinite(petAge) || petAge < 0.2 || petAge > 15) {
        return {
          valid: false,
          error: "Pet age must be between 0.2 and 15 years (e.g., 0.5 for 6 months).",
        };
      }
    }
    return { valid: true };
  }

  return { valid: false, error: "Unsupported insurance category." };
}

export function validateHealthSimInputs(input: {
  sumInsured: string;
  hospitalBill: string;
  days: string;
  roomRent: string;
  copayPct?: string;
}): ValidationResult {
  const si = Number(input.sumInsured);
  const bill = Number(input.hospitalBill);
  const days = Number(input.days);
  const rent = Number(input.roomRent);
  const copay = Number(input.copayPct || "0");
  if (!Number.isFinite(si) || si <= 0 || !Number.isFinite(bill) || bill <= 0) {
    return { valid: false, error: "Sum Insured and Hospital Bill must be positive numbers." };
  }
  if (!Number.isFinite(days) || days <= 0 || !Number.isFinite(rent) || rent <= 0) {
    return { valid: false, error: "Days admitted and daily room rent must be greater than 0." };
  }
  if (!Number.isFinite(copay) || copay < 0 || copay > 80) {
    return { valid: false, error: "Co-pay must be between 0% and 80%." };
  }
  return { valid: true };
}

export function validateTermHlvInputs(input: {
  age: string;
  annualIncome: string;
  loans?: string;
  existingCover?: string;
  assets?: string;
}): ValidationResult {
  const age = Number(input.age);
  const inc = Number(input.annualIncome);
  const loans = Number(input.loans || "0");
  const existing = Number(input.existingCover || "0");
  const assets = Number(input.assets || "0");
  if (!Number.isFinite(age) || age < 18 || age > 65) {
    return { valid: false, error: "Applicant age must be between 18 and 65." };
  }
  if (!Number.isFinite(inc) || inc <= 0) {
    return { valid: false, error: "Annual income must be greater than ₹0." };
  }
  if (loans < 0 || existing < 0 || assets < 0) {
    return { valid: false, error: "Loans, existing cover, and liquid savings cannot be negative." };
  }
  return { valid: true };
}

export function validateHomeBgrInputs(input: {
  carpetArea: string;
  ratePerSqft: string;
  sumInsured: string;
  damageClaim: string;
}): ValidationResult {
  const area = Number(input.carpetArea);
  const rate = Number(input.ratePerSqft);
  const si = Number(input.sumInsured);
  const claim = Number(input.damageClaim);
  if (
    !Number.isFinite(area) ||
    area <= 0 ||
    !Number.isFinite(rate) ||
    rate <= 0 ||
    !Number.isFinite(si) ||
    si <= 0 ||
    !Number.isFinite(claim) ||
    claim <= 0
  ) {
    return { valid: false, error: "All Home BGR calculator inputs must be greater than 0." };
  }
  return { valid: true };
}

export function validateXRayText(text: string): ValidationResult {
  const trimmed = text.trim();
  if (trimmed.length < 40) {
    return { valid: false, error: "Paste at least 40 characters of policy wording or upload a PDF/TXT file." };
  }
  if (trimmed.length > 400000) {
    return { valid: false, error: "Policy text exceeds the 400,000-character safety limit." };
  }
  return { valid: true };
}

export function validateDisputeThinkInputs(input: {
  insurerName: string;
  claimAmount: string;
  situation: string;
  whatWrong: string;
}): ValidationResult {
  if (input.insurerName.trim().length < 2) {
    return { valid: false, error: "Enter the insurance company name (at least 2 characters)." };
  }
  const amt = Number(input.claimAmount);
  if (!Number.isFinite(amt) || amt <= 0) {
    return { valid: false, error: "Enter a valid disputed claim amount greater than ₹0." };
  }
  if (input.situation.trim().length < 15) {
    return { valid: false, error: "Describe what happened in at least 15 characters." };
  }
  if (input.whatWrong.trim().length < 10) {
    return { valid: false, error: "Describe what the insurer/TPA did wrong in at least 10 characters." };
  }
  return { valid: true };
}

export function validateReviewInputs(input: {
  alias: string;
  rating: number;
  comment: string;
}): ValidationResult {
  if (input.alias.trim().length < 2 || input.alias.trim().length > 40) {
    return { valid: false, error: "Display alias must be between 2 and 40 characters." };
  }
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    return { valid: false, error: "Rating must be an integer between 1 and 5." };
  }
  if (input.comment.trim().length < 12 || input.comment.trim().length > 800) {
    return { valid: false, error: "Review comment must be between 12 and 800 characters." };
  }
  return { valid: true };
}

export function validateSuggestionInputs(input: {
  alias: string;
  title: string;
  description: string;
}): ValidationResult {
  if (input.alias.trim().length < 2 || input.alias.trim().length > 40) {
    return { valid: false, error: "Display alias must be between 2 and 40 characters." };
  }
  if (input.title.trim().length < 5 || input.title.trim().length > 120) {
    return { valid: false, error: "Title must be between 5 and 120 characters." };
  }
  if (input.description.trim().length < 12 || input.description.trim().length > 1000) {
    return { valid: false, error: "Details must be between 12 and 1000 characters." };
  }
  return { valid: true };
}
