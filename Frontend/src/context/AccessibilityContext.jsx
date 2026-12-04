import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { LS_KEYS, readLS, writeLS } from '../services/storage.js';

const AccessibilityContext = createContext(null);

export function AccessibilityProvider({ children }) {
  const [largerText, setLargerTextState] = useState(() => readLS(LS_KEYS.largeText, false) === true);

  useEffect(() => {
    document.documentElement.classList.toggle('large-text', largerText);
    writeLS(LS_KEYS.largeText, largerText);
  }, [largerText]);

  const setLargerText = useCallback((next) => setLargerTextState(Boolean(next)), []);
  const toggleLargerText = useCallback(() => setLargerTextState((current) => !current), []);

  const value = useMemo(
    () => ({ largerText, setLargerText, toggleLargerText }),
    [largerText, setLargerText, toggleLargerText]
  );

  return <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>;
}

export function useAccessibility() {
  const context = useContext(AccessibilityContext);
  if (!context) throw new Error('useAccessibility must be used inside AccessibilityProvider');
  return context;
}
