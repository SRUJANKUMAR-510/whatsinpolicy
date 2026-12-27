/**
 * Shield 1: 100% In-Browser Indian PII Redactor (Zero Bytes Sent Unmasked).
 *
 * Mirrors `backend/app/ingestion/pii_scrubber.py` inside the user's browser tab
 * so Aadhaar, PAN, Mobile, Email, Vehicle#, IFSC, Policy#, Name, Address & DOB
 * are masked BEFORE any cloud request (or kept 100% air-gapped in Offline Mode).
 */

export interface ClientRedactionFinding {
  entityType: string;
  count: number;
  placeholder: string;
}

export interface ClientRedactionResult {
  redactedText: string;
  totalRedactions: number;
  findings: ClientRedactionFinding[];
}

const PII_RULES: Array<{
  entityType: string;
  regex: RegExp;
  replacement: string;
  placeholder: string;
}> = [
  {
    entityType: "AADHAAR",
    regex: /\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b/g,
    replacement: "[REDACTED_AADHAAR]",
    placeholder: "[REDACTED_AADHAAR]",
  },
  {
    entityType: "PAN",
    regex: /\b[A-Z]{5}\d{4}[A-Z]\b/g,
    replacement: "[REDACTED_PAN]",
    placeholder: "[REDACTED_PAN]",
  },
  {
    entityType: "EMAIL",
    regex: /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g,
    replacement: "[REDACTED_EMAIL]",
    placeholder: "[REDACTED_EMAIL]",
  },
  {
    entityType: "INDIAN_MOBILE",
    regex: /(?<!\d)(?:\+91[\s-]?|91[\s-]?|0)?[6-9]\d{9}(?!\d)/g,
    replacement: "[REDACTED_PHONE]",
    placeholder: "[REDACTED_PHONE]",
  },
  {
    entityType: "VEHICLE_REG",
    regex: /\b[A-Z]{2}[\s-]?\d{1,2}[\s-]?[A-Z]{1,3}[\s-]?\d{4}\b/g,
    replacement: "[REDACTED_VEHICLE_NO]",
    placeholder: "[REDACTED_VEHICLE_NO]",
  },
  {
    entityType: "IFSC",
    regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g,
    replacement: "[REDACTED_IFSC]",
    placeholder: "[REDACTED_IFSC]",
  },
  {
    entityType: "POLICY_OR_MEMBER_ID",
    regex: /((?:policy|certificate|member|employee|emp|proposal|card|uhid)\s*(?:no\.?|number|id|#)\s*[:-]?\s*)([A-Z0-9][A-Z0-9/-]{5,24})/gi,
    replacement: "$1[REDACTED_POLICY_ID]",
    placeholder: "[REDACTED_POLICY_ID]",
  },
  {
    entityType: "SCANNED_POLICY_NUMBER",
    regex: /((?:policy\s*no\.?|proposal\s*no\.?)[^\n]{0,80}?)\b(\d{8,12})\b/gi,
    replacement: "$1[REDACTED_POLICY_ID]",
    placeholder: "[REDACTED_POLICY_ID]",
  },
  {
    entityType: "PROPOSER_OR_INSURED_NAME",
    regex: /^(\s*(?:name\s+of\s+(?:the\s+)?(?:proposer|insured|policyholder|nominee|employee)|proposer\s+name|insured\s+name|policyholder|nominee\s+name|agency\s+name|agent\s+name)\s*[:-]\s*)([^\r\n]{2,60})$/gim,
    replacement: "$1[REDACTED_NAME]",
    placeholder: "[REDACTED_NAME]",
  },
  {
    entityType: "RELATION_OR_GUARDIAN_NAME",
    regex: /\b(?:W\/O|S\/O|D\/O|C\/O)\s+[A-Z][A-Za-z.\s]{2,40}/g,
    replacement: "[REDACTED_NAME]",
    placeholder: "[REDACTED_NAME]",
  },
  {
    entityType: "PROPOSER_ADDRESS_BLOCK",
    regex: /(name\s+and\s+address\s+of\s+(?:the\s+)?proposer[^\n]*\n)([^\n]{2,120}(?:\n[^\n]{2,120}){0,3})/gi,
    replacement: "$1[REDACTED_NAME_AND_ADDRESS]",
    placeholder: "[REDACTED_NAME_AND_ADDRESS]",
  },
  {
    entityType: "AGENT_CODE_LINE",
    regex: /\b(\d{6,8}[A-Z])\s*[|\s]+\s*([A-Z][A-Z.\s]{4,40})\b/g,
    replacement: "[REDACTED_AGENT_CODE] [REDACTED_NAME]",
    placeholder: "[REDACTED_NAME]",
  },
  {
    entityType: "RESIDENTIAL_ADDRESS",
    regex: /^(\s*(?:address|residential\s+address|communication\s+address|correspondence\s+address)\s*[:-]\s*)([^\r\n]{5,140})$/gim,
    replacement: "$1[REDACTED_ADDRESS]",
    placeholder: "[REDACTED_ADDRESS]",
  },
  {
    entityType: "INDIAN_PIN_CODE",
    regex: /((?:dist|tq|taluk|pin|pincode|road|nagar|layout|village|post|kendra)[^\n]{0,30}?)\b([1-9]\d{5})\b/gi,
    replacement: "$1[REDACTED_PIN]",
    placeholder: "[REDACTED_PIN]",
  },
  {
    entityType: "DOB",
    regex: /((?:date\s+of\s+birth|d\.?o\.?b\.?)[^\n]{0,35}?)(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})/gi,
    replacement: "$1[REDACTED_DOB]",
    placeholder: "[REDACTED_DOB]",
  },
];

export function scrubIndianPIILocally(rawText: string): ClientRedactionResult {
  let sanitized = rawText;
  let total = 0;
  const findings: ClientRedactionFinding[] = [];

  for (const rule of PII_RULES) {
    const matches = sanitized.match(rule.regex);
    if (matches && matches.length > 0) {
      total += matches.length;
      sanitized = sanitized.replace(rule.regex, rule.replacement);
      findings.push({
        entityType: rule.entityType,
        count: matches.length,
        placeholder: rule.placeholder,
      });
    }
  }

  return {
    redactedText: sanitized,
    totalRedactions: total,
    findings,
  };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}
