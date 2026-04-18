import { usePolicyShockStore } from '../store/policyShockStore';
import { t } from '../i18n';
import { useLanguage } from '../hooks/useAppHooks';

export default function PolicyShockAlert() {
  const lang = useLanguage();
  const shockAlert = usePolicyShockStore(s => s.shockAlert);
  const clearShock = usePolicyShockStore(s => s.clearShock);

  if (!shockAlert) return null;

  const message = lang === 'mr'
    ? shockAlert.message_mr
    : lang === 'hi'
    ? shockAlert.message_hi
    : shockAlert.message_en;

  return (
    <div className="fixed inset-0 z-[9999] bg-black/70 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-red-950 border-2 border-red-500 rounded-rural p-6 max-w-sm w-full animate-bounce-in">
        {/* Alert Header */}
        <div className="flex items-center gap-3 mb-4">
          <span className="text-4xl">⚠️</span>
          <h2 className="text-red-200 font-bold text-rural-lg">
            {t('policy_shock_title')}
          </h2>
        </div>

        {/* Message */}
        <p className="text-red-100 text-rural-base mb-4 leading-relaxed">
          {message}
        </p>

        {/* New Route Info */}
        {shockAlert.newRoute && (
          <div className="bg-red-900/50 rounded-xl p-4 mb-4 border border-red-800">
            <div className="text-red-300 text-sm mb-1 uppercase tracking-wider">
              {t('best_route')}
            </div>
            <div className="text-white font-bold text-rural-lg">
              {shockAlert.newRoute.marketName}
            </div>
            {shockAlert.VRT_percent && (
              <div className="text-yp-400 text-sm mt-1 font-semibold">
                {shockAlert.VRT_percent}% income retained
              </div>
            )}
          </div>
        )}

        {/* Dismiss */}
        <button
          onClick={clearShock}
          className="w-full min-h-touch px-tap py-3 bg-red-700 hover:bg-red-600
                     text-white rounded-rural font-bold text-rural-base
                     active:opacity-80 transition-opacity"
        >
          ✓ {t('confirm_route')}
        </button>
      </div>
    </div>
  );
}
