import React, { useState } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  Heart,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
} from "lucide-react";
import { CONTACT_EMAIL, copyTextToClipboard } from "../lib/share";

type PolicyLang = "pao" | "my" | "en";

interface PolicySectionBlock {
  icon: "story" | "collect" | "inputs" | "security" | "delete";
  title: string;
  body: string[];
}

interface PolicyContent {
  label: string;
  nativeLabel: string;
  scriptClass: string;
  pageTitle: string;
  subtitle: string;
  updatedLabel: string;
  badgeText: string;
  heroTitle: string;
  heroQuote: string;
  heroAuthor: string;
  sections: PolicySectionBlock[];
  contactTitle: string;
  contactDesc: string;
  copyLabel: string;
  copiedLabel: string;
  emailButtonLabel: string;
}

const POLICY_CONTENT: Record<PolicyLang, PolicyContent> = {
  pao: {
    label: "Pa'O",
    nativeLabel: "ပအိုဝ်ႏ",
    scriptClass: "script-pao",
    pageTitle: "ကိုယ်ႏရေꩻမူဝါဒ & ၁၃ နေင်ႏခရီꩻ",
    subtitle: "Privacy Policy & Developer Story",
    updatedLabel: "အပ်ဒိတ်နီꩻ: ၂၀၂၆ ဒီဇင်ဘာ",
    badgeText: "၁၃ နေင်ႏကျိုꩻစာꩻမုꩻ",
    heroTitle: "၁၃ နေင်ႏလွုမ်းလွုမ်း ကျိုꩻစာꩻလွဉ်ခရာႏ",
    heroQuote:
      "ကားကအဝ်ႏ မင်္ဂလာႏဒျာႏဩ။ ခွေသွဉ်း (ခွန်းအေးထွန်း) ယို ၁၃ နေင်ႏလွုမ်းလွုမ်း သꩻဓာတ်ခွေါင်ခွေါင် ကျိုꩻစာꩻထွင်ႏလွဉ် အက်ပ်ယိုတဗာႏနဝ်ꩻ လိုꩻမျိုꩻဘာႏသာႏတဗွိုန်တဝ်းလဲ့ တဖြာꩻတွမ်ႏတဖြာꩻ ဒေါ့ꩻရီသေနာႏဝင်ꩻယိုꩻယိုꩻ၊ ကတွိုႏလွဉ်စဒါႏ ထုဲင်ႏသားတွမ်ႏ ပအိုဝ်ႏ၊ မြန်မာ၊ ဖြဝ်ꩻ၊ လာအို၊ စောက်ꩻ၊ မဲင်ꩻ ခမ်းသားဖုံႏ အသုံꩻအဝ်ႏအီတာႏ ရေႏရွယ်ႏမာꩻဖေႏဒျာႏဩ။",
    heroAuthor: "— ခွန်းအေးထွန်း (HtunOfficial9)",
    sections: [
      {
        icon: "collect",
        title: "၁။ စုဆောင်းထားဒါႏ အချက်အလက်ဖုံႏ",
        body: [
          "Google အကောင့်တွမ်ႏ Login နွို့ခါ နာꩻအီးမေးလ် (Email)၊ အမဉ်ꩻ (Display Name) တွမ်ႏ ပရိုဖိုင်ပုံႏဖုံႏယို အကောင့်သေနာႏအီတာႏတွမ်ႏ ဒေတာသိမ်းဆည်းအီတာႏလွုမ်ꩻ သုံꩻဒျာႏဩ။",
          "နာꩻကဘာႏသာႏပြန်ႏထွူဒါႏ မှတ်တမ်းဖုံႏယို နာꩻဖုန်းကို (Local Storage) တွမ်ႏ နာꩻအကောင့် Cloud (Firebase Firestore) ကို အဝ်ႏသိမ်းဆည်းဖေႏဒျာႏဩ။",
        ],
      },
      {
        icon: "inputs",
        title: "၂။ လိတ်၊ ပုံႏ တွမ်ႏ ငဝ်းဖုံႏ သုံꩻပုံႏ",
        body: [
          "နာꩻကတဲမ်းသော့ꩻဒါႏ လိတ်၊ ကတွဲႏဒါႏ ဓာတ်ပုံႏ/ကင်မရာ တွမ်ႏ ကဒေါ့ꩻသော့ꩻဒါႏ ငဝ်းဖုံႏယို ဘာႏသာႏပြန်ႏအဖြေႏထန်ႏအီတာႏတွမ်ႏ အငဝ်းဖတ်ပျꩻအီတာႏလွုမ်ꩻ သုံꩻဒျာႏဩ။",
          "နာꩻကိုယ်ႏရေꩻအချက်အလက်ဖုံႏယို အခြာလိုꩻထျꩻ သꩻစာတဝ်း၊ လွဉ်းလွဉ်းလဲင်ꩻလဲင်ꩻ ပေးတဝ်းဒျာႏဩ။",
        ],
      },
      {
        icon: "security",
        title: "၃။ လုံခြုံရေꩻတွမ်ႏ ဝန်ဆောင်မုꩻဖုံႏ",
        body: [
          "အက်ပ်ယိုသုံꩻဒျာႏ Firebase Authentication တွမ်ႏ Cloud Firestore နဝ်ꩻမꩻ အကောင့်ဒေတာဖုံႏယို Security Rules တွမ်ႏ အဝ်ႏကာႏကွယ်ႏခါꩻဒျာႏဩ။",
          "Admin အသုံꩻပြုသူစာရင်း panel နဝ်ꩻ အတည်ပြုထားဒါႏ ပိုင်ရှင်အကောင့် (htunofficial9@gmail.com) တဗာႏလွုမ်ꩻ ထွားလꩻဒျာႏဩ။ မိုဘိုင်းလ်အက်ပ်ကို အောက်ကကြော်ငြာ (Banner Ad) ဖျက်ထွူဒျာႏတဲင် ဘာႏသာႏပြန်ႏခါ ရွေးချယ်ကြည့်ရှုလꩻဒါႏ Rewarded ဗီဒီယိုကြော်ငြာ (Google AdMob) လွုမ်ꩻ အဝ်ႏပါဒျာႏဩ။",
        ],
      },
      {
        icon: "delete",
        title: "၄။ ဒေတာဖျက်ပိုင်ခွင့် တွမ်ႏ ထိန်းချုပ်မုꩻ",
        body: [
          "နာꩻဘာႏသာႏပြန်ႏမှတ်တမ်းဖုံႏယို အက်ပ်ကို အချိန်မရွေး ဖျက်လꩻဒျာႏ၊ အကောင့်ကိုလဲ့ Sign Out ထန်ႏလꩻဒျာႏဩ။",
          "နာꩻအကောင့်ဒေတာဖုံႏယို အပြီးအပိုင် ဖျက်လိုႏလဲ့ အောက်က Email ထျꩻ ဆက်သွယ်လွဉ်လꩻဒျာႏဩ။",
        ],
      },
    ],
    contactTitle: "ဆက်သွယ်ရန်",
    contactDesc:
      "ကိုယ်ႏရေꩻမူဝါဒ (Privacy Policy) မွေးတဝ်းလဲ့ ဒေတာဖျက်လိုႏခရာႏ အဝ်ႏလဲ့ ဆက်သွယ်လွဉ်လꩻဒျာႏဩ။",
    copyLabel: "Copy Email",
    copiedLabel: "Copied",
    emailButtonLabel: "Email ပသာမည်",
  },
  my: {
    label: "Myanmar",
    nativeLabel: "မြန်မာ",
    scriptClass: "script-burmese",
    pageTitle: "ကိုယ်ရေးအချက်အလက် မူဝါဒနှင့် ၁၃ နှစ်တာ ခရီး",
    subtitle: "Privacy Policy & Developer Story",
    updatedLabel: "နောက်ဆုံးအပ်ဒိတ်: ဒီဇင်ဘာ ၂၀၂၆",
    badgeText: "၁၃ နှစ်တာ ကြိုးစားမှု",
    heroTitle: "၁၃ နှစ်လုံးလုံး ကြိုးစားလာခဲ့ရတဲ့ အကြောင်းရင်း",
    heroQuote:
      "အားလုံးပဲ မင်္ဂလာပါဗျာ။ ကျွန်တော် (ခွန်းအေးထွန်း) ဟာ ၁၃ နှစ်လုံးလုံး စိတ်ဓာတ်ခိုင်ခိုင်မာမာနဲ့ ကြိုးစားတည်ဆောက်လာခဲ့တဲ့ ရည်ရွယ်ချက်ကတော့ လူမျိုးဘာသာ မတူညီကြပေမယ့် အချင်းချင်း နားလည်ဆက်သွယ်နိုင်ဖို့၊ အထူးသဖြင့် ထိုင်းနိုင်ငံကို ရောက်ရှိလာကြတဲ့ ပအိုဝ်း၊ မြန်မာ၊ ရှမ်း၊ လာအို၊ ကရင်နဲ့ မွန် ညီအစ်ကိုမောင်နှမတွေ အခက်အခဲမရှိ လွယ်ကူစွာ အသုံးပြုနိုင်ဖို့ပဲ ဖြစ်ပါတယ်။",
    heroAuthor: "— ခွန်းအေးထွန်း (HtunOfficial9)",
    sections: [
      {
        icon: "collect",
        title: "၁။ စုဆောင်းသော အချက်အလက်များ",
        body: [
          "Google အကောင့်ဖြင့် Login ဝင်ရောက်သည့်အခါ သင့် Email လိပ်စာ၊ အမည် (Display Name) နှင့် ပရိုဖိုင်ဓာတ်ပုံတို့ကို အကောင့်အတည်ပြုရန်နှင့် ဒေတာစင့်ခ်လုပ်ရန်အတွက်သာ အသုံးပြုပါသည်။",
          "သင့်ဘာသာပြန်မှတ်တမ်းများကို မြန်ဆန်စွာ ပြန်ကြည့်နိုင်ရန် စက်ထဲတွင် (Local Storage) နှင့် သင့် Cloud အကောင့် (Firebase Firestore) တွင် သိမ်းဆည်းပေးထားပါသည်။",
        ],
      },
      {
        icon: "inputs",
        title: "၂။ စာသား၊ ဓာတ်ပုံနှင့် အသံ အချက်အလက်များ",
        body: [
          "သင်ထည့်သွင်းသော စာသား၊ ရိုက်ကူး/တင်ပြသော ဓာတ်ပုံနှင့် အသံဖမ်းယူမှုများကို ဘာသာပြန်ရလဒ် ထုတ်ပေးရန်နှင့် အသံထွက်ဖတ်ပြရန်အတွက်သာ လုံခြုံစွာ အသုံးပြုပါသည်။",
          "အသုံးပြုသူများ၏ ကိုယ်ရေးအချက်အလက်များကို ပြင်ပသို့ ရောင်းချခြင်း သို့မဟုတ် အလွဲသုံးစားပြုလုပ်ခြင်း လုံးဝမရှိပါ။",
        ],
      },
      {
        icon: "security",
        title: "၃။ လုံခြုံရေးနှင့် ပြင်ပဝန်ဆောင်မှုများ",
        body: [
          "ဒေတာလုံခြုံရေးအတွက် Firebase Authentication နှင့် Cloud Firestore Security Rules များကို အသုံးပြု၍ ကာကွယ်ထားပါသည်။",
          "Admin အသုံးပြုသူနှင့် ဒေတာ panel ကို Google ဖြင့် အတည်ပြုထားသော ပိုင်ရှင်အကောင့် (htunofficial9@gmail.com) တစ်ခုတည်းသာ ဝင်ရောက်ကြည့်ရှုနိုင်ပါသည်။ အောက်ခြေ Banner ကြော်ငြာများကို ဖြုတ်ထားပြီး ဘာသာပြန်ဖွင့်ချိန်တွင် ရွေးချယ်ကြည့်ရှုနိုင်သော Rewarded ကြော်ငြာ (Google AdMob) စနစ်ကိုသာ အသုံးပြုနိုင်ပါသည်။",
        ],
      },
      {
        icon: "delete",
        title: "၄။ ဒေတာ ထိန်းချုပ်ခွင့်နှင့် ဖျက်ပိုင်ခွင့်",
        body: [
          "သင့်ဘာသာပြန်မှတ်တမ်းများကို အက်ပ်အတွင်းမှ အချိန်မရွေး ဖျက်သိမ်းနိုင်သလို အကောင့်မှလည်း Sign Out ပြုလုပ်နိုင်ပါသည်။",
          "သင့်အကောင့်နှင့် သက်ဆိုင်သော ဒေတာများကို အပြီးအပိုင် ဖျက်သိမ်းလိုပါက အောက်ပါ Email သို့ ဆက်သွယ်တောင်းဆိုနိုင်ပါသည်။",
        ],
      },
    ],
    contactTitle: "ဆက်သွယ်ရန်",
    contactDesc:
      "ကိုယ်ရေးအချက်အလက် မူဝါဒ သို့မဟုတ် ဒေတာဖျက်သိမ်းရန် အကြောင်းအရာများအတွက် ဆက်သွယ်နိုင်ပါသည်။",
    copyLabel: "Email ကူးယူမည်",
    copiedLabel: "ကူးယူပြီး",
    emailButtonLabel: "Email ပို့မည်",
  },
  en: {
    label: "English",
    nativeLabel: "English",
    scriptClass: "",
    pageTitle: "Privacy Policy & 13-Year Journey",
    subtitle: "Data Protection & Developer Mission",
    updatedLabel: "Last updated: December 2026",
    badgeText: "13 Years of Dedication",
    heroTitle: "Why I Worked for 13 Years to Build This",
    heroQuote:
      "Hello everyone! I am HtunOfficial9 (Khun Aye Htun). Over the past 13 years, I have dedicated myself to building free, practical tools so people from different languages and backgrounds can understand one another effortlessly — especially helping Pa'O, Myanmar, Shan, Lao, Karen, and Mon communities living and working in Thailand and beyond.",
    heroAuthor: "— Khun Aye Htun (HtunOfficial9)",
    sections: [
      {
        icon: "collect",
        title: "1. Information We Collect",
        body: [
          "When you sign in with Google, we receive your email address, display name, and profile photo solely to identify your account and sync your preferences and history.",
          "Your translation history is saved locally on your device for fast access and synchronized to your account in Cloud Firestore when signed in.",
        ],
      },
      {
        icon: "inputs",
        title: "2. Translation Inputs (Text, Image & Voice)",
        body: [
          "Text you type, images you capture or upload, and voice recordings you submit are processed solely to return translations and optional audio pronunciation.",
          "We do not sell, rent, or trade your personal information with third parties.",
        ],
      },
      {
        icon: "security",
        title: "3. Security & Third-Party Services",
        body: [
          "Account authentication and cloud storage are protected by Firebase Authentication and Cloud Firestore Security Rules.",
          "Access to the Admin user and data dashboard is strictly restricted to the verified owner account (htunofficial9@gmail.com). Bottom banner ads have been removed; on mobile builds, optional rewarded video ads (Google AdMob) may be used to unlock translations.",
        ],
      },
      {
        icon: "delete",
        title: "4. Your Data Control & Deletion",
        body: [
          "You can delete your translation history directly inside the app and sign out of your account at any time.",
          "To request permanent deletion of your account profile and stored records, please contact us using the email address below.",
        ],
      },
    ],
    contactTitle: "Contact Us",
    contactDesc:
      "If you have any questions about this Privacy Policy or want to request data deletion, please reach out anytime.",
    copyLabel: "Copy Email",
    copiedLabel: "Copied",
    emailButtonLabel: "Send Email",
  },
};

