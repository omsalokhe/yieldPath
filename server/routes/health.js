const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const PriceHistory = require('../models/PriceHistory');
const { getPriceWithFallback } = require('../scrapers/agmarknet');

// GET /api/health — System health check
router.get('/health', async (req, res) => {
  const mongoState = mongoose.connection.readyState;
  const states = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };

  let lastScrape = null;
  let priceAge = null;

  try {
    const latest = await PriceHistory.findOne().sort({ scrapedAt: -1 }).lean();
    if (latest) {
      lastScrape = latest.scrapedAt;
      priceAge = Math.round((Date.now() - latest.scrapedAt.getTime()) / 3600000 * 10) / 10;
    }
  } catch (err) {
    // Mongo may not be connected
  }

  res.json({
    status: mongoState === 1 ? 'healthy' : 'degraded',
    mongoConnected: mongoState === 1,
    mongoState: states[mongoState] || 'unknown',
    lastScrapeAt: lastScrape,
    priceAge_hours: priceAge,
    timestamp: new Date(),
    version: '1.0.0',
  });
});

// GET /api/health/prices — Price freshness per commodity
router.get('/health/prices', async (req, res) => {
  try {
    const results = [];
    const commodities = ['Tomato', 'Onion', 'Potato', 'Mango', 'Banana'];

    for (const commodity of commodities) {
      const latest = await PriceHistory.findOne({ commodity }).sort({ scrapedAt: -1 }).lean();
      results.push({
        commodity,
        hasData: !!latest,
        modalPrice: latest?.modalPrice || null,
        freshness: latest
          ? (Date.now() - latest.scrapedAt.getTime() < 4 * 3600000 ? 'fresh' : 'stale')
          : 'unavailable',
        lastUpdate: latest?.scrapedAt || null,
      });
    }

    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/prices?commodity=Tomato&market=Nashik
router.get('/prices', async (req, res) => {
  const { commodity, market, district } = req.query;

  if (!commodity) {
    return res.status(400).json({ error: 'commodity query param required' });
  }

  try {
    const result = await getPriceWithFallback(commodity, market || district || 'Nashik');
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/ping — Lightweight true-connectivity check (100 bytes)
router.head('/ping', (req, res) => res.sendStatus(200));
router.get('/ping', (req, res) => res.json({ ok: true }));

module.exports = router;
