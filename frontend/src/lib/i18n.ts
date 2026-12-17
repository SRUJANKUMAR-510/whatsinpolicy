/**
 * WhatsInPolicy v4 Complete Bilingual Dictionary — English (EN) & Pure Natural Hindi (हिंदी).
 * Every visible heading, label, tab, button, disclaimer, FAQ, and form field across the entire site
 * translates cleanly between English and Hindi with 100% verified key parity.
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
      compareBuy: "Compare & Buy",
      policyXray: "Policy X-Ray",
      simulators: "₹ Simulators",
      insurers: "Indian Insurers",
      publicSchemes: "Public Schemes",
      rulingsDisputes: "Rulings & Disputes",
      search: "Search",
      localMode: "0-Byte Local",
      liveMode: "Live Mode",
      workspace: "Workspace",
      landingOverview: "Home Overview",
      truthEngines: "Truth Engines",
      installApp: "Install App",
      sponsorSlot: "Sponsor a Slot",
      donateFree: "Donate · Keep Free",
      menu: "Menu",
      accessibilityTitle: "Senior & Calm Accessibility Mode (Larger text & reduced motion)",
      catHealth: "Health & Medical",
      catTerm: "Life & Pure Term",
      catMotor: "Motor & EV",
      catTravel: "Travel Insurance",
      catHome: "Home (BGR)",
      catJewellery: "Jewellery & Valuables",
    },
    hero: {
      securityCapsule: "No Login · No Phone Number · Zero Insurer Commission",
      headlinePrefix: "Read every Indian insurance policy",
      headlineEm: "without",
      headlineSuffix: "the fine-print trap.",
      subtitle:
        "Compare Indian insurers tailored to your real underwriting needs and budget, scan existing health, motor, or LIC policies locally in your browser, and resolve claim disputes with verified Supreme Court rulings.",
      spamGuaranteeTitle: "0 Spam Calls & 0 Spam Emails Guarantee",
      spamGuaranteeBody:
        "Whether you compare and buy a new insurance plan or scan your existing policy here, we guarantee 0 telemarketing calls and 0 spam emails—because we never collect your phone number, email, or login.",
      ctaCompare: "Compare & Buy",
      ctaAudit: "Audit Existing Policy X-Ray",
      ctaSearch: "Search Plans, Rulings & Schemes",
      statInsurers: "Indian Insurers Tracked",
      statPlans: "Public CIS Plans",
      statRulings: "Court & Ombudsman Rulings",
      statSchemes: "Central / State / LIC / Post / PPP",
    },
    landing: {
      startEyebrow: "Choose Where To Start",
      startHeading: "Every Indian insurance truth tool—under one roof.",
      simLink: "Open ₹ Claim, HLV & LIC IRR Simulators →",
      openWorkspace: "Open Tool",
      catEyebrow: "Compare & Buy by Insurance Category",
      catSub: "Standard Indian IRDAI Underwriting · Transparent Side-by-Side Comparison",
      howEyebrow: "How WhatsInPolicy Works",
      howHeading: "Four calm steps from fine-print worry to clear confidence.",
      howBadge: "No Login · No Phone OTP · Zero Commission",
      howDisclaimer: "Educational walkthrough illustrating how WhatsInPolicy protects your privacy and compares public IRDAI data.",
      reviewsEyebrow: "Community Reviews & Feature Requests",
      reviewsHeading: "Real policyholder reviews & feature requests.",
      reviewsSub:
        "Stored cleanly with automatic Indian personal-ID masking. Share what helped your family—or request new tools and protection instruments you want us to build next.",
      leaveReview: "Leave a Review",
      suggestFeature: "Suggest a Feature / Change",
      reviewsTab: "Policyholder Reviews",
      suggestionsTab: "Feature Requests",
      emptyReviewsTitle: "No fake or prefilled reviews—every review here comes from a real visitor.",
      emptyReviewsBody:
        "Try Compare & Buy, Policy X-Ray, Public Schemes, or Rulings & Disputes and share your honest feedback.",
      emptySugTitle: "No feature requests yet—tell us what would help you most.",
      emptySugBody:
        "Want us to cover Sovereign Bonds, Annuities, Corporate Protection, or new calculators? Submit your idea above.",
      faqEyebrow: "Honest Answers",
      faqHeading: "Frequently Asked Questions",
      faqSub:
        "Plain-English answers about our 0-spam guarantee, why WhatsInPolicy is safer than broker apps & generic chatbots, and why salaried employees still need it.",
      freeTitle: "Every tool here stays free",
      freeBody:
        "No insurance commissions, no sign-up walls, no phone harvesting, no catch. If WhatsInPolicy helped your family avoid a hidden clause trap, install it as an app or help keep it independent.",
      footerAboutTitle: "Independent Consumer Utility",
      footerAboutBody:
        "Educational software for Indian insurance transparency. Not an IRDAI broker, agent, or intermediary. Always inspect the official insurer Customer Information Sheet (CIS) before purchasing.",
      footerCoreTitle: "Core Workspaces",
      footerLawTitle: "Track Records, Schemes & Law",
      footerTagline: "No Login · Zero Cookies · No Phone Number · 0 Spam Calls · Zero Commission",
    },
    compare: {
      eyebrow: "Compare & Buy · No Phone Number · Zero Commissions",
      title: "Compare Indian Insurers by Real Underwriting Needs & Budget",
      sub: "Enter the base details Indian insurers actually price on—plus your preferred budget range—to rank transparent plans you can filter and tweak live.",
      stepTitle: "Step 1 · Indian Underwriting Profile",
      stepSub: "All inputs start blank. Optional PDF label stays strictly inside your browser—never sent to any server.",
      clearForm: "Clear Form",
      matchButton: "Match Plans for My Profile",
      matchingButton: "Matching Plans...",
      emptyTitle: "Ready to match plans for your real requirements.",
      emptyBody: "Enter your actual details and budget above, choose how many results you want to compare, and click Match Plans for My Profile.",
      resultsCountLabel: "distinct Indian insurers matched · ranked transparently",
      showOptionsLabel: "Options to Display",
      refineTitle: "Refine Matched Plans",
      filterPlaceholder: "Filter by insurer, plan, or clause...",
      sortLabel: "Sort Order",
      withinBudget: "Within Budget Range",
      highAmountCsr: "Amount Paid ≥ 88%",
      lowComplaints: "Complaints ≤ 15 / 10k",
      inspectTrackRecord: "Inspect Track Record",
      addToPdf: "+ Add to 3-Page PDF",
      inPdf: "✓ Added to 3-Page PDF",
      confirmCta: "Confirm & Get 3-Page PDF + Safe Link",
      disclaimerNote: "Educational benchmark built from public CIS brochures & IRDAI filings. Indicative premium ranges are estimates—not binding insurer quotes.",
    },
    xray: {
      eyebrow: "Privacy-First Policy Scanner · Personal Details Masked in Your Browser",
      title: "Existing & Office Policy X-Ray",
      sub: "Upload any Indian health, motor, life/LIC, or employer GHI policy PDF or paste your Customer Information Sheet (CIS). Personal IDs are masked locally before checking for hidden traps, overpayment, and Hold/Port/Exit actions.",
      uploadTitle: "1. Upload Policy PDF / Paste Policy Wording",
      uploadBtn: "Upload PDF / TXT",
      placeholder: "Paste your Customer Information Sheet (CIS), Policy Schedule clauses, HR group cover summary, or upload a PDF above. Your Name, Phone, Email, PAN, Aadhaar, and Policy Number are masked automatically in your browser.",
      clearBtn: "Clear",
      runBtn: "Scan Policy for Hidden Traps",
      runningBtn: "Scanning Policy...",
      privacyPreviewTitle: "2. Live Browser Privacy Masking Preview",
      showMasked: "Showing Masked Text",
      showRaw: "Showing Raw Input",
      emptyPreview: "Paste or upload your policy on the left to watch Aadhaar, PAN, Mobile, Email, Vehicle Number, and Policy Number get masked automatically in your browser before scanning.",
      downloadPdf: "Download 2-Page Report PDF",
      redTraps: "Major Traps Found",
      watchouts: "Important Watchouts",
      strengths: "Policyholder Strengths",
      stepLogTitle: "Step-by-Step Policy Check Summary",
    },
    simulators: {
      eyebrow: "Pure Indian Insurance Clause Calculators",
      title: "Interactive ₹ Claim, Cover & Exit Simulators",
      sub: "Test real rupee hospital deductions, monsoon flood risks, LIC/endowment actual returns, ideal pure term cover, home rebuilding value, and office GHI gaps before a claim happens.",
      disclaimerTitle: "Educational Calculator Disclaimer:",
      disclaimerBody:
        "All rupee figures shown here are educational illustrations calculated strictly from standard IRDAI policy formulas and the numbers you enter. Actual claim payouts, hospital tariffs, bonus declarations, and surrender values depend on your insurer's signed policy wording, CIS, and clinical/surveyor assessment.",
      tabHealth: "Health Room-Rent Cut",
      tabMotor: "Motor & Flood Lock",
      tabEndowment: "LIC / Endowment IRR",
      tabGhi: "Office GHI Gap",
      tabTermHlv: "Ideal Term Cover (HLV)",
      tabHomeBgr: "Home Rebuilding (BGR)",
      insurerPays: "Estimated Insurer Payout",
      yourOutOfPocket: "Estimated Out-of-Pocket",
      resetBtn: "Reset",
    },
    insurers: {
      eyebrow: "IRDAI Annual Report · Public Disclosures NL-37 & L-39",
      title: "Indian Insurers' Track Record & Side-by-Side Analytics",
      sub: "Inspect every IRDAI-licensed insurer's real track record—Count CSR vs. Amount Paid, Complaints per 10,000 claims, Solvency, and 3-year trends—before viewing their plans.",
      allBtn: "All Insurers",
      generalBtn: "General Insurance",
      standaloneBtn: "Standalone Health",
      lifeBtn: "Life Insurance",
      searchPlaceholder: "Search company or type (e.g. HDFC, LIC, general insurance, health)...",
      compareHeader: "Side-by-Side Track Record Comparison",
      clearSel: "Clear Selection",
      compareBtn: "+ Compare",
      comparingBtn: "Comparing",
      analyticsBtn: "3-Yr Analytics & Plans",
      comparePlansBtn: "View Plans",
      noMatch: "No insurers matched your search. Try company names or 'general', 'health', or 'life'.",
      dataDisclaimer: "Metrics compiled from public IRDAI Annual Reports & insurer NL-37 / L-39 public disclosures for independent educational comparison.",
    },
    schemes: {
      eyebrow: "Government, Sovereign & Public-Private Protection Directory",
      title: "Central, State, LIC, India Post & PPP Insurance Schemes",
      sub: "Explore verified public protection schemes across Central Government, Indian States, LIC social-security plans, India Post (PLI / RPLI), and Public-Private Partnerships—with honest coverage gaps and official portals.",
      searchPlaceholder: "Search scheme name, state, or benefit (e.g. Ayushman, Karnataka, PLI Santosh, RuPay)...",
      tabCentral: "Central Govt Schemes",
      tabState: "State Govt Schemes",
      tabLic: "LIC Public Schemes",
      tabPost: "India Post (PLI / RPLI)",
      tabPpp: "Public-Private (PPP)",
      tabAll: "All Schemes",
      stateSelectLabel: "Select Your State",
      showingLabel: "verified schemes shown",
      coveredLabel: "What Is Covered",
      gapsLabel: "Honest Gaps & Watchouts",
      pairingLabel: "Smart Pairing Advice:",
      officialPortal: "Official Portal",
      noMatch: "No schemes matched your current filter. Try switching categories or clearing your search.",
      disclaimer: "Scheme benefits, income limits, and hospital empanelment lists are periodically updated by Central/State authorities. Always verify current eligibility on the linked official government portal.",
    },
    legal: {
      eyebrow: "Indian Insurance Law · Claim Rights · Dispute Resolution",
      title: "Court Rulings, Dispute Resolution & IRDAI Playbooks",
      sub: "Verify landmark Supreme Court, High Court, and Consumer Commission rulings, check your claim dispute strength to resolve without years in court, and draft clause-cited escalation notices.",
      tabRulings: "Court Rulings",
      tabThink: "Claim Dispute Analyzer",
      tabDrafter: "3-Tier Dispute Drafter",
      tabPulse: "IRDAI Market Pulse",
      tabGuides: "IRDAI Process Playbooks",
      searchPlaceholder: "Search rulings by issue (e.g. pre-existing diabetes, delayed theft, room rent, robotic surgery)...",
      allCourts: "All Courts & Tribunals",
      allCategories: "All Insurance Categories",
      hottestBtn: "Hottest Landmark Rulings",
      popularSearches: "Popular Searches:",
      showingRulings: "verified rulings matched",
      howToCite: "How to use in your dispute:",
      shieldBadge: "Policyholder Shield",
      warningBadge: "Policyholder Warning",
      thinkTitle: "Brief Your Situation → Check Case Strength, Insurer Track Record & Fastest Free Resolution",
      thinkSub: "Tell us what happened and which proofs you hold. We match binding IRDAI rules and landmark court rulings so you can resolve via GRO, Bima Bharosa, or the free Ombudsman (up to ₹50L) instead of multi-year civil litigation.",
      thinkBtn: "Analyze My Claim Dispute",
      thinkRunning: "Analyzing Your Dispute...",
      drafterTitle: "Enter Your Dispute Details (Zero Personal Data Stored)",
      draftNoticeTitle: "Generated Clause-Cited Escalation Notice",
      copyDraft: "Copy Draft",
      copied: "Copied!",
      pulseDisclaimerTitle: "What is IRDAI Market Pulse?",
      pulseDisclaimerBody: "Market Pulse tracks major IRDAI circulars, Master Circular rule changes (like the 60-month moratorium, 3-hour cashless discharge rule, and Year-1 surrender rules), and policy shifts in plain English so you know what helps you and what requires action.",
      guidesDisclaimerTitle: "What are IRDAI Process Playbooks?",
      guidesDisclaimerBody: "Process Playbooks are step-by-step checklists built from official IRDAI timelines—showing exact deadlines, documents, and legal anchors for health portability, cashless discharge delays, motor NCB transfers, and Ombudsman complaints.",
    },
  },
  hi: {
    nav: {
      compareBuy: "तुलना करें और चुनें",
      policyXray: "पॉलिसी एक्स-रे",
      simulators: "₹ सिम्युलेटर",
      insurers: "भारतीय बीमा कंपनियाँ",
      publicSchemes: "सरकारी व पब्लिक योजनाएँ",
      rulingsDisputes: "कोर्ट फैसले व विवाद समाधान",
      search: "खोजें",
      localMode: "0-बाइट लोकल",
      liveMode: "लाइव मोड",
      workspace: "वर्कस्पेस",
      landingOverview: "मुख्य पृष्ठ",
      truthEngines: "ट्रुथ इंजन",
      installApp: "ऐप इंस्टॉल करें",
      sponsorSlot: "स्पॉन्सर स्लॉट",
      donateFree: "सहयोग करें · मुफ़्त रखें",
      menu: "मेनू",
      accessibilityTitle: "वरिष्ठ नागरिक व सुगम दृश्य मोड (बड़ा फ़ॉन्ट और शांत एनीमेशन)",
      catHealth: "हेल्थ और मेडिकल",
      catTerm: "लाइफ और प्योर टर्म",
      catMotor: "मोटर और ईवी",
      catTravel: "ट्रैवल बीमा",
      catHome: "होम बीमा (BGR)",
      catJewellery: "ज्वेलरी और कीमती सामान",
    },
    hero: {
      securityCapsule: "कोई लॉगिन नहीं · कोई फ़ोन नंबर नहीं · शून्य बीमा कमीशन",
      headlinePrefix: "हर भारतीय बीमा पॉलिसी को समझें",
      headlineEm: "बिना",
      headlineSuffix: "छिपी शर्तों के जाल के।",
      subtitle:
        "अपनी असली ज़रूरत और बजट के अनुसार भारतीय बीमा कंपनियों की तुलना करें, अपनी मौजूदा हेल्थ, मोटर या LIC पॉलिसी को ब्राउज़र में सुरक्षित स्कैन करें, और सुप्रीम कोर्ट के फैसलों से अपना क्लेम सुरक्षित करें।",
      spamGuaranteeTitle: "0 स्पैम कॉल और 0 स्पैम ईमेल की पक्की गारंटी",
      spamGuaranteeBody:
        "चाहे आप नया बीमा प्लान चुनें या अपनी पुरानी पॉलिसी स्कैन करें—आपको एक भी टेलीमार्केटिंग कॉल या स्पैम ईमेल नहीं आएगा, क्योंकि हम आपका फ़ोन नंबर, ईमेल या लॉगिन कभी नहीं माँगते।",
      ctaCompare: "तुलना करें और चुनें",
      ctaAudit: "मौजूदा पॉलिसी एक्स-रे करें",
      ctaSearch: "प्लान, कोर्ट फैसले और योजनाएँ खोजें",
      statInsurers: "भारतीय बीमा कंपनियाँ",
      statPlans: "पब्लिक CIS प्लान",
      statRulings: "सुप्रीम कोर्ट व लोकपाल फैसले",
      statSchemes: "केंद्र / राज्य / LIC / डाकघर / PPP",
    },
    landing: {
      startEyebrow: "यहाँ से शुरुआत करें",
      startHeading: "भारतीय बीमा की सच्चाई जानने के हर टूल—एक ही छत के नीचे।",
      simLink: "₹ क्लेम, टर्म कवर व LIC IRR सिम्युलेटर खोलें →",
      openWorkspace: "टूल खोलें",
      catEyebrow: "बीमा श्रेणी के अनुसार तुलना करें और चुनें",
      catSub: "मानक भारतीय IRDAI अंडरराइटिंग · निष्पक्ष और पारदर्शी तुलना",
      howEyebrow: "WhatsInPolicy कैसे काम करता है",
      howHeading: "छिपी शर्तों की चिंता से स्पष्ट भरोसे तक के चार सरल कदम।",
      howBadge: "कोई लॉगिन नहीं · कोई फ़ोन OTP नहीं · शून्य कमीशन",
      howDisclaimer: "यह मार्गदर्शिका बताती है कि WhatsInPolicy आपकी गोपनीयता की रक्षा करते हुए सार्वजनिक IRDAI डेटा की तुलना कैसे करता है।",
      reviewsEyebrow: "यूज़र रिव्यू और नए फीचर सुझाव",
      reviewsHeading: "असली पॉलिसीधारकों के अनुभव और फीचर सुझाव।",
      reviewsSub:
        "सभी रिव्यू से निजी जानकारी स्वतः हटा दी जाती है। बताएं क्या मददगार रहा—या अगले अपडेट में आप कौन से नए टूल देखना चाहते हैं।",
      leaveReview: "रिव्यू लिखें",
      suggestFeature: "नया फीचर / बदलाव सुझाएं",
      reviewsTab: "पॉलिसीधारक रिव्यू",
      suggestionsTab: "फीचर सुझाव",
      emptyReviewsTitle: "कोई नकली रिव्यू नहीं—यहाँ हर रिव्यू असली उपयोगकर्ताओं द्वारा लिखा जाता है।",
      emptyReviewsBody:
        "तुलना करें और चुनें, पॉलिसी एक्स-रे, सरकारी योजनाएँ या कोर्ट फैसले आज़माएं और अपना ईमानदार अनुभव साझा करें।",
      emptySugTitle: "अभी कोई सुझाव नहीं—बताएं हम आपके लिए आगे क्या बनाएं।",
      emptySugBody:
        "क्या आप सॉवरेन बॉन्ड, एन्युटी, कॉर्पोरेट सुरक्षा या नए कैलकुलेटर जोड़ना चाहते हैं? ऊपर अपना सुझाव दें।",
      faqEyebrow: "सीधे और ईमानदार जवाब",
      faqHeading: "अक्सर पूछे जाने वाले सवाल (FAQ)",
      faqSub:
        "हमारी 0-स्पैम गारंटी, यह अन्य बीमा ऐप्स व सामान्य चैटबॉट से सुरक्षित क्यों है, और कॉर्पोरेट बीमा वाले कर्मचारियों को इसकी ज़रूरत क्यों है—साफ़ भाषा में जानें।",
      freeTitle: "यहाँ हर टूल हमेशा मुफ़्त रहेगा",
      freeBody:
        "कोई बीमा कमीशन नहीं, कोई साइन-अप दीवार नहीं, कोई फ़ोन नंबर संग्रह नहीं। अगर WhatsInPolicy ने आपके परिवार को किसी छिपी शर्त से बचाया, तो इसे ऐप के रूप में इंस्टॉल करें या स्वतंत्र रखने में सहयोग करें।",
      footerAboutTitle: "स्वतंत्र उपभोक्ता सेवा",
      footerAboutBody:
        "भारतीय बीमा पारदर्शिता के लिए शैक्षिक प्लेटफ़ॉर्म। हम IRDAI ब्रोकर या एजेंट नहीं हैं। पॉलिसी खरीदने से पहले आधिकारिक कस्टमर इंफ़ॉर्मेशन शीट (CIS) अवश्य पढ़ें।",
      footerCoreTitle: "मुख्य टूल",
      footerLawTitle: "ट्रैक रिकॉर्ड, योजनाएँ व कानून",
      footerTagline: "कोई लॉगिन नहीं · 0 कुकीज़ · कोई फ़ोन नंबर नहीं · 0 स्पैम कॉल · शून्य कमीशन",
    },
    compare: {
      eyebrow: "तुलना करें और चुनें · कोई फ़ोन नंबर नहीं · शून्य कमीशन",
      title: "असली IRDAI ज़रूरतों और बजट के अनुसार भारतीय बीमा कंपनियों की तुलना करें",
      sub: "वे बुनियादी विवरण भरें जिनके आधार पर भारतीय बीमा कंपनियाँ प्रीमियम तय करती हैं—और अपने बजट के अनुसार पारदर्शी विकल्प लाइव फ़िल्टर करें।",
      stepTitle: "चरण 1 · भारतीय अंडरराइटिंग विवरण",
      stepSub: "सभी बॉक्स खाली शुरू होते हैं। वैकल्पिक PDF नाम केवल आपके ब्राउज़र में रहता है—कभी सर्वर पर नहीं भेजा जाता।",
      clearForm: "फ़ॉर्म साफ़ करें",
      matchButton: "मेरी प्रोफ़ाइल के लिए प्लान मिलाएं",
      matchingButton: "प्लान मिलाए जा रहे हैं...",
      emptyTitle: "अपनी असली ज़रूरतों के अनुसार प्लान खोजने के लिए तैयार।",
      emptyBody: "ऊपर अपना विवरण और बजट भरें, कितने विकल्प देखने हैं यह चुनें, और 'मेरी प्रोफ़ाइल के लिए प्लान मिलाएं' पर क्लिक करें।",
      resultsCountLabel: "अलग भारतीय बीमा कंपनियाँ मिलीं · पारदर्शी रैंकिंग",
      showOptionsLabel: "कितने विकल्प दिखाएं",
      refineTitle: "मिले हुए प्लान फ़िल्टर करें",
      filterPlaceholder: "कंपनी, प्लान या शर्त खोजें...",
      sortLabel: "क्रम चुनें",
      withinBudget: "मेरे बजट के अंदर",
      highAmountCsr: "अमाउंट पेमेंट ≥ 88%",
      lowComplaints: "शिकायतें ≤ 15 / 10 हज़ार",
      inspectTrackRecord: "ट्रैक रिकॉर्ड देखें",
      addToPdf: "+ 3-पेज PDF में जोड़ें",
      inPdf: "✓ 3-पेज PDF में जुड़ा",
      confirmCta: "चुनें और 3-पेज PDF + सुरक्षित लिंक पाएं",
      disclaimerNote: "सार्वजनिक CIS ब्रोशर व IRDAI डेटा पर आधारित शैक्षिक तुलना। दिखाए गए प्रीमियम अनुमानित हैं, कंपनी का अंतिम कोटेशन नहीं।",
    },
    xray: {
      eyebrow: "गोपनीयता-प्रथम पॉलिसी स्कैनर · निजी विवरण आपके ब्राउज़र में ही छिपते हैं",
      title: "मौजूदा और ऑफ़िस पॉलिसी एक्स-रे",
      sub: "अपनी हेल्थ, मोटर, LIC या कंपनी GHI पॉलिसी PDF अपलोड करें या CIS टेक्स्ट पेस्ट करें। छिपी शर्तें, अतिरिक्त प्रीमियम और आगे के सही कदम जानने से पहले आपकी निजी जानकारी ब्राउज़र में ही छिपा दी जाती है।",
      uploadTitle: "1. पॉलिसी PDF अपलोड करें या टेक्स्ट पेस्ट करें",
      uploadBtn: "PDF / TXT चुनें",
      placeholder: "अपनी कस्टमर इंफ़ॉर्मेशन शीट (CIS), पॉलिसी शेड्यूल या HR कवर टेक्स्ट यहाँ पेस्ट करें, या ऊपर PDF अपलोड करें। आपका नाम, फ़ोन, ईमेल, पैन, आधार और पॉलिसी नंबर आपके ब्राउज़र में स्वतः छिप जाएंगे।",
      clearBtn: "साफ़ करें",
      runBtn: "छिपी शर्तों के लिए पॉलिसी स्कैन करें",
      runningBtn: "पॉलिसी स्कैन हो रही है...",
      privacyPreviewTitle: "2. लाइव ब्राउज़र गोपनीयता सुरक्षा प्रीव्यू",
      showMasked: "सुरक्षित (छिपा हुआ) टेक्स्ट",
      showRaw: "मूल इनपुट दिखाएं",
      emptyPreview: "बाईं ओर अपनी पॉलिसी पेस्ट या अपलोड करें—आधार, पैन, मोबाइल, ईमेल, वाहन नंबर और पॉलिसी नंबर स्कैन से पहले ही ब्राउज़र में सुरक्षित रूप से छिप जाएंगे।",
      downloadPdf: "2-पेज रिपोर्ट PDF डाउनलोड करें",
      redTraps: "प्रमुख छिपे जोखिम",
      watchouts: "ध्यान देने योग्य बिंदु",
      strengths: "पॉलिसीधारक के पक्ष में खूबियाँ",
      stepLogTitle: "चरण-दर-चरण पॉलिसी जांच सारांश",
    },
    simulators: {
      eyebrow: "शुद्ध भारतीय बीमा नियम कैलकुलेटर",
      title: "इंटरैक्टिव ₹ क्लेम, कवर और एग्ज़िट सिम्युलेटर",
      sub: "क्लेम आने से पहले ही अस्पताल के रूम-रेंट कटौती, मानसून फ्लड लॉक, LIC/एंडोमेंट का असली रिटर्न (IRR), सही टर्म कवर, घर निर्माण लागत और ऑफ़िस GHI की कमी जांचें।",
      disclaimerTitle: "शैक्षिक कैलकुलेटर अस्वीकरण (Disclaimer):",
      disclaimerBody:
        "यहाँ दिखाए गए सभी ₹ आंकड़े मानक IRDAI पॉलिसी फ़ॉर्मूलों और आपके द्वारा भरे गए विवरणों पर आधारित शैक्षिक अनुमान हैं। वास्तविक क्लेम भुगतान, अस्पताल टैरिफ़, बोनस और सरेंडर राशि आपकी हस्ताक्षरित पॉलिसी और सर्वेयर/TPA समीक्षा पर निर्भर करती है।",
      tabHealth: "हेल्थ रूम-रेंट कटौती",
      tabMotor: "मोटर व फ्लड लॉक",
      tabEndowment: "LIC / एंडोमेंट IRR",
      tabGhi: "ऑफ़िस GHI गैप",
      tabTermHlv: "सही टर्म कवर (HLV)",
      tabHomeBgr: "होम पुनर्निर्माण (BGR)",
      insurerPays: "अनुमानित बीमा भुगतान",
      yourOutOfPocket: "आपकी जेब से खर्च",
      resetBtn: "रीसेट",
    },
    insurers: {
      eyebrow: "IRDAI वार्षिक रिपोर्ट · सार्वजनिक NL-37 और L-39 डेटा",
      title: "भारतीय बीमा कंपनियों का ट्रैक रिकॉर्ड और तुलनात्मक विश्लेषण",
      sub: "किसी भी कंपनी का प्लान चुनने से पहले उसका असली रिकॉर्ड देखें—काउंट CSR बनाम अमाउंट सेटलमेंट, प्रति 10,000 क्लेम शिकायत दर, सॉल्वेंसी और 3 साल का रुझान।",
      allBtn: "सभी कंपनियाँ",
      generalBtn: "जनरल इंश्योरेंस",
      standaloneBtn: "स्टैंडअलोन हेल्थ",
      lifeBtn: "लाइफ इंश्योरेंस",
      searchPlaceholder: "कंपनी या प्रकार खोजें (जैसे HDFC, LIC, general insurance, health)...",
      compareHeader: "आमने-सामने ट्रैक रिकॉर्ड तुलना",
      clearSel: "चयन हटाएं",
      compareBtn: "+ तुलना करें",
      comparingBtn: "तुलना में जुड़ा",
      analyticsBtn: "3-वर्षीय विश्लेषण व प्लान",
      comparePlansBtn: "प्लान देखें",
      noMatch: "आपकी खोज से कोई कंपनी नहीं मिली। कंपनी का नाम या 'general', 'health' या 'life' लिखकर देखें।",
      dataDisclaimer: "आंकड़े सार्वजनिक IRDAI वार्षिक रिपोर्टों और कंपनियों के आधिकारिक NL-37 / L-39 प्रकटीकरणों से स्वतंत्र उपभोक्ता तुलना के लिए संकलित हैं।",
    },
    schemes: {
      eyebrow: "केंद्र, राज्य, LIC, डाकघर और पब्लिक-प्राइवेट (PPP) सुरक्षा निर्देशिका",
      title: "केंद्रीय, राज्य, LIC, भारतीय डाक व PPP बीमा योजनाएँ",
      sub: "केंद्र सरकार, भारतीय राज्यों, LIC सामाजिक सुरक्षा, भारतीय डाक जीवन बीमा (PLI/RPLI) और पब्लिक-प्राइवेट पार्टनरशिप (PPP) की प्रमाणित योजनाएँ—कमियों और आधिकारिक पोर्टल लिंक के साथ।",
      searchPlaceholder: "योजना, राज्य या लाभ खोजें (जैसे आयुष्मान, Karnataka, PLI Santosh, RuPay)...",
      tabCentral: "केंद्र सरकार योजनाएँ",
      tabState: "राज्य सरकार योजनाएँ",
      tabLic: "LIC पब्लिक योजनाएँ",
      tabPost: "भारतीय डाक (PLI / RPLI)",
      tabPpp: "पब्लिक-प्राइवेट (PPP)",
      tabAll: "सभी योजनाएँ",
      stateSelectLabel: "अपना राज्य चुनें",
      showingLabel: "प्रमाणित योजनाएँ उपलब्ध",
      coveredLabel: "क्या कवर होता है",
      gapsLabel: "ध्यान देने योग्य सीमाएँ",
      pairingLabel: "समझदारी भरी सलाह:",
      officialPortal: "आधिकारिक पोर्टल",
      noMatch: "इस फ़िल्टर में कोई योजना नहीं मिली। अन्य श्रेणी चुनें या खोज शब्द साफ़ करें।",
      disclaimer: "सरकारी योजनाओं की पात्रता, आय सीमा और पैनल अस्पतालों की सूची समय-समय पर बदलती रहती है। आवेदन से पहले दिए गए आधिकारिक सरकारी पोर्टल पर वर्तमान नियम अवश्य जांचें।",
    },
    legal: {
      eyebrow: "भारतीय बीमा कानून · क्लेम अधिकार · विवाद समाधान",
      title: "अदालती फैसले, विवाद समाधान व IRDAI मार्गदर्शिका",
      sub: "सुप्रीम कोर्ट, हाई कोर्ट व उपभोक्ता आयोग के प्रमुख फैसले खोजें, बिना सालों कोर्ट गए अपने क्लेम विवाद की ताकत जांचें और नियमों सहित शिकायत पत्र तैयार करें।",
      tabRulings: "अदालती फैसले",
      tabThink: "क्लेम विवाद विश्लेषक",
      tabDrafter: "3-स्तरीय शिकायत ड्राफ़्टर",
      tabPulse: "IRDAI मार्केट पल्स",
      tabGuides: "IRDAI प्रक्रिया प्लेबुक",
      searchPlaceholder: "मुद्दे के अनुसार फैसले खोजें (जैसे pre-existing diabetes, delayed theft, room rent, robotic surgery)...",
      allCourts: "सभी न्यायालय व आयोग",
      allCategories: "सभी बीमा श्रेणियाँ",
      hottestBtn: "सबसे प्रमुख ऐतिहासिक फैसले",
      popularSearches: "लोकप्रिय खोजें:",
      showingRulings: "प्रमाणित फैसले मिले",
      howToCite: "अपने विवाद में उपयोग कैसे करें:",
      shieldBadge: "पॉलिसीधारक सुरक्षा",
      warningBadge: "पॉलिसीधारक चेतावनी",
      thinkTitle: "अपनी स्थिति बताएं → केस की मजबूती, कंपनी का रिकॉर्ड और सबसे तेज़ मुफ़्त समाधान जानें",
      thinkSub: "बताएं क्या हुआ और आपके पास कौन से दस्तावेज़ हैं। हम IRDAI नियमों व सुप्रीम कोर्ट के फैसलों के साथ GRO, बीमा भरोसा या ₹50 लाख तक के मुफ़्त बीमा लोकपाल का रास्ता दिखाते हैं।",
      thinkBtn: "मेरे क्लेम विवाद का विश्लेषण करें",
      thinkRunning: "विश्लेषण हो रहा है...",
      drafterTitle: "अपना विवाद विवरण भरें (कोई निजी डेटा सुरक्षित नहीं होता)",
      draftNoticeTitle: "नियमों व कोर्ट फैसलों सहित तैयार शिकायत पत्र",
      copyDraft: "पत्र कॉपी करें",
      copied: "कॉपी हो गया!",
      pulseDisclaimerTitle: "IRDAI मार्केट पल्स क्या है?",
      pulseDisclaimerBody: "मार्केट पल्स IRDAI के नए सर्कुलर और नियम बदलावों (जैसे 60-माह मोरेटोरियम, 3-घंटे कैशलेस डिस्चार्ज नियम और प्रथम-वर्ष सरेंडर मूल्य) को सरल भाषा में समझाता है ताकि आप समय पर सही कदम उठा सकें।",
      guidesDisclaimerTitle: "IRDAI प्रक्रिया प्लेबुक क्या है?",
      guidesDisclaimerBody: "प्रक्रिया प्लेबुक आधिकारिक IRDAI समय-सीमाओं पर आधारित चरण-दर-चरण चेकलिस्ट है—जो हेल्थ पोर्टेबिलिटी, डिस्चार्ज देरी, मोटर NCB ट्रांसफ़र और लोकपाल शिकायत के सटीक नियम बताती है।",
    },
  },
};

export function getDict(lang: Lang): UIStrings {
  return DICT[lang] || DICT.en;
}
