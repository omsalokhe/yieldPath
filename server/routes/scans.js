const express = require('express');
const router = express.Router();
const Scan = require('../models/Scan');
const Route = require('../models/Route');
const { rankRoutes, computeGradeDistribution, computeCertaintyFactor } = require('../engines/nvs');

// POST /api/scans — Save scan (offline-synced from client)
router.post('/', async (req, res) => {
  try {
    const scanData = req.body;

    // Check for duplicate (idempotent sync)
    const existing = await Scan.findOne({ clientId: scanData.clientId });
    if (existing) {
      return res.json({ ok: true, duplicate: true, id: existing._id });
    }

    // If detections are present, compute grade distribution and find routes
    if (scanData.detections && scanData.detections.length > 0) {
      const gradeResult = computeGradeDistribution(scanData.detections, scanData.totalWeight_kg);
      scanData.gradeDistribution = {
        A: { count: gradeResult.counts.A, weight_kg: gradeResult.weights.A, proportion: gradeResult.proportions.A },
        B: { count: gradeResult.counts.B, weight_kg: gradeResult.weights.B, proportion: gradeResult.proportions.B },
        C: { count: gradeResult.counts.C, weight_kg: gradeResult.weights.C, proportion: gradeResult.proportions.C },
      };
      scanData.certaintyFactor = computeCertaintyFactor(scanData.detections);

      // Find matching routes and rank
      const availableRoutes = await Route.find({
        commodity: scanData.commodity,
        district: scanData.district,
        isActive: true,
      }).lean();

      if (availableRoutes.length > 0) {
        scanData.rankedRoutes = rankRoutes({
          routes: availableRoutes,
          gradeResult,
          commodity: scanData.commodity,
          detections: scanData.detections,
          totalWeight_kg: scanData.totalWeight_kg,
        });
        scanData.selectedRoute = scanData.rankedRoutes[0];
      }
    }

    scanData.syncStatus = 'synced';
    scanData.syncedAt = new Date();

    const scan = new Scan(scanData);
    await scan.save();

    res.status(201).json({ ok: true, id: scan._id, rankedRoutes: scanData.rankedRoutes });
  } catch (err) {
    console.error('[Scans] Save error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/scans/:farmerId — Get farmer's last 10 scans
router.get('/:farmerId', async (req, res) => {
  try {
    const scans = await Scan.find({ farmerId: req.params.farmerId })
      .sort({ scannedAt: -1 })
      .limit(10)
      .select('-detections') // Exclude heavy detection array from list queries
      .lean();

    res.json(scans);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/scans/detail/:clientId — Get full scan detail including detections
router.get('/detail/:clientId', async (req, res) => {
  try {
    const scan = await Scan.findOne({ clientId: req.params.clientId }).lean();
    if (!scan) return res.status(404).json({ error: 'Scan not found' });
    res.json(scan);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/scans/:clientId/feedback — Submit grade correction
router.patch('/:clientId/feedback', async (req, res) => {
  try {
    const { agreedWithGrade, correctedGrade } = req.body;

    const scan = await Scan.findOneAndUpdate(
      { clientId: req.params.clientId },
      {
        farmerFeedback: {
          agreedWithGrade,
          correctedGrade: correctedGrade || null,
          submittedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!scan) return res.status(404).json({ error: 'Scan not found' });
    res.json({ ok: true, feedback: scan.farmerFeedback });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
