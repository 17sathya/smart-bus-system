const router      = require('express').Router();
const fetch       = require('node-fetch');
const redisClient = require('../config/redis');
const { BusEvent }= require('../models/Bus');

const ML_URL = process.env.ML_SERVICE_URL || 'http://localhost:8001';

// GET /api/predictions/:routeId?horizon=15
// horizon = minutes into the future to predict
router.get('/:routeId', async (req, res) => {
  try {
    const { routeId }  = req.params;
    const horizon      = parseInt(req.query.horizon) || 15;
    const cacheKey     = `pred:${routeId}:${horizon}`;

    // Check Redis cache (TTL 60s — predictions don't change every second)
    const cached = await redisClient.get(cacheKey);
    if (cached) return res.json({ ...JSON.parse(cached), source: 'cache' });

    // Fetch last 24 historical data points for this route
    const history = await BusEvent
      .find({ routeId })
      .sort({ timestamp: -1 })
      .limit(24)
      .select('occupancyPercent timestamp crowdLevel');

    // Call Python ML service
    const mlRes = await fetch(`${ML_URL}/predict`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        routeId,
        horizon,
        history: history.map(h => ({
          occupancy: h.occupancyPercent,
          timestamp: h.timestamp,
        })),
        hour:      new Date().getHours(),
        dayOfWeek: new Date().getDay(),
      }),
    });

    if (!mlRes.ok) throw new Error('ML service error');
    const prediction = await mlRes.json();

    // Cache for 60 seconds
    await redisClient.setex(cacheKey, 60, JSON.stringify(prediction));
    res.json({ ...prediction, source: 'ml' });

  } catch (err) {
    // Fallback: simple moving average if ML service is down
    console.error('[Prediction fallback]', err.message);
    const history = await BusEvent
      .find({ routeId: req.params.routeId })
      .sort({ timestamp: -1 })
      .limit(5)
      .select('occupancyPercent');

    const avg = history.length > 0
      ? Math.round(history.reduce((s, h) => s + h.occupancyPercent, 0) / history.length)
      : 60;

    res.json({
      routeId: req.params.routeId,
      horizon: req.query.horizon || 15,
      predictedOccupancy: avg,
      crowdLevel: avg <= 50 ? 'LOW' : avg <= 80 ? 'MEDIUM' : 'HIGH',
      confidence: 0.65,
      source: 'fallback-moving-average',
    });
  }
});

// GET /api/predictions/:routeId/best-time
// Returns best hours to travel (lowest predicted crowd)
router.get('/:routeId/best-time', async (req, res) => {
  try {
    const { routeId } = req.params;
    const hourly = await BusEvent.aggregate([
      { $match: { routeId } },
      { $group: {
        _id: { $hour: '$timestamp' },
        avgOccupancy: { $avg: '$occupancyPercent' },
        count: { $sum: 1 },
      }},
      { $sort: { '_id': 1 } },
    ]);
    res.json({ routeId, hourly });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
