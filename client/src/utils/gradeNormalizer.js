/**
 * Takes raw detection array and total weight, returns normalized grade distribution.
 * Used by both client (real-time display) and server (NVS calculation).
 */
export function normalizeGradeDistribution(detections, totalWeight_kg) {
  const confident = (detections || []).filter(d => d.confidence >= 0.45);

  const counts = confident.reduce((acc, d) => {
    const grade = ['A', 'B', 'C'][d.class] || 'C';
    acc[grade] = (acc[grade] || 0) + 1;
    return acc;
  }, { A: 0, B: 0, C: 0 });

  const total = counts.A + counts.B + counts.C || 1;

  const proportions = {
    A: counts.A / total,
    B: counts.B / total,
    C: counts.C / total,
  };

  const weights = {
    A: Math.round(proportions.A * totalWeight_kg),
    B: Math.round(proportions.B * totalWeight_kg),
    C: Math.round(proportions.C * totalWeight_kg),
  };

  // Weighted quality score [0,1] — the R_grade in NVS formula
  const R_grade = proportions.A * 1.0 + proportions.B * 0.65 + proportions.C * 0.30;

  return {
    counts,
    proportions: {
      A: Math.round(proportions.A * 100),
      B: Math.round(proportions.B * 100),
      C: Math.round(proportions.C * 100),
    },
    weights,
    R_grade: Math.round(R_grade * 1000) / 1000,
    totalDetections: total,
    filteredLowConf: (detections || []).length - confident.length,
  };
}
