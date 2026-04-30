const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  type:     { type: String, enum: ['info','warning','danger','success'], default: 'info' },
  message:  { type: String, required: true },
  busId:    { type: String },
  routeId:  { type: String },
  resolved: { type: Boolean, default: false },
  timestamp:{ type: Date, default: Date.now },
}, { timestamps: true });

NotificationSchema.index({ timestamp: -1 });

const Notification = mongoose.model('Notification', NotificationSchema);
module.exports = Notification;
