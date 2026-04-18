const mongoose = require('mongoose');

const DetectionSchema = new mongoose.Schema({
  class: { type: Number, enum: [0, 1, 2] }, // 0=A, 1=B, 2=C
  confidence: { type: Number, min: 0, max: 1 },
  bbox: { x: Number, y: Number, width: Number, height: Number },
}, { _id: false });

const ScanSchema = new mongoose.Schema({
  // Offline-first: client generates this UUID before any network is available
  clientId: { type: String, required: true, unique: true, index: true },

  farmerId: { type: String, required: true, index: true },
  commodity: { type: String, required: true },
  totalWeight_kg: { type: Number, required: true },
  district: { type: String, required: true },
  state: { type: String, required: true },

  // Raw YOLOv8 output — stored verbatim for audit & retraining
  detections: [DetectionSchema],
  gradeDistribution: {
    A: { count: Number, weight_kg: Number, proportion: Number },
    B: { count: Number, weight_kg: Number, proportion: Number },
    C: { count: Number, weight_kg: Number, proportion: Number },
  },

  // NVS output
  rankedRoutes: [{ type: mongoose.Schema.Types.Mixed }],
  selectedRoute: { type: mongoose.Schema.Types.Mixed },
  certaintyFactor: Number,

  // Feedback loop: farmer confirms or corrects grade
  farmerFeedback: {
    agreedWithGrade: Boolean,
    correctedGrade: { A: Number, B: Number, C: Number },
    submittedAt: Date,
  },

  // Sync state machine
  syncStatus: {
    type: String,
    enum: ['pending_local', 'synced', 'sync_failed'],
    default: 'pending_local',
    index: true,
  },
  syncAttempts: { type: Number, default: 0 },
  syncedAt: Date,

  // Policy shock: if an export ban fires after scan but before sale
  policyShockApplied: { type: Boolean, default: false },
  reroutedAfterShock: { type: Boolean, default: false },

  scannedAt: { type: Date, default: Date.now, index: true },
}, { timestamps: true });

// Compound index for farmer history queries
ScanSchema.index({ farmerId: 1, scannedAt: -1 });
// TTL: auto-delete synced scans older than 90 days to stay within Atlas free tier (512MB)
ScanSchema.index(
  { syncedAt: 1 },
  { expireAfterSeconds: 7776000, partialFilterExpression: { syncStatus: 'synced' } }
);

module.exports = mongoose.model('Scan', ScanSchema);
