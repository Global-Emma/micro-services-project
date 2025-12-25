require('dotenv').config();
const mongoose = require('mongoose');
const logger = require('./utils/logger');
const express = require('express');
const identityRoute = require('./routes/identityRoute');
const errorHandler = require('./middlewares/errorHandler');
const helmet = require('helmet');
const cors = require('cors');
const {RateLimiterRedis} = require('rate-limiter-flexible');
const Redis = require('ioredis');
const { rateLimit } = require('express-rate-limit');
const {RedisStore} = require('rate-limit-redis');

const app = express();

// connect to mongo
mongoose.connect(process.env.MONGO_URL).then(()=>{
  return logger.info('Connected to MongoDB Database Successfully');
}).catch((err)=>{
  return logger.error('Error connecting to MongoDB Database:', err);
})

// Redis client

const redisClient = new Redis(process.env.REDIS_URL, {
  connectTimeout: 10000,
  maxRetriesPerRequest: null,
  enableOfflineQueue: true,
  retryStrategy: (times) => Math.min(50 * times, 2000)
})

redisClient.on('connect', ()=>{
  logger.info('Redis Connected Successfully')
})

redisClient.on('error', (err)=>{
  logger.error('error connecting to Redis', err)
})

// middlewares
app.use(helmet());
app.use(cors());
app.use(express.json());

app.use((req, res, next)=>{
  logger.info(`Received a ${req.method} Request that is Requested To ${req.url}`);
  logger.info(`Request Body being ${req.body}`);
  next();
});

// DDos protection and rate limiter
const rateLimiter = new RateLimiterRedis({
  storeClient: redisClient,
  keyPrefix: 'middleware',
  points: 10, // denotes the number of requests
  duration: 1, // per second
});

app.use((req, res, next)=> {
  rateLimiter.consume(req.ip).then(() => {
    return next();
  }).catch(() => {
    logger.warn(`Rate limit exceeded for IP: ${req.ip}`);
    return res.status(429).json({
      success: false,
      message: 'Too Many Requests'
    })
  })
})

// IP based rate limiter for sensitive endpoints
const sensitiveRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // limit each IP to 50 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn(`Sensitive endpoint rate limit exceeded for IP: ${req.ip}`);
    return res.status(429).json({
      success: false,
      message: 'Too Many Requests on sensitive endpoint'
    });
  },
  store: new RedisStore({
    sendCommand: (...args) => {
      return redisClient.call(...args);
    }
  })
})

// apply sensitive rate limiter to routes
app.use('api/auth/register', sensitiveRateLimiter);

// routes
app.use('/api/auth', identityRoute);

// error handler middleware
app.use(errorHandler);

const PORT = process.env.PORT || 3001;

app.listen(PORT, ()=>{
  logger.info(`Identity Service is running on port ${PORT}`);
});

// unhandled promise rejection
process.on('unhandledRejection', (reason, promise)=>{
  // Log structured info to avoid logger serializing a string into index-object
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
})