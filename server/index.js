require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const mongoose = require('mongoose');
const { initPolicyShock } = require('./sockets/policyShock');

const app = express();
const server = http.createServer(app);

// ─── Middleware ───────────────────────────────────────
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Routes ──────────────────────────────────────────
app.use('/api', require('./routes/health'));
app.use('/api/scans', require('./routes/scans'));
app.use('/api/routes', require('./routes/routes'));
app.use('/api/policy-shock', require('./routes/policyShock'));

// ─── Socket.io ───────────────────────────────────────
initPolicyShock(server);

// ─── MongoDB Connection ──────────────────────────────
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/yieldpath';

mongoose
  .connect(MONGODB_URI)
  .then(() => console.log('[MongoDB] Connected successfully'))
  .catch((err) => {
    console.warn('[MongoDB] Connection failed:', err.message);
    console.warn('[MongoDB] Running in degraded mode — API will work but data won\'t persist');
  });

mongoose.connection.on('error', (err) => {
  console.error('[MongoDB] Error:', err.message);
});

mongoose.connection.on('disconnected', () => {
  console.warn('[MongoDB] Disconnected. Attempting reconnect...');
});

// ─── Start Server ────────────────────────────────────
const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════════╗
  ║     🌾 YieldPath Server v1.0.0          ║
  ║     Port: ${PORT}                          ║
  ║     Env:  ${process.env.NODE_ENV || 'development'}                ║
  ╚══════════════════════════════════════════╝
  `);
});

module.exports = { app, server };
