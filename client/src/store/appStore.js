import { create } from 'zustand';

/**
 * Global app store — manages farmer identity, scan state, and UI preferences.
 */
export const useAppStore = create((set, get) => ({
  // Farmer identity (persisted in localStorage)
  farmerId: localStorage.getItem('farmerId') || 'farmer_demo_001',
  farmerName: localStorage.getItem('farmerName') || 'Demo Farmer',
  district: localStorage.getItem('district') || 'Nashik',
  state: localStorage.getItem('state') || 'Maharashtra',

  // Scan state
  currentScan: null,
  lastScanResult: null,

  // UI state
  lang: localStorage.getItem('lang') || 'hi',
  highContrast: localStorage.getItem('hc') === '1',
  isOnline: navigator.onLine,

  setFarmer: (data) => {
    localStorage.setItem('farmerId', data.farmerId);
    localStorage.setItem('farmerName', data.farmerName);
    localStorage.setItem('district', data.district);
    localStorage.setItem('state', data.state);
    set(data);
  },

  setCurrentScan: (scan) => set({ currentScan: scan }),
  setLastScanResult: (result) => set({ lastScanResult: result }),

  setLang: (lang) => {
    localStorage.setItem('lang', lang);
    set({ lang });
    window.dispatchEvent(new CustomEvent('lang_change', { detail: lang }));
  },

  toggleHighContrast: () => {
    const next = !get().highContrast;
    localStorage.setItem('hc', next ? '1' : '0');
    document.documentElement.setAttribute('data-hc', next ? '1' : '0');
    set({ highContrast: next });
  },

  setOnline: (status) => set({ isOnline: status }),
}));
