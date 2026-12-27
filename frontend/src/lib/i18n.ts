/**
 * WhatsInPolicy Bilingual Dictionary — Crisp, Plain Everyday English & Natural Hindi (हिंदी).
 * Written for real Indian families: short, direct, zero jargon, 100% EN/HI key parity.
 */

export type Lang = "en" | "hi";

export interface UIStrings {
  nav: {
    compareBuy: string;
    policyXray: string;
    simulators: string;
    insurers: string;
    publicSchemes: string;
    rulingsDisputes: string;
    search: string;
    localMode: string;
    liveMode: string;
    workspace: string;
    landingOverview: string;
    truthEngines: string;
    installApp: string;
    sponsorSlot: string;
    donateFree: string;
    menu: string;
    accessibilityTitle: string;
    catHealth: string;
    catTerm: string;
    catMotor: string;
    catTravel: string;
    catHome: string;
    catJewellery: string;
  };
  hero: {
    securityCapsule: string;
    headlinePrefix: string;
    headlineEm: string;
    headlineSuffix: string;
    subtitle: string;
    spamGuaranteeTitle: string;
    spamGuaranteeBody: string;
    ctaCompare: string;
    ctaAudit: string;
    ctaSearch: string;
    statInsurers: string;
    statPlans: string;
    statRulings: string;
    statSchemes: string;
  };
  landing: {
    startEyebrow: string;
    startHeading: string;
    simLink: string;
    openWorkspace: string;
    catEyebrow: string;
    catSub: string;
    howEyebrow: string;
    howHeading: string;
    howBadge: string;
    howDisclaimer: string;
    reviewsEyebrow: string;
    reviewsHeading: string;
    reviewsSub: string;
    leaveReview: string;
    suggestFeature: string;
    reviewsTab: string;
    suggestionsTab: string;
    emptyReviewsTitle: string;
    emptyReviewsBody: string;
    emptySugTitle: string;
    emptySugBody: string;
    faqEyebrow: string;
    faqHeading: string;
    faqSub: string;
    freeTitle: string;
    freeBody: string;
    footerAboutTitle: string;
    footerAboutBody: string;
    footerCoreTitle: string;
    footerLawTitle: string;
    footerTagline: string;
  };
  compare: {
    eyebrow: string;
    title: string;
    sub: string;
    stepTitle: string;
    stepSub: string;
    clearForm: string;
    matchButton: string;
    matchingButton: string;
    emptyTitle: string;
    emptyBody: string;
    resultsCountLabel: string;
    showOptionsLabel: string;
    refineTitle: string;
    filterPlaceholder: string;
    sortLabel: string;
    withinBudget: string;
    highAmountCsr: string;
    lowComplaints: string;
    inspectTrackRecord: string;
    addToPdf: string;
    inPdf: string;
    confirmCta: string;
    disclaimerNote: string;
  };
  xray: {
    eyebrow: string;
    title: string;
    sub: string;
    uploadTitle: string;
    uploadBtn: string;
    placeholder: string;
    clearBtn: string;
    runBtn: string;
    runningBtn: string;
    privacyPreviewTitle: string;
    showMasked: string;
    showRaw: string;
    emptyPreview: string;
    downloadPdf: string;
    redTraps: string;
    watchouts: string;
    strengths: string;
    stepLogTitle: string;
    copilotEyebrow: string;
    copilotTitle: string;
    copilotSub: string;
    copilotPlaceholder: string;
    copilotSend: string;
    copilotThinking: string;
    copilotClear: string;
    copilotLiveBadge: string;
    copilotLocalBadge: string;
    copilotZeroRetention: string;
    copilotSourcesLabel: string;
  };
  simulators: {
    eyebrow: string;
    title: string;
    sub: string;
    disclaimerTitle: string;
    disclaimerBody: string;
    tabHealth: string;
    tabMotor: string;
    tabEndowment: string;
    tabGhi: string;
    tabTermHlv: string;
    tabHomeBgr: string;
    insurerPays: string;
    yourOutOfPocket: string;
    resetBtn: string;
  };
  insurers: {
    eyebrow: string;
    title: string;
    sub: string;
    allBtn: string;
    generalBtn: string;
    standaloneBtn: string;
    lifeBtn: string;
    searchPlaceholder: string;
    compareHeader: string;
    clearSel: string;
    compareBtn: string;
    comparingBtn: string;
    analyticsBtn: string;
    comparePlansBtn: string;
    noMatch: string;
    dataDisclaimer: string;
  };
  schemes: {
    eyebrow: string;
    title: string;
    sub: string;
    searchPlaceholder: string;
    tabCentral: string;
    tabState: string;
    tabLic: string;
    tabPost: string;
    tabPpp: string;
    tabAll: string;
    stateSelectLabel: string;
    showingLabel: string;
    coveredLabel: string;
    gapsLabel: string;
    pairingLabel: string;
    officialPortal: string;
    noMatch: string;
    disclaimer: string;
  };
  legal: {
    eyebrow: string;
    title: string;
    sub: string;
    tabRulings: string;
    tabThink: string;
    tabDrafter: string;
    tabPulse: string;
    tabGuides: string;
    searchPlaceholder: string;
    allCourts: string;
    allCategories: string;
    hottestBtn: string;
    popularSearches: string;
    showingRulings: string;
    howToCite: string;
    shieldBadge: string;
    warningBadge: string;
    thinkTitle: string;
    thinkSub: string;
    thinkBtn: string;
    thinkRunning: string;
    drafterTitle: string;
    draftNoticeTitle: string;
    copyDraft: string;
    copied: string;
    pulseDisclaimerTitle: string;
    pulseDisclaimerBody: string;
    guidesDisclaimerTitle: string;
    guidesDisclaimerBody: string;
  };
}

