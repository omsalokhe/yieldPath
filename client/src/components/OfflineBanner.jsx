import { useEffect, useState } from 'react';
import { backgroundSync, getPendingCount } from '../db/offlineStore';
import { vibrate, HapticPatterns } from '../utils/haptics';
import { t } from '../i18n';
import { useConnectivity } from '../hooks/useAppHooks';

export default function OfflineBanner() {
  const { isOnline } = useConnectivity();
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const goOnline = async () => {
      vibrate(HapticPatterns.SYNC_SUCCESS);
      setSyncing(true);
      await backgroundSync();
      setSyncing(false);
      const count = await getPendingCount();
      setPendingCount(count);
    };

    if (isOnline) {
      goOnline();
    }

    // Poll pending count every 30 seconds
    const interval = setInterval(async () => {
      const count = await getPendingCount();
      setPendingCount(count);
    }, 30000);

    // Initial check
    getPendingCount().then(setPendingCount);

    return () => clearInterval(interval);
  }, [isOnline]);

  if (isOnline && pendingCount === 0 && !syncing) return null;

  return (
    <div
      className={`fixed bottom-16 left-0 right-0 z-50 px-4 py-3 text-center text-sm font-semibold transition-all duration-300 ${
        isOnline
          ? 'bg-yp-800 text-yp-200'
          : 'bg-red-900 text-red-200'
      }`}
    >
      {syncing ? (
        <span className="flex items-center justify-center gap-2">
          <span className="animate-spin w-4 h-4 border-2 border-yp-400 border-t-transparent rounded-full"></span>
          {t('sync_pending')}
        </span>
      ) : isOnline ? (
        `✓ ${t('sync_pending')} (${pendingCount})`
      ) : (
        `📵 ${t('offline_mode')}`
      )}
    </div>
  );
}