function renderSectionIcon(icon: PolicySectionBlock["icon"]) {
  switch (icon) {
    case "story":
      return <Heart className="w-4 h-4 text-rose-500" />;
    case "collect":
      return <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    case "inputs":
      return <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />;
    case "security":
      return <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    case "delete":
      return <Trash2 className="w-4 h-4 text-slate-600 dark:text-slate-300" />;
  }
}

interface PrivacyPolicySectionProps {
  onBack: () => void;
}

export const PrivacyPolicySection: React.FC<PrivacyPolicySectionProps> = ({
  onBack,
}) => {
  const [lang, setLang] = useState<PolicyLang>("my");
  const [emailCopied, setEmailCopied] = useState(false);

  const content = POLICY_CONTENT[lang];

  const handleCopyEmail = async () => {
    const ok = await copyTextToClipboard(CONTACT_EMAIL);
    if (ok) {
      setEmailCopied(true);
      window.setTimeout(() => setEmailCopied(false), 1800);
    }
  };

  return (
    <section id="privacy-policy" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:border-emerald-500/60 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
          Privacy Policy
        </h2>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/70 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3
                className={`text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug ${content.scriptClass}`}
              >
                {content.pageTitle}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {content.subtitle} · {content.updatedLabel}
              </p>
            </div>
          </div>
        </div>

        {/* Language Switcher: Pa'O / Myanmar / English */}
        <div
          className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80"
          role="tablist"
          aria-label="Privacy policy language"
        >
          {(["pao", "my", "en"] as const).map((code) => {
            const active = lang === code;
            const info = POLICY_CONTENT[code];
            return (
              <button
                key={code}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setLang(code)}
                className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-bold transition-all ${info.scriptClass} ${
                  active
                    ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/25"
                    : "text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700"
                }`}
              >
                {info.nativeLabel}
              </button>
            );
          })}
        </div>

        {/* 13-Year Developer Journey Highlight */}
        <div className="rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50/70 to-white dark:from-emerald-950/50 dark:via-teal-950/30 dark:to-slate-900 border border-emerald-200/80 dark:border-emerald-800/70 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500/20" />
              <span className={content.scriptClass}>{content.badgeText}</span>
            </span>
          </div>
          <h4
            className={`text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug ${content.scriptClass}`}
          >
            {content.heroTitle}
          </h4>
          <p
            className={`text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed break-words ${content.scriptClass}`}
          >
            {content.heroQuote}
          </p>
          <p
            className={`text-xs font-semibold text-emerald-700 dark:text-emerald-400 pt-1 ${content.scriptClass}`}
          >
            {content.heroAuthor}
          </p>
        </div>

        {/* Policy Sections */}
        <div className="space-y-2.5">
          {content.sections.map((section) => (
            <div
              key={section.title}
              className="rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/60 p-3.5 space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shrink-0">
                  {renderSectionIcon(section.icon)}
                </div>
                <h4
                  className={`text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug ${content.scriptClass}`}
                >
                  {section.title}
                </h4>
              </div>
              <div className="space-y-1.5 pl-8">
                {section.body.map((paragraph, idx) => (
                  <p
                    key={idx}
                    className={`text-xs text-slate-600 dark:text-slate-300 leading-relaxed break-words ${content.scriptClass}`}
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Contact Card */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          <div className="space-y-0.5">
            <h4
              className={`text-xs font-bold text-slate-900 dark:text-white ${content.scriptClass}`}
            >
              {content.contactTitle}
            </h4>
            <p
              className={`text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed ${content.scriptClass}`}
            >
              {content.contactDesc}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Thai-PaO Translator Privacy Policy")}`}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-sm shadow-emerald-600/20"
            >
              <Mail className="w-3.5 h-3.5" />
              <span className={content.scriptClass}>
                {content.emailButtonLabel}
              </span>
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              {emailCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {content.copiedLabel}
                  </span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{content.copyLabel}</span>
                </>
              )}
            </button>
          </div>
          <p className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
            {CONTACT_EMAIL}
          </p>
        </div>
      </div>
    </section>
  );
};
