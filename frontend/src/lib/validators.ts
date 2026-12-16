/**
 * Pure, deterministic frontend input validation layer for WhatsInPolicy.
 * Tested independently via automated unit tests (`frontend/tests/validators.test.mjs`)
 * so every single input field boundary is verified before hitting the API.
 */

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateBudgetRange(minStr: string, maxStr: string): ValidationResult {
  const maxNum = Number(maxStr);
  if (!maxStr.trim() || Number.isNaN(maxNum) || maxNum < 300) {
    return { valid: false, error: "Please enter your maximum annual budget (minimum ₹300)." };
  }
  if (maxNum > 1000000) {
    return { valid: false, error: "Maximum annual budget cannot exceed ₹10,00,000." };
  }
  if (minStr.trim()) {
    const minNum = Number(minStr);
    if (Number.isNaN(minNum) || minNum < 250) {
      return { valid: false, error: "Minimum annual budget must be at least ₹250." };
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
    const fam = Number(fields.familySize || "1");
    if (!age || age < 18 || age > 85) {
      return { valid: false, error: "Applicant age must be between 18 and 85 years." };
    }
    if (!si || si < 5 || si > 100) {
      return { valid: false, error: "Target Health Cover must be between ₹5 Lakhs and ₹100 Lakhs." };
    }
    if (fam < 1 || fam > 8) {
      return { valid: false, error: "Members covered must be between 1 and 8." };
    }
    return { valid: true };
  }

  if (category === "term_life") {
    const age = Number(fields.age);
    const income = Number(fields.annualIncome);
    if (!age || age < 18 || age > 65) {
      return { valid: false, error: "Term life applicant age must be between 18 and 65 years." };
    }
    if (!income || income < 200000) {
      return { valid: false, error: "Annual income must be at least ₹2,00,000 for IRDAI HLV calculation." };
    }
    return { valid: true };
  }

  if (category === "motor") {
    const idv = Number(fields.idvInr);
    const ncb = Number(fields.ncbPct || "0");
    if (!idv || idv < 25000) {
      return { valid: false, error: "Vehicle IDV / value must be at least ₹25,000." };
    }
    if (ncb < 0 || ncb > 50) {
      return { valid: false, error: "Existing NCB must be between 0% and 50%." };
    }
    return { valid: true };
  }

  if (category === "travel") {
    const age = Number(fields.age);
    const days = Number(fields.tripDays);
    if (!age || age < 1 || age > 85) {
      return { valid: false, error: "Traveller age must be between 1 and 85 years." };
    }
    if (!days || days < 1 || days > 365) {
      return { valid: false, error: "Trip duration must be between 1 and 365 days." };
    }
    return { valid: true };
  }

  if (category === "home") {
    const reb = Number(fields.rebuildValue || "0");
    const cont = Number(fields.contentsValue || "0");
    if (reb < 500000 && cont < 100000) {
      return { valid: false, error: "Enter building rebuilding value (≥ ₹5L) or contents value (≥ ₹1L)." };
    }
    return { valid: true };
  }

  if (category === "jewellery") {
    const val = Number(fields.jewelleryValue);
    if (!val || val < 50000) {
      return { valid: false, error: "Declared jewellery value must be at least ₹50,000." };
    }
    return { valid: true };
  }

  return { valid: false, error: "Unsupported insurance category." };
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
  if (!amt || amt <= 0) {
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
