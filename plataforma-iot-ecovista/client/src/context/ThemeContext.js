import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode');
    return saved ? JSON.parse(saved) : false;
  });

  useEffect(() => {
    localStorage.setItem('darkMode', JSON.stringify(darkMode));
    if (typeof document !== 'undefined' && document.documentElement) {
      const root = document.documentElement;
      // Convención única: html.dark-mode (tokens CSS). También .dark para utilidades Tailwind.
      root.classList.toggle('dark-mode', darkMode);
      root.classList.toggle('dark', darkMode);
    }
  }, [darkMode]);

  const toggleDarkMode = useCallback((e) => {
    if (e?.currentTarget) {
      const button = e.currentTarget;
      button.classList.add('clicked');
      setTimeout(() => button?.classList.remove('clicked'), 500);
    }
    setDarkMode((prev) => !prev);
  }, []);

  return (
    <ThemeContext.Provider value={{ darkMode, toggleDarkMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
