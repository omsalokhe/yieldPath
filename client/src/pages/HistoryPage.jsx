import { useState, useEffect } from 'react';
import { t } from '../i18n';
import { useLanguage } from '../hooks/useAppHooks';
import { useAppStore } from '../store/appStore';
import { getLocalScans } from '../db/offlineStore';

export default function HistoryPage() {
  useLanguage();
  const farmerId = useAppStore(s => s.farmerId);
  const [scans, setScans] = useState([]);

  useEffect(() => {
    getLocalScans(farmerId).then(setScans);
  }, [farmerId]);

  const commodityEmoji = {
    Tomato: '🍅', Onion: '🧅', Potato: '🥔', Mango: '🥭', Banana: '🍌',
  };

  const syncBadge = {
    synced: { bg: 'bg-green-50 border border-green-200', text: 'text-green-700', icon: '✓' },
    pending_local: { bg: 'bg-amber-50 border border-amber-200', text: 'text-amber-700', icon: '⏳' },
    sync_failed: { bg: 'bg-red-50 border border-red-200', text: 'text-red-700', icon: '✗' },
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <h1 className="text-gray-900 font-bold text-rural-lg">📋 {t('history')}</h1>

      {scans.length === 0 ? (
        <div className="bg-white rounded-rural p-10 text-center border border-gray-100 shadow-sm">
          <span className="text-5xl mb-4 block">🌱</span>
          <p className="text-gray-500 text-rural-base">{t('no_scans')}</p>
          <p className="text-gray-400 text-sm mt-2">Start your first scan from the dashboard</p>
        </div>
      ) : (
        <div className="space-y-3">
          {scans.map((scan) => {
            const badge = syncBadge[scan.syncStatus] || syncBadge.pending_local;
            return (
              <div
                key={scan.clientId}
                className="bg-white rounded-rural p-4 border border-gray-100 shadow-sm"
              >
                {/* Header */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{commodityEmoji[scan.commodity] || '🌿'}</span>
                    <div>
                      <div className="text-gray-900 font-bold text-rural-base">{scan.commodity}</div>
                      <div className="text-gray-500 text-xs">
                        {new Date(scan.scannedAt).toLocaleDateString('en-IN', {
                          day: 'numeric', month: 'short', year: 'numeric',
                          hour: '2-digit', minute: '2-digit',
                        })}
                      </div>
                    </div>
                  </div>
                  <div className={`${badge.bg} ${badge.text} text-xs font-semibold px-2 py-1 rounded-full flex items-center gap-1`}>
                    {badge.icon} {t(scan.syncStatus === 'synced' ? 'synced' : scan.syncStatus === 'sync_failed' ? 'failed' : 'pending')}
                  </div>
                </div>

                {/* Grade Distribution */}
                {scan.gradeDistribution && (
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    {['A', 'B', 'C'].map((grade) => {
                      const colors = { A: 'text-green-600', B: 'text-amber-500', C: 'text-red-500' };
                      const prop = scan.gradeDistribution[grade]?.proportion;
                      return (
                        <div key={grade} className="bg-gray-50 border border-gray-100 rounded-xl p-2 text-center">
                          <div className={`font-bold text-sm ${colors[grade]}`}>
                            {prop !== undefined ? `${Math.round(prop * 100)}%` : '—'}
                          </div>
                          <div className="text-gray-500 text-xs font-medium">Grade {grade}</div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Route Info */}
                {scan.selectedRoute && (
                  <div className="bg-gray-50 border border-gray-100 rounded-xl p-3 flex items-center justify-between">
                    <div>
                      <div className="text-gray-400 text-xs uppercase font-bold tracking-wider">Selected Route</div>
                      <div className="text-gray-800 font-semibold text-sm">{scan.selectedRoute.marketName}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-yp-600 font-bold">
                        ₹{scan.selectedRoute.totalEstimatedIncome?.toLocaleString('en-IN')}
                      </div>
                      <div className="text-gray-500 text-xs">{t('total_income')}</div>
                    </div>
                  </div>
                )}

                {/* Weight + District */}
                <div className="mt-2 flex gap-2 text-xs font-semibold text-gray-500">
                  <span className="bg-gray-100 px-2 py-1 rounded">⚖️ {scan.totalWeight_kg} kg</span>
                  <span className="bg-gray-100 px-2 py-1 rounded">📍 {scan.district}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
