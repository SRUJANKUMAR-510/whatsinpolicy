"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import {
  Search,
  HeartPulse,
  ShieldCheck,
  Car,
  Plane,
  Gem,
  Home,
  FileSearch,
  Building2,
  Landmark,
  Scale,
  ArrowRight,
  Lock,
  Download,
  Megaphone,
  HeartHandshake,
  ChevronDown,
  Star,
  MessageSquarePlus,
  ThumbsUp,
  Sparkles,
  Calculator,
  PhoneOff,
  MailX,
  Info,
} from "lucide-react";
import { useAppShell } from "@/components/shell/AppContext";
import { HowItWorksShowcase } from "@/components/landing/HowItWorksShowcase";
import {
  BUNDLED_DATA,
  fetchPublicStats,
  fetchReviewsAPI,
  fetchSuggestionsAPI,
  submitReviewAPI,
  submitSuggestionAPI,
  upvoteSuggestionAPI,
} from "@/lib/api";
import { DONATE_REDIRECT_URL, SPONSOR_REDIRECT_URL } from "@/lib/siteConfig";

const CATEGORIES = [
  {
    key: "health",
    label: "Health & Medical",
    labelHi: "हेल्थ और मेडिकल बीमा",
    sub: "Individual · Family Floater · Super Top-Up · 60+ Parents",
    subHi: "व्यक्तिगत · फैमिली फ्लोटर · सुपर टॉप-अप · 60+ माता-पिता",
    icon: HeartPulse,
    href: "/tools/recommend?category=health",
  },
  {
    key: "term_life",
    label: "Life & Pure Term",
    labelHi: "लाइफ और प्योर टर्म बीमा",
    sub: "Income-Based Term Match · LIC & Endowment Return Check",
    subHi: "आय आधारित प्योर टर्म चयन · LIC और एंडोमेंट रिटर्न जांच",
    icon: ShieldCheck,
    href: "/tools/recommend?category=term_life",
  },
  {
    key: "motor",
    label: "Motor & EV",
    labelHi: "मोटर और ईवी बीमा",
    sub: "Car · 2-Wheeler · EV Battery · Monsoon Hydrostatic Lock",
    subHi: "कार · टू-व्हीलर · ईवी बैटरी · मानसून फ्लड इंजन लॉक",
    icon: Car,
    href: "/tools/recommend?category=motor",
  },
  {
    key: "travel",
    label: "Travel Insurance",
    labelHi: "ट्रैवल बीमा",
    sub: "Schengen €30k Mandate · US/Canada · Student · Multi-Trip",
    subHi: "शेंगेन €30k नियम · अमेरिका/कनाडा · छात्र · मल्टी-ट्रिप",
    icon: Plane,
    href: "/tools/recommend?category=travel",
  },
  {
    key: "home",
    label: "Home (Bharat Griha Raksha)",
    labelHi: "होम बीमा (भारत गृह रक्षा)",
    sub: "Owner & Tenant · Mandatory Waiver of Under-Insurance",
    subHi: "मकान मालिक व किरायेदार · अंडर-इंश्योरेंस छूट नियम",
    icon: Home,
    href: "/tools/recommend?category=home",
  },
  {
    key: "jewellery",
    label: "Jewellery & Valuables",
    labelHi: "ज्वेलरी और कीमती सामान",
    sub: "All-Risk Gold & Diamond · Locker vs. Regular Wear",
    subHi: "सोना व हीरा ऑल-रिस्क · लॉकर बनाम नियमित उपयोग",
    icon: Gem,
    href: "/tools/recommend?category=jewellery",
  },
];

const WORKFLOW_TILES = [
  {
    title: "Compare & Buy",
    titleHi: "तुलना करें और चुनें",
    desc: "Enter your real Indian underwriting details and budget range. Compare matching plans transparently with pros, watchouts, and Amount Paid ratios before visiting any insurer checkout.",
    descHi: "अपनी असली ज़रूरतें और बजट भरें। किसी भी कंपनी की वेबसाइट पर जाने से पहले सभी योग्य प्लान के फायदे, कमियाँ और अमाउंट पेमेंट रिकॉर्ड निष्पक्ष रूप से देखें।",
    disclaimer: "Educational comparison from public CIS brochures & IRDAI filings; indicative estimates, not binding quotes.",
    disclaimerHi: "सार्वजनिक CIS ब्रोशर व IRDAI आंकड़ों पर आधारित शैक्षिक तुलना; दिखाए गए प्रीमियम अनुमानित हैं।",
    tag: "COMPARE FIRST · THEN BUY",
    tagHi: "पहले तुलना · फिर चुनाव",
    href: "/tools/recommend?category=health",
    icon: ShieldCheck,
    spanClass: "lg:col-span-2",
  },
  {
    title: "Existing Policy X-Ray",
    titleHi: "मौजूदा पॉलिसी एक्स-रे",
    desc: "Upload any health, motor, office GHI, or LIC PDF—or paste policy wording. Personal IDs are masked inside your browser before scanning for room-rent caps, co-pay traps, and Hold/Port/Exit advice.",
    descHi: "अपनी हेल्थ, मोटर, ऑफ़िस GHI या LIC पॉलिसी PDF अपलोड करें। निजी जानकारी ब्राउज़र में ही छिपती है और रूम-रेंट कैप, को-पे व पोर्टिंग सलाह तुरंत मिलती है।",
    disclaimer: "Informational clause check; always verify final coverage against your signed policy schedule.",
    disclaimerHi: "शैक्षिक शर्त जांच; अंतिम पुष्टि हमेशा अपनी हस्ताक्षरित पॉलिसी कॉपी से करें।",
    tag: "PRIVATE BROWSER SCAN",
    tagHi: "सुरक्षित ब्राउज़र स्कैन",
    href: "/tools/xray",
    icon: FileSearch,
    spanClass: "lg:col-span-2",
  },
  {
    title: "Indian Insurers Track Record",
    titleHi: "भारतीय बीमा कंपनियों का ट्रैक रिकॉर्ड",
    desc: "Check any IRDAI-licensed Indian insurer's real history—Count CSR vs. Amount Paid, Complaints per 10,000 claims, Solvency, and 3-year trends—side by side before trusting their plans.",
    descHi: "किसी भी कंपनी का प्लान चुनने से पहले उसका IRDAI रिकॉर्ड—काउंट बनाम अमाउंट सेटलमेंट, शिकायत दर, सॉल्वेंसी व 3 साल का रुझान—आमने-सामने जांचें।",
    disclaimer: "Compiled from public IRDAI Annual Reports & insurer NL-37 / L-39 public disclosures.",
    disclaimerHi: "सार्वजनिक IRDAI वार्षिक रिपोर्टों व आधिकारिक NL-37 / L-39 आंकड़ों पर आधारित।",
    tag: "IRDAI NL-37 & L-39",
    tagHi: "IRDAI आधिकारिक रिकॉर्ड",
    href: "/tools/insurers",
    icon: Building2,
    spanClass: "lg:col-span-2",
  },
  {
    title: "Public & Govt Schemes",
    titleHi: "केंद्र, राज्य, LIC, डाक व PPP योजनाएँ",
    desc: "Dedicated directory of Central Government schemes (PM-JAY, PMSBY, PMJJBY), State health schemes, LIC public plans, India Post (PLI/RPLI), and Public-Private Partnerships—with honest coverage gaps.",
    descHi: "केंद्र सरकार (आयुष्मान भारत, PMSBY), राज्य सरकार, LIC पब्लिक, भारतीय डाक जीवन बीमा (PLI/RPLI) व PPP योजनाओं की पूरी सूची—सीमाओं और आधिकारिक लिंक के साथ।",
    disclaimer: "Always confirm latest income limits & empaneled hospitals on the linked government portal.",
    disclaimerHi: "नवीनतम पात्रता व अस्पताल सूची के लिए हमेशा आधिकारिक सरकारी पोर्टल जांचें।",
    tag: "CENTRAL · STATE · LIC · POST · PPP",
    tagHi: "केंद्र · राज्य · LIC · डाक · PPP",
    href: "/tools/schemes",
    icon: Landmark,
    spanClass: "lg:col-span-3",
  },
  {
    title: "Court Rulings & Dispute Resolution",
    titleHi: "कोर्ट फैसले व विवाद समाधान",
    desc: "Search landmark Supreme Court, High Court & Consumer Commission rulings, check your claim dispute strength without years in court, draft 3-tier escalation notices, and read IRDAI Market Pulse & Playbooks.",
    descHi: "सुप्रीम कोर्ट व हाई कोर्ट के प्रमुख फैसले खोजें, अपने क्लेम विवाद की मजबूती जांचें, 3-स्तरीय शिकायत नोटिस तैयार करें और IRDAI नियम प्लेबुक पढ़ें।",
    disclaimer: "Consumer legal reference & self-help templates; not formal legal representation.",
    disclaimerHi: "उपभोक्ता कानूनी मार्गदर्शिका; यह औपचारिक वकील की सलाह का विकल्प नहीं है।",
    tag: "RULINGS · ANALYZER · PLAYBOOKS",
    tagHi: "फैसले · विवाद जांच · प्लेबुक",
    href: "/tools/legal",
    icon: Scale,
    spanClass: "lg:col-span-3",
  },
];

