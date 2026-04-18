const mongoose = require('mongoose');

const RouteSchema = new mongoose.Schema({
  marketName: { type: String, required: true },
  district: { type: String, required: true, index: true },
  state: { type: String, required: true },
  commodity: { type: String, required: true, index: true },
  routeType: {
    type: String,
    enum: ['local_mandi', 'district_mandi', 'export', 'cold_storage', 'processor'],
    required: true,
  },
  distance_km: { type: Number, required: true },

  // Price data — updated periodically from scraper
  modalPrice: { type: Number, default: 0 },
  gradeAPremium: { type: Number, default: 0 },
  gradeCDiscount: { type: Number, default: 0 },

  // Grade premium multipliers (FPO-configurable)
  premiumMultipliers: {
    A: { type: Number, default: 1.35 },
    B: { type: Number, default: 1.0 },
    C: { type: Number, default: 0.70 },
  },

  // Buyer info
  buyerName: String,
  buyerPhone: String,
  paymentTerms: { type: String, default: 'immediate' },

  // Metadata
  isActive: { type: Boolean, default: true },
  lastVerified: { type: Date, default: Date.now },
}, { timestamps: true });

RouteSchema.index({ commodity: 1, district: 1, isActive: 1 });

module.exports = mongoose.model('Route', RouteSchema);
