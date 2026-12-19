import React, { useState } from "react";
import {
  ArrowLeft,
  Baby,
  Camera,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Heart,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
} from "lucide-react";
import {
  APP_PUBLIC_URL,
  CONTACT_EMAIL,
  CONTACT_FACEBOOK_URL,
  PRIVACY_POLICY_DOCS_URL,
  copyTextToClipboard,
} from "../lib/share";

type PolicyLang = "pao" | "my" | "en";

interface PolicySectionBlock {
  icon:
    | "story"
    | "collect"
    | "permissions"
    | "inputs"
    | "security"
    | "delete"
    | "children"
    | "changes";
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
  appIdentityLabel: string;
  badgeText: string;
  heroTitle: string;
  heroQuote: string;
  heroAuthor: string;
  sections: PolicySectionBlock[];
  thirdPartyTitle: string;
  contactTitle: string;
  contactDesc: string;
  copyLabel: string;
  copiedLabel: string;
  emailButtonLabel: string;
  facebookButtonLabel: string;
  copyFacebookLabel: string;
  docsTitle: string;
  docsDesc: string;
  openDocsLabel: string;
  copyDocsLabel: string;
}

const THIRD_PARTY_LINKS = [
  {
    name: "Google Privacy Policy",
    url: "https://policies.google.com/privacy",
  },
  {
    name: "Firebase Privacy & Security",
    url: "https://firebase.google.com/support/privacy",
  },
  {
    name: "Google AdMob",
    url: "https://support.google.com/admob/answer/6128543",
  },
];

