const jwt = require('jsonwebtoken');
const envConfig = require('../config/environment');
const logger = require('../utils/logger');

let io = null;

function initRealtime(httpServer) {
  const { Server } = require('socket.io');
  io = new Server(httpServer, {
    cors: {
      origin: envConfig.corsOrigin || envConfig.frontendUrl,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    path: '/socket.io',
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) return next(new Error('Authentication required'));
    jwt.verify(token, envConfig.jwt.secret, (err, decoded) => {
      if (err) return next(new Error('Invalid token'));
      socket.userId = decoded.id || decoded.userId;
      socket.userRole = decoded.role;
      next();
    });
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);
    if (socket.userRole) socket.join(`role:${socket.userRole}`);
    socket.join('broadcast');
    logger.info('Socket connected', { userId: socket.userId, role: socket.userRole });
    socket.on('disconnect', () => {
      logger.debug('Socket disconnected', { userId: socket.userId });
    });
  });

  return io;
}

function getIO() {
  return io;
}

function emitReadingNew(payload) {
  if (!io) return;
  io.to('broadcast').emit('reading:new', payload);
  if (payload.sensorId) io.to(`sensor:${payload.sensorId}`).emit('reading:new', payload);
}

function emitAlertNew(payload) {
  if (!io) return;
  io.to('broadcast').emit('alert:new', payload);
  io.to('role:admin').emit('alert:new', payload);
}

function emitLoraUplink(payload) {
  if (!io) return;
  io.to('broadcast').emit('lora:uplink', payload);
  if (payload.sensorId) io.to(`sensor:${payload.sensorId}`).emit('lora:uplink', payload);
}

module.exports = {
  initRealtime,
  getIO,
  emitReadingNew,
  emitAlertNew,
  emitLoraUplink,
};
