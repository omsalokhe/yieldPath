import hi from './hi.json';
import mr from './mr.json';
import en from './en.json';

const translations = { hi, mr, en };

/**
 * Translation function with template variable interpolation.
 * Uses localStorage-backed language preference, defaults to Hindi.
 */
export function t(key, vars = {}) {
  const lang = localStorage.getItem('lang') || 'hi';
  let text = translations[lang]?.[key] || translations.en?.[key] || key;

  Object.entries(vars).forEach(([k, v]) => {
    text = text.replace(`{{${k}}}`, v);
  });

  return text;
}

export function getCurrentLang() {
  return localStorage.getItem('lang') || 'hi';
}

export function setLanguage(lang) {
  localStorage.setItem('lang', lang);
  window.dispatchEvent(new CustomEvent('lang_change', { detail: lang }));
}

export const LANGUAGES = [
  { code: 'hi', label: 'हिन्दी', labelEn: 'Hindi' },
  { code: 'mr', label: 'मराठी', labelEn: 'Marathi' },
  { code: 'en', label: 'English', labelEn: 'English' },
];
