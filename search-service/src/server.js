require('dotenv').config()
const express = require('express');
const mongoose = require('mongoose');
const helmet = require('helmet');
const cors = require('cors');
const searchRoute = require('./routes/searchRoute')
const logger = require('./utils/searchLogger')
const {errorHandler} = require('./middlewares/errorHandler')
const Redis = require('ioredis')
const {RateLimiterRedis} = require('rate-limiter-flexible')
const {rateLimit} = require('express-rate-limit')
const {RedisStore} = require('rate-limit-redis')
const {connectToRabbitMq, consumeEvents} = require('./utils/rabbitmq');
const { handleCreatedPost, handleDeletedPost } = require('./eventHandlers/eventhandler');

const app = express()

// connect to database
mongoose.connect(process.env.MONGO_URL).then(()=> {
  return logger.info('Connected to Mongo successfully');
}).catch((error) => {
  return logger.error('Error connecting to Mongo :', error)
})

// create new redis Client
const redisClient = new Redis(process.env.REDIS_URL, {
  connectTimeout: 10000,
  maxRetriesPerRequest: null,
  enableOfflineQueue: true,
  retryStrategy: (times) => Math.min(50 * times, 2000)
})

// middlewares
app.use(express.json());
app.use(cors())
app.use(helmet())

// logs the request and method when a request is being made
app.use((req, res, next)=>{
  logger.info(`Received a ${req.method} Request that is Requested To ${req.url}`);
  logger.info(`Request Body being ${req.body}`);
  next();
});

const rateLimiter = new RateLimiterRedis({
  storeClient: redisClient,
  keyPrefix:'middleware',
  points: 10, //no of req 
  duration: 1 // per sec
})

app.use((req, res, next) => {
  rateLimiter.consume(req.ip).then(()=>next()).catch(() => {
    logger.warn(`Rate limit exceeded for IP: ${req.ip}`);
    return res.status(429).json({
      success: false,
      message: 'Too Many Requests'
  })
})})


// limiter for sensitive endpoints
const senLimiter = rateLimit({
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
app.use('/api/search', senLimiter);

// routes
app.use('/api/search',
  (req, res, next)=>{
    req.redisClient = redisClient;
    next()
  }, 
  searchRoute);

// error handler middleware
app.use(errorHandler);

const PORT = process.env.PORT || 7000;

const startServer = async () => {
  try {
    await connectToRabbitMq();

    await consumeEvents('created_post', handleCreatedPost)
    await consumeEvents('deleted_post', handleDeletedPost)
    
    app.listen(PORT, ()=>{
      logger.info(`Search Service is running on port ${PORT}`);
    });
  } catch (error) {
    logger.error('Error starting server:', error);
  }
}

startServer();
// unhandled promise rejection
process.on('unhandledRejection', (promise, reason) => {
  logger.error(
    'unhandled rejection at:', promise,
    'reason:', reason
  )
})


