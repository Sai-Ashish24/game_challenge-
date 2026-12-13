import { useCallback, useEffect, useState } from 'react';

const COLOR_SCHEME_STORAGE_KEY = 'color-scheme';

function getSystemScheme() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readStoredScheme() {
  try {
    const val = window.localStorage.getItem(COLOR_SCHEME_STORAGE_KEY);
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

function syncMetaColorScheme(storedScheme) {
  if (typeof document === 'undefined') return;
  let meta = document.querySelector('meta[name="color-scheme"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'color-scheme';
    document.head.appendChild(meta);
  }
  meta.content = storedScheme ?? 'light dark';
}

/**
 * Manages light/dark color-scheme override synced with <meta name="color-scheme">
 * and localStorage, defaulting to system preference when no override is stored.
 */
export function useTheme() {
  const [storedScheme, setStoredScheme] = useState(() => readStoredScheme());
  const [systemScheme, setSystemScheme] = useState(() => getSystemScheme());

  const resolvedScheme = storedScheme ?? systemScheme;

  useEffect(() => {
    syncMetaColorScheme(storedScheme);
  }, [storedScheme]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = (event) => {
      setSystemScheme(event.matches ? 'dark' : 'light');
    };
    mediaQuery.addEventListener('change', handleMediaChange);
    return () => mediaQuery.removeEventListener('change', handleMediaChange);
  }, []);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === COLOR_SCHEME_STORAGE_KEY) {
        const next = event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : null;
        setStoredScheme(next);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const toggleTheme = useCallback(() => {
    const currentRendered = storedScheme ?? systemScheme;
    const targetScheme = currentRendered === 'dark' ? 'light' : 'dark';

    // If target matches current OS preference, remove override so OS tracking resumes
    if (targetScheme === systemScheme) {
      try {
        window.localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      setStoredScheme(null);
      syncMetaColorScheme(null);
    } else {
      try {
        window.localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, targetScheme);
      } catch {
        // Ignore storage errors
      }
      setStoredScheme(targetScheme);
      syncMetaColorScheme(targetScheme);
    }
  }, [storedScheme, systemScheme]);

  return {
    storedScheme,
    systemScheme,
    resolvedScheme,
    toggleTheme,
  };
}