const POLICY_CONTENT: Record<PolicyLang, PolicyContent> = {
  pao: {
    label: "Pa'O",
    nativeLabel: "ပအိုဝ်ႏ",
    scriptClass: "script-pao",
    pageTitle: "ကိုယ်ႏရေꩻမူဝါဒ & ၁၃ နေင်ႏခရီꩻ",
    subtitle: "Privacy Policy & Developer Story",
    updatedLabel: "အပ်ဒိတ်နီꩻ: ဒီဇင်ဘာ ၂၀၂၆",
    appIdentityLabel: "Thai-PaO Translator (com.pao.thaipao.translator) · HtunOfficial9",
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
        icon: "permissions",
        title: "၂။ ဖုန်းခွင့်ပြုချက်ဖုံႏ (App Permissions)",
        body: [
          "အင်တာနက် (INTERNET): ဘာႏသာႏပြန်ႏအီတာႏ၊ Cloud ချိတ်ဆက်သိမ်းအီတာႏ တွမ်ႏ အက်ပ်လုပ်ဆောင်မုꩻဖုံႏအတွက်။",
          "ကင်မရာ (CAMERA): လိတ်ပါဒါႏ ဓာတ်ပုံႏဖုံႏ တွဲႏပီး ဘာႏသာႏပြန်ႏအီတာႏ (နာꩻကနျꩻသုံꩻခါလွုမ်ꩻ)။",
          "မိုက်ခရိုဖုန်း / ငဝ်း (RECORD_AUDIO / MODIFY_AUDIO_SETTINGS): ငဝ်းတွမ်ႏ ဘာႏသာႏပြန်ႏအီတာႏ တွမ်ႏ အငဝ်းထန်ႏဖတ်ပျꩻအီတာႏ (နာꩻကနျꩻသုံꩻခါလွုမ်ꩻ)။",
        ],
      },
      {
        icon: "inputs",
        title: "၃။ လိတ်၊ ပုံႏ တွမ်ႏ ငဝ်းဖုံႏ သုံꩻပုံႏ",
        body: [
          "နာꩻကတဲမ်းသော့ꩻဒါႏ လိတ်၊ ကတွဲႏဒါႏ ဓာတ်ပုံႏ တွမ်ႏ ကဒေါ့ꩻသော့ꩻဒါႏ ငဝ်းဖုံႏယို HTTPS အဝ်ႏကာႏကွယ်ႏဒါႏ လမ်းကြောင်းကိုကနေ ဘာႏသာႏပြန်ႏအဖြေႏထန်ႏအီတာႏတွမ်ႏ အငဝ်းဖတ်ပျꩻအီတာႏလွုမ်ꩻ သုံꩻဒျာႏဩ။",
          "နာꩻကိုယ်ႏရေꩻအချက်အလက်ဖုံႏယို အခြာလိုꩻထျꩻ သꩻစာတဝ်း၊ လွဉ်းလွဉ်းလဲင်ꩻလဲင်ꩻ ပေးတဝ်းဒျာႏဩ။",
        ],
      },
      {
        icon: "security",
        title: "၄။ လုံခြုံရေꩻတွမ်ႏ ပြင်ပဝန်ဆောင်မုꩻဖုံႏ",
        body: [
          "ဒေတာလွှဲပြောင်းမုꩻဖုံႏအားလုံးယို HTTPS/TLS တွမ်ႏ ကာႏကွယ်ႏထားဒျာႏတဲင် Firebase Authentication တွမ်ႏ Cloud Firestore Security Rules ဖုံႏတွမ်ႏ အဝ်ႏထိန်းသိမ်းခါꩻဒျာႏဩ။",
          "Admin စာရင်း panel နဝ်ꩻ အတည်ပြုထားဒါႏ ပိုင်ရှင်အကောင့် (htunofficial9@gmail.com) တဗာႏလွုမ်ꩻ ထွားလꩻဒျာႏဩ။",
          "မိုဘိုင်းလ်အက်ပ်ကို အောက်ကကြော်ငြာ (Banner Ad) ဖျက်ထွူဒျာႏတဲင် ဘာႏသာႏပြန်ႏခါ ရွေးချယ်ကြည့်ရှုလꩻဒါႏ Rewarded ဗီဒီယိုကြော်ငြာ (Google AdMob) လွုမ်ꩻ အဝ်ႏပါဒျာႏဩ။ AdMob ယို ကြော်ငြာပျꩻအီတာႏ စက်ဆိုင်ရာ ID (Advertising ID) ဖုံႏ သုံꩻလꩻဒျာႏဩ။",
        ],
      },
      {
        icon: "delete",
        title: "၅။ ဒေတာသိမ်းဆည်းခိန်ႏ တွမ်ႏ ဖျက်ပိုင်ခွင့်",
        body: [
          "နာꩻဘာႏသာႏပြန်ႏမှတ်တမ်းဖုံႏယို နာꩻတဖျက်တဝ်းသမျှ သိမ်းဆည်းထားဖေႏဒျာႏဩ။ အက်ပ်ကို အချိန်မရွေး ဖျက်လꩻဒျာႏ၊ အကောင့်ကိုလဲ့ Sign Out ထန်ႏလꩻဒျာႏဩ။",
          "နာꩻအကောင့်တွမ်ႏ Cloud ဒေတာဖုံႏယို အပြီးအပိုင် ဖျက်လိုႏလဲ့ အောက်က Email (သို့) Facebook ထျꩻ 'Delete Account' တဲမ်းပီး ဆက်သွယ်လွဉ်လꩻဒျာႏ။ (၇) နီꩻအတွင်း အပြီးဖျက်ပေးဒျာႏဩ။",
        ],
      },
      {
        icon: "children",
        title: "၆။ လိုꩻပေႏဖုံႏ၏ ကိုယ်ႏရေꩻလုံခြုံရေꩻ",
        body: [
          "အက်ပ်ယို အသက် (၁၃) နေင်ႏအောက် လိုꩻပေႏဖုံႏအတာႏ ရေႏရွယ်ႏတဝ်းဒျာႏတဲင် အသက် (၁၃) နေင်ႏအောက် လိုꩻပေႏဖုံႏ၏ ကိုယ်ႏရေꩻအချက်အလက်ယို တရည်ရွယ်ႏစုဆောင်းတဝ်းဒျာႏဩ။ အကယ်၍ စုဆောင်းမိဒါႏရှိလဲ့ ဆက်သွယ်လွဉ်ပါ၊ အမြန်ဆုံး ဖျက်ပေးဒျာႏဩ။",
        ],
      },
      {
        icon: "changes",
        title: "၇။ မူဝါဒ ပြောင်းလဲမုꩻဖုံႏ",
        body: [
          "ကိုယ်ႏရေꩻမူဝါဒ (Privacy Policy) ယို လိုႏအပ်လဲ့ အချိန်မရွေး အပ်ဒိတ်လုပ်နွောင်ႏဒျာႏဩ။ ပြောင်းလဲမုꩻရှိလဲ့ စာမျက်နှာအပေါ်က 'အပ်ဒိတ်နီꩻ' ကို ပြင်ဆင်ဖော်ပြပေးဒျာႏဩ။",
        ],
      },
    ],
    thirdPartyTitle: "ပြင်ပဝန်ဆောင်မုꩻ မူဝါဒလင့်ခ်ဖုံႏ",
    contactTitle: "ဆက်သွယ်ရန်",
    contactDesc:
      "ကိုယ်ႏရေꩻမူဝါဒ (Privacy Policy) မွေးတဝ်းလဲ့ ဒေတာဖျက်လိုႏခရာႏ အဝ်ႏလဲ့ အောက်က Gmail (သို့) Facebook ထျꩻ ဆက်သွယ်လွဉ်လꩻဒျာႏဩ။",
    copyLabel: "Copy Email",
    copiedLabel: "Copied",
    emailButtonLabel: "Email ပသာမည်",
    facebookButtonLabel: "Facebook ဖွင့်မည်",
    copyFacebookLabel: "Copy Facebook",
    docsTitle: "တရားဝင် Google Docs ကိုယ်ႏရေꩻမူဝါဒ",
    docsDesc: "Login နွို့တဝ်းဘဲ Google Play Store တွမ်ႏ အွန်လိုင်းကို အချိန်မရွေး ဖွင့်ထွားလꩻဒါႏ မူဝါဒအရန်လင့်ခ်ဒျာႏဩ (ဒီဇင်ဘာ ၂၀၂၆)။",
    openDocsLabel: "Google Docs ဖွင့်မည်",
    copyDocsLabel: "Copy Link",
  },
  my: {
    label: "Myanmar",
    nativeLabel: "မြန်မာ",
    scriptClass: "script-burmese",
    pageTitle: "ကိုယ်ရေးအချက်အလက် မူဝါဒနှင့် ၁၃ နှစ်တာ ခရီး",
    subtitle: "Privacy Policy & Developer Story",
    updatedLabel: "အကျိုးသက်ရောက်သည့်ရက် / အပ်ဒိတ်: ဒီဇင်ဘာ ၂၀၂၆",
    appIdentityLabel: "Thai-PaO Translator (com.pao.thaipao.translator) · HtunOfficial9",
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
          "Google အကောင့်ဖြင့် Login ဝင်ရောက်သည့်အခါ သင့် Email လိပ်စာ၊ အမည် (Display Name) နှင့် ပရိုဖိုင်ဓာတ်ပုံတို့ကို အကောင့်အတည်ပြုရန်နှင့် ဒေတာချိတ်ဆက်သိမ်းဆည်းရန်အတွက်သာ အသုံးပြုပါသည်။",
          "သင့်ဘာသာပြန်မှတ်တမ်းများကို မြန်ဆန်စွာ ပြန်ကြည့်နိုင်ရန် စက်ထဲတွင် (Local Storage) နှင့် သင့် Cloud အကောင့် (Firebase Firestore) တွင် သိမ်းဆည်းပေးထားပါသည်။",
        ],
      },
      {
        icon: "permissions",
        title: "၂။ ဖုန်းခွင့်ပြုချက်များ (App Permissions)",
        body: [
          "အင်တာနက် (INTERNET): ဘာသာပြန်လုပ်ဆောင်ရန်၊ Cloud အကောင့် ချိတ်ဆက်ရန်နှင့် အက်ပ်လုပ်ဆောင်ချက်များအတွက်။",
          "ကင်မရာ (CAMERA): စာသားပါသော ဓာတ်ပုံများကို ရိုက်ကူး၍ ဘာသာပြန်ရန် (အသုံးပြုသူ ကိုယ်တိုင်ဖွင့်သုံးမှသာ)။",
          "မိုက်ခရိုဖုန်းနှင့် အသံ (RECORD_AUDIO / MODIFY_AUDIO_SETTINGS): အသံဖြင့် ဘာသာပြန်ရန်နှင့် အသံထွက်ဖတ်ပြရန် (အသုံးပြုသူ ကိုယ်တိုင်ဖွင့်သုံးမှသာ)။",
        ],
      },
      {
        icon: "inputs",
        title: "၃။ စာသား၊ ဓာတ်ပုံနှင့် အသံ အချက်အလက်များ",
        body: [
          "သင်ထည့်သွင်းသော စာသား၊ ရိုက်ကူး/တင်ပြသော ဓာတ်ပုံနှင့် အသံဖမ်းယူမှုများကို ဘာသာပြန်ရလဒ် ထုတ်ပေးရန်နှင့် အသံထွက်ဖတ်ပြရန်အတွက်သာ လုံခြုံသော HTTPS ချိတ်ဆက်မှုဖြင့် အသုံးပြုပါသည်။",
          "အသုံးပြုသူများ၏ ကိုယ်ရေးအချက်အလက်များကို ပြင်ပသို့ ရောင်းချခြင်း၊ ငှားရမ်းခြင်း သို့မဟုတ် အလွဲသုံးစားပြုလုပ်ခြင်း လုံးဝမရှိပါ။",
        ],
      },
      {
        icon: "security",
        title: "၄။ လုံခြုံရေးနှင့် ပြင်ပဝန်ဆောင်မှုများ",
        body: [
          "ဒေတာလွှဲပြောင်းမှုအားလုံးကို HTTPS/TLS ဖြင့် စာဝှက်ကာကွယ်ထားပြီး Firebase Authentication နှင့် Cloud Firestore Security Rules များဖြင့် လုံခြုံစွာ ထိန်းသိမ်းထားပါသည်။",
          "Admin အသုံးပြုသူနှင့် ဒေတာ panel ကို Google ဖြင့် အတည်ပြုထားသော ပိုင်ရှင်အကောင့် (htunofficial9@gmail.com) တစ်ခုတည်းသာ ဝင်ရောက်ကြည့်ရှုနိုင်ပါသည်။",
          "အောက်ခြေ Banner ကြော်ငြာများကို ဖြုတ်ထားပြီး မိုဘိုင်းလ်အက်ပ်တွင် ဘာသာပြန်ဖွင့်ချိန်၌ ရွေးချယ်ကြည့်ရှုနိုင်သော Rewarded ကြော်ငြာ (Google AdMob) စနစ်ကိုသာ အသုံးပြုပါသည်။ AdMob သည် ကြော်ငြာပြသရန်အတွက် စက်ပစ္စည်းဆိုင်ရာ ID (Advertising ID) နှင့် အခြေခံအချက်အလက်များကို Google မူဝါဒအတိုင်း စုဆောင်းနိုင်ပါသည်။",
        ],
      },
      {
        icon: "delete",
        title: "၅။ ဒေတာသိမ်းဆည်းချိန်နှင့် အပြီးဖျက်ပိုင်ခွင့်",
        body: [
          "သင့်ဘာသာပြန်မှတ်တမ်းများကို သင်ကိုယ်တိုင် မဖျက်မချင်း သို့မဟုတ် အကောင့်ဖျက်ရန် မတောင်းဆိုမချင်း သိမ်းဆည်းပေးထားပါသည်။ အက်ပ်အတွင်းမှ မှတ်တမ်းများကို အချိန်မရွေး ဖျက်နိုင်ပြီး Sign Out လည်း ပြုလုပ်နိုင်ပါသည်။",
          "သင့်အကောင့်နှင့် Cloud ဒေတာများအားလုံးကို အပြီးအပိုင် ဖျက်သိမ်းလိုပါက အောက်ပါ Gmail သို့မဟုတ် Facebook မှတစ်ဆင့် \"Delete Account\" ဟု ရေးသားဆက်သွယ်နိုင်ပါသည်။ တောင်းဆိုမှုရရှိပြီး အလုပ်လုပ်ရက် (၇) ရက်အတွင်း အပြီးဖျက်သိမ်းပေးပါမည်။",
        ],
      },
      {
        icon: "children",
        title: "၆။ ကလေးသူငယ်များ၏ ကိုယ်ရေးလုံခြုံမှု",
        body: [
          "ဤအက်ပ်သည် အသက် (၁၃) နှစ်အောက် ကလေးသူငယ်များအတွက် ရည်ရွယ်ထားခြင်းမရှိဘဲ အသက် (၁၃) နှစ်အောက် ကလေးများထံမှ ကိုယ်ရေးအချက်အလက်များကို သိလျက်နှင့် စုဆောင်းခြင်းမပြုပါ။ မတော်တဆ စုဆောင်းမိပါက ကျွန်ုပ်တို့ထံ ဆက်သွယ်ပါက ချက်ချင်းဖျက်သိမ်းပေးပါမည်။",
        ],
      },
      {
        icon: "changes",
        title: "၇။ မူဝါဒ ပြောင်းလဲမှုများ",
        body: [
          "ဤကိုယ်ရေးအချက်အလက် မူဝါဒကို လိုအပ်သလို အခါအားလျော်စွာ ပြင်ဆင်အပ်ဒိတ်လုပ်နိုင်ပါသည်။ အပြောင်းအလဲရှိပါက စာမျက်နှာအပေါ်ပိုင်းရှိ 'အပ်ဒိတ်' ရက်စွဲကို ပြင်ဆင်ဖော်ပြပေးပါမည်။",
        ],
      },
    ],
    thirdPartyTitle: "ပြင်ပဝန်ဆောင်မှု မူဝါဒလင့်ခ်များ",
    contactTitle: "ဆက်သွယ်ရန်",
    contactDesc:
      "ကိုယ်ရေးအချက်အလက် မူဝါဒ သို့မဟုတ် အကောင့်/ဒေတာ ဖျက်သိမ်းရန် အကြောင်းအရာများအတွက် ဆက်သွယ်နိုင်ပါသည်။",
    copyLabel: "Email ကူးယူမည်",
    copiedLabel: "ကူးယူပြီး",
    emailButtonLabel: "Email ပို့မည်",
    facebookButtonLabel: "Facebook ဖွင့်မည်",
    copyFacebookLabel: "Facebook ကူးယူမည်",
    docsTitle: "တရားဝင် Google Docs မူဝါဒလင့်ခ်",
    docsDesc: "Login မဝင်ဘဲ Google Play Store နှင့် အွန်လိုင်းမှ အချိန်မရွေး ဖွင့်ကြည့်နိုင်သော အရန် Privacy Policy စာရွက်စာတမ်း (ဒီဇင်ဘာ ၂၀၂၆)။",
    openDocsLabel: "Google Docs ဖွင့်မည်",
    copyDocsLabel: "လင့်ခ်ကူးယူမည်",
  },
  en: {
    label: "English",
    nativeLabel: "English",
    scriptClass: "",
    pageTitle: "Privacy Policy & 13-Year Journey",
    subtitle: "Data Protection & Developer Mission",
    updatedLabel: "Effective / Last updated: December 2026",
    appIdentityLabel: "Thai-PaO Translator (com.pao.thaipao.translator) · HtunOfficial9",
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
          "When you sign in with Google, we receive your email address, display name, and profile photo solely to authenticate your account and sync your preferences and translation history.",
          "Your translation history is saved locally on your device (Local Storage) for quick access and synchronized to your account in Cloud Firestore while signed in.",
        ],
      },
      {
        icon: "permissions",
        title: "2. App Permissions",
        body: [
          "INTERNET: Required for translation requests, cloud account synchronization, and optional rewarded ads.",
          "CAMERA: Used solely when you choose to take a photo for OCR text translation.",
          "RECORD_AUDIO & MODIFY_AUDIO_SETTINGS: Used solely when you activate voice input translation or audio pronunciation playback.",
        ],
      },
      {
        icon: "inputs",
        title: "3. Translation Inputs (Text, Image & Voice)",
        body: [
          "Text you enter, images you capture or upload, and voice recordings you submit are transmitted over encrypted HTTPS solely to return translations and optional audio pronunciation.",
          "We do not sell, rent, or trade your personal information to third parties.",
        ],
      },
      {
        icon: "security",
        title: "4. Security & Third-Party Services",
        body: [
          "All data in transit is encrypted via HTTPS/TLS. Account authentication and cloud storage are protected by Firebase Authentication and Cloud Firestore Security Rules.",
          "Access to the Admin user and data dashboard is strictly restricted to the verified owner account (htunofficial9@gmail.com).",
          "Bottom banner ads have been removed. On Android builds, optional rewarded video ads served by Google AdMob may be shown when you choose to watch an ad. AdMob may collect device identifiers (such as the Advertising ID) and diagnostics in accordance with Google's Privacy Policy.",
        ],
      },
      {
        icon: "delete",
        title: "5. Data Retention & Account Deletion",
        body: [
          "Your translation history is retained until you delete it inside the app or request account deletion. You may clear history and sign out at any time.",
          "To request permanent deletion of your account profile and all associated Cloud Firestore data, email htunofficial9@gmail.com (or message our Facebook page below) with the subject \"Delete Account\". We will process your deletion request within 7 business days.",
        ],
      },
      {
        icon: "children",
        title: "6. Children's Privacy",
        body: [
          "Thai-PaO Translator is not directed at children under the age of 13, and we do not knowingly collect personal information from children under 13. If you believe a child has provided personal data, please contact us so we can promptly remove it.",
        ],
      },
      {
        icon: "changes",
        title: "7. Changes to This Privacy Policy",
        body: [
          "We may update this Privacy Policy from time to time as new features are introduced. Any changes will be posted on this page with an updated effective date.",
        ],
      },
    ],
    thirdPartyTitle: "Third-Party Service Policies",
    contactTitle: "Contact Us",
    contactDesc:
      "If you have any questions about this Privacy Policy or wish to request permanent account/data deletion, please contact us below.",
    copyLabel: "Copy Email",
    copiedLabel: "Copied",
    emailButtonLabel: "Send Email",
    facebookButtonLabel: "Open Facebook",
    copyFacebookLabel: "Copy Facebook",
    docsTitle: "Official Privacy Policy (Google Docs)",
    docsDesc: "Public backup copy of this Privacy Policy for Google Play Store review and direct browser access (Effective December 2026).",
    openDocsLabel: "Open Google Docs",
    copyDocsLabel: "Copy Link",
  },
};

