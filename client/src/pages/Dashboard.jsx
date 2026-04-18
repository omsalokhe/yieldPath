import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { t } from '../i18n';
import { useLanguage, useConnectivity } from '../hooks/useAppHooks';
import { useAppStore } from '../store/appStore';
import { getLocalScans, getPendingCount } from '../db/offlineStore';

export default function Dashboard() {
  useLanguage(); // force re-render on lang change
  const { isOnline } = useConnectivity();
  const { farmerName, district, lastScanResult } = useAppStore();
  const [recentScans, setRecentScans] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const farmerId = useAppStore(s => s.farmerId);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  async function loadData() {
    const scans = await getLocalScans(farmerId);
    setRecentScans(scans.slice(0, 5));
    const pending = await getPendingCount();
    setPendingCount(pending);
  }

  const commodityEmoji = {
    Tomato: '🍅', Onion: '🧅', Potato: '🥔', Mango: '🥭', Banana: '🍌',
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome Header */}
      <div className="bg-gradient-to-br from-white via-yp-50 to-white rounded-rural p-6 border border-yp-100 shadow-xl shadow-yp-500/10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-gray-900 font-bold text-rural-xl">
              🌾 {t('welcome')}
            </h1>
            <p className="text-yp-700 mt-1">{farmerName} • {district}</p>
          </div>
          <div className={`w-3 h-3 rounded-full ${isOnline ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3 mt-4">
          <div className="bg-white border border-gray-100 rounded-xl p-3 text-center shadow-sm">
            <div className="text-gray-900 font-bold text-rural-lg">{recentScans.length}</div>
            <div className="text-gray-500 text-xs">{t('history')}</div>
          </div>
          <div className="bg-white border border-gray-100 rounded-xl p-3 text-center shadow-sm">
            <div className={`font-bold text-rural-lg ${pendingCount > 0 ? 'text-amber-500' : 'text-green-600'}`}>
              {pendingCount}
            </div>
            <div className="text-gray-500 text-xs">{t('pending')}</div>
          </div>
          <div className="bg-white border border-gray-100 rounded-xl p-3 text-center shadow-sm">
            <div className="text-yp-600 font-bold text-rural-lg">
              {isOnline ? '✓' : '✗'}
            </div>
            <div className="text-gray-500 text-xs">
              {isOnline ? 'Online' : 'Offline'}
            </div>
          </div>
        </div>
      </div>

      {/* Start Scan CTA */}
      <Link to="/scan">
        <button className="w-full min-h-touch px-tap py-5 bg-gradient-to-r from-yp-600 to-yp-500
                           text-white rounded-rural font-bold text-rural-xl
                           active:opacity-80 transition-all
                           focus:ring-4 focus:ring-yp-300
                           shadow-lg shadow-yp-900/50 hover:shadow-yp-800/60">
          📸 {t('start_scan')}
        </button>
      </Link>

      {/* Last Scan Result */}
      {lastScanResult && (
        <div className="bg-white box-shadow-xl shadow-yp-500/5 rounded-rural p-4 border border-gray-100 animate-slide-up">
          <h3 className="text-gray-800 text-sm font-semibold mb-3 uppercase tracking-wider flex items-center gap-2">
            <span>📊</span> Last Result
          </h3>
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center">
              <div className="text-green-600 font-bold text-rural-lg">
                {lastScanResult.gradeDistribution?.proportions?.A || 0}%
              </div>
              <div className="text-gray-500 text-xs">Grade A</div>
            </div>
            <div className="text-center">
              <div className="text-amber-500 font-bold text-rural-lg">
                {lastScanResult.gradeDistribution?.proportions?.B || 0}%
              </div>
              <div className="text-gray-500 text-xs">Grade B</div>
            </div>
            <div className="text-center">
              <div className="text-red-500 font-bold text-rural-lg">
                {lastScanResult.gradeDistribution?.proportions?.C || 0}%
              </div>
              <div className="text-gray-500 text-xs">Grade C</div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Scans */}
      <div>
        <h2 className="text-gray-800 text-sm font-semibold mb-3 uppercase tracking-wider">
          📋 {t('history')}
        </h2>
        {recentScans.length === 0 ? (
          <div className="bg-white rounded-rural p-8 text-center border border-gray-100 shadow-sm">
            <span className="text-4xl mb-3 block">🌱</span>
            <p className="text-gray-500 text-rural-base">{t('no_scans')}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {recentScans.map((scan) => (
              <div
                key={scan.clientId}
                className="bg-white rounded-xl p-3 border border-gray-100 shadow-sm
                           flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{commodityEmoji[scan.commodity] || '🌿'}</span>
                  <div>
                    <div className="text-gray-900 font-semibold text-sm">{scan.commodity}</div>
                    <div className="text-gray-500 text-xs">
                      {new Date(scan.scannedAt).toLocaleDateString('en-IN')}
                      {' • '}
                      {scan.totalWeight_kg} kg
                    </div>
                  </div>
                </div>
                <div className={`text-xs font-semibold px-2 py-1 rounded-full border ${
                  scan.syncStatus === 'synced'
                    ? 'bg-green-50 text-green-700 border-green-200'
                    : scan.syncStatus === 'sync_failed'
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  {t(scan.syncStatus === 'synced' ? 'synced' : scan.syncStatus === 'sync_failed' ? 'failed' : 'pending')}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
