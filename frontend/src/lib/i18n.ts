/**
 * WhatsInPolicy v3 Bilingual Dictionary — English (EN) & Natural Consumer Hindi (हिंदी).
 * 100% client-side, zero network requests, zero tracking cookies.
 */

export type Lang = "en" | "hi";

export interface UIStrings {
  nav: {
    compareBuy: string;
    policyXray: string;
    simulators: string;
    insurers: string;
    rulingsSchemes: string;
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
    reviewsEyebrow: string;
    reviewsHeading: string;
    reviewsSub: string;
    leaveReview: string;
    suggestFeature: string;
    faqEyebrow: string;
    faqHeading: string;
    faqSub: string;
    freeTitle: string;
    freeBody: string;
    footerTagline: string;
  };
  tools: {
    compareEyebrow: string;
    compareTitle: string;
    compareSub: string;
    matchButton: string;
    xrayEyebrow: string;
    xrayTitle: string;
    xraySub: string;
    runAuditButton: string;
    simEyebrow: string;
    simTitle: string;
    simSub: string;
    simDisclaimerTitle: string;
    insurersEyebrow: string;
    insurersTitle: string;
    insurersSub: string;
    legalEyebrow: string;
    legalTitle: string;
    legalSub: string;
  };
}

export const DICT: Record<Lang, UIStrings> = {
  en: {
    nav: {
      compareBuy: "Compare & Buy",
      policyXray: "Policy X-Ray",
      simulators: "₹ Simulators",
      insurers: "Indian Insurers",
      rulingsSchemes: "Rulings & Schemes",
      search: "Search",
      localMode: "0-Byte Local",
      liveMode: "Live Engine",
      workspace: "Workspace",
      landingOverview: "Landing Overview",
      truthEngines: "Truth Engines",
      installApp: "Install App",
      sponsorSlot: "Sponsor a Slot",
      donateFree: "Donate · Keep Free",
      menu: "Menu",
    },
    hero: {
      securityCapsule: "No Login · No Phone Number · Zero Insurer Commission",
      headlinePrefix: "Read every Indian insurance policy",
      headlineEm: "without",
      headlineSuffix: "the fine-print trap.",
      subtitle:
        "Compare 10+ IRDAI insurers tailored to your real underwriting needs & budget, audit existing health, motor, or LIC policies locally in your browser, and back claim disputes with Supreme Court precedents.",
      spamGuaranteeTitle: "0 Spam Calls & 0 Spam Emails Guarantee",
      spamGuaranteeBody:
        "Whether you compare & buy a new insurance plan or scan your existing policy here, we guarantee 0 telemarketing calls and 0 spam emails—because we never ask for your phone number, email, or login.",
      ctaCompare: "Compare & Buy (10+ Insurers)",
      ctaAudit: "Audit Existing Policy X-Ray",
      ctaSearch: "Search Plans, Rulings & Schemes",
      statInsurers: "Indian Insurers Tracked",
      statPlans: "Public CIS Plans",
      statRulings: "Court & Ombudsman Law",
      statSchemes: "Central / State / LIC / Post",
    },
    landing: {
      startEyebrow: "Choose Where To Start",
      startHeading: "Every Indian insurance truth tool—under one roof.",
      simLink: "Open ₹ Claim & LIC IRR Simulators →",
      openWorkspace: "Open Workspace",
      catEyebrow: "Compare & Buy by Insurance Category",
      catSub: "IRDAI Underwriting Intake · 10+ Distinct Insurers Each",
      reviewsEyebrow: "Live Community & Roadmap (Zero Fake Reviews)",
      reviewsHeading: "Real policyholder reviews & v2/v3 feature requests.",
      reviewsSub:
        "Stored in our live local database with automatic Indian PII scrubbing. Tell us what helped—or suggest safety-haven instruments (bonds, annuities, corporate protection) for upcoming versions.",
      leaveReview: "Leave a Review",
      suggestFeature: "Suggest a Feature / Change",
      faqEyebrow: "Honest Answers",
      faqHeading: "Frequently Asked Questions",
      faqSub:
        "Plain-English answers on our 0-spam guarantee, why WhatsInPolicy beats commission apps & generic chatbots, why salaried employees still need it, and how zero-data redirects work.",
      freeTitle: "Every tool here stays free",
      freeBody:
        "No insurance commissions, no sign-up walls, no phone harvesting, no catch. If WhatsInPolicy saved your family from a hidden clause trap, install it as an app or help keep it independent.",
      footerTagline: "No Login · Zero Cookies · Zero Phone Number · Zero Spam Calls · Zero Commissions",
    },
    tools: {
      compareEyebrow: "Compare & Buy · No Phone Number · Zero Commissions",
      compareTitle: "Compare 10+ Distinct Indian Insurers by IRDAI Underwriting & Budget",
      compareSub:
        "Enter the base underwriting details Indian insurers actually price on—plus your budget range—to rank 10+ transparent plans you can tweak live before deciding.",
      matchButton: "Match 10+ Plans for My Profile",
      xrayEyebrow: "Local Browser PII Redaction · 8-Node Cyclic Reflective LangGraph",
      xrayTitle: "Existing & Office Policy X-Ray Auditor",
      xraySub:
        "Upload any Indian health, motor, life/LIC, or employer GHI policy PDF or paste your Customer Information Sheet (CIS). Personal IDs are scrubbed locally before clause traps and Hold/Port/Exit verdicts run.",
      runAuditButton: "Run Policy X-Ray Audit",
      simEyebrow: "Zero LLM Arithmetic · Pure Deterministic Indian Clause Math",
      simTitle: "Interactive ₹ Claim, Endowment Exit IRR & Corporate Gap Simulators",
      simSub:
        "Enter your real policy numbers below to calculate proportionate room-rent cuts, monsoon hydrostatic lock exposure, LIC/endowment net IRR, and corporate Super Top-Up deductibles.",
      simDisclaimerTitle: "Educational Math Disclaimer (₹ Simulators):",
      insurersEyebrow: "IRDAI Annual Report · Public Disclosures NL-37 & L-39",
      insurersTitle: "Indian Insurers' Track Record & Side-by-Side Analytics",
      insurersSub:
        "Check any Indian insurer's claim-payment track record first—Count CSR vs. Amount Settled, Complaints per 10,000 claims, Solvency, and 3-year trends—then inspect its plans and estimated premiums.",
      legalEyebrow: "Hybrid Vector Search · Knowledge Graph · Indian Insurance Law & Public Schemes",
      legalTitle: "Supreme Court Rulings, Public Schemes & Dispute Thinking Engine",
      legalSub:
        "Search landmark Supreme Court, High Court & NCDRC rulings, explore Central, State, LIC & India Post schemes, or analyze a claim dispute with our GraphRAG Thinking Engine to win without years in court.",
    },
  },
  hi: {
    nav: {
      compareBuy: "तुलना करें और चुनें",
      policyXray: "पॉलिसी एक्स-रे",
      simulators: "₹ सिम्युलेटर",
      insurers: "भारतीय बीमा कंपनियाँ",
      rulingsSchemes: "फैसले व सरकारी योजनाएँ",
      search: "खोजें",
      localMode: "0-बाइट लोकल",
      liveMode: "लाइव इंजन",
      workspace: "वर्कस्पेस",
      landingOverview: "मुख्य पृष्ठ",
      truthEngines: "ट्रुथ इंजन",
      installApp: "ऐप इंस्टॉल करें",
      sponsorSlot: "स्पॉन्सर स्लॉट",
      donateFree: "सहयोग करें · मुफ़्त रखें",
      menu: "मेनू",
    },
    hero: {
      securityCapsule: "कोई लॉगिन नहीं · कोई फ़ोन नंबर नहीं · शून्य बीमा कमीशन",
      headlinePrefix: "हर भारतीय बीमा पॉलिसी को समझें",
      headlineEm: "बिना",
      headlineSuffix: "छिपी शर्तों के जाल के।",
      subtitle:
        "अपने असली IRDAI विवरण और बजट के आधार पर 10+ बीमा कंपनियों की तुलना करें, अपनी मौजूदा हेल्थ, मोटर या LIC पॉलिसी को ब्राउज़र में सुरक्षित स्कैन करें, और सुप्रीम कोर्ट के फैसलों से अपना क्लेम सुरक्षित करें।",
      spamGuaranteeTitle: "0 स्पैम कॉल और 0 स्पैम ईमेल की पक्की गारंटी",
      spamGuaranteeBody:
        "चाहे आप नया बीमा प्लान चुनें या अपनी पुरानी पॉलिसी स्कैन करें—आपको एक भी टेलीमार्केटिंग कॉल या स्पैम ईमेल नहीं आएगा, क्योंकि हम आपका फ़ोन नंबर, ईमेल या लॉगिन कभी नहीं माँगते।",
      ctaCompare: "तुलना करें और चुनें (10+ कंपनियाँ)",
      ctaAudit: "मौजूदा पॉलिसी एक्स-रे करें",
      ctaSearch: "प्लान, कोर्ट फैसले और योजनाएँ खोजें",
      statInsurers: "भारतीय बीमा कंपनियाँ",
      statPlans: "पब्लिक CIS प्लान",
      statRulings: "सुप्रीम कोर्ट व लोकपाल कानून",
      statSchemes: "केंद्र / राज्य / LIC / डाकघर",
    },
    landing: {
      startEyebrow: "यहाँ से शुरुआत करें",
      startHeading: "भारतीय बीमा की सच्चाई जानने के हर टूल—एक ही जगह।",
      simLink: "₹ क्लेम व LIC IRR सिम्युलेटर खोलें →",
      openWorkspace: "टूल खोलें",
      catEyebrow: "बीमा श्रेणी के अनुसार तुलना करें और चुनें",
      catSub: "IRDAI अंडरराइटिंग इनपुट · हर श्रेणी में 10+ अलग बीमा कंपनियाँ",
      reviewsEyebrow: "लाइव यूज़र रिव्यू और रोडमैप (कोई नकली रिव्यू नहीं)",
      reviewsHeading: "असली पॉलिसीधारकों के अनुभव और नए फीचर सुझाव।",
      reviewsSub:
        "हमारा डेटाबेस पूरी तरह स्वच्छ और PII-मुक्त है। बताएं क्या मददगार रहा—या अगले वर्ज़न के लिए बॉन्ड्स, एन्युटी व कॉर्पोरेट सुरक्षा योजनाओं के सुझाव दें।",
      leaveReview: "रिव्यू लिखें",
      suggestFeature: "नया फीचर / बदलाव सुझाएं",
      faqEyebrow: "सीधे और ईमानदार जवाब",
      faqHeading: "अक्सर पूछे जाने वाले सवाल (FAQ)",
      faqSub:
        "हमारी 0-स्पैम गारंटी, यह टूल अन्य बीमा ऐप्स और सामान्य AI चैटबॉट से बेहतर क्यों है, और कॉर्पोरेट बीमा वाले कर्मचारियों को इसकी ज़रूरत क्यों है—साफ़ हिंदी/अंग्रेज़ी में जानें।",
      freeTitle: "यहाँ हर टूल हमेशा मुफ़्त रहेगा",
      freeBody:
        "कोई बीमा कमीशन नहीं, कोई साइन-अप दीवार नहीं, कोई फ़ोन नंबर संग्रह नहीं। अगर WhatsInPolicy ने आपके परिवार को किसी छिपी शर्त से बचाया, तो इसे ऐप के रूप में इंस्टॉल करें या स्वतंत्र रखने में सहयोग करें।",
      footerTagline: "कोई लॉगिन नहीं · 0 कुकीज़ · कोई फ़ोन नंबर नहीं · 0 स्पैम कॉल · शून्य कमीशन",
    },
    tools: {
      compareEyebrow: "तुलना करें और चुनें · कोई फ़ोन नंबर नहीं · शून्य कमीशन",
      compareTitle: "IRDAI विवरण और बजट के अनुसार 10+ भारतीय बीमा कंपनियों की तुलना करें",
      compareSub:
        "वे असली जानकारी भरें जिनके आधार पर भारतीय बीमा कंपनियाँ प्रीमियम तय करती हैं—और अपने बजट में 10+ पारदर्शी विकल्प तुरंत देखें।",
      matchButton: "मेरी प्रोफ़ाइल के लिए 10+ प्लान मिलाएं",
      xrayEyebrow: "ब्राउज़र-लोकल PII सुरक्षा · 8-नोड साइक्लिक LangGraph",
      xrayTitle: "मौजूदा और ऑफ़िस पॉलिसी एक्स-रे ऑडिटर",
      xraySub:
        "अपनी हेल्थ, मोटर, LIC या कंपनी GHI पॉलिसी PDF अपलोड करें या CIS टेक्स्ट पेस्ट करें। निजी जानकारी पहले आपके ब्राउज़र में ही छिपा दी जाती है।",
      runAuditButton: "पॉलिसी एक्स-रे ऑडिट चलाएं",
      simEyebrow: "शून्य AI अनुमान · शुद्ध गणितीय IRDAI क्लॉज़ सिम्युलेटर",
      simTitle: "इंटरैक्टिव ₹ क्लेम, LIC/एंडोमेंट IRR और कॉर्पोरेट गैप सिम्युलेटर",
      simSub:
        "अस्पताल के रूम-रेंट कटौती, मानसून फ्लड लॉक, LIC/एंडोमेंट के असली रिटर्न (IRR) और सुपर टॉप-अप की सही गणना करें।",
      simDisclaimerTitle: "शैक्षिक गणित अस्वीकरण (₹ सिम्युलेटर Disclaimer):",
      insurersEyebrow: "IRDAI वार्षिक रिपोर्ट · सार्वजनिक NL-37 और L-39 डेटा",
      insurersTitle: "भारतीय बीमा कंपनियों का ट्रैक रिकॉर्ड और तुलनात्मक विश्लेषण",
      insurersSub:
        "पहले किसी भी कंपनी का असली क्लेम पेमेंट रिकॉर्ड देखें—काउंट CSR बनाम अमाउंट सेटलमेंट, शिकायत दर और सॉल्वेंसी—फिर सीधे उसके प्लान जांचें।",
      legalEyebrow: "हाइब्रिड वेक्टर सर्च · नॉलेज ग्राफ़ · भारतीय बीमा कानून व योजनाएँ",
      legalTitle: "सुप्रीम कोर्ट के फैसले, सरकारी योजनाएँ और विवाद समाधान इंजन",
      legalSub:
        "सुप्रीम कोर्ट, हाई कोर्ट व NCDRC के फैसले खोजें, केंद्र/राज्य/LIC/डाकघर योजनाएँ देखें, और बिना सालों कोर्ट गए अपना क्लेम विवाद सुलझाने की रणनीति बनाएं।",
    },
  },
};

export function getDict(lang: Lang): UIStrings {
  return DICT[lang] || DICT.en;
}