function renderSectionIcon(icon: PolicySectionBlock["icon"]) {
  switch (icon) {
    case "story":
      return <Heart className="w-4 h-4 text-rose-500" />;
    case "collect":
      return <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    case "permissions":
      return <Camera className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
    case "inputs":
      return <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />;
    case "security":
      return <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    case "delete":
      return <Trash2 className="w-4 h-4 text-rose-500 dark:text-rose-400" />;
    case "children":
      return <Baby className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
    case "changes":
      return <FileText className="w-4 h-4 text-slate-600 dark:text-slate-300" />;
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
  const [fbCopied, setFbCopied] = useState(false);
  const [docsCopied, setDocsCopied] = useState(false);

  const content = POLICY_CONTENT[lang];

  const handleCopyEmail = async () => {
    const ok = await copyTextToClipboard(CONTACT_EMAIL);
    if (ok) {
      setEmailCopied(true);
      window.setTimeout(() => setEmailCopied(false), 1800);
    }
  };

  const handleCopyFacebook = async () => {
    const ok = await copyTextToClipboard(CONTACT_FACEBOOK_URL);
    if (ok) {
      setFbCopied(true);
      window.setTimeout(() => setFbCopied(false), 1800);
    }
  };

  const handleCopyDocs = async () => {
    const ok = await copyTextToClipboard(PRIVACY_POLICY_DOCS_URL);
    if (ok) {
      setDocsCopied(true);
      window.setTimeout(() => setDocsCopied(false), 1800);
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
              <p className="text-[10px] font-mono-tabular text-emerald-700 dark:text-emerald-400 mt-0.5 break-all">
                {content.appIdentityLabel}
              </p>
              <p className="text-[10px] font-mono-tabular text-slate-500 dark:text-slate-400 mt-0.5 break-all">
                {APP_PUBLIC_URL}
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

        {/* Third-Party Links */}
        <div className="rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/60 p-3.5 space-y-2">
          <h4
            className={`text-xs font-bold text-slate-900 dark:text-slate-100 ${content.scriptClass}`}
          >
            {content.thirdPartyTitle}
          </h4>
          <div className="flex flex-wrap gap-2">
            {THIRD_PARTY_LINKS.map((item) => (
              <a
                key={item.url}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[34px] px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500/60 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3 h-3 shrink-0" />
                <span>{item.name}</span>
              </a>
            ))}
          </div>
        </div>

        {/* Official Google Docs Backup Card */}
        <div className="rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 p-3.5 space-y-2">
          <div className="space-y-0.5">
            <h4
              className={`text-xs font-bold text-emerald-900 dark:text-emerald-200 ${content.scriptClass}`}
            >
              {content.docsTitle}
            </h4>
            <p
              className={`text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed ${content.scriptClass}`}
            >
              {content.docsDesc}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={PRIVACY_POLICY_DOCS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-sm shadow-emerald-600/20"
            >
              <FileText className="w-3.5 h-3.5" />
              <span className={content.scriptClass}>{content.openDocsLabel}</span>
            </a>
            <button
              type="button"
              onClick={handleCopyDocs}
              className="min-h-[36px] px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-slate-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              {docsCopied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>{content.copiedLabel}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{content.copyDocsLabel}</span>
                </>
              )}
            </button>
          </div>
          <a
            href={PRIVACY_POLICY_DOCS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-[10px] font-mono-tabular text-emerald-700 dark:text-emerald-400 hover:underline break-all"
          >
            {PRIVACY_POLICY_DOCS_URL}
          </a>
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

          <div className="space-y-2.5">
            {/* Email Row */}
            <div className="rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/60 p-3 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Thai-PaO Translator Privacy Policy")}`}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-sm shadow-emerald-600/20"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span className={content.scriptClass}>
                    {content.emailButtonLabel}
                  </span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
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
              <p className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 break-all">
                {CONTACT_EMAIL}
              </p>
            </div>

            {/* Facebook Row */}
            <div className="rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/60 p-3 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={CONTACT_FACEBOOK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-sm shadow-blue-600/20"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className={content.scriptClass}>
                    {content.facebookButtonLabel}
                  </span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyFacebook}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  {fbCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-emerald-600 dark:text-emerald-400">
                        {content.copiedLabel}
                      </span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{content.copyFacebookLabel}</span>
                    </>
                  )}
                </button>
              </div>
              <a
                href={CONTACT_FACEBOOK_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-[11px] font-mono-tabular text-blue-600 dark:text-blue-400 hover:underline break-all"
              >
                {CONTACT_FACEBOOK_URL}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
