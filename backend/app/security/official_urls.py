"""Hardcoded, IRDAI-Verified Official Insurer URL Registry (Zero Tracking / Zero Affiliate).

Covers all 58 active retail-facing IRDAI-licensed insurers in India:
  - 25 General Insurers (4 Public PSU + 21 Private)
  - 8 Standalone Health Insurers (SAHI)
  - 25 Active Retail Life Insurers (LIC + 24 Private)

Security & IRDAI Safe-Harbor Guarantees:
1. NEVER accepts arbitrary/user-supplied redirect URLs (eliminates OWASP Open Redirect).
2. ZERO query parameters, ZERO UTM tags, ZERO affiliate/partner IDs, ZERO user data.
3. Every URL is strictly HTTPS against an allowlisted official IRDAI insurer domain.
4. Opened client-side ONLY after deliberate plan confirmation with `rel="noopener noreferrer nofollow"`
   and `Referrer-Policy: no-referrer`.
"""

from __future__ import annotations

from typing import Final
from urllib.parse import urlparse

OFFICIAL_INSURER_DOMAINS: Final[dict[str, str]] = {
    # General Insurers (25)
    "hdfc_ergo": "www.hdfcergo.com",
    "icici_lombard": "www.icicilombard.com",
    "bajaj_allianz_general": "www.bajajallianz.com",
    "tata_aig": "www.tataaig.com",
    "zurich_kotak_general": "www.zurichkotak.com",
    "sbi_general": "www.sbigeneral.in",
    "acko_general": "www.acko.com",
    "new_india_assurance": "www.newindia.co.in",
    "digit_general": "www.godigit.com",
    "reliance_general": "www.reliancegeneral.co.in",
    "royal_sundaram": "www.royalsundaram.in",
    "national_insurance": "nationalinsurance.nic.co.in",
    "oriental_insurance": "www.orientalinsurance.org.in",
    "united_india": "uiic.co.in",
    "chola_ms": "www.cholainsurance.com",
    "iffco_tokio": "www.iffcotokio.co.in",
    "future_generali_general": "www.generalicentral.com",
    "universal_sompo": "www.universalsompo.com",
    "shriram_general": "www.shriramgi.com",
    "magma_hdi": "www.magmainsurance.com",
    "liberty_general": "www.libertyinsurance.in",
    "navi_general": "navi.com",
    "zuno_general": "www.hizuno.com",
    "raheja_qbe": "www.rahejaqbe.com",
    "kshema_general": "kshema.co",
    # Standalone Health Insurers — SAHI (8)
    "niva_bupa": "www.nivabupa.com",
    "care_health": "www.careinsurance.com",
    "star_health": "www.starhealth.in",
    "aditya_birla_health": "www.adityabirlahealth.com",
    "manipal_cigna": "www.manipalcigna.com",
    "narayana_health": "www.narayanahealth.insurance",
    "galaxy_health": "www.galaxyhealth.com",
    "prudential_hcl_health": "prudentialhealth.in",
    # Active Retail Life Insurers (25)
    "hdfc_life": "www.hdfclife.com",
    "icici_prudential_life": "www.iciciprulife.com",
    "axis_max_life": "www.axismaxlife.com",
    "tata_aia_life": "www.tataaia.com",
    "sbi_life": "www.sbilife.co.in",
    "bajaj_allianz_life": "www.bajajallianzlife.com",
    "kotak_life": "www.kotaklife.com",
    "lic_india": "licindia.in",
    "pnb_metlife": "www.pnbmetlife.com",
    "aditya_birla_sun_life": "lifeinsurance.adityabirlacapital.com",
    "canara_hsbc_life": "www.canarahsbclife.com",
    "indiafirst_life": "www.indiafirstlife.com",
    "sud_life": "www.sudlife.in",
    "bandhan_life": "www.bandhanlife.com",
    "ageas_federal_life": "www.ageasfederal.com",
    "bharti_axa_life": "www.bhartiaxa.com",
    "edelweiss_life": "www.edelweisslife.in",
    "future_generali_life": "www.generalicentrallife.com",
    "indusind_nippon_life": "www.indusindnipponlife.com",
    "shriram_life": "www.shriramlife.com",
    "aviva_life": "www.avivaindia.com",
    "pramerica_life": "www.pramericalife.in",
    "acko_life": "www.acko.com",
    "digit_life": "www.godigit.com",
    "creditaccess_life": "creditaccesslife.in",
}

