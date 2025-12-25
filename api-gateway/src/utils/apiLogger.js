const winston = require('winston')

const apiLogger = winston.createLogger({
  level: process.env.NODE_LOGGER === 'production' ? 'info' : 'debug',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({stack: true}),
    winston.format.splat(),
    winston.format.json()
  ),
  defaultMeta: {service: 'api-gateway'},

  transports: [ 
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple(),
      ),
     }),

     new winston.transports.File({
      filename: 'error.log',
      level: 'error'
     }),

     new winston.transports.File({
      filename: 'combine.log'
     })
]
})

module.exports = apiLogger