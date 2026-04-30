const router      = require('express').Router();
const redisClient = require('../config/redis');
const { BusEvent, Route } = require('../models/Bus');

// GET /api/buses — all live buses (from Redis cache)
router.get('/', async (req, res) => {
  try {
    // Get all bus keys from Redis
    const keys = await redisClient.keys('bus:*');
    if (keys.length === 0) {
      // Fallback: latest event per bus from MongoDB
      const latest = await BusEvent.aggregate([
        { $sort: { timestamp: -1 } },
        { $group: { _id: '$busId', doc: { $first: '$$ROOT' } } },
        { $replaceRoot: { newRoot: '$doc' } },
      ]);
      return res.json({ buses: latest, source: 'mongodb' });
    }

    const buses = await Promise.all(
      keys.map(async (k) => JSON.parse(await redisClient.get(k)))
    );
    res.json({ buses: buses.filter(Boolean), source: 'redis' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/buses/:busId — single bus detail
router.get('/:busId', async (req, res) => {
  try {
    const cached = await redisClient.get(`bus:${req.params.busId}`);
    if (cached) return res.json({ bus: JSON.parse(cached), source: 'redis' });

    const bus = await BusEvent.findOne({ busId: req.params.busId }).sort({ timestamp: -1 });
    if (!bus) return res.status(404).json({ error: 'Bus not found' });
    res.json({ bus, source: 'mongodb' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/buses/:busId/history — last N events for a bus
router.get('/:busId/history', async (req, res) => {
  try {
    const limit  = parseInt(req.query.limit) || 20;
    const events = await BusEvent
      .find({ busId: req.params.busId })
      .sort({ timestamp: -1 })
      .limit(limit)
      .select('occupancyPercent crowdLevel totalPassengers timestamp');
    res.json({ history: events });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/buses/route/:routeId — all buses on a route
router.get('/route/:routeId', async (req, res) => {
  try {
    const cached = await redisClient.get(`route:${req.params.routeId}`);
    if (cached) return res.json({ bus: JSON.parse(cached), source: 'redis' });

    const bus = await BusEvent
      .findOne({ routeId: req.params.routeId })
      .sort({ timestamp: -1 });
    res.json({ bus, source: 'mongodb' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
