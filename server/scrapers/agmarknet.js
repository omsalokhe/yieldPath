const axios = require('axios');
const cheerio = require('cheerio');

const TARGET_COMMODITIES = ['Tomato', 'Onion', 'Potato', 'Mango', 'Banana'];
const TARGET_STATES = ['Maharashtra', 'Karnataka', 'Uttar Pradesh'];
const STALE_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours

/**
 * Scrape AgMarkNet for commodity prices.
 * AgMarkNet uses a POST-based form — replicate it exactly.
 */
async function scrapeAgMarkNet(commodity, state) {
  const formData = new URLSearchParams({
    commodity,
    state,
    district: 'ALL',
    market: 'ALL',
    date: new Date().toLocaleDateString('en-IN'),
  });

  try {
    const response = await axios.post(
      process.env.AGMARKNET_BASE_URL || 'https://agmarknet.gov.in/SearchCommodity.aspx',
      formData.toString(),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'Mozilla/5.0 (compatible; YieldPath/1.0)',
        },
        timeout: 15000,
      }
    );

    const $ = cheerio.load(response.data);
    const results = [];

    $('#cphBody_GridPriceData tr').each((i, row) => {
      if (i === 0) return; // skip header
      const cells = $(row).find('td');
      if (cells.length < 7) return;

      results.push({
        state: $(cells[0]).text().trim(),
        district: $(cells[1]).text().trim(),
        market: $(cells[2]).text().trim(),
        commodity: $(cells[3]).text().trim(),
        variety: $(cells[4]).text().trim(),
        minPrice: parseFloat($(cells[5]).text().trim()) || 0,
        maxPrice: parseFloat($(cells[6]).text().trim()) || 0,
        modalPrice: parseFloat($(cells[7]).text().trim()) || 0,
        scrapedAt: new Date(),
      });
    });

    return { success: true, data: results };
  } catch (err) {
    console.error(`[Scraper] Failed to scrape ${commodity}/${state}:`, err.message);
    return { success: false, error: err.message, data: [] };
  }
}

/**
 * Stale data fallback strategy:
 * 1. MongoDB price history (< 4 hours) → serve with staleness flag
 * 2. 7-day average from MongoDB → serve with "historical" flag
 * 3. Never return null. Always return something with a confidence label.
 */
async function getPriceWithFallback(commodity, market) {
  const PriceHistory = require('../models/PriceHistory');

  // Attempt 1: Recent price (< 4 hours old)
  const recentPrice = await PriceHistory.findOne({
    commodity,
    market,
    scrapedAt: { $gte: new Date(Date.now() - STALE_TTL_MS) },
  }).sort({ scrapedAt: -1 });

  if (recentPrice) {
    const ageMs = Date.now() - recentPrice.scrapedAt.getTime();
    return {
      modalPrice: recentPrice.modalPrice,
      minPrice: recentPrice.minPrice,
      maxPrice: recentPrice.maxPrice,
      freshness: 'live',
      staleness_hours: Math.round(ageMs / 3600000 * 10) / 10,
      confidence: 0.95,
    };
  }

  // Attempt 2: 7-day average
  const history = await PriceHistory.aggregate([
    {
      $match: {
        commodity,
        market,
        scrapedAt: { $gte: new Date(Date.now() - 7 * 86400000) },
      },
    },
    {
      $group: {
        _id: null,
        avgModal: { $avg: '$modalPrice' },
        avgMin: { $avg: '$minPrice' },
        avgMax: { $avg: '$maxPrice' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (history.length > 0) {
    return {
      modalPrice: Math.round(history[0].avgModal),
      minPrice: Math.round(history[0].avgMin),
      maxPrice: Math.round(history[0].avgMax),
      freshness: 'historical_7d',
      confidence: 0.6,
      data_points: history[0].count,
    };
  }

  return { modalPrice: null, freshness: 'unavailable', confidence: 0 };
}

/**
 * Run full scrape for all commodity/state combinations.
 * Saves results to MongoDB PriceHistory.
 */
async function runFullScrape() {
  const PriceHistory = require('../models/PriceHistory');
  let totalRecords = 0;
  let failures = 0;

  for (const commodity of TARGET_COMMODITIES) {
    for (const state of TARGET_STATES) {
      console.log(`[Scraper] Scraping ${commodity} in ${state}...`);
      const result = await scrapeAgMarkNet(commodity, state);

      if (result.success && result.data.length > 0) {
        await PriceHistory.insertMany(result.data, { ordered: false }).catch(() => {});
        totalRecords += result.data.length;
        console.log(`[Scraper] Got ${result.data.length} records for ${commodity}/${state}`);
      } else {
        failures++;
        console.warn(`[Scraper] No data for ${commodity}/${state}: ${result.error || 'empty'}`);
      }

      // Rate-limit: 2 second delay between requests (be polite to gov site)
      await new Promise(r => setTimeout(r, 2000));
    }
  }

  console.log(`[Scraper] Complete. Records: ${totalRecords}, Failures: ${failures}`);
  return { totalRecords, failures };
}

// CLI support: node scrapers/agmarknet.js --run-now
if (require.main === module) {
  const mongoose = require('mongoose');
  require('dotenv').config();

  (async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('[Scraper] Connected to MongoDB');
    const result = await runFullScrape();
    console.log('[Scraper] Result:', result);
    await mongoose.disconnect();
    process.exit(0);
  })().catch(err => {
    console.error('[Scraper] Fatal:', err);
    process.exit(1);
  });
}

module.exports = { scrapeAgMarkNet, getPriceWithFallback, runFullScrape, TARGET_COMMODITIES, TARGET_STATES };
