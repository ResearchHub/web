'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { useUser } from './UserContext';

interface CurrencyPreferenceContextType {
  showUSD: boolean;
  toggleCurrency: () => void;
}

const CurrencyPreferenceContext = createContext<CurrencyPreferenceContextType>({
  showUSD: true,
  toggleCurrency: () => {},
});

/**
 * USD or RSC for money across the site, switched from the avatar's menu
 * (CurrencyRow) and kept in localStorage. A visitor has no switch, so sees
 * USD whatever was saved; the saved choice holds while the user loads.
 */
export function CurrencyPreferenceProvider({ children }: { children: React.ReactNode }) {
  const [savedUSD, setSavedUSD] = useState(true);
  const { user, isLoading } = useUser();
  const showUSD = savedUSD || (!isLoading && !user);

  // Load preference from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('currency-preference');
    if (saved === 'RSC') {
      setSavedUSD(false);
    }
  }, []);

  // Save preference to localStorage when it changes
  useEffect(() => {
    localStorage.setItem('currency-preference', savedUSD ? 'USD' : 'RSC');
  }, [savedUSD]);

  const toggleCurrency = () => {
    setSavedUSD((prev) => !prev);
  };

  return (
    <CurrencyPreferenceContext.Provider value={{ showUSD, toggleCurrency }}>
      {children}
    </CurrencyPreferenceContext.Provider>
  );
}

export function useCurrencyPreference() {
  const context = useContext(CurrencyPreferenceContext);
  if (context === undefined) {
    throw new Error('useCurrencyPreference must be used within a CurrencyPreferenceProvider');
  }
  return context;
}
