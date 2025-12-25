const Media = require('../models/Media');
const logger = require('../utils/mediaLogger')
const {uploadMediaToCloudinary, cloudinaryUploadHelper} = require('../utils/cloudinary')

const mediaUpload = async(req, res) => {
  logger.info('Media Upload Endpoint Hit.....')
  try {
    const file = req.file;
    if (!file) {
      logger.warn('No file provided in the request');
      return res.status(400).json({ 
        success: false,
        message: 'No file provided'
      });
    }

    const uploadResult = await uploadMediaToCloudinary(file);
    if (!uploadResult) {
      mediaLogger.warn('Error Occured During Upload');
      return res.status(400).json({ 
        success: false,
        message: 'Error Occured During Upload'
      });
    }

    const newMedia = new Media({
      originalName: file.originalname,
      publicId: uploadResult.public_id,
      mimeType: file.mimetype,
      userId: req.userInfo.userId,
      url: uploadResult.secure_url
    })

    await newMedia.save();

    logger.info('Media uploaded and saved successfully: %o', uploadResult);
    return res.status(201).json({ 
      success: true,
      message: 'Media uploaded successfully',
      data: newMedia 
    });

  } catch (error) {
    logger.error('Error occured While Uploading Media:', error)
    res.status(500).json({
      success: false,
      message: 'Internal Error Occured While Uploading Media'
    })
  } 
}

const getAllMedia = async(req, res) => {
  logger.info('Get All Media Endpoint Hit.....')
  try {
    const mediaList = await Media.find({});
    res.status(200).json({ 
      success: true,
      message: 'Media Retrieved Successfully',
      data: mediaList 
    });
  } catch (error) {
    logger.error('Error occured While Getting All Media:', error)
    res.status(500).json({
      success: false,
      message: 'Internal Error Occured While Getting All Media'
    })
  } 
}

module.exports = {
  mediaUpload,
  getAllMedia
}
