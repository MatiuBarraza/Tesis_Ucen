const { EventEmitter } = require('events');

const bus = new EventEmitter();
bus.setMaxListeners(50);

const EVENTS = {
  UPLINK_RECEIVED: 'uplink:received',
  READING_INSERTED: 'reading:inserted',
  ALERT_TRIGGERED: 'alert:triggered',
  NOTIFICATION_CREATED: 'notification:created',
};

module.exports = { bus, EVENTS };
