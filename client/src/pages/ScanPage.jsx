import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { t } from '../i18n';
import { useLanguage } from '../hooks/useAppHooks';
import { useAppStore } from '../store/appStore';
import { saveScanOfflineFirst } from '../db/offlineStore';
import { vibrate, HapticPatterns } from '../utils/haptics';
import ScanCamera from '../components/ScanCamera';
import RouteCard from '../components/RouteCard';

const COMMODITIES = [
  { name: 'Tomato', emoji: '🍅' },
  { name: 'Onion', emoji: '🧅' },
  { name: 'Potato', emoji: '🥔' },
  { name: 'Mango', emoji: '🥭' },
  { name: 'Banana', emoji: '🍌' },
];

const DISTRICTS = ['Nashik', 'Ratnagiri', 'Pune', 'Agra', 'Dharwad'];

export default function ScanPage() {
  useLanguage();
  const navigate = useNavigate();
  const { farmerId, district, state, setLastScanResult } = useAppStore();

  const [step, setStep] = useState('setup'); // setup → scanning → results
  const [commodity, setCommodity] = useState('');
  const [totalWeight, setTotalWeight] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState(district);
  const [scanResult, setScanResult] = useState(null);
  const [routes, setRoutes] = useState([]);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [saving, setSaving] = useState(false);
  const [isLoadingRoutes, setIsLoadingRoutes] = useState(false);

  const handleScanComplete = useCallback(async (result) => {
    setScanResult(result);
    setStep('results');
    setIsLoadingRoutes(true);

    // Fetch routes from server (or use NVS locally if offline)
    try {
      const apiBase = import.meta.env.VITE_API_BASE || '/api';
      const params = new URLSearchParams({
        commodity: result.commodity,
        district: selectedDistrict,
        gradeA: result.gradeDistribution.proportions.A,
        gradeB: result.gradeDistribution.proportions.B,
        gradeC: result.gradeDistribution.proportions.C,
        totalKg: result.totalWeight_kg,
      });

      const res = await fetch(`${apiBase}/routes?${params}`);
      if (!res.ok) throw new Error(`API returned ${res.status}`);
      
      const data = await res.json();
      setRoutes(data.ranked || []);
      if (data.ranked && data.ranked.length > 0) {
        setSelectedRoute(data.ranked[0]);
      }
    } catch (err) {
      console.log('[ScanPage] Offline — using local route calculation');
      // Generate demo routes for offline mode
      const offlineRoutes = generateOfflineRoutes(result);
      setRoutes(offlineRoutes);
      setSelectedRoute(offlineRoutes[0]);
    } finally {
      setIsLoadingRoutes(false);
    }
  }, [selectedDistrict]);

  async function handleConfirmRoute() {
    if (!scanResult || !selectedRoute) return;

    setSaving(true);
    vibrate(HapticPatterns.CONFIRM);

    const scanData = {
      farmerId,
      commodity,
      totalWeight_kg: parseFloat(totalWeight) || 1000,
      district: selectedDistrict,
      state,
      detections: scanResult.detections,
      gradeDistribution: {
        A: { count: scanResult.gradeDistribution.counts.A, weight_kg: scanResult.gradeDistribution.weights.A, proportion: scanResult.gradeDistribution.proportions.A / 100 },
        B: { count: scanResult.gradeDistribution.counts.B, weight_kg: scanResult.gradeDistribution.weights.B, proportion: scanResult.gradeDistribution.proportions.B / 100 },
        C: { count: scanResult.gradeDistribution.counts.C, weight_kg: scanResult.gradeDistribution.weights.C, proportion: scanResult.gradeDistribution.proportions.C / 100 },
      },
      rankedRoutes: routes,
      selectedRoute,
      certaintyFactor: scanResult.detections[0]?.confidence || 0.7,
    };

    try {
      await saveScanOfflineFirst(scanData);
      setLastScanResult(scanResult);
      navigate('/');
    } catch (err) {
      console.error('[ScanPage] Save error:', err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-gray-900 font-bold text-rural-lg">📸 {t('scan')}</h1>
        <button
          onClick={() => navigate('/')}
          className="text-gray-500 hover:bg-gray-100 rounded-full min-h-touch min-w-touch flex items-center justify-center transition-colors"
        >
          ✕
        </button>
      </div>

      {/* Step: Setup */}
      {step === 'setup' && (
        <div className="space-y-4 animate-slide-up">
          {/* Commodity Selection */}
          <div>
            <label className="text-gray-800 text-sm font-semibold mb-2 block uppercase tracking-wider">
              {t('select_commodity')}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {COMMODITIES.map((c) => (
                <button
                  key={c.name}
                  onClick={() => setCommodity(c.name)}
                  className={`min-h-touch rounded-rural p-3 text-center font-semibold transition-all
                    ${commodity === c.name
                      ? 'bg-gradient-to-tr from-yp-600 to-yp-400 text-white shadow-lg shadow-yp-500/20 scale-[1.03]'
                      : 'bg-white text-gray-700 border border-gray-200 active:bg-gray-50'
                    }`}
                >
                  <span className="text-2xl block mb-1">{c.emoji}</span>
                  <span className="text-sm">{c.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* District Selection */}
          <div>
            <label className="text-gray-800 text-sm font-semibold mb-2 block uppercase tracking-wider">
              {t('select_district')}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {DISTRICTS.map((d) => (
                <button
                  key={d}
                  onClick={() => setSelectedDistrict(d)}
                  className={`min-h-touch rounded-xl p-3 text-center font-semibold text-sm transition-all
                    ${selectedDistrict === d
                      ? 'bg-gradient-to-tr from-yp-600 to-yp-400 text-white shadow-md'
                      : 'bg-white text-gray-700 border border-gray-200 active:bg-gray-50'
                    }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Weight Input */}
          <div>
            <label className="text-gray-800 text-sm font-semibold mb-2 block uppercase tracking-wider">
              {t('enter_weight')}
            </label>
            <input
               type="number"
               value={totalWeight}
               onChange={(e) => setTotalWeight(e.target.value)}
               placeholder="e.g. 2000"
               className="w-full min-h-touch px-4 py-3 bg-white border border-gray-300
                          text-gray-900 rounded-rural text-rural-base font-semibold shadow-inner
                          focus:border-yp-500 focus:ring-4 focus:ring-yp-500/20 focus:outline-none transition-all
                          placeholder-gray-400"
            />
          </div>

          {/* Start Scan Button */}
          <button
            onClick={() => {
              if (commodity && totalWeight) {
                setStep('scanning');
              }
            }}
            disabled={!commodity || !totalWeight}
            className={`w-full min-h-touch px-tap py-4 rounded-rural font-bold text-rural-lg shadow-lg
                        active:scale-[0.98] transition-all transform ${
              commodity && totalWeight
                ? 'bg-gradient-to-r from-yp-600 to-yp-500 text-white hover:from-yp-500 hover:to-yp-400 shadow-yp-500/25'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed shadow-none'
            }`}
          >
            📸 {t('start_scan')}
          </button>
        </div>
      )}

      {/* Step: Scanning */}
      {step === 'scanning' && (
        <div className="animate-slide-up">
          <div className="flex items-center gap-2 mb-3 text-gray-600 font-medium text-sm">
            <span className="text-xl">{COMMODITIES.find(c => c.name === commodity)?.emoji}</span>
            <span>{commodity} • {totalWeight} kg • {selectedDistrict}</span>
          </div>
          <ScanCamera
            onScanComplete={handleScanComplete}
            commodity={commodity}
            totalWeight={parseFloat(totalWeight)}
          />
        </div>
      )}

      {/* Step: Results */}
      {step === 'results' && scanResult && (
        <div className="space-y-4 animate-slide-up">
          {/* Grade Summary */}
          <div className="bg-white rounded-rural p-4 border border-gray-100 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-green-50 rounded-full blur-3xl -z-10 -m-8 opacity-60"></div>
            <h3 className="text-gray-800 text-sm font-semibold mb-3 uppercase tracking-wider relative z-10">
              📊 {t('grade_result')}
            </h3>
            <div className="grid grid-cols-3 gap-3 relative z-10">
              {['A', 'B', 'C'].map((grade) => {
                const colors = { A: 'text-green-600', B: 'text-amber-500', C: 'text-red-500' };
                return (
                  <div key={grade} className="text-center">
                    <div className={`font-bold text-rural-xl ${colors[grade]}`}>
                      {scanResult.gradeDistribution.proportions[grade]}%
                    </div>
                    <div className="text-gray-600 text-sm font-medium">{t(`grade_${grade.toLowerCase()}`)}</div>
                    <div className="text-gray-500 text-xs mt-1">
                      ~{scanResult.gradeDistribution.weights[grade]} kg
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 pt-3 border-t border-gray-100 text-center text-gray-400 font-medium text-xs relative z-10">
              R_grade: {scanResult.gradeDistribution.R_grade} • {scanResult.gradeDistribution.totalDetections} items
            </div>
          </div>

          {/* Route Recommendations */}
          <div>
            <h3 className="text-gray-800 text-sm font-semibold mb-3 uppercase tracking-wider">
              🛣️ {t('best_route')}
            </h3>
            {isLoadingRoutes ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white rounded-rural p-4 border border-gray-100 shadow-sm flex items-center justify-between shimmer">
                    <div className="h-6 bg-gray-200 rounded w-1/3"></div>
                    <div className="h-8 bg-gray-200 rounded w-1/4"></div>
                  </div>
                ))}
              </div>
            ) : routes.length === 0 ? (
              <div className="bg-white rounded-rural p-6 border border-gray-100 text-center text-gray-500 shadow-sm">
                No routes found for this commodity in your district.
              </div>
            ) : (
              <div className="space-y-3">
                {routes.map((route, i) => (
                  <RouteCard
                    key={i}
                    route={route}
                    rank={i + 1}
                    selected={selectedRoute === route}
                    onSelect={setSelectedRoute}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Confirm Button */}
          {selectedRoute && (
            <button
              onClick={handleConfirmRoute}
              disabled={saving}
              className="w-full min-h-touch px-tap py-4 bg-gradient-to-r from-yp-600 to-yp-500 shadow-lg shadow-yp-500/25
                         text-white rounded-rural font-bold text-rural-lg
                         active:scale-95 transition-all animate-bounce-in
                         disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></span>
                  Saving...
                </span>
              ) : (
                `✅ ${t('confirm_route')}`
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Generate demo routes for offline mode.
 */
function generateOfflineRoutes(result) {
  const weight = result.totalWeight_kg || 1000;
  const rGrade = result.gradeDistribution.R_grade;

  return [
    {
      marketName: 'Local APMC Mandi',
      routeType: 'local_mandi',
      distance_km: 15,
      NVS: Math.round(rGrade * 22 * 100) / 100,
      Cf: 0.85,
      transitHours: 0.4,
      transportCost: Math.round(15 * 12 * weight / 1000),
      totalEstimatedIncome: Math.round(weight * 22 * rGrade),
      incomeByGrade: { A: Math.round(weight * 0.55 * 30), B: Math.round(weight * 0.3 * 22), C: Math.round(weight * 0.15 * 14) },
      spoilageRisk: 'LOW',
    },
    {
      marketName: 'District Market',
      routeType: 'district_mandi',
      distance_km: 180,
      NVS: Math.round(rGrade * 35 * 0.9 * 100) / 100,
      Cf: 0.85,
      transitHours: 4.5,
      transportCost: Math.round(180 * 12 * weight / 1000),
      totalEstimatedIncome: Math.round(weight * 35 * rGrade * 0.9),
      incomeByGrade: { A: Math.round(weight * 0.55 * 48), B: Math.round(weight * 0.3 * 35), C: Math.round(weight * 0.15 * 22) },
      spoilageRisk: 'MEDIUM',
    },
    {
      marketName: 'Export Hub',
      routeType: 'export',
      distance_km: 220,
      NVS: Math.round(rGrade * 52 * 0.8 * 100) / 100,
      Cf: 0.85,
      transitHours: 5.5,
      transportCost: Math.round(220 * 12 * weight / 1000),
      totalEstimatedIncome: Math.round(weight * 52 * rGrade * 0.8),
      incomeByGrade: { A: Math.round(weight * 0.55 * 70), B: Math.round(weight * 0.3 * 52), C: 0 },
      spoilageRisk: 'MEDIUM',
    },
  ];
}
