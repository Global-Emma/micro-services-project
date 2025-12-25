const express = require('express');
const { searchController } = require('../controllers/searchController');
const { validateUser } = require('../middlewares/authMiddleware');
const router = express.Router();

router.use(validateUser)
router.get('/get-search', searchController);

module.exports = router;