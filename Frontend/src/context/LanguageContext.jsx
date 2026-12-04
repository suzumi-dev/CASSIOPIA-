import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { LANGUAGES, translate } from '../services/languages.js';
import { LS_KEYS, readLS, writeLS } from '../services/storage.js';

const LanguageContext = createContext(null);

function normaliseLanguage(value) {
  return LANGUAGES.some((language) => language.code === value) ? value : 'en';
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => normaliseLanguage(readLS(LS_KEYS.language, 'en')));

  useEffect(() => {
    document.documentElement.lang = language;
    writeLS(LS_KEYS.language, language);
  }, [language]);

  const setLanguage = useCallback((next) => {
    setLanguageState(normaliseLanguage(next));
  }, []);

  const t = useCallback(
    (key, variables) => translate(language, key, variables),
    [language]
  );

  const value = useMemo(
    () => ({ language, setLanguage, t, languages: LANGUAGES, isAmharic: language === 'am' }),
    [language, setLanguage, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider');
  return context;
}
