const { Kafka } = require('kafkajs');

const kafka = new Kafka({
  clientId: 'smartbus-producer',
  brokers: [(process.env.KAFKA_BROKER || 'localhost:9092')],
  retry: { retries: 5 },
});

const producer = kafka.producer();

// ── Route definitions ───────────────────────────────────
const ROUTES = [
  { routeId:'47B', routeName:'Tambaram → Broadway',    seatCap:60, standCap:40, lat:12.93, lng:80.13 },
  { routeId:'27C', routeName:'Guindy → Koyambedu',     seatCap:55, standCap:35, lat:13.01, lng:80.21 },
  { routeId:'M70', routeName:'Marina → Central',       seatCap:70, standCap:45, lat:13.06, lng:80.28 },
  { routeId:'12A', routeName:'Adyar → T Nagar',        seatCap:50, standCap:30, lat:13.00, lng:80.25 },
  { routeId:'5C',  routeName:'Velachery → Vadapalani', seatCap:58, standCap:38, lat:12.98, lng:80.22 },
  { routeId:'21B', routeName:'Porur → Broadway',       seatCap:52, standCap:32, lat:13.03, lng:80.16 },
  { routeId:'9A',  routeName:'Ambattur → Koyambedu',   seatCap:60, standCap:40, lat:13.11, lng:80.16 },
  { routeId:'52D', routeName:'Perambur → Egmore',      seatCap:48, standCap:28, lat:13.11, lng:80.25 },
  { routeId:'17G', routeName:'Avadi → Central',        seatCap:70, standCap:45, lat:13.21, lng:80.10 },
  { routeId:'33E', routeName:'Chromepet → Airport',    seatCap:55, standCap:36, lat:12.95, lng:80.14 },
  { routeId:'6F',  routeName:'Palavakkam → Adyar',     seatCap:44, standCap:25, lat:12.99, lng:80.25 },
  { routeId:'88R', routeName:'Redhills → T Nagar',     seatCap:64, standCap:42, lat:13.18, lng:80.18 },
];

// In-memory state for each bus
const busState = {};
ROUTES.forEach(r => {
  busState[r.routeId] = { passengers: 10, lat: r.lat, lng: r.lng };
});

// ── Simulation helpers ──────────────────────────────────
function getPeakMultiplier() {
  const h = new Date().getHours();
  if (h >= 7  && h <= 9)  return 0.85 + Math.random() * 0.15;
  if (h >= 17 && h <= 20) return 0.80 + Math.random() * 0.20;
  if (h >= 11 && h <= 14) return 0.45 + Math.random() * 0.20;
  return 0.20 + Math.random() * 0.25;
}

function calcCrowdLevel(pct) {
  if (pct <= 50)  return 'LOW';
  if (pct <= 80)  return 'MEDIUM';
  if (pct <= 100) return 'HIGH';
  return 'OVERCROWDED';
}

function calcComfort(level) {
  return { LOW:5, MEDIUM:3, HIGH:2, OVERCROWDED:1 }[level];
}

function buildEvent(route) {
  const state  = busState[route.routeId];
  const total  = route.seatCap + route.standCap;
  const mult   = getPeakMultiplier();
  const target = Math.round(total * mult);
  const delta  = Math.round((Math.random() - 0.45) * 8);
  state.passengers = Math.max(0, Math.min(Math.round(total * 1.1), state.passengers + delta));

  // Drift GPS slightly
  state.lat += (Math.random() - 0.5) * 0.002;
  state.lng += (Math.random() - 0.5) * 0.002;

  const seated   = Math.min(state.passengers, route.seatCap);
  const standing = state.passengers - seated;
  const pct      = Math.round(state.passengers / total * 100);
  const level    = calcCrowdLevel(pct);

  return {
    busId:            `${route.routeId}-BUS`,
    routeId:          route.routeId,
    routeName:        route.routeName,
    seatCapacity:     route.seatCap,
    standingCapacity: route.standCap,
    seatedCount:      seated,
    standingCount:    standing,
    totalPassengers:  state.passengers,
    occupancyPercent: pct,
    crowdLevel:       level,
    comfortScore:     calcComfort(level),
    gpsLat:           parseFloat(state.lat.toFixed(6)),
    gpsLng:           parseFloat(state.lng.toFixed(6)),
    etaMinutes:       Math.floor(Math.random() * 15) + 1,
    timestamp:        new Date().toISOString(),
  };
}

// ── Start producing events ──────────────────────────────
async function startBusSimulator() {
  try {
    await producer.connect();
    console.log('[Kafka Producer] Connected');

    setInterval(async () => {
      const events = ROUTES.map(r => buildEvent(r));
      const messages = events.map(e => ({
        key:   e.routeId,            // partition by route
        value: JSON.stringify(e),
      }));

      await producer.send({ topic: 'bus-events', messages });
    }, 5000); // every 5 seconds

  } catch (err) {
    console.error('[Kafka Producer Error]', err.message);
  }
}

module.exports = { startBusSimulator };
