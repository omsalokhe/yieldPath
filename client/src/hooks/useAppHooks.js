import { useState, useEffect, useCallback } from 'react';

/**
 * Hook for re-rendering on language changes.
 * Listens to the custom 'lang_change' event and forces re-render.
 */
export function useLanguage() {
  const [lang, setLang] = useState(localStorage.getItem('lang') || 'hi');

  useEffect(() => {
    const handler = (e) => setLang(e.detail);
    window.addEventListener('lang_change', handler);
    return () => window.removeEventListener('lang_change', handler);
  }, []);

  return lang;
}

/**
 * Hook for true connectivity detection.
 * navigator.onLine lies on 2G networks — this does a real ping.
 */
export function useConnectivity() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [lastChecked, setLastChecked] = useState(null);

  const checkConnectivity = useCallback(async () => {
    try {
      const apiBase = import.meta.env.VITE_API_BASE || 'http://localhost:4000/api';
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);

      const res = await fetch(`${apiBase}/ping`, {
        method: 'HEAD',
        signal: controller.signal,
      });

      clearTimeout(timeout);
      setIsOnline(res.ok);
      setLastChecked(new Date());
    } catch {
      setIsOnline(false);
      setLastChecked(new Date());
    }
  }, []);

  useEffect(() => {
    const goOnline = () => { setIsOnline(true); checkConnectivity(); };
    const goOffline = () => setIsOnline(false);

    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);

    // Check every 45 seconds
    const interval = setInterval(checkConnectivity, 45000);
    checkConnectivity();

    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
      clearInterval(interval);
    };
  }, [checkConnectivity]);

  return { isOnline, lastChecked };
}
