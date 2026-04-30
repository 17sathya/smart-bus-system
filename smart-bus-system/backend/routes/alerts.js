const router       = require('express').Router();
const Notification = require('../models/Notification');

// GET /api/alerts — latest 50 notifications
router.get('/', async (req, res) => {
  try {
    const alerts = await Notification
      .find()
      .sort({ timestamp: -1 })
      .limit(50);
    res.json({ alerts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/alerts/:id/resolve
router.patch('/:id/resolve', async (req, res) => {
  try {
    const alert = await Notification.findByIdAndUpdate(
      req.params.id,
      { resolved: true },
      { new: true }
    );
    res.json({ alert });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
