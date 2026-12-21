/**
 * Frontend Unit Tests for All Input Validators, Simulators, Local Indian PII Scrubber & 100% EN/HI i18n Parity.
 * Runs natively on Node 22/24 (`node --test tests/validators.test.mjs`) with zero extra deps!
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  validateBudgetRange,
  validateCompareInputs,
  validateHealthSimInputs,
  validateTermHlvInputs,
  validateHomeBgrInputs,
  validateXRayText,
  validateDisputeThinkInputs,
  validateReviewInputs,
  validateSuggestionInputs,
} from "../src/lib/validators.ts";
import { scrubIndianPIILocally } from "../src/lib/localPrivacy.ts";
import { DICT } from "../src/lib/i18n.ts";

test("Budget Range Validator allows any positive amount > ₹0 and rejects <= 0, non-numeric, or inverted ranges", () => {
  assert.equal(validateBudgetRange("", "").valid, false);
  assert.equal(validateBudgetRange("", "0").valid, false);
  assert.equal(validateBudgetRange("", "-5000").valid, false);
  assert.equal(validateBudgetRange("-100", "20000").valid, false);
  assert.equal(validateBudgetRange("abc", "20000").valid, false);
  assert.equal(validateBudgetRange("30000", "15000").valid, false);
  // Unrestricted positive amounts (> ₹0) accepted cleanly
  assert.equal(validateBudgetRange("100", "200").valid, true);
  assert.equal(validateBudgetRange("12000", "28000").valid, true);
  assert.equal(validateBudgetRange("", "2500000").valid, true);
});

test("Compare & Buy Input Validator enforces positive bounds & decimal Lakhs across all 6 insurance categories", () => {
  // Health — supports decimal Lakhs (7.5, 3.5) and rejects negatives
  assert.equal(
    validateCompareInputs("health", { age: "14", sumInsuredLakhs: "10", familySize: "2", budgetMax: "20000" }).valid,
    false
  );
  assert.equal(
    validateCompareInputs("health", { age: "32", sumInsuredLakhs: "7.5", existingCorpLakhs: "-2", budgetMax: "20000" }).valid,
    false
  );
  assert.equal(
    validateCompareInputs("health", {
      age: "32",
      eldestMemberAge: "25",
      sumInsuredLakhs: "10",
      familySize: "2",
      budgetMax: "20000",
    }).valid,
    false
  );
  assert.equal(
    validateCompareInputs("health", {
      age: "32",
      eldestMemberAge: "62",
      sumInsuredLakhs: "7.5",
      existingCorpLakhs: "3.5",
      existingIndLakhs: "5.5",
      familySize: "2",
      budgetMin: "10000",
      budgetMax: "28000",
    }).valid,
    true
  );

  // Term Life (including homemaker ₹0 personal income & optional target cover override)
  assert.equal(
    validateCompareInputs("term_life", { age: "30", annualIncome: "-50000", budgetMax: "15000" }).valid,
    false
  );
  assert.equal(
    validateCompareInputs("term_life", {
      age: "30",
      occupationClass: "homemaker_or_other",
      annualIncome: "0",
      budgetMax: "15000",
    }).valid,
    true
  );
  assert.equal(
    validateCompareInputs("term_life", {
      age: "30",
      annualIncome: "1500000",
      targetCoverCrores: "2.5",
      budgetMax: "20000",
    }).valid,
    true
  );

  // Motor & EV
  assert.equal(
    validateCompareInputs("motor", { idvInr: "900000", ncbPct: "70", budgetMax: "25000" }).valid,
    false
  );
  assert.equal(
    validateCompareInputs("motor", { idvInr: "900000", ncbPct: "20", budgetMax: "25000" }).valid,
    true
  );

  // Travel (eldest vs youngest age validation)
  assert.equal(
    validateCompareInputs("travel", { age: "28", tripDays: "0", budgetMax: "4000" }).valid,
    false
  );
  assert.equal(
    validateCompareInputs("travel", { age: "30", youngestTravellerAge: "45", tripDays: "10", budgetMax: "4000" }).valid,
    false
  );
  assert.equal(
    validateCompareInputs("travel", {
      age: "60",
      youngestTravellerAge: "24",
      travellersCount: "3",
      tripDays: "14",
      budgetMax: "10000",
    }).valid,
    true
  );

  // Home BGR (including Tenant contents-only with empty rebuildValue) & Jewellery
  assert.equal(
    validateCompareInputs("home", { rebuildValue: "-100000", contentsValue: "0", budgetMax: "5000" }).valid,
    false
  );
  assert.equal(
    validateCompareInputs("home", {
      homeCoverageProfile: "tenant_contents",
      rebuildValue: "",
      contentsValue: "0",
      budgetMax: "3000",
    }).valid,
    false
  );
  assert.equal(
    validateCompareInputs("home", {
      homeCoverageProfile: "tenant_contents",
      rebuildValue: "",
      contentsValue: "600000",
      budgetMax: "3000",
    }).valid,
    true
  );
  assert.equal(
    validateCompareInputs("home", { rebuildValue: "5000000", contentsValue: "1000000", budgetMax: "5000" }).valid,
    true
  );
  assert.equal(
    validateCompareInputs("jewellery", { jewelleryValue: "0", budgetMax: "5000" }).valid,
    false
  );
  assert.equal(
    validateCompareInputs("jewellery", {
      assetSubtype: "jewellery_watches",
      jewelleryValue: "600000",
      singleHighestItemInr: "700000",
      budgetMax: "8000",
    }).valid,
    false
  );
  assert.equal(
    validateCompareInputs("jewellery", {
      assetSubtype: "jewellery_watches",
      jewelleryValue: "600000",
      singleHighestItemInr: "250000",
      budgetMax: "8000",
    }).valid,
    true
  );
  assert.equal(
    validateCompareInputs("jewellery", {
      assetSubtype: "art_antiques",
      jewelleryValue: "500000",
      itemizedPiecesCount: "0",
      budgetMax: "9000",
    }).valid,
    false
  );
  assert.equal(
    validateCompareInputs("jewellery", {
      assetSubtype: "art_antiques",
      jewelleryValue: "500000",
      itemizedPiecesCount: "4",
      budgetMax: "9000",
    }).valid,
    true
  );
  assert.equal(
    validateCompareInputs("jewellery", {
      assetSubtype: "pet",
      jewelleryValue: "100000",
      petAgeYears: "20",
      budgetMax: "8000",
    }).valid,
    false
  );
  assert.equal(
    validateCompareInputs("jewellery", {
      assetSubtype: "pet",
      jewelleryValue: "100000",
      petAgeYears: "0.5",
      budgetMax: "8000",
    }).valid,
    true
  );
});

test("₹ Simulator Validators (Health, Term HLV & Home BGR) reject negatives/zero and accept valid inputs", () => {
  assert.equal(
    validateHealthSimInputs({ sumInsured: "500000", hospitalBill: "-100", days: "4", roomRent: "8000" }).valid,
    false
  );
  assert.equal(
    validateHealthSimInputs({ sumInsured: "500000", hospitalBill: "420000", days: "4", roomRent: "8000", copayPct: "10" }).valid,
    true
  );

  assert.equal(validateTermHlvInputs({ age: "15", annualIncome: "1200000" }).valid, false);
  assert.equal(validateTermHlvInputs({ age: "32", annualIncome: "1500000", loans: "4000000" }).valid, true);

  assert.equal(
    validateHomeBgrInputs({ carpetArea: "0", ratePerSqft: "2800", sumInsured: "2500000", damageClaim: "500000" }).valid,
    false
  );
  assert.equal(
    validateHomeBgrInputs({ carpetArea: "1400", ratePerSqft: "2800", sumInsured: "2500000", damageClaim: "1200000" }).valid,
    true
  );
});

test("Policy X-Ray, Claim Dispute Analyzer, Reviews & Suggestions Validators enforce boundaries", () => {
  assert.equal(validateXRayText("short").valid, false);
  assert.equal(
    validateXRayText("Insurer: HDFC ERGO. Sum Insured Rs 10,00,000. Zero room rent cap and consumables included.").valid,
    true
  );

  assert.equal(
    validateDisputeThinkInputs({ insurerName: "A", claimAmount: "-100", situation: "short", whatWrong: "short" }).valid,
    false
  );
  assert.equal(
    validateDisputeThinkInputs({
      insurerName: "Star Health",
      claimAmount: "350000",
      situation: "Hospitalized for emergency surgery after 6 years of renewal.",
      whatWrong: "Rejected cashless citing unrelated old BP record.",
    }).valid,
    true
  );

  assert.equal(validateReviewInputs({ alias: "A", rating: 6, comment: "bad" }).valid, false);
  assert.equal(
    validateReviewInputs({ alias: "FirstUser", rating: 5, comment: "Clean zero-spam experience for my parents policy." }).valid,
    true
  );

  assert.equal(validateSuggestionInputs({ alias: "U", title: "Hi", description: "Too short" }).valid, false);
  assert.equal(
    validateSuggestionInputs({
      alias: "FirstUser",
      title: "Add Sovereign Bonds comparison",
      description: "Please add RBI Floating Rate & Sovereign Gold Bonds safety comparator.",
    }).valid,
    true
  );
});

test("Local Indian PII Scrubber strips Mobile, PAN, Aadhaar, Email & Vehicle No. in browser RAM", () => {
  const res = scrubIndianPIILocally(
    "Name: Rajesh Sharma | Mobile: +91 9845012345 | PAN: ABCDE1234F | Aadhaar: 4521 8890 1234 | Email: test@example.com | Vehicle: KA 01 AB 4567"
  );
  assert.ok(res.totalRedactions >= 5);
  assert.equal(res.redactedText.includes("9845012345"), false);
  assert.equal(res.redactedText.includes("ABCDE1234F"), false);
  assert.equal(res.redactedText.includes("4521 8890 1234"), false);
  assert.equal(res.redactedText.includes("test@example.com"), false);
});

test("English (EN) and Hindi (HI) i18n dictionaries have 100% key parity across all 9 page sections", () => {
  const sections = ["nav", "hero", "landing", "compare", "xray", "simulators", "insurers", "schemes", "legal"];
  assert.deepEqual(Object.keys(DICT.en).sort(), [...sections].sort());
  assert.deepEqual(Object.keys(DICT.hi).sort(), [...sections].sort());
  for (const section of sections) {
    const enKeys = Object.keys(DICT.en[section]).sort();
    const hiKeys = Object.keys(DICT.hi[section]).sort();
    assert.deepEqual(enKeys, hiKeys, `Key mismatch in i18n section '${section}'`);
    for (const k of enKeys) {
      assert.ok(DICT.en[section][k].trim().length > 0, `Empty EN string for ${section}.${k}`);
      assert.ok(DICT.hi[section][k].trim().length > 0, `Empty HI string for ${section}.${k}`);
    }
  }
});
