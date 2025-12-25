const express = require('express');
const path = require('path');
const multer = require('multer')
const logger = require('../utils/mediaLogger')
const { mediaUpload, getAllMedia } = require('../controllers/mediaController');
const { validateUser } = require('../middlewares/authMiddleware');

const router = express.Router()

// Authenticate User for all media routes
router.use(validateUser)

const storage = multer.memoryStorage()
const multerUpload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024
  }
}).single('file')


router.post('/upload', (req, res, next)=>{
  multerUpload(req, res, (err)=>{
    if(err instanceof multer.MulterError){
      logger.error('Multer error Occured during file upload: %o', err);
      return res.status(404).json({
        success: false,
        message: err.message,
        stack: err.stack
      });
    } else if (err){
      logger.error('Unknown error occured during file upload: %o', err);
      return res.status(500).json({
        success: false,
        message: 'Internal Server Error',
        stack: err.stack
      });
    }

    next()
  })
  }, mediaUpload)

router.get('/all-media', getAllMedia);

module.exports = router