import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { useEffect } from 'react';
import { t } from './i18n';
import { useLanguage } from './hooks/useAppHooks';
import { useAppStore } from './store/appStore';
import { usePolicyShockStore } from './store/policyShockStore';
import { backgroundSync } from './db/offlineStore';

import Dashboard from './pages/Dashboard';
import ScanPage from './pages/ScanPage';
import HistoryPage from './pages/HistoryPage';
import SettingsPage from './pages/SettingsPage';
import OfflineBanner from './components/OfflineBanner';
import PolicyShockAlert from './components/PolicyShockAlert';

export default function App() {
  useLanguage();
  const farmerId = useAppStore(s => s.farmerId);
  const highContrast = useAppStore(s => s.highContrast);
  const initPolicyShock = usePolicyShockStore(s => s.init);

  useEffect(() => {
    // Set high contrast on mount
    document.documentElement.setAttribute('data-hc', highContrast ? '1' : '0');

    // Initialize Socket.io for policy shocks
    initPolicyShock(farmerId);

    // Start background sync every 30 seconds
    const syncInterval = setInterval(() => {
      backgroundSync().catch(() => {});
    }, 30000);

    // Initial sync
    backgroundSync().catch(() => {});

    // Connectivity listeners
    const handleOnline = () => useAppStore.getState().setOnline(true);
    const handleOffline = () => useAppStore.getState().setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      clearInterval(syncInterval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const navItems = [
    { to: '/', icon: '🏠', label: t('dashboard') },
    { to: '/scan', icon: '📸', label: t('scan') },
    { to: '/history', icon: '📋', label: t('history') },
    { to: '/settings', icon: '⚙️', label: t('settings') },
  ];

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        {/* Main Content */}
        <main className="flex-1 px-4 pt-4 pb-24 max-w-lg mx-auto w-full">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/scan" element={<ScanPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </main>

        {/* Bottom Navigation */}
        <nav className="bottom-nav fixed bottom-0 left-0 right-0 z-40">
          <div className="flex justify-around max-w-lg mx-auto">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `bottom-nav-item ${isActive ? 'active' : ''}`
                }
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        </nav>

        {/* Overlays */}
        <OfflineBanner />
        <PolicyShockAlert />
      </div>
    </BrowserRouter>
  );
}
