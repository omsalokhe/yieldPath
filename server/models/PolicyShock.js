const mongoose = require('mongoose');

const PolicyShockSchema = new mongoose.Schema({
  commodity: { type: String, required: true },
  affectedRouteType: { type: String, required: true },
  banType: { type: String, required: true },
  issuedAt: { type: Date, required: true },
  affectedScansCount: { type: Number, default: 0 },
  reroutedCount: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
}, { timestamps: true });

// TTL: auto-delete after 24 hours for catch-up replay
PolicyShockSchema.index({ createdAt: 1 }, { expireAfterSeconds: 86400 });
PolicyShockSchema.index({ commodity: 1, active: 1 });

module.exports = mongoose.model('PolicyShock', PolicyShockSchema);
