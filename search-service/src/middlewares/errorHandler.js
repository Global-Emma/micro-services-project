const logger = require('../utils/searchLogger');

class IDENTITYError extends Error {
  constructor(message, statusCode){
    super(message)
    this.statusCode = statusCode,
    this.name = 'IDENTITYError'
  }
}
const errorHandler = (err, req, res, next) => {
  logger.error(err.stack);

  if (err instanceof IDENTITYError) {
    return res.status(err.statusCode || 500).json({
      status: 'Error',
      message: err.message || 'Internal Server Identity Service Error'
    })
  } else {
    return res.status(err.status || 500).json({
      status: 'Error',
      message: err.message || 'Internal Server Identity Service Error'
    })
  }
}

module.exports = {errorHandler, IDENTITYError}