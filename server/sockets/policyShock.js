const { Server } = require('socket.io');
const Scan = require('../models/Scan');
const PolicyShock = require('../models/PolicyShock');
const { computeVRT } = require('../engines/vrt');

let io;

function initPolicyShock(server) {
  io = new Server(server, {
    cors: { origin: '*' },
    transports: ['websocket', 'polling'], // polling fallback for 2G
  });

  io.on('connection', (socket) => {
    console.log('[Socket] Client connected:', socket.id);

    socket.on('subscribe_farmer', (farmerId) => {
      socket.join(`farmer_${farmerId}`);
      console.log(`[Socket] Farmer ${farmerId} subscribed`);

      // Catch-up: replay last 3 shocks on reconnect
      replayRecentShocks(socket);
    });

    socket.on('subscribe_district', (district) => {
      socket.join(`district_${district}`);
    });

    socket.on('disconnect', () => {
      console.log('[Socket] Client disconnected:', socket.id);
    });
  });

  return io;
}

async function replayRecentShocks(socket) {
  try {
    const recentShocks = await PolicyShock.find({ active: true })
      .sort({ createdAt: -1 })
      .limit(3)
      .lean();

    for (const shock of recentShocks) {
      socket.emit('policy_shock_catchup', shock);
    }
  } catch (err) {
    console.error('[Socket] Catch-up replay error:', err.message);
  }
}

/**
 * Fire a policy shock — reroute affected scans and notify farmers.
 */
async function firePolicyShock({ commodity, affectedRouteType, banType, issuedAt }) {
  console.log(`[PolicyShock] ${banType} ban on ${commodity} ${affectedRouteType} routes`);

  // Log the shock event
  const shockDoc = await PolicyShock.create({
    commodity,
    affectedRouteType,
    banType,
    issuedAt: new Date(issuedAt),
  });

  // Find affected scans (last 12 hours, synced, selected route = affected type)
  const affectedScans = await Scan.find({
    commodity,
    syncStatus: 'synced',
    policyShockApplied: false,
    'selectedRoute.routeType': affectedRouteType,
    scannedAt: { $gte: new Date(Date.now() - 12 * 3600000) },
  });

  let reroutedCount = 0;

  const reroutePromises = affectedScans.map(async (scan) => {
    const { reroutedRoute, VRT } = computeVRT(scan, affectedRouteType);

    await Scan.updateOne(
      { _id: scan._id },
      {
        policyShockApplied: true,
        reroutedAfterShock: true,
        selectedRoute: reroutedRoute,
      }
    );

    // Push real-time update to the specific farmer
    if (io) {
      io.to(`farmer_${scan.farmerId}`).emit('policy_shock', {
        type: 'EXPORT_BAN',
        commodity,
        banType,
        affectedRoute: affectedRouteType,
        newRoute: reroutedRoute,
        VRT_percent: VRT,
        message_hi: `⚠️ ${commodity} निर्यात प्रतिबंध। नया मार्ग: ${reroutedRoute?.marketName} (${VRT}% आय बचाई)`,
        message_mr: `⚠️ ${commodity} निर्यात बंदी। नवीन मार्ग: ${reroutedRoute?.marketName}`,
        message_en: `⚠️ ${commodity} export ban. New route: ${reroutedRoute?.marketName} (${VRT}% income retained)`,
        issuedAt,
      });
    }

    reroutedCount++;
    return { scanId: scan._id, VRT, reroutedTo: reroutedRoute?.marketName };
  });

  const results = await Promise.allSettled(reroutePromises);

  // Update shock doc with counts
  await PolicyShock.updateOne(
    { _id: shockDoc._id },
    { affectedScansCount: affectedScans.length, reroutedCount }
  );

  console.log(`[PolicyShock] Rerouted ${reroutedCount}/${affectedScans.length} scans`);
  return results;
}

function getIO() {
  return io;
}

module.exports = { initPolicyShock, firePolicyShock, getIO };
