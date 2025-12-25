const webToken = require('jsonwebtoken');
const crypto = require('crypto');
const RefreshToken = require('../models/RefreshToken');

const generateToken = async(user) => {
  const accessToken = webToken.sign({
    userId: user._id,
    username: user.username,
    email: user.email,
    role: user.role,
  }, process.env.JWT_SECRET, { expiresIn: '60m'})


  const refreshToken = crypto.randomBytes(40).toString('hex');
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7) // Refresh token expires in 7 days
  
  await RefreshToken.create({
    token: refreshToken,
    user: user._id,
    expiredAt: expiresAt,
  });

  return {accessToken, refreshToken}
}

module.exports = generateToken;