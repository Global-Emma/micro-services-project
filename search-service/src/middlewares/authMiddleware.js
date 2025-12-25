const logger = require('../utils/searchLogger')
const jwt = require('jsonwebtoken');

const validateUser = (req, res, next)=>{
  const userId = req.headers['x-user-id']

    if(!userId){
      logger.warn('Access Attempted without user ID')
      return res.status(401).json({
        success: false,
        message: 'Authentication required please login to continue'
      })
    };

  req.userInfo = {userId}
  next()
}

module.exports = {validateUser}