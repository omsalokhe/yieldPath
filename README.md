# YieldPath 🌾

**Real-time decision engine for India's agricultural economy.**

YieldPath helps farmers make optimal selling decisions by combining edge AI produce grading (YOLOv8-Nano), real-time market prices (AgMarkNet), and an intelligent routing engine (NVS) — all designed for ₹6,000 phones on 2G networks.

## Architecture

```
client/   → React + Vite + Tailwind (offline-first PWA)
server/   → Node.js + Express + Socket.io + MongoDB
```

## Quick Start

```bash
# Install all dependencies
npm run install:all

# Run both client and server in development
npm run dev

# Or run individually
npm run dev:client   # http://localhost:5173
npm run dev:server   # http://localhost:4000
```

## Environment Variables

Copy the example files and fill in your credentials:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

## Three Cardinal Rules

1. If it fails offline, it is not a feature — it is a liability.
2. If it costs money at scale, we do not build it that way.
3. If a farmer in Nashik cannot use it in Marathi, it does not ship.
