import { t } from '../i18n';

const RISK_COLORS = {
  LOW: 'text-green-700',
  MEDIUM: 'text-amber-700',
  HIGH: 'text-red-700',
};

const RISK_BG = {
  LOW: 'bg-green-50 border-green-200',
  MEDIUM: 'bg-amber-50 border-amber-200',
  HIGH: 'bg-red-50 border-red-200',
};

export default function RouteCard({ route, rank, onSelect, selected }) {
  const riskKey = (route.spoilageRisk || 'LOW').toUpperCase();

  return (
    <div
      onClick={() => onSelect?.(route)}
      className={`rounded-rural p-4 border cursor-pointer transition-all duration-300 ${
        selected
          ? 'border-yp-500 bg-green-50 scale-[1.02] shadow-lg shadow-yp-500/10 ring-2 ring-yp-500/20'
          : 'border-gray-200 bg-white hover:border-yp-300 shadow-sm hover:shadow-md'
      }`}
    >
      {/* Rank Badge + Market Name */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg shadow-sm ${
            rank === 1 ? 'bg-gradient-to-br from-yp-500 to-yp-600 text-white' : rank === 2 ? 'bg-gray-200 text-gray-700' : 'bg-gray-100 text-gray-500'
          }`}>
            #{rank}
          </div>
          <div>
            <h3 className="text-gray-900 font-bold text-rural-base leading-tight">
              {route.marketName}
            </h3>
            <span className="text-gray-500 text-sm font-medium">
              {route.routeType?.replace('_', ' ')} • {route.distance_km} {t('km')}
            </span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-yp-600 font-bold text-rural-lg">
            ₹{route.totalEstimatedIncome?.toLocaleString('en-IN')}
          </div>
          <div className="text-gray-500 text-xs font-semibold uppercase tracking-wide">{t('total_income')}</div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-2 mb-3">
        <div className="bg-gray-50 border border-gray-100 rounded-xl p-2 text-center">
          <div className="text-gray-800 font-semibold text-sm">
            {route.NVS}
          </div>
          <div className="text-gray-500 text-xs">{t('nvs_score')}</div>
        </div>
        <div className="bg-gray-50 border border-gray-100 rounded-xl p-2 text-center">
          <div className="text-gray-800 font-semibold text-sm">
            {route.transitHours} {t('hours')}
          </div>
          <div className="text-gray-500 text-xs">{t('transit_time')}</div>
        </div>
        <div className={`rounded-xl p-2 text-center border ${RISK_BG[riskKey]}`}>
          <div className={`font-semibold text-sm ${RISK_COLORS[riskKey]}`}>
            {t(riskKey.toLowerCase())}
          </div>
          <div className="text-gray-500 text-xs">{t('spoilage_risk')}</div>
        </div>
      </div>

      {/* Income Breakdown */}
      {route.incomeByGrade && (
        <div className="flex gap-2 text-xs font-semibold">
          <span className="bg-green-50 border border-green-200 text-green-700 px-2 py-1 rounded-lg">
            A: ₹{route.incomeByGrade.A?.toLocaleString('en-IN')}
          </span>
          <span className="bg-amber-50 border border-amber-200 text-amber-700 px-2 py-1 rounded-lg">
            B: ₹{route.incomeByGrade.B?.toLocaleString('en-IN')}
          </span>
          <span className="bg-red-50 border border-red-200 text-red-700 px-2 py-1 rounded-lg">
            C: ₹{route.incomeByGrade.C?.toLocaleString('en-IN')}
          </span>
        </div>
      )}

      {/* Transport Cost */}
      <div className="mt-3 pt-3 border-t border-gray-100 flex justify-between text-xs font-medium text-gray-500">
        <span>{t('transport_cost')}: ₹{route.transportCost?.toLocaleString('en-IN')}</span>
        <span>{t('certainty')}: {Math.round((route.Cf || 0) * 100)}%</span>
      </div>
    </div>
  );
}
