const logger = require('../utils/apiLogger')
const jwt = require('jsonwebtoken');

const tokenValidation = (req, res, next)=>{
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if(!token){
      logger.warn('Access attempt Without Token');
      return res.status(401).json({
        success: false,
        message: 'No token provided'
      })
  };

  const tokenVerification = jwt.verify(token, process.env.JWT_SECRET);

  if(!tokenVerification){
    logger.warn('Invalid Token')
    return res.status(400).json({
      success: false,
      message: 'Invalid Token Provided'
    })
  };

  req.userInfo = tokenVerification;

  next()
}

module.exports = {tokenValidation}