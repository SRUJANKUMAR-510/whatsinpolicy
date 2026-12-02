# ADR 002: Pure Python Deterministic Math & IRDAI Regulatory Safe Harbor

- **Status:** Accepted
- **Date:** 2026-12-02

## Context
1. **Arithmetic Reliability:** LLMs hallucinate multi-step insurance math (such as proportionate hospital deductions triggered by room-rent caps, part-wise motor depreciation, and endowment XIRR/surrender values).
2. **Regulatory Compliance:** Under Indian insurance law—including IRDAI Web Aggregator / Broker regulations and the **Sabka Bima Sabki Raksha (Amendment of Insurance Laws) Act, 2025** (penalties up to ₹10 crore)—unlicensed entities cannot solicit insurance sales, show binding commercial quotes with referral commissions, or act as intermediaries.

## Decision
1. **Two-Layer AI + Python Split:** Use `Docling` + Gemini strictly to extract structured policy parameters into validated Pydantic v2 models (`BasePolicySpec` + Category Plugins) with mandatory `ClauseCitation(page_number, verbatim_quote)`. Execute 100% of calculations, Traffic-Light thresholds, and budget rankings in pure unit-tested Python (`backend/app/engines/`).
2. **Commission-Free Public Data Safe Harbor:** Power *"Find Best Policy by Needs & Budget"* exclusively from publicly mandated **Customer Information Sheets (CIS)**, public indicative brochure rate bands, and official **IRDAI NL-37** insurer disclosures, with **zero affiliate links, zero lead generation, and zero commissions**.

## Consequences
- **Positive:** 100% reproducible, unit-testable rupee calculations; zero hallucinated clause claims; full legal safety as an independent consumer research and educational utility.
- **Trade-off:** Requires curating and maintaining clean public CIS + indicative rate-band datasets per insurance category in `data/policies/` and `data/irdai_metrics/`.
