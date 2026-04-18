/**
 * Value Retention Target (VRT%)
 * VRT% = (Best Alternative Price / Original Export Target Price) × 100
 *
 * Goal: Find the highest-NVS route EXCLUDING the banned route type
 * and compute what fraction of the original expected income is preserved.
 */

function computeVRT(scan, bannedRouteType) {
  const allRoutes = scan.rankedRoutes || [];
  const originalRoute = scan.selectedRoute;

  if (!originalRoute) return { reroutedRoute: null, VRT: 0 };

  // Filter out the banned route type
  const alternatives = allRoutes.filter(r => r.routeType !== bannedRouteType);

  if (alternatives.length === 0) {
    // No alternatives — recommend cold storage as holding strategy
    return {
      reroutedRoute: {
        marketName: 'Cold Storage (Lasalgaon)',
        routeType: 'cold_storage',
        totalEstimatedIncome: Math.round(originalRoute.totalEstimatedIncome * 0.85),
        note: 'Hold 7-10 days. Monitor prices via YieldPath daily.',
        spoilageRisk: 'LOW',
        transitHours: 1,
      },
      VRT: 85,
    };
  }

  // Best alternative is top of filtered list (already sorted by NVS)
  const bestAlternative = alternatives[0];
  const VRT = Math.round(
    (bestAlternative.totalEstimatedIncome / originalRoute.totalEstimatedIncome) * 100
  );

  return {
    reroutedRoute: bestAlternative,
    VRT: Math.min(VRT, 100),
  };
}

module.exports = { computeVRT };