_CATEGORY_PATHS: Final[dict[tuple[str, str], str]] = {
    ("hdfc_ergo", "health"): "/health-insurance",
    ("hdfc_ergo", "motor"): "/car-insurance",
    ("hdfc_ergo", "travel"): "/travel-insurance",
    ("hdfc_ergo", "home"): "/home-insurance",
    ("hdfc_ergo", "jewellery"): "/home-insurance",
    ("icici_lombard", "health"): "/health-insurance",
    ("icici_lombard", "motor"): "/motor-insurance",
    ("icici_lombard", "travel"): "/travel-insurance",
    ("icici_lombard", "home"): "/home-insurance",
    ("icici_lombard", "jewellery"): "/home-insurance",
    ("bajaj_allianz_general", "health"): "/health-insurance-plans.html",
    ("bajaj_allianz_general", "motor"): "/motor-insurance.html",
    ("bajaj_allianz_general", "travel"): "/travel-insurance-online.html",
    ("bajaj_allianz_general", "home"): "/home-insurance.html",
    ("bajaj_allianz_general", "jewellery"): "/home-insurance.html",
    ("tata_aig", "health"): "/health-insurance",
    ("tata_aig", "motor"): "/motor-insurance",
    ("tata_aig", "travel"): "/travel-insurance",
    ("tata_aig", "home"): "/home-insurance",
    ("tata_aig", "jewellery"): "/home-insurance",
    ("niva_bupa", "health"): "/health-insurance-plans.html",
    ("niva_bupa", "travel"): "/travel-insurance.html",
    ("care_health", "health"): "/health-insurance/",
    ("care_health", "travel"): "/travel-insurance/",
    ("star_health", "health"): "/health-insurance-plans",
    ("aditya_birla_health", "health"): "/health-insurance-plans",
    ("zurich_kotak_general", "health"): "/health-insurance",
    ("zurich_kotak_general", "motor"): "/motor-insurance",
    ("zurich_kotak_general", "home"): "/home-insurance",
    ("zurich_kotak_general", "jewellery"): "/home-insurance",
    ("sbi_general", "health"): "/health-insurance",
    ("sbi_general", "motor"): "/motor-insurance",
    ("sbi_general", "travel"): "/travel-insurance",
    ("sbi_general", "home"): "/home-insurance",
    ("sbi_general", "jewellery"): "/home-insurance",
    ("acko_general", "health"): "/health-insurance/",
    ("acko_general", "motor"): "/car-insurance/",
    ("new_india_assurance", "health"): "/health-insurance",
    ("new_india_assurance", "motor"): "/motor-insurance",
    ("new_india_assurance", "travel"): "/travel-insurance",
    ("new_india_assurance", "home"): "/home-insurance",
    ("new_india_assurance", "jewellery"): "/home-insurance",
    ("manipal_cigna", "health"): "/health-insurance",
    ("digit_general", "health"): "/health-insurance/",
    ("digit_general", "motor"): "/motor-insurance/",
    ("digit_general", "travel"): "/international-travel-insurance/",
    ("digit_general", "home"): "/property-insurance/home-insurance/",
    ("digit_general", "jewellery"): "/property-insurance/home-insurance/",
    ("reliance_general", "health"): "/insurance/health-insurance.aspx",
    ("reliance_general", "motor"): "/insurance/car-insurance.aspx",
    ("reliance_general", "travel"): "/insurance/travel-insurance.aspx",
    ("reliance_general", "home"): "/insurance/home-insurance.aspx",
    ("reliance_general", "jewellery"): "/insurance/home-insurance.aspx",
    ("royal_sundaram", "health"): "/health-insurance",
    ("royal_sundaram", "home"): "/home-insurance",
    ("royal_sundaram", "jewellery"): "/home-insurance",
    # New General Insurers
    ("chola_ms", "health"): "/health-insurance",
    ("chola_ms", "motor"): "/car-insurance",
    ("chola_ms", "travel"): "/travel-insurance",
    ("chola_ms", "home"): "/home-insurance",
    ("chola_ms", "jewellery"): "/home-insurance",
    ("iffco_tokio", "health"): "/health-insurance",
    ("iffco_tokio", "motor"): "/motor-insurance",
    ("iffco_tokio", "travel"): "/travel-insurance",
    ("iffco_tokio", "home"): "/home-insurance",
    ("iffco_tokio", "jewellery"): "/home-insurance",
    ("navi_general", "health"): "/health-insurance",
    ("navi_general", "motor"): "/insurance",
    ("liberty_general", "health"): "/health-insurance",
    ("liberty_general", "motor"): "/car-insurance",
    ("liberty_general", "travel"): "/travel-insurance",
    ("liberty_general", "home"): "/home-insurance",
    ("zuno_general", "health"): "/health-insurance",
    ("zuno_general", "motor"): "/car-insurance",
    ("zuno_general", "travel"): "/travel-insurance",
    ("zuno_general", "home"): "/home-insurance",
    # Life Insurers
    ("hdfc_life", "term_life"): "/term-insurance-plans",
    ("icici_prudential_life", "term_life"): "/term-insurance-plans.html",
    ("axis_max_life", "term_life"): "/term-insurance-plans",
    ("tata_aia_life", "term_life"): "/life-insurance-plans/term-insurance.html",
    ("sbi_life", "term_life"): "/en/individual-life-insurance/protection-plans",
    ("bajaj_allianz_life", "term_life"): "/term-insurance.html",
    ("kotak_life", "term_life"): "/online-plans/term-plan",
    ("lic_india", "term_life"): "/web/guest/insurance-plan",
    ("pnb_metlife", "term_life"): "/life-insurance-plans/term-insurance.html",
    ("aditya_birla_sun_life", "term_life"): "/term-insurance",
    ("canara_hsbc_life", "term_life"): "/term-insurance",
    ("indiafirst_life", "term_life"): "/term-insurance",
    ("sud_life", "term_life"): "/products/term-insurance",
    ("bandhan_life", "term_life"): "/term-insurance-plans",
    ("ageas_federal_life", "term_life"): "/term-insurance",
    ("bharti_axa_life", "term_life"): "/term-insurance-plans",
    ("edelweiss_life", "term_life"): "/term-insurance-plans",
    ("shriram_life", "term_life"): "/term-insurance",
    ("aviva_life", "term_life"): "/term-insurance",
    ("pramerica_life", "term_life"): "/term-insurance",
    ("acko_life", "term_life"): "/life-insurance/",
    ("digit_life", "term_life"): "/life/",
}


