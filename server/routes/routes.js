const express = require('express');
const router = express.Router();
const Route = require('../models/Route');
const { rankRoutes, computeGradeDistribution, computeCertaintyFactor } = require('../engines/nvs');

// GET /api/routes?commodity=Tomato&district=Nashik&gradeA=60&gradeB=30&gradeC=10&totalKg=2000
router.get('/', async (req, res) => {
  try {
    const { commodity, district, gradeA, gradeB, gradeC, totalKg } = req.query;

    if (!commodity || !district) {
      return res.status(400).json({ error: 'commodity and district required' });
    }

    const totalWeight_kg = parseFloat(totalKg) || 1000;

    // Build mock detections from grade percentages if no raw detections
    const pctA = parseFloat(gradeA) || 50;
    const pctB = parseFloat(gradeB) || 30;
    const pctC = parseFloat(gradeC) || 20;
    const total = 100;

    const detections = [];
    for (let i = 0; i < Math.round(pctA); i++) detections.push({ class: 0, confidence: 0.85 });
    for (let i = 0; i < Math.round(pctB); i++) detections.push({ class: 1, confidence: 0.75 });
    for (let i = 0; i < Math.round(pctC); i++) detections.push({ class: 2, confidence: 0.65 });

    const gradeResult = computeGradeDistribution(detections, totalWeight_kg);

    // Find matching routes
    let availableRoutes = await Route.find({
      commodity: commodity,
      district: district,
      isActive: true,
    }).lean();

    // Fallback: If no district match, just find any routes for this commodity
    if (availableRoutes.length === 0) {
      availableRoutes = await Route.find({
        commodity: commodity,
        isActive: true,
      }).lean();
    }

    if (availableRoutes.length === 0) {
      return res.json({
        ranked: [],
        gradeResult,
        message: 'No routes found for this commodity. Seed route data first.',
      });
    }

    const ranked = rankRoutes({
      routes: availableRoutes,
      gradeResult,
      commodity,
      detections,
      totalWeight_kg,
    });

    res.json({ ranked, gradeResult, Cf: computeCertaintyFactor(detections) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/routes/seed — Seed initial route data (admin/dev use)
router.post('/seed', async (req, res) => {
  try {
    const seedData = getSeedRoutes();
    await Route.deleteMany({});
    await Route.insertMany(seedData);
    res.json({ ok: true, seeded: seedData.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function getSeedRoutes() {
  return [
    // Tomato routes — Nashik district
    {
      marketName: 'Lasalgaon APMC',
      district: 'Nashik',
      state: 'Maharashtra',
      commodity: 'Tomato',
      routeType: 'local_mandi',
      distance_km: 15,
      modalPrice: 22,
      gradeAPremium: 30,
      gradeCDiscount: 14,
      buyerName: 'Ravi Traders',
      paymentTerms: 'immediate',
    },
    {
      marketName: 'Vashi APMC (Mumbai)',
      district: 'Nashik',
      state: 'Maharashtra',
      commodity: 'Tomato',
      routeType: 'district_mandi',
      distance_km: 180,
      modalPrice: 35,
      gradeAPremium: 48,
      gradeCDiscount: 22,
      buyerName: 'Mumbai Fresh Pvt Ltd',
      paymentTerms: '3-day',
    },
    {
      marketName: 'Export Hub (JNPT)',
      district: 'Nashik',
      state: 'Maharashtra',
      commodity: 'Tomato',
      routeType: 'export',
      distance_km: 220,
      modalPrice: 52,
      gradeAPremium: 70,
      gradeCDiscount: 0,
      buyerName: 'Agrocel Industries',
      paymentTerms: '7-day',
    },
    {
      marketName: 'Cold Storage (Lasalgaon)',
      district: 'Nashik',
      state: 'Maharashtra',
      commodity: 'Tomato',
      routeType: 'cold_storage',
      distance_km: 12,
      modalPrice: 28,
      gradeAPremium: 38,
      gradeCDiscount: 18,
      buyerName: 'Lasalgaon Cold Chain',
      paymentTerms: 'on-release',
    },
    // Onion routes — Nashik
    {
      marketName: 'Lasalgaon Onion Market',
      district: 'Nashik',
      state: 'Maharashtra',
      commodity: 'Onion',
      routeType: 'local_mandi',
      distance_km: 10,
      modalPrice: 18,
      gradeAPremium: 25,
      gradeCDiscount: 12,
      buyerName: 'Nashik Onion Coop',
      paymentTerms: 'immediate',
    },
    {
      marketName: 'Pune APMC',
      district: 'Nashik',
      state: 'Maharashtra',
      commodity: 'Onion',
      routeType: 'district_mandi',
      distance_km: 210,
      modalPrice: 24,
      gradeAPremium: 32,
      gradeCDiscount: 15,
      buyerName: 'Pune Vegetable Market',
      paymentTerms: '2-day',
    },
    {
      marketName: 'Export (Dubai)',
      district: 'Nashik',
      state: 'Maharashtra',
      commodity: 'Onion',
      routeType: 'export',
      distance_km: 250,
      modalPrice: 45,
      gradeAPremium: 60,
      gradeCDiscount: 0,
      buyerName: 'Gulf Agro Export',
      paymentTerms: '14-day',
    },
    // Mango routes — Ratnagiri
    {
      marketName: 'Ratnagiri APMC',
      district: 'Ratnagiri',
      state: 'Maharashtra',
      commodity: 'Mango',
      routeType: 'local_mandi',
      distance_km: 8,
      modalPrice: 55,
      gradeAPremium: 80,
      gradeCDiscount: 30,
      buyerName: 'Ratnagiri Mango FPO',
      paymentTerms: 'immediate',
    },
    {
      marketName: 'Mumbai Crawford Market',
      district: 'Ratnagiri',
      state: 'Maharashtra',
      commodity: 'Mango',
      routeType: 'district_mandi',
      distance_km: 340,
      modalPrice: 85,
      gradeAPremium: 120,
      gradeCDiscount: 45,
      buyerName: 'Mumbai Fruit Association',
      paymentTerms: '3-day',
    },
    // Potato — UP
    {
      marketName: 'Agra Mandi',
      district: 'Agra',
      state: 'Uttar Pradesh',
      commodity: 'Potato',
      routeType: 'local_mandi',
      distance_km: 12,
      modalPrice: 14,
      gradeAPremium: 18,
      gradeCDiscount: 9,
      buyerName: 'Agra Potato Traders',
      paymentTerms: 'immediate',
    },
    {
      marketName: 'Delhi Azadpur',
      district: 'Agra',
      state: 'Uttar Pradesh',
      commodity: 'Potato',
      routeType: 'district_mandi',
      distance_km: 230,
      modalPrice: 20,
      gradeAPremium: 26,
      gradeCDiscount: 13,
      buyerName: 'Azadpur Wholesale',
      paymentTerms: '2-day',
    },
    // Banana — Karnataka
    {
      marketName: 'Hubli APMC',
      district: 'Dharwad',
      state: 'Karnataka',
      commodity: 'Banana',
      routeType: 'local_mandi',
      distance_km: 20,
      modalPrice: 16,
      gradeAPremium: 22,
      gradeCDiscount: 10,
      buyerName: 'Hubli Fruit Market',
      paymentTerms: 'immediate',
    },
    {
      marketName: 'Bangalore Yeshwantpur',
      district: 'Dharwad',
      state: 'Karnataka',
      commodity: 'Banana',
      routeType: 'district_mandi',
      distance_km: 420,
      modalPrice: 25,
      gradeAPremium: 34,
      gradeCDiscount: 16,
      buyerName: 'Bangalore Fruit Traders',
      paymentTerms: '3-day',
    },
  ];
}

module.exports = router;
