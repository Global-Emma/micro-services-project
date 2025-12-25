require('dotenv').config();
const logger = require('./utils/apiLogger');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const Redis = require('ioredis');
const { rateLimit } = require('express-rate-limit');
const { RedisStore } = require('rate-limit-redis');
const proxy = require('express-http-proxy');
const {errorHandler} = require('./middleware/errorHand');
const {tokenValidation} = require('./middleware/authMidd');

const app = express()

app.use(cors())
app.use(helmet())
app.use(express.json())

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

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res)=>{
    logger.warn(`API rate Limit Exceeded for IP: ${req.ip}`);
    return res.status(429).json({
      success: false,
      message: 'Too Many Requests'
    })
  },

  store: new RedisStore({
    sendCommand: (...args)=> redisClient.call(...args)
  })
})

app.use(limiter)

app.use((req, res, next) => {
  logger.info(`Received ${req.method} request for ${req.url}`);
  logger.info('Request Body:', req.body);
  next();
});

// express-http-proxy
const proxyOptions = {
  proxyReqPathResolver: (req) =>{
    return req.originalUrl.replace(/^\/v1/, '/api')
  },
  proxyErrorHandler: (err, res, next)=>{
    logger.error('Proxy Error Occured:', err && err.message ? err.message : err)
    return res.status(500).json({
      error: err.message || err,
      message: 'proxy error occured'
    })
  }
}

// Proxy for Identity Service Routes
app.use('/v1/auth', proxy(process.env.IDENTITY_SERVICE_URL, {
  ...proxyOptions,
  proxyReqOptDecorator: (reqOpt, srcReq)=> {
    reqOpt.headers['Content-Type']= 'application/json'
    return reqOpt;
  },
  userResDecorator: (proxyRes, proxyResData, userReq, userRes)=>{
    logger.info(`Response Received From Identity Service ${proxyRes.statusCode}`)
    return proxyResData
  }
}));

// Proxy for Post Service
app.use('/v1/post', tokenValidation, proxy(process.env.POST_SERVICE_URL, {
  ...proxyOptions,
  proxyReqOptDecorator: (reqOpt, srcReq)=> {
    reqOpt.headers['Content-Type']= 'application/json'
    reqOpt.headers['x-user-id'] = srcReq.userInfo.userId
    return reqOpt
  },
  userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
    logger.info(`Response Received From Post Service ${proxyRes.statusCode}`)
    return proxyResData
  }
}
))

// Proxy for Media Service
app.use('/v1/media', tokenValidation, proxy(process.env.MEDIA_SERVICE_URL, {
  ...proxyOptions,
  proxyReqOptDecorator: (reqOpt, srcReq)=>{
    reqOpt.headers['x-user-id']= srcReq.userInfo.userId
    return reqOpt
  },
  userResDecorator: (proxyRes, proxyResData, userRes, userReq)=>{
    logger.info(`Response received from media service: ${proxyRes.statusCode}`)
    return proxyResData
  },
  parseReqBody: false
}
))

// Proxy for Search Service
app.use('/v1/search', tokenValidation, proxy(process.env.SEARCH_SERVICE_URL, {
  ...proxyOptions,
  proxyReqOptDecorator: (reqOpt, srcReq)=> {
    reqOpt.headers['Content-Type']= 'application/json'
    reqOpt.headers['x-user-id'] = srcReq.userInfo.userId
    return reqOpt
  },
  userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
    logger.info(`Response Received From Post Service ${proxyRes.statusCode}`)
    return proxyResData
  }
}
))

const port = process.env.PORT || 3000;

app.use(errorHandler);

app.listen(port, ()=>{
  logger.info(`API Gateway is running on ${port}`)
  logger.info(`Identity Service is running on ${process.env.IDENTITY_SERVICE_URL}`)
  logger.info(`Post Service is running on ${process.env.POST_SERVICE_URL}`)
  logger.info(`Media Service is running on ${process.env.MEDIA_SERVICE_URL}`)
  logger.info(`Search Service is running on ${process.env.SEARCH_SERVICE_URL}`)
})
