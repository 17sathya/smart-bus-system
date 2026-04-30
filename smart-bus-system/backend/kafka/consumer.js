const { Kafka }      = require('kafkajs');
const { BusEvent }   = require('../models/Bus');
const Notification   = require('../models/Notification');
const redisClient    = require('../config/redis');

const kafka = new Kafka({
  clientId: 'smartbus-consumer',
  brokers: [(process.env.KAFKA_BROKER || 'localhost:9092')],
  retry: { retries: 5 },
});

const consumer = kafka.consumer({ groupId: 'smartbus-crowd-processor' });

// Track previous crowd level to detect changes
const prevLevels = {};

async function processEvent(event) {
  // 1. Save to MongoDB (time-series record)
  await BusEvent.create(event);

  // 2. Cache latest state in Redis (TTL 30s — fast API reads)
  await redisClient.setex(
    `bus:${event.busId}`,
    30,
    JSON.stringify(event)
  );

  // 3. Cache route-level summary
  const routeKey = `route:${event.routeId}`;
  const existing = await redisClient.get(routeKey);
  await redisClient.setex(routeKey, 30, JSON.stringify(event));

  // 4. Anomaly detection — crowd level change alert
  const prev = prevLevels[event.busId];
  if (prev && prev !== event.crowdLevel) {
    let notifType = 'info', msg = null;

    if (event.crowdLevel === 'OVERCROWDED') {
      notifType = 'danger';
      msg = `Bus ${event.busId} on ${event.routeName} is OVERCROWDED (${event.occupancyPercent}%)!`;
    } else if (event.crowdLevel === 'HIGH' && prev === 'MEDIUM') {
      notifType = 'warning';
      msg = `Bus ${event.busId} crowd rising to HIGH (${event.occupancyPercent}%)`;
    } else if (event.crowdLevel === 'LOW' && prev === 'HIGH') {
      notifType = 'success';
      msg = `Bus ${event.busId} crowd dropped to LOW — comfortable now`;
    }

    if (msg) {
      const notif = await Notification.create({
        type: notifType, message: msg,
        busId: event.busId, routeId: event.routeId,
      });
      // Push via WebSocket to all connected clients
      global.broadcast?.('notification', notif);
    }
  }
  prevLevels[event.busId] = event.crowdLevel;

  // 5. Broadcast live bus update to frontend
  global.broadcast?.('bus-update', event);
}

async function initKafkaConsumer() {
  await consumer.connect();
  await consumer.subscribe({ topic: 'bus-events', fromBeginning: false });

  await consumer.run({
    eachMessage: async ({ message }) => {
      try {
        const event = JSON.parse(message.value.toString());
        await processEvent(event);
      } catch (err) {
        console.error('[Consumer] Error processing message:', err.message);
      }
    },
  });
}

module.exports = { initKafkaConsumer };
