const Redis = require('ioredis');

const redisClient = new Redis({
  host:     process.env.REDIS_HOST     || 'localhost',
  port:     parseInt(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD || '',
  retryStrategy: (times) => Math.min(times * 100, 3000),
});

redisClient.on('error', (err) => console.error('[Redis Error]', err.message));
redisClient.on('connect', () => console.log('[Redis] Connected'));

module.exports = redisClient;
