import { useState, useEffect } from 'react';
import { t, setLanguage, LANGUAGES } from '../i18n';
import { useLanguage } from '../hooks/useAppHooks';
import { useAppStore } from '../store/appStore';
import { getStorageEstimate } from '../db/offlineStore';

export default function SettingsPage() {
  const currentLang = useLanguage();
  const { highContrast, toggleHighContrast, farmerId, farmerName, district, setFarmer } = useAppStore();
  const [storage, setStorage] = useState({ usage: 0, quota: 0, percent: 0 });
  const [editingFarmer, setEditingFarmer] = useState(false);
  const [tempName, setTempName] = useState(farmerName);
  const [tempDistrict, setTempDistrict] = useState(district);

  useEffect(() => {
    getStorageEstimate().then(setStorage);
  }, []);

  function handleSaveFarmer() {
    setFarmer({
      farmerId,
      farmerName: tempName,
      district: tempDistrict,
      state: useAppStore.getState().state,
    });
    setEditingFarmer(false);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-gray-900 font-bold text-rural-lg">⚙️ {t('settings')}</h1>

      {/* Language Selection */}
      <div className="bg-white rounded-rural p-4 border border-gray-100 shadow-sm">
        <h2 className="text-gray-800 text-sm font-semibold mb-3 uppercase tracking-wider">
          🌐 {t('language')}
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              onClick={() => setLanguage(lang.code)}
              className={`min-h-touch rounded-rural p-3 text-center font-semibold transition-all
                ${currentLang === lang.code
                  ? 'bg-gradient-to-br from-yp-600 to-yp-400 text-white shadow-md scale-[1.02]'
                  : 'bg-gray-50 text-gray-700 border border-gray-200 active:bg-gray-100'
                }`}
            >
              <span className="block text-rural-base">{lang.label}</span>
              <span className="text-xs font-medium opacity-80">{lang.labelEn}</span>
            </button>
          ))}
        </div>
      </div>

      {/* High Contrast Toggle */}
      <div className="bg-white rounded-rural p-4 border border-gray-100 shadow-sm">
        <h2 className="text-gray-800 text-sm font-semibold mb-3 uppercase tracking-wider">
          ☀️ {t('high_contrast')}
        </h2>
        <button
          onClick={toggleHighContrast}
          className={`w-full min-h-touch rounded-rural p-4 font-semibold text-rural-base transition-all border ${
            highContrast
              ? 'bg-black text-white border-gray-800 shadow-lg'
              : 'bg-gray-50 text-gray-800 border-gray-300 active:bg-gray-100'
          }`}
        >
          {highContrast ? '🌓 Normal Mode' : '☀️ High Contrast'}
        </button>
        <p className="text-gray-500 text-xs mt-2 font-medium">
          Better visibility in direct sunlight for outdoor use
        </p>
      </div>

      {/* Farmer Profile */}
      <div className="bg-white rounded-rural p-4 border border-gray-100 shadow-sm">
        <h2 className="text-gray-800 text-sm font-semibold mb-3 uppercase tracking-wider">
          👤 Profile
        </h2>
        {editingFarmer ? (
          <div className="space-y-3">
            <input
              type="text"
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              placeholder="Name"
              className="w-full min-h-touch px-4 py-3 bg-white border border-gray-300
                         text-gray-900 rounded-xl text-rural-base shadow-inner
                         focus:border-yp-500 focus:ring-4 focus:ring-yp-500/20 focus:outline-none transition-all"
            />
            <input
              type="text"
              value={tempDistrict}
              onChange={(e) => setTempDistrict(e.target.value)}
              placeholder="District"
              className="w-full min-h-touch px-4 py-3 bg-white border border-gray-300
                         text-gray-900 rounded-xl text-rural-base shadow-inner
                         focus:border-yp-500 focus:ring-4 focus:ring-yp-500/20 focus:outline-none transition-all"
            />
            <div className="flex gap-2">
              <button
                onClick={handleSaveFarmer}
                className="flex-1 min-h-touch px-4 py-3 bg-gradient-to-r from-yp-600 to-yp-500 text-white rounded-xl font-bold shadow-md shadow-yp-500/20 active:scale-95 transition-all"
              >
                {t('submit')}
              </button>
              <button
                onClick={() => setEditingFarmer(false)}
                className="flex-1 min-h-touch px-4 py-3 bg-gray-200 text-gray-700 rounded-xl font-bold hover:bg-gray-300 active:scale-95 transition-all"
              >
                {t('cancel')}
              </button>
            </div>
          </div>
        ) : (
          <div
            onClick={() => setEditingFarmer(true)}
            className="bg-gray-50 border border-gray-100 rounded-xl p-4 cursor-pointer active:bg-gray-100 transition-colors"
          >
            <div className="text-gray-900 font-bold text-rural-base">{farmerName}</div>
            <div className="text-gray-500 font-medium text-sm mt-1">{district} • ID: {farmerId.slice(0, 8)}...</div>
          </div>
        )}
      </div>

      {/* Storage Info */}
      <div className="bg-white rounded-rural p-4 border border-gray-100 shadow-sm">
        <h2 className="text-gray-800 text-sm font-semibold mb-3 uppercase tracking-wider">
          💾 {t('storage_info')}
        </h2>
        <div className="space-y-2">
          <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
            <div
              className={`h-3 rounded-full transition-all ${
                storage.percent > 80 ? 'bg-red-500' : storage.percent > 50 ? 'bg-amber-500' : 'bg-yp-500'
              }`}
              style={{ width: `${Math.min(storage.percent, 100)}%` }}
            />
          </div>
          <div className="flex justify-between text-xs font-semibold text-gray-500">
            <span>{(storage.usage / 1024 / 1024).toFixed(1)} MB used</span>
            <span>{(storage.quota / 1024 / 1024).toFixed(0)} MB quota</span>
          </div>
          {storage.percent > 80 && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-2 text-red-700 text-xs font-semibold text-center mt-2">
              ⚠️ Storage nearly full — sync scans to free space
            </div>
          )}
        </div>
      </div>

      {/* Version */}
      <div className="text-center text-gray-400 font-medium text-xs pb-6">
        YieldPath v1.0.0 • Built for Indian Farmers 🌾
      </div>
    </div>
  );
}
