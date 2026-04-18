const express = require('express');
const router = express.Router();
const Scan = require('../models/Scan');
const { firePolicyShock } = require('../sockets/policyShock');

// POST /api/policy-shock — Webhook to trigger export ban
router.post('/', async (req, res) => {
  const { secret, ...shockData } = req.body;

  if (secret !== process.env.POLICY_SHOCK_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const results = await firePolicyShock(shockData);
    res.json({
      ok: true,
      rerouted: results.filter(r => r.status === 'fulfilled').length,
      total: results.length,
    });
  } catch (err) {
    console.error('[PolicyShock] Error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/corrections/count — How many corrections pending retraining
router.get('/corrections/count', async (req, res) => {
  try {
    const count = await Scan.countDocuments({
      'farmerFeedback.agreedWithGrade': false,
      'farmerFeedback.correctedGrade': { $exists: true },
    });

    res.json({
      pendingCorrections: count,
      retrainThreshold: 500,
      readyForRetrain: count >= 500,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