export const DICT: Record<Lang, UIStrings> = {
  en: {
    nav: {
      compareBuy: "Compare Plans",
      policyXray: "Policy X-Ray",
      simulators: "₹ Calculators",
      insurers: "Insurers",
      publicSchemes: "Govt Schemes",
      rulingsDisputes: "Court & Claims",
      search: "Search",
      localMode: "Offline Safe",
      liveMode: "Live",
      workspace: "Tools",
      landingOverview: "Home",
      truthEngines: "More Tools",
      installApp: "Install App",
      sponsorSlot: "Sponsor",
      donateFree: "Donate",
      menu: "Menu",
      accessibilityTitle: "Easy Read (Bigger text & calm view)",
      catHealth: "Health",
      catTerm: "Term Life",
      catMotor: "Car, Bike & EV",
      catTravel: "Travel",
      catHome: "Home",
      catJewellery: "Valuables & Misc",
    },
    hero: {
      securityCapsule: "No Login · No Phone Number · 0 Spam Calls",
      headlinePrefix: "Check any Indian insurance policy",
      headlineEm: "before",
      headlineSuffix: "hidden traps cost you.",
      subtitle:
        "Compare plans by budget, scan your policy PDF privately, and see which insurers actually pay claims.",
      spamGuaranteeTitle: "Zero Spam Calls & Emails",
      spamGuaranteeBody:
        "We never ask for your phone number, email, or login—so telemarketers can never call you.",
      ctaCompare: "Compare Plans",
      ctaAudit: "Scan My Policy PDF",
      ctaSearch: "Search Plans & Rulings",
      statInsurers: "Indian Insurers",
      statPlans: "Verified Plans",
      statRulings: "Court Rulings",
      statSchemes: "Govt & LIC Schemes",
    },
    landing: {
      startEyebrow: "Tools",
      startHeading: "Pick what you need.",
      simLink: "Open ₹ Calculators →",
      openWorkspace: "Open",
      catEyebrow: "Compare by Type",
      catSub: "Choose an insurance type to compare honest plans by budget.",
      howEyebrow: "How It Works",
      howHeading: "4 simple steps. Zero spam.",
      howBadge: "100% Free · No Login",
      howDisclaimer: "Sample walkthrough using public IRDAI data.",
      reviewsEyebrow: "Community",
      reviewsHeading: "User reviews & ideas.",
      reviewsSub: "Real feedback from people who used WhatsInPolicy.",
      leaveReview: "Write a Review",
      suggestFeature: "Request a Feature",
      reviewsTab: "Reviews",
      suggestionsTab: "Feature Ideas",
      emptyReviewsTitle: "No fake reviews here.",
      emptyReviewsBody: "Try any tool and be the first to share honest feedback.",
      emptySugTitle: "No requests yet.",
      emptySugBody: "Tell us what tool, calculator, or scheme you want next.",
      faqEyebrow: "FAQ",
      faqHeading: "Quick answers.",
      faqSub: "Short, honest answers about privacy, spam, and how this works.",
      freeTitle: "Free for every Indian family.",
      freeBody:
        "₹0 insurer commissions. No sign-ups. Install it as an app or support us to keep it independent.",
      footerAboutTitle: "About WhatsInPolicy",
      footerAboutBody:
        "Free educational tool for Indian insurance clarity. Not a broker or agent. Always check the official insurer policy sheet before paying.",
      footerCoreTitle: "Tools",
      footerLawTitle: "Insurers & Law",
      footerTagline: "No Login · No Phone Number · 0 Spam Calls · 0% Commission",
    },
    compare: {
      eyebrow: "No Phone Number · 0% Commission",
      title: "Compare Plans for Your Budget",
      sub: "Enter your age, cover, and budget. See honest plan matches side by side.",
      stepTitle: "Your Details",
      stepSub: "Nothing is prefilled. Optional name stays on your phone/laptop only.",
      clearForm: "Clear",
      matchButton: "Find Matching Plans",
      matchingButton: "Finding Plans...",
      emptyTitle: "Enter your details above to see matching plans.",
      emptyBody: "Fill your age, cover, and budget, then click Find Matching Plans.",
      resultsCountLabel: "insurers matched for your budget",
      showOptionsLabel: "Plans to Show",
      refineTitle: "Filter Results",
      filterPlaceholder: "Search insurer or plan...",
      sortLabel: "Sort By",
      withinBudget: "In Budget",
      highAmountCsr: "Payout ≥ 88%",
      lowComplaints: "Low Complaints",
      inspectTrackRecord: "Insurer Record",
      addToPdf: "+ Add to PDF",
      inPdf: "✓ In PDF",
      confirmCta: "Select & Get PDF",
      disclaimerNote: "Prices are estimates from public IRDAI filings. Check the official insurer site for your final quote.",
    },
    xray: {
      eyebrow: "Private Browser Scan",
      title: "Scan Your Policy PDF",
      sub: "Upload a policy PDF or paste its text. Your phone, PAN & Aadhaar are hidden on your device before we check for hidden traps.",
      uploadTitle: "1. Upload PDF or Paste Text",
      uploadBtn: "Upload PDF / TXT",
      placeholder: "Paste your policy wording here or click Upload PDF / TXT above. Personal details are hidden automatically on your device.",
      clearBtn: "Clear",
      runBtn: "Check for Traps",
      runningBtn: "Checking...",
      privacyPreviewTitle: "2. Privacy Check (On Your Device)",
      showMasked: "Hidden View",
      showRaw: "Original Text",
      emptyPreview: "Upload or paste your policy in Step 1. Your phone, PAN, Aadhaar, and policy number will be masked here automatically.",
      downloadPdf: "Download Report PDF",
      redTraps: "Hidden Traps Found",
      watchouts: "Things to Watch",
      strengths: "Good Clauses",
      stepLogTitle: "Check Summary",
      copilotEyebrow: "Ask Your Policy · Gemini Co-Pilot",
      copilotTitle: "Ask Follow-Up Questions on Your Policy",
      copilotSub: "Test real hospital bills, waiting periods, or exclusions against your scanned wording. PII stays masked and nothing is stored.",
      copilotPlaceholder: "Ask anything about your policy, e.g. 'If my hospital bill is ₹6L in a private room, what will I pay?'",
      copilotSend: "Ask",
      copilotThinking: "Reading clauses...",
      copilotClear: "Reset Chat",
      copilotLiveBadge: "Gemini Helium · Zero-Retention Live",
      copilotLocalBadge: "Local Clause Matcher",
      copilotZeroRetention: "Zero Storage · Masked PII Only",
      copilotSourcesLabel: "Grounded Policy Excerpts",
    },
    simulators: {
      eyebrow: "₹ Calculators",
      title: "Check Real Claim & Cover Numbers",
      sub: "Test hospital room-rent cuts, flood damage, LIC returns, term cover, home rebuild cost, and office health gaps.",
      disclaimerTitle: "Note:",
      disclaimerBody:
        "Numbers are estimates based on standard IRDAI rules. Final payouts depend on your signed policy document.",
      tabHealth: "Room-Rent Cut",
      tabMotor: "Car Flood Lock",
      tabEndowment: "LIC / Endowment Return",
      tabGhi: "Office Health Gap",
      tabTermHlv: "Term Cover Needed",
      tabHomeBgr: "Home Rebuild Cost",
      insurerPays: "Insurer Pays (Est.)",
      yourOutOfPocket: "You Pay (Est.)",
      resetBtn: "Reset",
    },
    insurers: {
      eyebrow: "IRDAI Public Reports",
      title: "Indian Insurer Track Records",
      sub: "See how much each insurer actually pays, complaint numbers, and 3-year trends.",
      allBtn: "All",
      generalBtn: "General",
      standaloneBtn: "Health Only",
      lifeBtn: "Life",
      searchPlaceholder: "Search insurer (e.g. HDFC, LIC, health)...",
      compareHeader: "Side-by-Side Comparison",
      clearSel: "Clear",
      compareBtn: "+ Compare",
      comparingBtn: "Selected",
      analyticsBtn: "3-Yr Record",
      comparePlansBtn: "See Plans",
      noMatch: "No insurers found. Try a company name or 'health', 'life', or 'general'.",
      dataDisclaimer: "Based on public IRDAI Annual Reports (NL-37 & L-39).",
    },
    schemes: {
      eyebrow: "All-India Public & Govt Directory",
      title: "Govt, State, LIC & India Post Schemes",
      sub: "Every Central scheme + all 28 Indian States & 8 Union Territories, State Employee health plans, Maternal/Child, Road Accident, Life, Pension, LIC, India Post & PPP schemes with honest limits and official links.",
      searchPlaceholder: "Search scheme, state, or category (e.g. Ayushman, Goa, MEDISEP, EDLI)...",
      tabCentral: "Central Govt",
      tabState: "All 28 States & 8 UTs",
      tabLic: "LIC Public",
      tabPost: "India Post",
      tabPpp: "PPP Schemes",
      tabAll: "All",
      stateSelectLabel: "Select State or Union Territory",
      showingLabel: "schemes shown",
      coveredLabel: "Covered",
      gapsLabel: "Limits & Gaps",
      pairingLabel: "Tip:",
      officialPortal: "Official Site",
      noMatch: "No schemes found. Try another tab, state, or clear your search.",
      disclaimer: "Always check latest eligibility, empanelled hospitals, and annual renewal rules on the official government website linked above.",
    },
    legal: {
      eyebrow: "Court Rulings & Claim Help",
      title: "Court Rulings & Claim Help",
      sub: "Search landmark rulings, check your rejected claim, and copy ready complaint letters.",
      tabRulings: "Court Rulings",
      tabThink: "Check My Dispute",
      tabDrafter: "Complaint Letter",
      tabPulse: "IRDAI Updates",
      tabGuides: "Step-by-Step Guides",
      searchPlaceholder: "Search issue (e.g. diabetes, room rent, theft)...",
      allCourts: "All Courts",
      allCategories: "All Types",
      hottestBtn: "Top Landmark Rulings",
      popularSearches: "Popular:",
      showingRulings: "rulings found",
      howToCite: "How to use this:",
      shieldBadge: "Helps You",
      warningBadge: "Be Careful",
      thinkTitle: "Check Your Rejected Claim",
      thinkSub: "Tell us what happened and which papers you have. Get matching rulings and the free Ombudsman escalation path.",
      thinkBtn: "Check My Case",
      thinkRunning: "Checking...",
      drafterTitle: "Enter Claim Details",
      draftNoticeTitle: "Ready Complaint Letter",
      copyDraft: "Copy Letter",
      copied: "Copied!",
      pulseDisclaimerTitle: "IRDAI Updates",
      pulseDisclaimerBody: "Plain-English summaries of recent IRDAI rule changes that affect your claims and renewals.",
      guidesDisclaimerTitle: "Step-by-Step Guides",
      guidesDisclaimerBody: "Simple checklists for health portability, cashless delays, motor NCB, and Ombudsman complaints.",
    },
  },
  hi: {
    nav: {
      compareBuy: "प्लान तुलना",
      policyXray: "पॉलिसी स्कैन",
      simulators: "₹ कैलकुलेटर",
      insurers: "बीमा कंपनियाँ",
      publicSchemes: "सरकारी योजनाएँ",
      rulingsDisputes: "कोर्ट व क्लेम मदद",
      search: "खोजें",
      localMode: "ऑफ़लाइन सेफ़",
      liveMode: "लाइव",
      workspace: "टूल्स",
      landingOverview: "होम",
      truthEngines: "अन्य टूल्स",
      installApp: "ऐप इंस्टॉल",
      sponsorSlot: "स्पॉन्सर",
      donateFree: "सहयोग करें",
      menu: "मेनू",
      accessibilityTitle: "बड़ा व साफ़ फ़ॉन्ट मोड",
      catHealth: "हेल्थ",
      catTerm: "टर्म लाइफ",
      catMotor: "कार, बाइक व EV",
      catTravel: "ट्रैवल",
      catHome: "होम",
      catJewellery: "कीमती सामान व अन्य",
    },
    hero: {
      securityCapsule: "कोई लॉगिन नहीं · कोई फ़ोन नंबर नहीं · 0 स्पैम कॉल",
      headlinePrefix: "अपनी बीमा पॉलिसी जांचें,",
      headlineEm: "इससे पहले",
      headlineSuffix: "छिपी शर्तें नुकसान करें।",
      subtitle:
        "बजट के अनुसार प्लान मिलाएं, अपनी पॉलिसी PDF सुरक्षित स्कैन करें, और जानें कौन सी कंपनी सच में क्लेम चुकाती है।",
      spamGuaranteeTitle: "0 स्पैम कॉल और ईमेल",
      spamGuaranteeBody:
        "हम कभी फ़ोन नंबर, ईमेल या लॉगिन नहीं माँगते—इसलिए कोई टेलीमार्केटर कॉल नहीं कर सकता।",
      ctaCompare: "प्लान तुलना करें",
      ctaAudit: "पॉलिसी PDF स्कैन करें",
      ctaSearch: "प्लान व फैसले खोजें",
      statInsurers: "बीमा कंपनियाँ",
      statPlans: "सत्यापित प्लान",
      statRulings: "कोर्ट फैसले",
      statSchemes: "सरकारी व LIC योजनाएँ",
    },
    landing: {
      startEyebrow: "टूल्स",
      startHeading: "आपको क्या चाहिए?",
      simLink: "₹ कैलकुलेटर खोलें →",
      openWorkspace: "खोलें",
      catEyebrow: "बीमा प्रकार चुनें",
      catSub: "अपनी ज़रूरत का बीमा चुनें और बजट में सही प्लान देखें।",
      howEyebrow: "यह कैसे काम करता है",
      howHeading: "4 आसान कदम। ज़ीरो स्पैम।",
      howBadge: "100% मुफ़्त · बिना लॉगिन",
      howDisclaimer: "सार्वजनिक IRDAI आंकड़ों पर आधारित उदाहरण।",
      reviewsEyebrow: "समुदाय",
      reviewsHeading: "यूज़र अनुभव और सुझाव।",
      reviewsSub: "WhatsInPolicy का उपयोग करने वाले लोगों की असली राय।",
      leaveReview: "रिव्यू लिखें",
      suggestFeature: "फीचर सुझाएं",
      reviewsTab: "रिव्यू",
      suggestionsTab: "नए सुझाव",
      emptyReviewsTitle: "कोई नकली रिव्यू नहीं।",
      emptyReviewsBody: "किसी भी टूल को आज़माएं और अपना ईमानदार अनुभव लिखें।",
      emptySugTitle: "अभी कोई सुझाव नहीं।",
      emptySugBody: "बताएं आप आगे कौन सा टूल या कैलकुलेटर चाहते हैं।",
      faqEyebrow: "सवाल-जवाब",
      faqHeading: "सीधे और साफ़ जवाब।",
      faqSub: "गोपनीयता, स्पैम और इस वेबसाइट के बारे में सरल जानकारी।",
      freeTitle: "हर भारतीय परिवार के लिए मुफ़्त।",
      freeBody:
        "₹0 कमीशन। कोई साइन-अप नहीं। ऐप इंस्टॉल करें या इसे मुफ़्त रखने में सहयोग करें।",
      footerAboutTitle: "WhatsInPolicy के बारे में",
      footerAboutBody:
        "भारतीय बीमा को सरल बनाने का मुफ़्त टूल। हम ब्रोकर या एजेंट नहीं हैं। भुगतान से पहले कंपनी की आधिकारिक पॉलिसी ज़रूर पढ़ें।",
      footerCoreTitle: "मुख्य टूल्स",
      footerLawTitle: "कंपनियाँ व कानून",
      footerTagline: "कोई लॉगिन नहीं · कोई फ़ोन नंबर नहीं · 0 स्पैम कॉल · 0% कमीशन",
    },
    compare: {
      eyebrow: "कोई फ़ोन नंबर नहीं · 0% कमीशन",
      title: "अपने बजट में सही प्लान चुनें",
      sub: "उम्र, कवर और बजट भरें। सही प्लान की निष्पक्ष तुलना तुरंत देखें।",
      stepTitle: "आपका विवरण",
      stepSub: "कोई जानकारी पहले से भरी नहीं है। वैकल्पिक नाम केवल आपके डिवाइस पर रहता है।",
      clearForm: "साफ़ करें",
      matchButton: "सही प्लान खोजें",
      matchingButton: "खोज रहे हैं...",
      emptyTitle: "सही प्लान देखने के लिए ऊपर विवरण भरें।",
      emptyBody: "उम्र, कवर और बजट भरें और 'सही प्लान खोजें' पर क्लिक करें।",
      resultsCountLabel: "कंपनियाँ आपके बजट के अनुसार मिलीं",
      showOptionsLabel: "कितने प्लान दिखाएं",
      refineTitle: "नतीजे फ़िल्टर करें",
      filterPlaceholder: "कंपनी या प्लान खोजें...",
      sortLabel: "क्रम",
      withinBudget: "बजट में",
      highAmountCsr: "भुगतान ≥ 88%",
      lowComplaints: "कम शिकायतें",
      inspectTrackRecord: "कंपनी रिकॉर्ड",
      addToPdf: "+ PDF में जोड़ें",
      inPdf: "✓ PDF में जुड़ा",
      confirmCta: "चुनें और PDF लें",
      disclaimerNote: "प्रीमियम अनुमानित हैं। अंतिम कीमत के लिए कंपनी की आधिकारिक वेबसाइट देखें।",
    },
    xray: {
      eyebrow: "प्राइवेट ब्राउज़र स्कैन",
      title: "अपनी पॉलिसी PDF स्कैन करें",
      sub: "PDF अपलोड करें या टेक्स्ट पेस्ट करें। जांच से पहले आपका फ़ोन, पैन व आधार आपके डिवाइस में ही छिप जाता है।",
      uploadTitle: "1. PDF अपलोड करें या टेक्स्ट पेस्ट करें",
      uploadBtn: "PDF / TXT चुनें",
      placeholder: "पॉलिसी का टेक्स्ट यहाँ पेस्ट करें या ऊपर PDF अपलोड करें। निजी जानकारी स्वतः छिप जाएगी।",
      clearBtn: "साफ़ करें",
      runBtn: "छिपी शर्तें जांचें",
      runningBtn: "जांच हो रही है...",
      privacyPreviewTitle: "2. प्राइवेसी जांच (आपके डिवाइस पर)",
      showMasked: "छिपा हुआ टेक्स्ट",
      showRaw: "मूल टेक्स्ट",
      emptyPreview: "चरण 1 में पॉलिसी अपलोड या पेस्ट करें। आपका फ़ोन, पैन, आधार और पॉलिसी नंबर यहाँ स्वतः छिप जाएगा।",
      downloadPdf: "रिपोर्ट PDF डाउनलोड करें",
      redTraps: "बड़ी छिपी शर्तें",
      watchouts: "ध्यान देने योग्य बातें",
      strengths: "अच्छी शर्तें",
      stepLogTitle: "जांच सारांश",
      copilotEyebrow: "पॉलिसी से सवाल पूछें · Gemini Co-Pilot",
      copilotTitle: "अपनी पॉलिसी पर सीधे सवाल पूछें",
      copilotSub: "अस्पताल बिल, वेटिंग पीरियड या किसी शर्त का असर तुरंत पूछें। निजी विवरण छिपे रहते हैं और कुछ भी स्टोर नहीं होता।",
      copilotPlaceholder: "पॉलिसी के बारे में पूछें, जैसे 'अगर ₹6 लाख का बिल आए तो मेरी जेब से कितने लगेंगे?'",
      copilotSend: "पूछें",
      copilotThinking: "शर्तें पढ़ी जा रही हैं...",
      copilotClear: "चैट साफ़ करें",
      copilotLiveBadge: "Gemini Helium · ज़ीरो-स्टोरेज लाइव",
      copilotLocalBadge: "लोकल शर्त मिलान",
      copilotZeroRetention: "ज़ीरो स्टोरेज · केवल छिपा टेक्स्ट",
      copilotSourcesLabel: "सत्यापित पॉलिसी अंश",
    },
    simulators: {
      eyebrow: "₹ कैलकुलेटर",
      title: "असली क्लेम और कवर गणना करें",
      sub: "रूम-रेंट कटौती, कार फ्लड, LIC रिटर्न, टर्म कवर, घर निर्माण लागत और ऑफ़िस कवर गैप जांचें।",
      disclaimerTitle: "नोट:",
      disclaimerBody:
        "ये आंकड़े मानक IRDAI नियमों पर आधारित अनुमान हैं। अंतिम भुगतान आपकी हस्ताक्षरित पॉलिसी पर निर्भर करता है।",
      tabHealth: "रूम-रेंट कटौती",
      tabMotor: "कार फ्लड लॉक",
      tabEndowment: "LIC / एंडोमेंट रिटर्न",
      tabGhi: "ऑफ़िस कवर गैप",
      tabTermHlv: "सही टर्म कवर",
      tabHomeBgr: "होम निर्माण लागत",
      insurerPays: "कंपनी भुगतान (अनुमान)",
      yourOutOfPocket: "आपकी जेब से (अनुमान)",
      resetBtn: "रीसेट",
    },
    insurers: {
      eyebrow: "आधिकारिक IRDAI रिपोर्ट",
      title: "भारतीय बीमा कंपनियों का रिकॉर्ड",
      sub: "देखें हर कंपनी सच में कितने पैसे चुकाती है, शिकायतें और 3 साल का रिकॉर्ड।",
      allBtn: "सभी",
      generalBtn: "जनरल",
      standaloneBtn: "केवल हेल्थ",
      lifeBtn: "लाइफ",
      searchPlaceholder: "कंपनी खोजें (जैसे HDFC, LIC, health)...",
      compareHeader: "आमने-सामने तुलना",
      clearSel: "हटाएं",
      compareBtn: "+ तुलना करें",
      comparingBtn: "चुना गया",
      analyticsBtn: "3-साल रिकॉर्ड",
      comparePlansBtn: "प्लान देखें",
      noMatch: "कोई कंपनी नहीं मिली। नाम या 'health', 'life', 'general' लिखकर देखें।",
      dataDisclaimer: "सार्वजनिक IRDAI वार्षिक रिपोर्ट (NL-37 व L-39) पर आधारित।",
    },
    schemes: {
      eyebrow: "अखिल भारतीय सरकारी व पब्लिक निर्देशिका",
      title: "केंद्र, सभी राज्य/UT, LIC व डाक योजनाएँ",
      sub: "सभी केंद्रीय योजनाएँ, सभी 28 राज्य व 8 केंद्र शासित प्रदेश, राज्य कर्मचारी हेल्थ, मातृत्व, सड़क दुर्घटना, जीवन, पेंशन, LIC, India Post और PPP योजनाएँ—सीमाओं व आधिकारिक लिंक के साथ।",
      searchPlaceholder: "योजना, राज्य या श्रेणी खोजें (जैसे आयुष्मान, Goa, MEDISEP, EDLI)...",
      tabCentral: "केंद्र सरकार",
      tabState: "सभी 28 राज्य व 8 UT",
      tabLic: "LIC पब्लिक",
      tabPost: "India Post",
      tabPpp: "PPP योजनाएँ",
      tabAll: "सभी",
      stateSelectLabel: "राज्य या केंद्र शासित प्रदेश चुनें",
      showingLabel: "योजनाएँ उपलब्ध",
      coveredLabel: "क्या शामिल है",
      gapsLabel: "सीमाएँ",
      pairingLabel: "सलाह:",
      officialPortal: "आधिकारिक साइट",
      noMatch: "कोई योजना नहीं मिली। अन्य टैब या राज्य चुनें या खोज साफ़ करें।",
      disclaimer: "आवेदन से पहले आधिकारिक सरकारी पोर्टल पर पात्रता, सूचीबद्ध अस्पताल और नवीनीकरण नियम अवश्य जांचें।",
    },
    legal: {
      eyebrow: "कोर्ट फैसले व क्लेम मदद",
      title: "कोर्ट फैसले और क्लेम मदद",
      sub: "प्रमुख कोर्ट फैसले खोजें, रिजेक्ट क्लेम जांचें और तैयार शिकायत पत्र कॉपी करें।",
      tabRulings: "कोर्ट फैसले",
      tabThink: "विवाद जांचें",
      tabDrafter: "शिकायत पत्र",
      tabPulse: "IRDAI अपडेट",
      tabGuides: "सरल गाइड",
      searchPlaceholder: "मुद्दा खोजें (जैसे diabetes, room rent, theft)...",
      allCourts: "सभी अदालतें",
      allCategories: "सभी प्रकार",
      hottestBtn: "प्रमुख फैसले",
      popularSearches: "लोकप्रिय:",
      showingRulings: "फैसले मिले",
      howToCite: "उपयोग कैसे करें:",
      shieldBadge: "आपके पक्ष में",
      warningBadge: "सावधानी",
      thinkTitle: "अपना रिजेक्ट क्लेम जांचें",
      thinkSub: "बताएं क्या हुआ और कौन से दस्तावेज़ हैं। कोर्ट फैसले और मुफ़्त लोकपाल रास्ता तुरंत पाएं।",
      thinkBtn: "केस जांचें",
      thinkRunning: "जांच हो रही है...",
      drafterTitle: "क्लेम विवरण भरें",
      draftNoticeTitle: "तैयार शिकायत पत्र",
      copyDraft: "पत्र कॉपी करें",
      copied: "कॉपी हो गया!",
      pulseDisclaimerTitle: "IRDAI अपडेट",
      pulseDisclaimerBody: "नए IRDAI नियम बदलावों का सरल सारांश जो आपके क्लेम और रिन्यूअल पर असर डालते हैं।",
      guidesDisclaimerTitle: "सरल गाइड",
      guidesDisclaimerBody: "हेल्थ पोर्टेबिलिटी, कैशलेस देरी, मोटर NCB और लोकपाल शिकायत की आसान चेकलिस्ट।",
    },
  },
};

export function getDict(lang: Lang): UIStrings {
  return DICT[lang] || DICT.en;
}