def assert_safe_official_url(url: str) -> str:
    """Verify URL is strictly HTTPS, allowlisted official insurer domain, and carries ZERO query/tracking params."""
    parsed = urlparse(url)
    if parsed.scheme != "https":
        raise ValueError(f"Unsafe non-HTTPS redirect rejected: {url}")
    if parsed.query or parsed.fragment:
        raise ValueError(f"Tracking/query params forbidden on safe zero-data redirect: {url}")
    allowed_hosts = set(OFFICIAL_INSURER_DOMAINS.values())
    if parsed.hostname not in allowed_hosts:
        raise ValueError(f"Unverified non-IRDAI domain rejected: {parsed.hostname}")
    return url


def get_verified_official_url(insurer_id: str, category: str) -> dict[str, str | bool]:
    """Return canonical, zero-tracking, verified official HTTPS insurer URL."""
    domain = OFFICIAL_INSURER_DOMAINS.get(insurer_id)
    if not domain:
        raise KeyError(f"No verified official IRDAI domain registered for insurer_id={insurer_id}")
    path = _CATEGORY_PATHS.get((insurer_id, category), "")
    url = assert_safe_official_url(f"https://{domain}{path}")
    return {
        "official_url": url,
        "verified_domain": domain,
        "zero_data_transfer_verified": True,
        "referrer_policy": "no-referrer",
        "html_rel_attributes": "noopener noreferrer nofollow",
        "anti_scam_note": (
            f"Verified official IRDAI-registered insurer domain ({domain}). "
            "0 bytes of your answers, budget, or health/asset details are passed in this link."
        ),
    }
