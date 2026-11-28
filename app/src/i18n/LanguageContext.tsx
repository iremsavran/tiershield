import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Language, Translations, SUPPORTED_LANGUAGES, translations } from './translations';

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: Translations;
  dateLocale: string;
}

const STORAGE_LANG_KEY = 'tiershield_lang';
const VALID_CODES = new Set<string>(SUPPORTED_LANGUAGES.map(l => l.code));

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

function getInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    if (saved && VALID_CODES.has(saved)) {
      return saved as Language;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'en';
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(STORAGE_LANG_KEY, language);
    } catch {
      // Ignore storage write errors
    }
  }, [language]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState(prev => {
      const idx = SUPPORTED_LANGUAGES.findIndex(l => l.code === prev);
      const next = SUPPORTED_LANGUAGES[(idx + 1) % SUPPORTED_LANGUAGES.length];
      return next.code;
    });
  }, []);

  const activeMeta = SUPPORTED_LANGUAGES.find(l => l.code === language) || SUPPORTED_LANGUAGES[0];
  const activeDict = translations[language];
  const mergedTranslations: Translations = {
    ...activeDict,
    safeguards: activeDict.safeguards || translations.en.safeguards,
    editorial: activeDict.editorial || translations.en.editorial,
  };

  const value: LanguageContextValue = {
    language,
    setLanguage,
    toggleLanguage,
    t: mergedTranslations,
    dateLocale: activeMeta.dateLocale,
  };

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
