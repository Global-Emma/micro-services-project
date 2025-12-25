const cloudinary = require('cloudinary').v2
const logger = require('../utils/mediaLogger')

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.API_KEY,
  api_secret: process.env.API_SECRET_KEY
});

const uploadMediaToCloudinary = (file)=>{
  return new Promise((resolve, reject)=>{
    cloudinary.uploader.upload_stream(
      {resource_type: 'auto'},
      function (error, result) {
        if(error){
          logger.error('Error Occured While Uploading To Cloudinary: 0%', error)
          return reject(error)
        } else{
          logger.info('File Uploaded Successfully To Cloudinary; 0%', result)
          return resolve(result)
        }
      } 
    ).end(file.buffer)
  })
}

const cloudinaryUploadHelper = async (file)=>{
  const results = await cloudinary.uploader.upload(file.buffer, {resource_type:'auto'});

  return results;
}

const deleteMediaFromCloudinary = async(publicId)=>{
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    logger.info(`Media Deleted From Cloudinary: ${publicId}`, result);
    return result;
  } catch (error) {
    logger.error(`Error Deleting Media From Cloudinary: ${publicId}`, error);
    throw error;
  }
}

module.exports = {uploadMediaToCloudinary, cloudinaryUploadHelper, deleteMediaFromCloudinary}