// High-Trust Consumer FAQs led by our 0-Spam Calls & Emails Guarantee (Zero Tech Jargon)
const FAQS = [
  {
    q: "How can WhatsInPolicy guarantee 0 telemarketing calls and 0 spam emails—what makes it special?",
    qHi: "WhatsInPolicy 0 स्पैम कॉल और 0 स्पैम ईमेल की गारंटी कैसे देता है—इसमें क्या खास है?",
    a: "Traditional insurance portals and brokers make money by capturing your mobile number behind mandatory OTP walls and selling your lead to call centers for 15%–35% commissions. WhatsInPolicy is built from the ground up so spam is impossible: we never ask for your mobile number, email, or login, our system actively rejects personal contact fields, we accept ₹0 commission from any insurer, personal IDs in your policy PDF are masked locally in your browser, and checkout links open clean official insurer websites without tracking tags.",
    aHi: "अन्य बीमा पोर्टल OTP के ज़रिए आपका फ़ोन नंबर लेकर कॉल-सेंटर को बेचते हैं और 15%–35% कमीशन कमाते हैं। WhatsInPolicy में फ़ोन, ईमेल या लॉगिन कभी माँगा ही नहीं जाता—हम ₹0 कमीशन लेते हैं, आपकी PDF की निजी जानकारी आपके ब्राउज़र में ही छिपा दी जाती है, और आप बिना किसी ट्रैकिंग के सीधे कंपनी की आधिकारिक वेबसाइट पर जाते हैं।",
  },
  {
    q: "How is WhatsInPolicy better and safer than other insurance apps and generic chatbots?",
    qHi: "यह अन्य बीमा ऐप्स और सामान्य चैटबॉट (जैसे ChatGPT) से बेहतर और सुरक्षित क्यों है?",
    a: "Broker apps hide unfavorable policy clauses behind sales pitches, while generic chatbots often guess Indian policy clauses wrongly, miscalculate proportionate room-rent deductions and LIC returns, lack verified insurer Count-vs-Amount settlement records, and require uploading your private unmasked PDF to external servers. WhatsInPolicy pairs exact Indian insurance math, automatic on-device privacy masking, official IRDAI public disclosure data, and verified court rulings—100% free and commission-free.",
    aHi: "ब्रोकर ऐप्स बिक्री के चक्कर में कठिन शर्तें छिपाते हैं, जबकि सामान्य चैटबॉट भारतीय बीमा नियमों का गलत अनुमान लगा सकते हैं और आपकी निजी PDF बाहरी सर्वर पर भेजते हैं। WhatsInPolicy में सटीक भारतीय बीमा गणना, ब्राउज़र में निजी सुरक्षा, आधिकारिक IRDAI रिकॉर्ड और प्रमाणित अदालती फैसले एक साथ मुफ़्त मिलते हैं।",
  },
  {
    q: "Most salaried employees already have employer-provided health insurance—why is this tool still needed?",
    qHi: "अधिकांश कर्मचारियों के पास ऑफ़िस का हेल्थ बीमा होता है—फिर भी इस टूल की ज़रूरत क्यों है?",
    a: "Corporate Group Health Insurance (GHI) ends the day you resign, switch jobs, retire, or face a layoff—often right after a health condition is diagnosed. Many HR policies also include hidden 1% room-rent limits, 20%–30% parental co-pays, or tight disease sub-limits. WhatsInPolicy checks your HR benefit summary, explains your 30–45 day IRDAI migration window, and helps you pair an affordable personal base cover or Super Top-Up safely.",
    aHi: "नौकरी बदलने, रिटायर होने या छंटनी होते ही कॉर्पोरेट बीमा खत्म हो जाता है—अक्सर किसी बीमारी के पता चलने के ठीक बाद। कई HR पॉलिसियों में रूम-रेंट सीमा और माता-पिता पर 20%–30% को-पे छिपा होता है। WhatsInPolicy आपके ऑफ़िस कवर की कमियाँ दिखाकर सही पर्सनल बेस या सुपर टॉप-अप चुनने में मदद करता है।",
  },
  {
    q: "Why should anyone use WhatsInPolicy before buying, renewing, or disputing a policy?",
    qHi: "कोई भी पॉलिसी खरीदने, रिन्यू करने या विवाद से पहले WhatsInPolicy का उपयोग क्यों करे?",
    a: "It puts every check an Indian policyholder needs in one calm, independent place: scan your entire policy wording for hidden clauses, verify an insurer's multi-year claim-settlement and complaint record, check if you are overpaying compared to peer plans, browse Central, State, LIC, India Post & PPP public schemes, and verify Supreme Court and Ombudsman rulings tied to your exact dispute—with zero spam calls.",
    aHi: "यह भारतीय पॉलिसीधारकों के लिए एक ही जगह हर ज़रूरी जांच देता है: अपनी पॉलिसी की छिपी शर्तें स्कैन करें, कंपनी का कई सालों का क्लेम व शिकायत रिकॉर्ड देखें, प्रीमियम की सही तुलना करें, केंद्र/राज्य/LIC/डाक/PPP सरकारी योजनाएँ खोजें और अपने विवाद से जुड़े सुप्रीम कोर्ट फैसले पढ़ें—बिना किसी स्पैम कॉल के।",
  },
  {
    q: "Does my policy PDF stay safe under India's DPDP Act?",
    qHi: "क्या मेरी पॉलिसी PDF भारत के DPDP कानून के तहत सुरक्षित है?",
    a: "Yes. Personal identifiers (Name, Aadhaar, PAN, Mobile, Email, Policy Number, and Vehicle Number) are masked locally inside your browser before anything is processed. You can also turn on '0-Byte Local' mode in the top bar so zero bytes leave your computer, and every Decision PDF or Policy Report PDF is generated directly in your browser.",
    aHi: "हाँ। आपका नाम, आधार, पैन, मोबाइल, ईमेल, पॉलिसी नंबर और वाहन नंबर आपके ब्राउज़र में ही स्वतः छिपा दिए जाते हैं। आप ऊपर दिए '0-बाइट लोकल' मोड को चालू कर सकते हैं जिससे एक भी बाइट आपके डिवाइस से बाहर नहीं जाता।",
  },
  {
    q: "How can I contest a wrongful claim rejection without spending years in civil court?",
    qHi: "बिना सालों कोर्ट के चक्कर लगाए गलत क्लेम रिजेक्शन के खिलाफ न्याय कैसे पाएं?",
    a: "Our Claim Dispute Analyzer checks the proofs you hold, flags any past rejection pattern, matches binding IRDAI circulars (such as the 60-month moratorium, 3-hour cashless discharge rule, and Section 45) plus Supreme Court precedents, and guides you through India's fastest free resolution ladder: Tier 1 Company GRO (14 days) → IRDAI Bima Bharosa (30 days) → Free Binding Insurance Ombudsman up to ₹50 Lakh.",
    aHi: "हमारा क्लेम विवाद विश्लेषक आपके दस्तावेज़ों की जांच कर IRDAI नियमों (60-माह सुरक्षा, 3-घंटे कैशलेस डिस्चार्ज नियम, धारा 45) और सुप्रीम कोर्ट के फैसलों के साथ सबसे तेज़ और मुफ़्त रास्ता (GRO → बीमा भरोसा → ₹50 लाख तक बाध्यकारी बीमा लोकपाल) तैयार करता है।",
  },
];

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function HomePage() {
  const { setSpotlightOpen, triggerInstallPWA, setInfoModal, airGappedMode, theme, lang, t } =
    useAppShell();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [stats, setStats] = useState({
    insurers: BUNDLED_DATA.insurers.length,
    plans: BUNDLED_DATA.plans.length,
    rulings: BUNDLED_DATA.rulings.length,
    schemes: BUNDLED_DATA.govtSchemes.length,
  });

  // Live Community Reviews & Feature Suggestions (Zero Fake/Prefilled Data)
  const [reviews, setReviews] = useState<any[]>([]);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [feedbackTab, setFeedbackTab] = useState<"reviews" | "suggestions">("reviews");
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [showSuggestionForm, setShowSuggestionForm] = useState(false);

  const [revAlias, setRevAlias] = useState("");
  const [revRole, setRevRole] = useState("");
  const [revCategory, setRevCategory] = useState("health");
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState("");
  const [revSubmitting, setRevSubmitting] = useState(false);
  const [revNotice, setRevNotice] = useState("");

  const [sugAlias, setSugAlias] = useState("");
  const [sugType, setSugType] = useState("feature");
  const [sugCategory, setSugCategory] = useState("general");
  const [sugTitle, setSugTitle] = useState("");
  const [sugDesc, setSugDesc] = useState("");
  const [sugSubmitting, setSugSubmitting] = useState(false);
  const [sugNotice, setSugNotice] = useState("");

  useEffect(() => {
    fetchPublicStats(airGappedMode).then(({ data }) => {
      if (data?.verified_catalog_coverage) {
        setStats({
          insurers: Math.max(
            data.verified_catalog_coverage.irdai_insurers_benchmarked,
            BUNDLED_DATA.insurers.length
          ),
          plans: Math.max(
            data.verified_catalog_coverage.public_cis_plans_indexed,
            BUNDLED_DATA.plans.length
          ),
          rulings: Math.max(
            data.verified_catalog_coverage.supreme_court_rulings_indexed,
            BUNDLED_DATA.rulings.length
          ),
          schemes: Math.max(
            (data.verified_catalog_coverage as any).public_govt_schemes_indexed || 0,
            BUNDLED_DATA.govtSchemes.length
          ),
        });
      }
    });
    fetchReviewsAPI(airGappedMode).then(({ data }) => {
      setReviews(data?.reviews || []);
    });
    fetchSuggestionsAPI(airGappedMode).then(({ data }) => {
      setSuggestions(data?.suggestions || []);
    });
  }, [airGappedMode]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (revAlias.trim().length < 2 || revComment.trim().length < 12) {
      setRevNotice(
        lang === "hi"
          ? "कृपया एक छोटा नाम (कम से कम 2 अक्षर) और अनुभव (कम से कम 12 अक्षर) लिखें।"
          : "Please enter a short alias (2+ chars) and review (12+ chars)."
      );
      return;
    }
    setRevSubmitting(true);
    setRevNotice("");
    const { data } = await submitReviewAPI(
      {
        display_alias: revAlias.trim(),
        role_label: revRole.trim() || (lang === "hi" ? "पॉलिसीधारक" : "Policyholder"),
        category: revCategory,
        rating: revRating,
        comment: revComment.trim(),
      },
      airGappedMode
    );
    setReviews((prev) => [data, ...prev]);
    setRevAlias("");
    setRevRole("");
    setRevComment("");
    setRevRating(5);
    setRevSubmitting(false);
    setShowReviewForm(false);
    setRevNotice(
      lang === "hi"
        ? "धन्यवाद! आपका सुरक्षित रिव्यू प्रकाशित हो गया है।"
        : "Thank you! Your review has been published."
    );
  };

  const handleSubmitSuggestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sugAlias.trim().length < 2 || sugTitle.trim().length < 5 || sugDesc.trim().length < 12) {
      setSugNotice(
        lang === "hi"
          ? "कृपया नाम, छोटा शीर्षक (5+ अक्षर) और विवरण (12+ अक्षर) भरें।"
          : "Please fill alias, concise title (5+ chars), and details (12+ chars)."
      );
      return;
    }
    setSugSubmitting(true);
    setSugNotice("");
    const { data } = await submitSuggestionAPI(
      {
        display_alias: sugAlias.trim(),
        suggestion_type: sugType,
        category: sugCategory,
        title: sugTitle.trim(),
        description: sugDesc.trim(),
      },
      airGappedMode
    );
    setSuggestions((prev) => [data, ...prev]);
    setSugAlias("");
    setSugTitle("");
    setSugDesc("");
    setSugSubmitting(false);
    setShowSuggestionForm(false);
    setSugNotice(
      lang === "hi"
        ? "धन्यवाद! आपका सुझाव समुदाय सूची में जुड़ गया है।"
        : "Thank you! Your suggestion has been added to our community list."
    );
  };

  const handleUpvote = async (id: number) => {
    const { data } = await upvoteSuggestionAPI(id, airGappedMode);
    setSuggestions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, upvotes: data?.upvotes ?? s.upvotes + 1 } : s))
    );
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* =====================================================================
          HERO — Dual-Orientation Agumbe Rainforest Dawn (1:1 Mobile & Desktop Parity!)
         ===================================================================== */}
      <section className="relative isolate min-h-[calc(100dvh-4.25rem)] w-full overflow-hidden border-b border-hairline bg-canvas">
        {/* Mobile 9:16 Portrait Agumbe Painting (< sm) + Desktop 16:9 Landscape Agumbe Painting (sm+) */}
        <div className="pointer-events-none absolute inset-0 select-none overflow-hidden" aria-hidden="true">
          <Image
            src="/art/hero-agumbe-mobile.jpg"
            alt="Agumbe evergreen rainforest in Karnataka at sunrise with hornbill, kingfisher, spotted deer, and Malabar giant squirrel"
            fill
            priority
            sizes="100vw"
            className={`object-cover object-center transition-opacity duration-500 sm:hidden ${
              theme === "dark"
                ? "opacity-35 brightness-75 saturate-90"
                : "opacity-100 saturate-[1.08] contrast-[1.02]"
            }`}
          />
          <Image
            src="/art/hero-agumbe.jpg"
            alt="Agumbe evergreen rainforest in Karnataka at early morning sunrise with hornbill, kingfisher, spotted deer, and Malabar giant squirrel"
            fill
            priority
            sizes="100vw"
            className={`hidden object-cover object-[center_64%] transition-opacity duration-500 sm:block ${
              theme === "dark"
                ? "opacity-35 brightness-75 saturate-90"
                : "opacity-100 saturate-[1.08] contrast-[1.02]"
            }`}
          />

          {/* Calibrated Multi-Layer Headline Spotlight & Seamless Bottom Blend (Zero Milky Washout!) */}
          {theme === "dark" ? (
            <div className="absolute inset-0 bg-gradient-to-b from-canvas/75 via-canvas/55 to-canvas" />
          ) : (
            <>
              <div className="absolute inset-0 bg-[#FAF9F6]/[0.10]" />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "radial-gradient(58% 42% at 50% 30%, rgba(250,249,246,0.72) 0%, rgba(250,249,246,0.22) 48%, rgba(250,249,246,0) 74%)",
                }}
              />
              <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-canvas via-canvas/70 to-transparent sm:h-44" />
            </>
          )}
        </div>

        <div className="relative z-10 mx-auto max-w-6xl px-4 pb-12 pt-8 text-center sm:px-6 sm:pb-16 sm:pt-14">
          {/* Sleek Mobile-Safe Security-First Capsule with Blinking Lock */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="inline-flex max-w-full items-center justify-center gap-2 rounded-full border border-sage/35 bg-elevated/95 px-3.5 py-1.5 text-xs font-semibold text-ink shadow-pill backdrop-blur-md sm:gap-2.5 sm:px-5 sm:py-2 sm:text-sm"
          >
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage/15 text-sage sm:h-7 sm:w-7">
              <Lock className="security-lock-blink h-3.5 w-3.5 stroke-[2.3] sm:h-4 sm:w-4" />
            </span>
            <span className="leading-snug">{t.hero.securityCapsule}</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className={`mx-auto mt-5 max-w-3xl font-serif text-[34px] font-medium leading-[1.1] tracking-tight sm:mt-6 sm:text-5xl lg:text-6xl ${
              theme === "dark"
                ? "text-ink"
                : "text-[#1E1D17] drop-shadow-[0_1px_12px_rgba(250,249,246,0.92)]"
            }`}
          >
            {t.hero.headlinePrefix}{" "}
            <em className="italic text-sage">{t.hero.headlineEm}</em>{" "}
            {t.hero.headlineSuffix}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className={`mx-auto mt-4 max-w-xl text-[15px] font-medium leading-relaxed sm:mt-5 sm:text-lg ${
              theme === "dark"
                ? "text-muted"
                : "text-[#2F2D26] drop-shadow-[0_1px_10px_rgba(250,249,246,0.95)]"
            }`}
          >
            {t.hero.subtitle}
          </motion.p>

          {/* Primary Focal CTAs (Clean Stacked on Mobile, Inline Row on Desktop) */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.13, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-6 flex max-w-md flex-col items-stretch justify-center gap-2.5 sm:mt-7 sm:max-w-none sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5"
          >
            <span className="wip-cta-ring justify-center">
              <Link
                href="/tools/recommend?category=health"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-canvas transition hover:opacity-95 sm:w-auto"
              >
                {t.hero.ctaCompare}
                <ArrowRight className="h-4 w-4 text-copper" />
              </Link>
            </span>

            <Link
              href="/tools/xray"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-hairline bg-elevated/95 px-6 py-3 text-sm font-semibold text-ink shadow-specular backdrop-blur-sm transition hover:border-sage/40 hover:text-sage"
            >
              <FileSearch className="h-4 w-4 text-sage" />
              {t.hero.ctaAudit}
            </Link>

            <button
              type="button"
              onClick={() => setSpotlightOpen(true)}
              className="hidden items-center justify-center gap-2 rounded-full border border-hairline bg-elevated/90 px-4 py-3 text-xs font-medium text-muted backdrop-blur-sm transition hover:border-sage/40 hover:text-ink sm:inline-flex"
            >
              <Search className="h-3.5 w-3.5" />
              {t.hero.ctaSearch}
              <kbd className="rounded border border-hairline bg-canvas px-1.5 py-0.5 font-mono text-[10px]">
                Ctrl K
              </kbd>
            </button>
          </motion.div>

          {/* 0 Spam Calls & 0 Spam Emails Explicit Guarantee Banner */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-6 max-w-3xl rounded-2xl border border-sage/30 bg-elevated/92 px-4 py-3 text-left shadow-specular backdrop-blur-md sm:px-5 sm:py-3.5"
          >
            <div className="flex items-start gap-3 sm:items-center sm:gap-3.5">
              <div className="flex shrink-0 items-center gap-1.5 pt-0.5 text-sage sm:gap-2 sm:pt-0">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sage/12 sm:h-9 sm:w-9">
                  <PhoneOff className="h-4 w-4" />
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sage/12 sm:h-9 sm:w-9">
                  <MailX className="h-4 w-4" />
                </span>
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-sage sm:text-sm">{t.hero.spamGuaranteeTitle}</div>
                <p className="mt-0.5 text-xs leading-relaxed text-muted sm:text-[13px]">
                  {t.hero.spamGuaranteeBody}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Open-Ended `+` Verified Coverage Strip */}
          <div className="mx-auto mt-7 grid max-w-4xl grid-cols-2 gap-2.5 sm:mt-9 sm:grid-cols-4 sm:gap-3">
            {[
              {
                label: t.hero.statInsurers,
                val: `${stats.insurers}+ IRDAI`,
              },
              {
                label: t.hero.statPlans,
                val: lang === "hi" ? `${stats.plans}+ प्लान` : `${stats.plans}+ Plans`,
              },
              {
                label: t.hero.statRulings,
                val: lang === "hi" ? `${stats.rulings}+ फैसले` : `${stats.rulings}+ Rulings`,
              },
              {
                label: t.hero.statSchemes,
                val: lang === "hi" ? `${stats.schemes}+ योजनाएँ` : `${stats.schemes}+ Schemes`,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-hairline bg-elevated/92 px-3.5 py-3 text-left shadow-specular backdrop-blur-md sm:px-4 sm:py-3.5"
              >
                <div className="font-mono text-lg font-semibold tabular-nums text-sage sm:text-xl">
                  {item.val}
                </div>
                <div className="mt-0.5 text-[11.5px] leading-snug text-muted sm:text-xs">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          CHOOSE WHERE TO START — 5 Dedicated Truth Tools with Plain Disclaimers
         ===================================================================== */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="editorial-eyebrow">{t.landing.startEyebrow}</span>
            <h2 className="mt-1.5 font-serif text-3xl font-medium text-ink sm:text-4xl">
              {t.landing.startHeading}
            </h2>
          </div>
          <Link
            href="/tools/simulators"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-sage hover:underline"
          >
            <Calculator className="h-4 w-4" />
            {t.landing.simLink}
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
          {WORKFLOW_TILES.map((tile) => {
            const Icon = tile.icon;
            return (
              <Link
                key={tile.title}
                href={tile.href}
                className={`bento-card group flex flex-col justify-between rounded-[20px] p-6 ${tile.spanClass}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-hairline bg-surface text-sage">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="editorial-eyebrow rounded-full border border-hairline bg-surface px-2.5 py-1 text-right">
                      {lang === "hi" ? tile.tagHi : tile.tag}
                    </span>
                  </div>
                  <h3 className="mt-4 font-serif text-2xl font-medium text-ink transition group-hover:text-sage">
                    {lang === "hi" ? tile.titleHi : tile.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {lang === "hi" ? tile.descHi : tile.desc}
                  </p>
                  <p className="mt-3 flex items-start gap-1.5 rounded-xl border border-hairline bg-surface/75 px-3 py-2 text-[11.5px] leading-relaxed text-subtle">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" />
                    <span>{lang === "hi" ? tile.disclaimerHi : tile.disclaimer}</span>
                  </p>
                </div>
                <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-sage">
                  {t.landing.openWorkspace}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>

        {/* Category Directory (Clean — No redundant 10+ Insurers badge) */}
        <div className="mt-10">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="editorial-eyebrow">{t.landing.catEyebrow}</span>
            <span className="font-mono text-xs text-subtle">{t.landing.catSub}</span>
          </div>
          <div className="editorial-feed divide-y divide-hairline">
            {CATEGORIES.map((c) => {
              const Icon = c.icon;
              return (
                <Link
                  key={c.key}
                  href={c.href}
                  className="editorial-row group flex items-center justify-between gap-4 px-5 py-4"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-hairline bg-surface text-sage">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[15.5px] font-medium text-ink transition group-hover:text-sage">
                        {lang === "hi" ? c.labelHi : c.label}
                      </div>
                      <div className="truncate text-xs text-muted">
                        {lang === "hi" ? c.subHi : c.sub}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-subtle transition-transform duration-150 group-hover:translate-x-1 group-hover:text-sage" />
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Live Browser Showcase */}
      <HowItWorksShowcase />

      {/* =====================================================================
          CENTERPIECE FULL-BLEED EDITORIAL ART — Reverse-Engineered 60vh / 460px Framing
         ===================================================================== */}
      <section className="relative isolate flex h-[60vh] min-h-[460px] w-full items-start justify-center overflow-hidden bg-canvas">
        <Image
          src="/art/policy-clarity.jpg"
          alt="Brass magnifying glass clearing fine-print fog over insurance policy folders into clear icons for home, car, shield, travel, and jewellery"
          fill
          loading="lazy"
          sizes="100vw"
          className={`object-cover object-bottom transition-opacity duration-500 sm:object-[50%_58%] ${
            theme === "dark" ? "opacity-45 brightness-90" : "opacity-100"
          }`}
        />

        {/* Seamless Top & Bottom Edge Fades + Upper Sky Halo (Keeps Lower Artwork Unobstructed!) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-36 bg-gradient-to-b from-canvas via-canvas/70 to-transparent sm:h-48"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-24 bg-gradient-to-t from-canvas via-canvas/55 to-transparent sm:h-32"
        />
        {theme === "dark" ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] bg-black/45"
          />
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1]"
            style={{
              background:
                "radial-gradient(54% 42% at 50% 22%, rgba(250,249,246,0.92) 0%, rgba(250,249,246,0.48) 42%, rgba(250,249,246,0) 74%)",
            }}
          />
        )}

        {/* Top-Aligned Editorial Motto & CTA Sitting Cleanly in the Upper Sky */}
        <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center px-6 pt-10 text-center sm:pt-14">
          <span
            className={`inline-block rounded-full border px-3 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] backdrop-blur-sm ${
              theme === "dark"
                ? "border-white/20 bg-black/45 text-white/90"
                : "border-[#26251F]/15 bg-[#FAF9F6]/85 text-[#2F5C42]"
            }`}
          >
            {lang === "hi" ? "हर भारतीय परिवार का निष्पक्ष साथी" : "BUILT FOR EVERY INDIAN FAMILY"}
          </span>
          <h2
            className={`mt-3 font-serif text-[30px] font-medium italic leading-[1.1] tracking-tight sm:text-5xl ${
              theme === "dark"
                ? "text-white drop-shadow-sm"
                : "text-[#1E1D17] drop-shadow-[0_2px_10px_rgba(250,249,246,0.95)]"
            }`}
          >
            {lang === "hi"
              ? "क्लेम के दिन से पहले हर पॉलिसी के भीतर का सच देखें।"
              : "see what's really inside every page—before claim day."}
          </h2>
          <div className="mt-5 flex flex-col items-center gap-2">
            <Link
              href="/tools/recommend?category=health"
              className="inline-flex items-center gap-2 rounded-full bg-[#26251F] px-6 py-3 text-sm font-semibold text-[#FAF9F6] shadow-pill transition hover:scale-[1.01] hover:opacity-95"
            >
              {lang === "hi" ? "निःशुल्क तुलना शुरू करें" : "Compare Plans Free"}
              <ArrowRight className="h-4 w-4 text-[#E3A94F]" />
            </Link>
            <span
              className={`font-mono text-[10.5px] font-medium ${
                theme === "dark" ? "text-white/85" : "text-[#2F5C42]"
              }`}
            >
              {lang === "hi"
                ? "0 फ़ोन नंबर · 0 स्पैम कॉल · 100% मुफ़्त"
                : "0 Phone Numbers · 0 Spam Calls · 100% Free Forever"}
            </span>
          </div>
        </div>
      </section>

      {/* =====================================================================
          COMMUNITY REVIEWS & FEATURE SUGGESTIONS (100% Bilingual, Zero Version Jargon)
         ===================================================================== */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="editorial-eyebrow">{t.landing.reviewsEyebrow}</span>
            <h2 className="mt-1.5 font-serif text-3xl font-medium text-ink sm:text-4xl">
              {t.landing.reviewsHeading}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted">{t.landing.reviewsSub}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setFeedbackTab("reviews");
                setShowReviewForm((v) => !v);
                setShowSuggestionForm(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-canvas transition hover:opacity-90"
            >
              <Star className="h-3.5 w-3.5 text-copper" />
              {t.landing.leaveReview}
            </button>
            <button
              type="button"
              onClick={() => {
                setFeedbackTab("suggestions");
                setShowSuggestionForm((v) => !v);
                setShowReviewForm(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-elevated px-4 py-2.5 text-xs font-semibold text-ink transition hover:border-sage/50 hover:text-sage"
            >
              <MessageSquarePlus className="h-3.5 w-3.5 text-sage" />
              {t.landing.suggestFeature}
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-hairline pb-3">
          <button
            type="button"
            onClick={() => setFeedbackTab("reviews")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              feedbackTab === "reviews"
                ? "bg-ink text-canvas"
                : "text-muted hover:bg-hoverwash hover:text-ink"
            }`}
          >
            {t.landing.reviewsTab} ({reviews.length})
          </button>
          <button
            type="button"
            onClick={() => setFeedbackTab("suggestions")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              feedbackTab === "suggestions"
                ? "bg-ink text-canvas"
                : "text-muted hover:bg-hoverwash hover:text-ink"
            }`}
          >
            {t.landing.suggestionsTab} ({suggestions.length})
          </button>
        </div>

        {revNotice && (
          <div className="mt-4 rounded-2xl border border-sage/30 bg-sage/10 px-4 py-2.5 text-xs font-medium text-sage">
            {revNotice}
          </div>
        )}
        {sugNotice && (
          <div className="mt-4 rounded-2xl border border-sage/30 bg-sage/10 px-4 py-2.5 text-xs font-medium text-sage">
            {sugNotice}
          </div>
        )}

        {showReviewForm && (
          <form
            onSubmit={handleSubmitReview}
            className="bento-card wf-fade mt-5 grid gap-4 rounded-3xl p-6 sm:grid-cols-2"
          >
            <div className="form-field">
              <label className="editorial-eyebrow">
                {lang === "hi" ? "डिस्प्ले नाम (असली नाम ज़रूरी नहीं)" : "Display Alias (No Real Name Needed)"}
              </label>
              <input
                value={revAlias}
                onChange={(e) => setRevAlias(e.target.value)}
                placeholder={lang === "hi" ? "जैसे: BengaluruReader" : "e.g. BengaluruReader"}
                className="field-input"
                required
              />
            </div>
            <div className="form-field">
              <label className="editorial-eyebrow">
                {lang === "hi" ? "शहर / संदर्भ (वैकल्पिक)" : "City / Context (Optional)"}
              </label>
              <input
                value={revRole}
                onChange={(e) => setRevRole(e.target.value)}
                placeholder={
                  lang === "hi"
                    ? "जैसे: माता-पिता की हेल्थ पॉलिसी जांची"
                    : "e.g. Checked Parents' Health Policy"
                }
                className="field-input"
              />
            </div>
            <div className="form-field">
              <label className="editorial-eyebrow">{lang === "hi" ? "श्रेणी" : "Category"}</label>
              <select
                value={revCategory}
                onChange={(e) => setRevCategory(e.target.value)}
                className="field-input"
              >
                <option value="health">{t.nav.catHealth}</option>
                <option value="term_life">{t.nav.catTerm}</option>
                <option value="motor">{t.nav.catMotor}</option>
                <option value="travel">{t.nav.catTravel}</option>
                <option value="home">{t.nav.catHome}</option>
                <option value="jewellery">{t.nav.catJewellery}</option>
                <option value="corporate_ghi">
                  {lang === "hi" ? "कॉर्पोरेट GHI" : "Corporate GHI"}
                </option>
                <option value="general">
                  {lang === "hi" ? "सामान्य अनुभव" : "General Experience"}
                </option>
              </select>
            </div>
            <div className="form-field">
              <label className="editorial-eyebrow">
                {lang === "hi" ? "रेटिंग (1–5)" : "Rating (1–5)"}
              </label>
              <div className="flex h-11 items-center gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    type="button"
                    key={n}
                    onClick={() => setRevRating(n)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                      revRating >= n
                        ? "border-copper bg-copper/15 text-copper"
                        : "border-hairline bg-canvas text-muted"
                    }`}
                  >
                    {n} ★
                  </button>
                ))}
              </div>
            </div>
            <div className="form-field sm:col-span-2">
              <label className="editorial-eyebrow">
                {lang === "hi"
                  ? "आपका ईमानदार अनुभव (निजी जानकारी स्वतः छिप जाती है)"
                  : "Your Honest Review (Personal IDs Masked Automatically)"}
              </label>
              <textarea
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder={
                  lang === "hi"
                    ? "बताएं क्या उपयोगी लगा, कौन सी छिपी शर्त पकड़ी गई, या क्या बेहतर हो सकता है..."
                    : "Share what worked well, what clause trap you caught, or what felt helpful..."
                }
                className="field-input"
                required
              />
            </div>
            <div className="flex items-center justify-end gap-2 sm:col-span-2">
              <button
                type="button"
                onClick={() => setShowReviewForm(false)}
                className="rounded-full border border-hairline px-4 py-2 text-xs text-muted hover:text-ink"
              >
                {lang === "hi" ? "रद्द करें" : "Cancel"}
              </button>
              <button
                type="submit"
                disabled={revSubmitting}
                className="rounded-full bg-ink px-5 py-2 text-xs font-semibold text-canvas"
              >
                {revSubmitting
                  ? lang === "hi"
                    ? "सहेजा जा रहा है..."
                    : "Saving..."
                  : lang === "hi"
                  ? "रिव्यू प्रकाशित करें"
                  : "Publish Review"}
              </button>
            </div>
          </form>
        )}

        {showSuggestionForm && (
          <form
            onSubmit={handleSubmitSuggestion}
            className="bento-card wf-fade mt-5 grid gap-4 rounded-3xl p-6 sm:grid-cols-2"
          >
            <div className="form-field">
              <label className="editorial-eyebrow">
                {lang === "hi" ? "डिस्प्ले नाम" : "Display Alias"}
              </label>
              <input
                value={sugAlias}
                onChange={(e) => setSugAlias(e.target.value)}
                placeholder={lang === "hi" ? "जैसे: ReaderIN" : "e.g. ReaderIN"}
                className="field-input"
                required
              />
            </div>
            <div className="form-field">
              <label className="editorial-eyebrow">{lang === "hi" ? "प्रकार" : "Type"}</label>
              <select
                value={sugType}
                onChange={(e) => setSugType(e.target.value)}
                className="field-input"
              >
                <option value="feature">
                  {lang === "hi" ? "नया फीचर विचार" : "New Feature Idea"}
                </option>
                <option value="new_instrument">
                  {lang === "hi"
                    ? "नया सुरक्षा विकल्प (बॉन्ड / एन्युटी / ग्रुप)"
                    : "New Safety-Haven Plan (Bonds / Annuities / Group)"}
                </option>
                <option value="change_request">
                  {lang === "hi" ? "डिज़ाइन या उपयोगिता सुधार" : "UI / Workflow Improvement"}
                </option>
                <option value="bug_fix">
                  {lang === "hi" ? "त्रुटि या डेटा सुधार" : "Bug / Data Correction"}
                </option>
              </select>
            </div>
            <div className="form-field">
              <label className="editorial-eyebrow">{lang === "hi" ? "क्षेत्र" : "Area"}</label>
              <select
                value={sugCategory}
                onChange={(e) => setSugCategory(e.target.value)}
                className="field-input"
              >
                <option value="general">{lang === "hi" ? "सामान्य" : "General"}</option>
                <option value="bonds_safety_haven">
                  {lang === "hi" ? "बॉन्ड व सुरक्षा योजनाएँ" : "Bonds & Safety-Haven Plans"}
                </option>
                <option value="health">{t.nav.catHealth}</option>
                <option value="term_life">{t.nav.catTerm}</option>
                <option value="motor">{t.nav.catMotor}</option>
                <option value="legal">{t.nav.rulingsDisputes}</option>
              </select>
            </div>
            <div className="form-field">
              <label className="editorial-eyebrow">
                {lang === "hi" ? "संक्षिप्त शीर्षक" : "Short Title"}
              </label>
              <input
                value={sugTitle}
                onChange={(e) => setSugTitle(e.target.value)}
                placeholder={
                  lang === "hi"
                    ? "जैसे: सॉवरेन बॉन्ड और एन्युटी तुलना जोड़ें"
                    : "e.g. Add Sovereign Bond & Annuity comparator"
                }
                className="field-input"
                required
              />
            </div>
            <div className="form-field sm:col-span-2">
              <label className="editorial-eyebrow">{lang === "hi" ? "विवरण" : "Details"}</label>
              <textarea
                rows={3}
                value={sugDesc}
                onChange={(e) => setSugDesc(e.target.value)}
                placeholder={
                  lang === "hi"
                    ? "बताएं आप कौन सी समस्या हल करवाना चाहते हैं या क्या नया फीचर जोड़ना चाहिए..."
                    : "Describe the problem you want solved or the feature you would like added..."
                }
                className="field-input"
                required
              />
            </div>
            <div className="flex items-center justify-end gap-2 sm:col-span-2">
              <button
                type="button"
                onClick={() => setShowSuggestionForm(false)}
                className="rounded-full border border-hairline px-4 py-2 text-xs text-muted hover:text-ink"
              >
                {lang === "hi" ? "रद्द करें" : "Cancel"}
              </button>
              <button
                type="submit"
                disabled={sugSubmitting}
                className="rounded-full bg-ink px-5 py-2 text-xs font-semibold text-canvas"
              >
                {sugSubmitting
                  ? lang === "hi"
                    ? "सहेजा जा रहा है..."
                    : "Saving..."
                  : lang === "hi"
                  ? "सुझाव सबमिट करें"
                  : "Submit Suggestion"}
              </button>
            </div>
          </form>
        )}

        {feedbackTab === "reviews" ? (
          reviews.length === 0 ? (
            <div className="mt-6 rounded-[20px] border border-dashed border-hairline bg-surface/65 px-6 py-10 text-center">
              <Sparkles className="mx-auto h-6 w-6 text-sage" />
              <h3 className="mt-2 font-serif text-xl font-medium text-ink">
                {t.landing.emptyReviewsTitle}
              </h3>
              <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-muted">
                {t.landing.emptyReviewsBody}
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {reviews.map((r) => (
                <div key={r.id} className="bento-card rounded-[20px] p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-copper">
                      {"★".repeat(r.rating)}
                      {"☆".repeat(Math.max(0, 5 - r.rating))}
                    </span>
                    <span className="rounded-full border border-hairline bg-surface px-2 py-0.5 font-mono text-[10px] uppercase text-muted">
                      {r.category}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-ink">&ldquo;{r.comment}&rdquo;</p>
                  <div className="mt-4 border-t border-hairline pt-3">
                    <div className="text-xs font-semibold text-ink">{r.display_alias}</div>
                    <div className="text-[11px] text-muted">{r.role_label}</div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : suggestions.length === 0 ? (
          <div className="mt-6 rounded-[20px] border border-dashed border-hairline bg-surface/65 px-6 py-10 text-center">
            <MessageSquarePlus className="mx-auto h-6 w-6 text-sage" />
            <h3 className="mt-2 font-serif text-xl font-medium text-ink">
              {t.landing.emptySugTitle}
            </h3>
            <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-muted">
              {t.landing.emptySugBody}
            </p>
          </div>
        ) : (
          <div className="editorial-feed mt-6 divide-y divide-hairline">
            {suggestions.map((s) => (
              <div
                key={s.id}
                className="editorial-row flex flex-wrap items-center justify-between gap-4 px-5 py-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-ink">{s.title}</span>
                    <span className="rounded-full border border-hairline bg-surface px-2 py-0.5 font-mono text-[10px] uppercase text-muted">
                      {s.suggestion_type.replace("_", " ")}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{s.description}</p>
                  <div className="mt-1.5 font-mono text-[11px] text-subtle">
                    {lang === "hi" ? "सुझावकर्ता:" : "Submitted by"} {s.display_alias} · {s.category}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleUpvote(s.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-3 py-1.5 font-mono text-xs font-semibold text-sage transition hover:border-sage"
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  {s.upvotes}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* =====================================================================
          HIGH-TRUST FAQS + FREE BANNER
         ===================================================================== */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <span className="editorial-eyebrow">{t.landing.faqEyebrow}</span>
            <h2 className="mt-2 font-serif text-3xl font-medium text-ink sm:text-4xl">
              {t.landing.faqHeading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">{t.landing.faqSub}</p>
          </div>
          <div className="editorial-feed divide-y divide-hairline lg:col-span-8">
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={item.q} className="editorial-row">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span
                      className={`text-[15px] font-semibold transition ${
                        open ? "text-sage" : "text-ink"
                      }`}
                    >
                      {lang === "hi" ? item.qHi : item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-muted transition-transform duration-150 ${
                        open ? "rotate-180 text-sage" : ""
                      }`}
                    />
                  </button>
                  {open && (
                    <div className="px-5 pb-5 text-sm leading-relaxed text-muted">
                      {lang === "hi" ? item.aHi : item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Unified Independent Sponsor Slot + Free-Forever Editorial Banner */}
        <div className="bento-card mt-10 rounded-[24px] border border-dashed border-hairline bg-surface/95 p-5 sm:p-7">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sage/30 bg-sage/10 px-3 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-sage">
                <Megaphone className="h-3 w-3 shrink-0" />
                <span>
                  {lang === "hi"
                    ? "स्वतंत्र स्पॉन्सर स्लॉट · 0 बीमा विज्ञापन"
                    : "Independent Sponsor Slot · Zero Insurer Ads"}
                </span>
              </span>
              <h3 className="mt-2.5 font-serif text-2xl font-medium text-ink">
                {t.landing.freeTitle}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                {lang === "hi"
                  ? "WhatsInPolicy किसी भी बीमा कंपनी या ब्रोकर से ₹0 कमीशन लेता है। इसे हर भारतीय परिवार के लिए मुफ़्त रखने हेतु आप ऐप इंस्टॉल कर सकते हैं, स्वैच्छिक सहयोग कर सकते हैं, या नैतिक गैर-बीमा ब्रांड के रूप में यह स्टेटिक ज़ीरो-ट्रैकिंग स्लॉट बुक कर सकते हैं।"
                  : "WhatsInPolicy takes ₹0 from insurance companies or brokers. Help keep every tool free for Indian families—install it as an app, support us directly, or reserve this static, zero-tracking placement for an ethical non-insurance brand."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 lg:shrink-0">
              <button
                type="button"
                onClick={triggerInstallPWA}
                className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-elevated px-4 py-2.5 text-xs font-semibold text-ink transition hover:border-sage/50"
              >
                <Download className="h-3.5 w-3.5 text-sage" /> {t.nav.installApp}
              </button>
              <a
                href={SPONSOR_REDIRECT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-elevated px-4 py-2.5 text-xs font-semibold text-ink transition hover:border-sage/50"
              >
                <Megaphone className="h-3.5 w-3.5 text-sage" />
                {lang === "hi" ? "स्पॉन्सर स्लॉट ↗" : "Book Sponsor Slot ↗"}
              </a>
              <a
                href={DONATE_REDIRECT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-canvas transition hover:opacity-90"
              >
                <HeartHandshake className="h-3.5 w-3.5 text-copper" />
                {lang === "hi" ? "डोनेट · मुफ़्त रखें ↗" : "Donate · Keep Free ↗"}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          EDITORIAL FOOTER — Strikethrough Manifesto + 4-Col (2x2 Mobile) Grid
         ===================================================================== */}
      <footer className="paper-grain border-t border-hairline bg-surface/85 pb-8 pt-12 sm:pt-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          {/* Top Signature Strikethrough Manifesto ("Claim insurance protected. / stressed") */}
          <div className="mb-10 flex flex-col justify-between gap-6 border-b border-hairline pb-10 sm:flex-row sm:items-end">
            <div className="flex flex-wrap items-start gap-x-3 font-serif text-3xl font-medium tracking-tight text-ink sm:text-5xl">
              <span>{lang === "hi" ? "बीमा चुनें" : "Claim insurance"}</span>
              <span className="inline-flex flex-col leading-[1.05]">
                <span className="italic text-sage">
                  {lang === "hi" ? "भरोसे से।" : "protected."}
                </span>
                <span className="text-2xl text-subtle/60 line-through decoration-verdict-red/50 decoration-2 sm:text-4xl">
                  {lang === "hi" ? "उलझन में" : "stressed"}
                </span>
              </span>
            </div>

            <div className="max-w-xs text-xs leading-relaxed text-muted">
              {t.landing.footerAboutBody}
            </div>
          </div>

          {/* 4 Balanced Link Columns — Clean 2x2 Grid on Mobile, 4 Columns on Desktop */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 pb-10 sm:grid-cols-4">
            <div className="space-y-2.5 text-sm">
              <div className="editorial-eyebrow mb-2 text-ink">
                {lang === "hi" ? "मुख्य उपकरण" : "Products"}
              </div>
              <div>
                <Link href="/tools/recommend?category=health" className="text-muted transition hover:text-sage">
                  {t.nav.compareBuy}
                </Link>
              </div>
              <div>
                <Link href="/tools/xray" className="text-muted transition hover:text-sage">
                  {t.nav.policyXray}
                </Link>
              </div>
              <div>
                <Link href="/tools/simulators" className="text-muted transition hover:text-sage">
                  {t.nav.simulators}
                </Link>
              </div>
              <div>
                <Link href="/tools/insurers" className="text-muted transition hover:text-sage">
                  {t.nav.insurers}
                </Link>
              </div>
              <div>
                <Link href="/tools/schemes" className="text-muted transition hover:text-sage">
                  {t.nav.publicSchemes}
                </Link>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="editorial-eyebrow mb-2 text-ink">
                {lang === "hi" ? "उपभोक्ता गाइड" : "Guides"}
              </div>
              <div>
                <Link href="/tools/simulators" className="text-muted transition hover:text-sage">
                  {lang === "hi" ? "रूम-रेंट कटौती गाइड" : "Room-Rent Deduction Guide"}
                </Link>
              </div>
              <div>
                <Link href="/tools/recommend?category=motor" className="text-muted transition hover:text-sage">
                  {lang === "hi" ? "मोटर NCB व फ्लड गाइड" : "Motor NCB & Flood Guide"}
                </Link>
              </div>
              <div>
                <Link href="/tools/recommend?category=health" className="text-muted transition hover:text-sage">
                  {lang === "hi" ? "वरिष्ठ माता-पिता बीमा गाइड" : "Parents & Seniors Health"}
                </Link>
              </div>
              <div>
                <Link href="/tools/legal" className="text-muted transition hover:text-sage">
                  {lang === "hi" ? "IRDAI पोर्टेबिलिटी प्लेबुक" : "IRDAI Portability Playbook"}
                </Link>
              </div>
              <div>
                <Link href="/tools/legal" className="text-muted transition hover:text-sage">
                  {lang === "hi" ? "बीमा लोकपाल 3-चरणीय गाइड" : "Ombudsman 3-Tier Guide"}
                </Link>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="editorial-eyebrow mb-2 text-ink">
                {lang === "hi" ? "पारदर्शिता" : "Transparency"}
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => setInfoModal("install")}
                  className="text-left text-muted transition hover:text-sage"
                >
                  {t.nav.installApp}
                </button>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => setInfoModal("sponsor")}
                  className="text-left text-muted transition hover:text-sage"
                >
                  {t.nav.sponsorSlot}
                </button>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => setInfoModal("donate")}
                  className="text-left text-muted transition hover:text-sage"
                >
                  {t.nav.donateFree}
                </button>
              </div>
              <div>
                <Link href="/tools/insurers" className="text-muted transition hover:text-sage">
                  {lang === "hi" ? "IRDAI NL-37 व L-39 डेटा" : "IRDAI NL-37 & L-39 Data"}
                </Link>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="editorial-eyebrow mb-2 text-ink">
                {lang === "hi" ? "संपर्क व समुदाय" : "Connect"}
              </div>
              <div>
                <a
                  href="https://github.com/SRUJANKUMAR-510/whatsinpolicy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted transition hover:text-sage"
                >
                  GitHub Open Source ↗
                </a>
              </div>
              <div>
                <a
                  href={SPONSOR_REDIRECT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted transition hover:text-sage"
                >
                  {lang === "hi" ? "स्पॉन्सर पूछताछ ↗" : "Sponsor Inquiry ↗"}
                </a>
              </div>
              <div>
                <a
                  href={DONATE_REDIRECT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted transition hover:text-sage"
                >
                  {lang === "hi" ? "समुदाय सहयोग ↗" : "GitHub Sponsors ↗"}
                </a>
              </div>
              <div>
                <a
                  href="https://github.com/SRUJANKUMAR-510/whatsinpolicy/issues/new"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted transition hover:text-sage"
                >
                  {lang === "hi" ? "सुझाव / बग रिपोर्ट ↗" : "Report an Issue ↗"}
                </a>
              </div>
            </div>
          </div>

          <div className="select-none overflow-hidden border-t border-hairline pt-6 text-center">
            <div className="font-serif text-4xl font-medium tracking-tight text-ink/15 sm:text-7xl md:text-8xl">
              WhatsInPolicy
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-subtle">
              <span>{lang === "hi" ? "कोई लॉगिन नहीं" : "No Login"}</span>
              <span>{lang === "hi" ? "0 कुकीज़" : "0 Cookies"}</span>
              <span>{lang === "hi" ? "कोई फ़ोन नंबर नहीं" : "No Phone Number"}</span>
              <span>{lang === "hi" ? "0 स्पैम कॉल" : "0 Spam Calls"}</span>
              <span>{lang === "hi" ? "0% कमीशन" : "0% Commission"}</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
