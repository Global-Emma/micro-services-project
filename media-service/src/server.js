require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const mediaRoutes = require('./routes/mediaRoute');
const mediaLogger = require('./utils/mediaLogger');
const {errorHandler} = require('./middlewares/errorHandler');
const cors = require('cors');
const helmet = require('helmet');
const {rateLimit} = require('express-rate-limit')
const {RedisStore} = require('rate-limit-redis');
const Redis = require('ioredis');
const { connectToRabbitMq, consumeEvents } = require('./utils/rabbitmq');
const { handleDeletedPost } = require('./eventHandlers/eventHandler');

const app = express();

const PORT = process.env.PORT || 6000;

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URL).then(() => {
  return mediaLogger.info('Connection to MongoDb Successfull')
}).catch((err)=> {
  return mediaLogger.error('Error Connecting To MongoDb:', err)
})

// Middleware to parse JSON requests
app.use(express.json());
app.use(helmet());
app.use(cors());


app.use((req, res, next)=>{
  mediaLogger.info(`Received a ${req.method} that is delegated to ${req.url}`)
  mediaLogger.info(`Request Body Being ${req.body}`)
  next()
})

const redisClient = new Redis(process.env.REDIS_URL, {
  connectTimeout: 10000,
  maxRetriesPerRequest: null,
  enableOfflineQueue: true,
  retryStrategy: (times) => Math.min(50 * times, 2000)
})

redisClient.on('connect', () => {
  mediaLogger.info('Connected to Redis');
});

redisClient.on('error', (err) => {
  mediaLogger.error('Redis error:', err);
});

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res)=>{
    mediaLogger.error('Express Rate Limit Says Too many Requests from' + req.ip)
    return res.status(429).json({
      success: false,
      message: 'Too Many Requests'
    })
  },
  store: new RedisStore({
    sendCommand: (...args)=> redisClient.call(...args)
  })
})

app.use('/api/media/upload', limiter)

// Media routes
app.use('/api/media', mediaRoutes);

app.use(errorHandler);

const startServer = async ()=>{
  try {
    await connectToRabbitMq();

    await consumeEvents('deleted_post', handleDeletedPost)

    app.listen(PORT, () => {
    mediaLogger.info(`Media Service is running on port ${PORT}`);
});
  } catch (error) {
    mediaLogger.error('Error Occured While Connecting To Port', error)
  }
}

startServer()

// Global error handler
app.use((err, req, res, next) => {
  mediaLogger.error('Unhandled error: %o', err);  
  res.status(500).json({ 
    success: false,
    message: 'unhandled error' 
  });
});

// Unhandled Rejection
process.on('unhandledRejection', (reason, promise)=>{
  mediaLogger.error('Unhandled Rejection at:','promise:', promise, 'reason:', reason)
})