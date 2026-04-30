const router    = require('express').Router();
const { BusEvent } = require('../models/Bus');
const redisClient  = require('../config/redis');

// GET /api/analytics/summary — overall stats
router.get('/summary', async (req, res) => {
  try {
    const cacheKey = 'analytics:summary';
    const cached   = await redisClient.get(cacheKey);
    if (cached) return res.json(JSON.parse(cached));

    const [summary] = await BusEvent.aggregate([
      { $sort: { timestamp: -1 } },
      { $group: { _id: '$busId', latest: { $first: '$$ROOT' } } },
      { $group: {
        _id: null,
        totalBuses:      { $sum: 1 },
        totalPassengers: { $sum: '$latest.totalPassengers' },
        avgOccupancy:    { $avg: '$latest.occupancyPercent' },
        overcrowded:     { $sum: { $cond: [{ $in: ['$latest.crowdLevel', ['HIGH','OVERCROWDED']] }, 1, 0] } },
        avgComfort:      { $avg: '$latest.comfortScore' },
      }},
    ]);

    const result = summary || { totalBuses:0, totalPassengers:0, avgOccupancy:0, overcrowded:0, avgComfort:5 };
    await redisClient.setex(cacheKey, 10, JSON.stringify(result));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/analytics/hourly — load by hour for a route
router.get('/hourly/:routeId', async (req, res) => {
  try {
    const data = await BusEvent.aggregate([
      { $match: { routeId: req.params.routeId } },
      { $group: {
        _id: { $hour: '$timestamp' },
        avgOccupancy: { $avg: '$occupancyPercent' },
        maxOccupancy: { $max: '$occupancyPercent' },
        samples: { $sum: 1 },
      }},
      { $sort: { '_id': 1 } },
    ]);
    res.json({ routeId: req.params.routeId, hourly: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/analytics/routes — congestion ranking
router.get('/routes', async (req, res) => {
  try {
    const ranking = await BusEvent.aggregate([
      { $sort: { timestamp: -1 } },
      { $group: { _id: '$routeId', avgOcc: { $avg: '$occupancyPercent' }, routeName: { $first: '$routeName' } } },
      { $sort: { avgOcc: -1 } },
      { $project: { routeId: '$_id', routeName: 1, avgOcc: { $round: ['$avgOcc', 1] }, _id: 0 } },
    ]);
    res.json({ ranking });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/analytics/crowd-distribution
router.get('/crowd-distribution', async (req, res) => {
  try {
    const dist = await BusEvent.aggregate([
      { $sort: { timestamp: -1 } },
      { $group: { _id: '$busId', level: { $first: '$crowdLevel' } } },
      { $group: { _id: '$level', count: { $sum: 1 } } },
    ]);
    res.json({ distribution: dist });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
