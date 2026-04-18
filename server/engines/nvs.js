/**
 * Net Value Score (NVS) Engine with Certainty Factor
 *
 * NVS(r) = (P_net × R_grade) / (τ × λ_spoilage) × Cf
 *
 * Where:
 *   P_net       = modalPrice - transport_cost_per_kg
 *   R_grade     = grade_distribution_score (0.0–1.0, from YOLOv8 output)
 *   τ           = transit_hours (estimated from distance, avg rural speed 40km/h)
 *   λ_spoilage  = spoilage_rate_per_hour (commodity-specific, empirical)
 *   Cf          = certainty_factor (derived from YOLOv8 mean confidence)
 */

const SPOILAGE_RATES = {
  Tomato: 0.015,    // 1.5% mass loss per hour at ambient temp
  Onion: 0.005,
  Potato: 0.008,
  Mango: 0.020,
  Banana: 0.025,
};

const TRANSPORT_COST_PER_KM_PER_TON = 12; // ₹12/km/ton (rural Maharashtra avg)

// Fallback grade premium multipliers (used when live grade-specific prices unavailable)
const GRADE_PREMIUM_MULTIPLIERS = { A: 1.35, B: 1.0, C: 0.70 };

function computeCertaintyFactor(detections) {
  if (!detections || detections.length === 0) return 0.5;

  const meanConfidence = detections.reduce((sum, d) => sum + d.confidence, 0) / detections.length;

  if (meanConfidence >= 0.80) return 1.0;
  if (meanConfidence >= 0.65) return 0.85;
  if (meanConfidence >= 0.50) return 0.70;
  return 0.50;
}

function computeGradeDistribution(detections, totalWeight_kg) {
  const counts = { A: 0, B: 0, C: 0 };

  (detections || []).forEach(d => {
    if (d.class === 0) counts.A++;
    else if (d.class === 1) counts.B++;
    else counts.C++;
  });

  const total = counts.A + counts.B + counts.C || 1;

  // Weighted grade score: A=1.0, B=0.65, C=0.30
  const R_grade = (counts.A * 1.0 + counts.B * 0.65 + counts.C * 0.30) / total;

  // Estimated weight by grade (proportional split)
  const weights = {
    A: (counts.A / total) * totalWeight_kg,
    B: (counts.B / total) * totalWeight_kg,
    C: (counts.C / total) * totalWeight_kg,
  };

  return {
    R_grade,
    counts,
    weights,
    proportions: {
      A: counts.A / total,
      B: counts.B / total,
      C: counts.C / total,
    },
  };
}

function rankRoutes({ routes, gradeResult, commodity, detections, totalWeight_kg }) {
  const { R_grade, weights } = gradeResult;
  const Cf = computeCertaintyFactor(detections);
  const spoilageRate = SPOILAGE_RATES[commodity] || 0.010;

  const scored = routes.map(route => {
    const distanceKm = route.distance_km;
    const transitHours = distanceKm / 40; // avg rural speed
    const transportCost = (distanceKm * TRANSPORT_COST_PER_KM_PER_TON * totalWeight_kg) / 1000;

    const P_net = route.modalPrice - (transportCost / totalWeight_kg);
    const lambda_spoilage = 1 + (spoilageRate * transitHours);

    // Core NVS formula
    const NVS = (P_net * R_grade) / lambda_spoilage * Cf;

    // Grade-specific pricing (fall back to multipliers if no grade-specific price)
    const gradeAPremium = route.gradeAPremium || route.modalPrice * GRADE_PREMIUM_MULTIPLIERS.A;
    const gradeCDiscount = route.gradeCDiscount || route.modalPrice * GRADE_PREMIUM_MULTIPLIERS.C;

    const incomeByGrade = {
      A: weights.A * gradeAPremium,
      B: weights.B * route.modalPrice,
      C: weights.C * gradeCDiscount,
    };
    const totalEstimatedIncome = incomeByGrade.A + incomeByGrade.B + incomeByGrade.C;

    return {
      ...route,
      NVS: Math.round(NVS * 100) / 100,
      Cf,
      transitHours: Math.round(transitHours * 10) / 10,
      transportCost: Math.round(transportCost),
      totalEstimatedIncome: Math.round(totalEstimatedIncome),
      incomeByGrade: {
        A: Math.round(incomeByGrade.A),
        B: Math.round(incomeByGrade.B),
        C: Math.round(incomeByGrade.C),
      },
      spoilageRisk: transitHours > 6 ? 'HIGH' : transitHours > 3 ? 'MEDIUM' : 'LOW',
    };
  });

  // Sort by NVS descending; return top 3
  return scored.sort((a, b) => b.NVS - a.NVS).slice(0, 3);
}

module.exports = { rankRoutes, computeGradeDistribution, computeCertaintyFactor, SPOILAGE_RATES, GRADE_PREMIUM_MULTIPLIERS };
