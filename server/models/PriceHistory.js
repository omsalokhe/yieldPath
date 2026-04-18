const mongoose = require('mongoose');

const PriceHistorySchema = new mongoose.Schema({
  commodity: { type: String, required: true, index: true },
  state: { type: String, required: true },
  district: { type: String, required: true },
  market: { type: String, required: true, index: true },
  variety: { type: String, default: 'Other' },
  minPrice: { type: Number, default: 0 },
  maxPrice: { type: Number, default: 0 },
  modalPrice: { type: Number, required: true },
  scrapedAt: { type: Date, default: Date.now },
}, { timestamps: true });

// Compound index for aggregation queries
PriceHistorySchema.index({ commodity: 1, market: 1, scrapedAt: -1 });
// TTL: auto-delete records older than 30 days to save space
PriceHistorySchema.index({ scrapedAt: 1 }, { expireAfterSeconds: 2592000 });

module.exports = mongoose.model('PriceHistory', PriceHistorySchema);
