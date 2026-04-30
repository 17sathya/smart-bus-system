const express    = require('express');
const mongoose   = require('mongoose');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const http       = require('http');
const WebSocket  = require('ws');
const rateLimit  = require('express-rate-limit');
require('dotenv').config();

const busRoutes        = require('./routes/buses');
const predictionRoutes = require('./routes/predictions');
const alertRoutes      = require('./routes/alerts');
const authRoutes       = require('./routes/auth');
const analyticsRoutes  = require('./routes/analytics');

const { initKafkaConsumer } = require('./kafka/consumer');
const { startBusSimulator  } = require('./kafka/producer');
const redisClient            = require('./config/redis');

const app    = express();
const server = http.createServer(app);

// ── WebSocket Server (real-time push to frontend) ──────
const wss = new WebSocket.Server({ server });
const clients = new Set();

wss.on('connection', (ws) => {
  clients.add(ws);
  console.log(`[WS] Client connected. Total: ${clients.size}`);
  ws.on('close', () => {
    clients.delete(ws);
    console.log(`[WS] Client disconnected. Total: ${clients.size}`);
  });
});

// Broadcast to all connected frontend clients
global.broadcast = (event, data) => {
  const msg = JSON.stringify({ event, data, timestamp: new Date() });
  clients.forEach(ws => {
    if (ws.readyState === WebSocket.OPEN) ws.send(msg);
  });
};

// ── Middleware ─────────────────────────────────────────
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000' }));
app.use(morgan('dev'));
app.use(express.json());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 500 }));

// ── Routes ─────────────────────────────────────────────
app.use('/api/auth',       authRoutes);
app.use('/api/buses',      busRoutes);
app.use('/api/predictions',predictionRoutes);
app.use('/api/alerts',     alertRoutes);
app.use('/api/analytics',  analyticsRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date() }));

// ── Error Handler ──────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

// ── Database + Boot ────────────────────────────────────
const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('[MongoDB] Connected');

    await redisClient.ping();
    console.log('[Redis] Connected');

    await initKafkaConsumer();
    console.log('[Kafka] Consumer ready');

    // Start simulating bus GPS + passenger data
    startBusSimulator();
    console.log('[Simulator] Bus data simulation started');

    server.listen(PORT, () => console.log(`[Server] Running on port ${PORT}`));
  } catch (err) {
    console.error('[Boot Error]', err.message);
    process.exit(1);
  }
}

start();
