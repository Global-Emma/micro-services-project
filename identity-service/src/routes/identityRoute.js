const express = require('express');
const { registerUser, userLogin, userLogOut, refreshTokenController } = require('../controllers/identityController');

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', userLogin)
router.post('/refresh-token', refreshTokenController)
router.post('/logout', userLogOut)

module.exports = router;