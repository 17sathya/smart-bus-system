const mongoose = require('mongoose');

// ── Bus Event Schema (stored from Kafka stream) ────────
const BusEventSchema = new mongoose.Schema({
  busId:          { type: String, required: true, index: true },
  routeId:        { type: String, required: true, index: true },
  routeName:      { type: String },
  seatCapacity:   { type: Number, required: true },
  standingCapacity:{ type: Number, required: true },
  seatedCount:    { type: Number, default: 0 },
  standingCount:  { type: Number, default: 0 },
  totalPassengers:{ type: Number, default: 0 },
  occupancyPercent:{ type: Number, default: 0 },
  crowdLevel:     { type: String, enum: ['LOW','MEDIUM','HIGH','OVERCROWDED'], default: 'LOW' },
  comfortScore:   { type: Number, min: 1, max: 5, default: 5 },
  gpsLat:         { type: Number },
  gpsLng:         { type: Number },
  etaMinutes:     { type: Number },
  timestamp:      { type: Date, default: Date.now, index: true },
}, { timestamps: true });

// Index for time-series queries
BusEventSchema.index({ routeId: 1, timestamp: -1 });
BusEventSchema.index({ busId: 1, timestamp: -1 });

// ── Route Config Schema ────────────────────────────────
const RouteSchema = new mongoose.Schema({
  routeId:         { type: String, required: true, unique: true },
  routeName:       { type: String, required: true },
  startStop:       { type: String },
  endStop:         { type: String },
  seatCapacity:    { type: Number, default: 60 },
  standingCapacity:{ type: Number, default: 40 },
  activeBuses:     { type: Number, default: 0 },
  avgOccupancy:    { type: Number, default: 0 },
}, { timestamps: true });

const BusEvent = mongoose.model('BusEvent', BusEventSchema);
const Route    = mongoose.model('Route',    RouteSchema);

module.exports = { BusEvent, Route };
