/**
 * MongoDB Atlas Free Tier Cleanup Script
 * Run via GitHub Actions cron: 0 2 * * * (2AM daily)
 * or manually: node scripts/mongoCleanup.js
 */

const mongoose = require('mongoose');
require('dotenv').config({ path: '../server/.env' });

async function cleanup() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/yieldpath';
  await mongoose.connect(uri);
  console.log('[Cleanup] Connected to MongoDB');

  const Scan = require('../server/models/Scan');

  // 1. Delete synced scans older than 90 days
  const ninetyDaysAgo = new Date(Date.now() - 90 * 86400000);
  const deleted = await Scan.deleteMany({
    syncStatus: 'synced',
    syncedAt: { $lt: ninetyDaysAgo },
  });
  console.log(`[Cleanup] Deleted ${deleted.deletedCount} old synced scans`);

  // 2. Archive detection arrays on scans older than 30 days
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000);
  const archived = await Scan.updateMany(
    {
      scannedAt: { $lt: thirtyDaysAgo },
      detections: { $exists: true, $not: { $size: 0 } },
    },
    { $set: { detections: [], archived: true } }
  );
  console.log(`[Cleanup] Archived ${archived.modifiedCount} scan detection arrays`);

  // 3. Report storage usage
  const stats = await mongoose.connection.db.stats();
  const usageMB = (stats.dataSize / 1024 / 1024).toFixed(2);
  console.log(`[Cleanup] Current DB size: ${usageMB} MB / 512 MB`);

  await mongoose.disconnect();
  console.log('[Cleanup] Done');
}

cleanup().catch((err) => {
  console.error('[Cleanup] Fatal:', err);
  process.exit(1);
});
