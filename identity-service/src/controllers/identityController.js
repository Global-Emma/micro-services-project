const logger = require('../utils/logger');
const { validateReg, validateLogin } = require('../utils/validation');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const RefreshToken = require('../models/RefreshToken');

// User Registration
const registerUser = async(req, res) => {
  logger.info('Registration Endpoint Hit.....');
  try {
    // Validate the Schema: check if we are getting the right information as stated in the model || Schema
    const {error} = validateReg(req.body)
    if(error){
      logger.warn('Validation Error', error.details[0].message);
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      })
    }
    
    // Get info from the request body
    const {username, email, password, role} = req.body;

    // Check if user already exists or not
    const user = await User.findOne({$or: [{email}, {username}]});

    if(user){
      logger.warn('user already exists');
      return res.status(401).json({
        success: false,
        message: 'User ALready Exists'
      })
    }

    // create the new user
    const newUser = await User.create({
      username,
      email,
      password,
      role
    })

    logger.warn('User Saved Successfully', newUser._id);

    const {accessToken, refreshToken} = await generateToken(newUser);

    res.status(201).json({
      success: true,
      message: 'User Registered Successfully',
      accessToken,
      refreshToken
    })

  } catch (error) {
    logger.error('Registration Error:', error)
    
    res.status(500).json({
      success: false,
      message: 'Internal Server Error'
    })
  }
}
// User Login
const userLogin = async(req, res)=>{
  logger.info('Login Endpoint Hit....')
  try {
    const {error} = validateLogin(req.body)
    if(error){
      logger.warn('validation Error', error.details[0].message)
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      })
    }

    const {username, password} = req.body;

    const userExist = await User.findOne({username});
    if(!userExist){
      return res.status(401).json({
        success: false,
        message: 'user does not exist. please register'
      })
    }

    const confirmPasscode = await userExist.comparePassword(password);

    if(!confirmPasscode){
      return res.status(404).json({
        success: false,
        message: 'Incorrect Password'
      })
    }

    const {accessToken, refreshToken} = await generateToken(userExist)

    return res.status(200).json({
        success: true,
        message: 'User Logged In Successfully',
        accessToken,
        refreshToken,
        userDetails: userExist
      })
  } catch (error) {
    logger.error('Error occured During User Login:', error)
    return res.status(400).json({
        success: false,
        message: 'internal Error occured During User Login'
      })
  }
}

const refreshTokenController = async(req, res)=>{
  logger.info('RefreshToken.....')
  try {
    // get the refresh token from the reqest body
    const {refreshToken} = req.body

    if(!refreshToken){
      logger.warn('No refreshToken Found')
      return res.status(400).json({
        success: false,
        message: 'Refresh Token Not Found'
      })
    }

    // check if the inputed rferesh Token is in existence of has not expired
    const existingToken = await RefreshToken.findOne({token: refreshToken})

     if(!existingToken || existingToken.expiredAt < new Date()){
      logger.warn('Existing Token not Found')
      return res.status(401).json({
        success: false,
        message: 'Invalid or Expired Refresh Token'
      })
    }

    // get the token model from the database by the id
    const getTokenById = await User.findById(existingToken.user)

    if(!existingToken){
      logger.warn('Token with userId not Found')
      return res.status(404).json({
        success: false,
        message: 'Token with userId not Found'
      })
    }

    // create the new access token
    const {accessToken: newAccessToken, refreshToken: newRefreshToken} = await tokenGenerator(getTokenById);

    await RefreshToken.deleteOne({_id: existingToken.user})

    res.status(200).json({
      success: true,
      message: 'New Refresh Token Created Successfully',
      accessToken: newAccessToken,
      refreshToken: newRefreshToken
    })
  } catch (error) {
    logger.error('Error occured in refreshToken controller', error)
    return res.status(400).json({
        success: false,
        message: 'Error occured in refreshToken controller'
      })
  }
}

const userLogOut = async(req, res) =>{
  logger.info('LogOut Endpoint Reached...........')
  try {
    const {refreshToken} = req.body;

    if(!refreshToken){
      logger.warn('No refreshToken provided')
      return res.status(400).json({
        success: false,
        message: 'Refresh Token Not provided'
      })
    }

    const existingToken = await RefreshToken.findOne({token: refreshToken})

     if(!existingToken || existingToken.expiredAt < new Date()){
      logger.warn('Existing Token not Found')
      return res.status(401).json({
        success: false,
        message: 'User Logged Out Already'
      })
    }

    await RefreshToken.deleteOne({token: refreshToken});

    logger.info('User Logged Out Successfully')
     res.status(200).json({
      success: true,
      message: 'User Logged Out Successfully',
    })


  } catch (error) {
    logger.error('Error occured During User log Out:', error)
    throw new IDENTITYError('Internal Error Occured during user logout', 500)
    
  }
}
module.exports = {
  registerUser,
  userLogin,
  refreshTokenController,
  userLogOut
}