import Dexie from 'dexie';
import { v4 as uuidv4 } from 'uuid';

export const db = new Dexie('YieldPathOffline');

db.version(1).stores({
  scans: 'clientId, farmerId, syncStatus, scannedAt',
  priceCache: 'key, commodity, market, cachedAt',
  routes: 'id, commodity, district',
});

const MAX_LOCAL_SCANS = 50;

/**
 * Save scan immediately to IndexedDB, then attempt server sync.
 * Offline-first: works even with zero connectivity.
 */
export async function saveScanOfflineFirst(scanData) {
  const clientId = uuidv4();
  const scan = {
    ...scanData,
    clientId,
    syncStatus: 'pending_local',
    syncAttempts: 0,
    scannedAt: new Date().toISOString(),
  };

  // Enforce max local records cap
  const count = await db.scans.count();
  if (count >= MAX_LOCAL_SCANS) {
    // Delete oldest synced scan first
    const oldest = await db.scans
      .where('syncStatus').equals('synced')
      .sortBy('scannedAt');
    if (oldest.length > 0) {
      await db.scans.delete(oldest[0].clientId);
    }
  }

  await db.scans.add(scan);

  // Fire-and-forget sync attempt
  syncToServer(clientId).catch(() => {
    console.log('[Offline] Scan saved locally, will sync when connected.');
  });

  return { clientId, scan };
}

/**
 * Background sync: runs every 30 seconds when online.
 */
export async function backgroundSync() {
  if (!navigator.onLine) return { synced: 0 };

  const pendingScans = await db.scans
    .where('syncStatus').equals('pending_local')
    .toArray();

  let synced = 0;
  for (const scan of pendingScans) {
    const success = await syncToServer(scan.clientId);
    if (success) synced++;
  }

  return { synced, total: pendingScans.length };
}

async function syncToServer(clientId) {
  const scan = await db.scans.get(clientId);
  if (!scan) return false;

  try {
    const apiBase = import.meta.env.VITE_API_BASE || 'http://localhost:4000/api';
    const res = await fetch(`${apiBase}/scans`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(scan),
    });

    if (res.ok) {
      const result = await res.json();
      await db.scans.update(clientId, {
        syncStatus: 'synced',
        syncedAt: new Date().toISOString(),
        rankedRoutes: result.rankedRoutes || scan.rankedRoutes,
      });

      // After sync, purge heavy detection data to save storage
      await db.scans.update(clientId, { detections: [] });
      return true;
    } else {
      await db.scans.update(clientId, {
        syncStatus: 'sync_failed',
        syncAttempts: (scan.syncAttempts || 0) + 1,
      });
      return false;
    }
  } catch {
    await db.scans.update(clientId, {
      syncStatus: 'sync_failed',
      syncAttempts: (scan.syncAttempts || 0) + 1,
    });
    return false;
  }
}

/**
 * Get pending scan count for UI indicator.
 */
export async function getPendingCount() {
  return db.scans.where('syncStatus').equals('pending_local').count();
}

/**
 * Get all scans for a farmer (local).
 */
export async function getLocalScans(farmerId) {
  return db.scans
    .where('farmerId').equals(farmerId)
    .reverse()
    .sortBy('scannedAt');
}

/**
 * Estimate storage usage.
 */
export async function getStorageEstimate() {
  if ('storage' in navigator && 'estimate' in navigator.storage) {
    const est = await navigator.storage.estimate();
    return {
      usage: est.usage || 0,
      quota: est.quota || 0,
      percent: Math.round(((est.usage || 0) / (est.quota || 1)) * 100),
    };
  }
  return { usage: 0, quota: 0, percent: 0 };
}
