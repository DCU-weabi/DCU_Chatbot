import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import koCommon from "./locales/ko/common.json";
import koSidebar from "./locales/ko/sidebar.json";
import koChat from "./locales/ko/chat.json";
import koAuth from "./locales/ko/auth.json";
import koFaq from "./locales/ko/faq.json";

import enCommon from "./locales/en/common.json";
import enSidebar from "./locales/en/sidebar.json";
import enChat from "./locales/en/chat.json";
import enAuth from "./locales/en/auth.json";
import enFaq from "./locales/en/faq.json";

import jaCommon from "./locales/ja/common.json";
import jaSidebar from "./locales/ja/sidebar.json";
import jaChat from "./locales/ja/chat.json";
import jaAuth from "./locales/ja/auth.json";
import jaFaq from "./locales/ja/faq.json";

import zhCNCommon from "./locales/zh-CN/common.json";
import zhCNSidebar from "./locales/zh-CN/sidebar.json";
import zhCNChat from "./locales/zh-CN/chat.json";
import zhCNAuth from "./locales/zh-CN/auth.json";
import zhCNFaq from "./locales/zh-CN/faq.json";

import zhTWCommon from "./locales/zh-TW/common.json";
import zhTWSidebar from "./locales/zh-TW/sidebar.json";
import zhTWChat from "./locales/zh-TW/chat.json";
import zhTWAuth from "./locales/zh-TW/auth.json";
import zhTWFaq from "./locales/zh-TW/faq.json";

const SUPPORTED_LANGUAGES = ["ko", "en", "ja", "zh-CN", "zh-TW"] as const;

function detectBrowserLanguage() {
  const browserLanguages = navigator.languages?.length
    ? navigator.languages
    : [navigator.language];

  for (const language of browserLanguages) {
    const normalized = language.toLowerCase();

    if (normalized.startsWith("ko")) return "ko";
    if (normalized.startsWith("en")) return "en";
    if (normalized.startsWith("ja")) return "ja";
    if (normalized === "zh-tw" || normalized === "zh-hk" || normalized === "zh-mo") {
      return "zh-TW";
    }
    if (normalized.startsWith("zh")) return "zh-CN";
  }

  return "ko";
}

function getInitialLanguage() {
  const savedLanguage = localStorage.getItem("lang");

  if (
    savedLanguage &&
    SUPPORTED_LANGUAGES.includes(savedLanguage as (typeof SUPPORTED_LANGUAGES)[number])
  ) {
    return savedLanguage;
  }

  return detectBrowserLanguage();
}

i18n.use(initReactI18next).init({
  resources: {
    ko: {
      common: koCommon,
      sidebar: koSidebar,
      chat: koChat,
      auth: koAuth,
      faq: koFaq,
    },
    en: {
      common: enCommon,
      sidebar: enSidebar,
      chat: enChat,
      auth: enAuth,
      faq: enFaq,
    },
    ja: {
      common: jaCommon,
      sidebar: jaSidebar,
      chat: jaChat,
      auth: jaAuth,
      faq: jaFaq,
    },
    "zh-CN": {
      common: zhCNCommon,
      sidebar: zhCNSidebar,
      chat: zhCNChat,
      auth: zhCNAuth,
      faq: zhCNFaq,
    },
    "zh-TW": {
      common: zhTWCommon,
      sidebar: zhTWSidebar,
      chat: zhTWChat,
      auth: zhTWAuth,
      faq: zhTWFaq,
    },
  },

  ns: ["common", "sidebar", "chat", "auth", "faq"],
  defaultNS: "common",

  lng: getInitialLanguage(),
  fallbackLng: "ko",

  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
