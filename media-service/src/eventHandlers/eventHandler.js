const Media = require('../models/Media');
const { deleteMediaFromCloudinary } = require('../utils/cloudinary');
const logger = require('../utils/mediaLogger');

const handleDeletedPost = async (event)=>{
  console.log(event, 'event received in media service');
  const { postId, mediaUrl } = event;
  try {
    const deleteMedia = await Media.find({_id: {$in: mediaUrl}});
    console.log(deleteMedia, 'media to delete');
    for(const media of deleteMedia){
      await deleteMediaFromCloudinary(media.publicId);
      await Media.findByIdAndDelete(media._id);
      logger.info(`Deleted Media ${media._id} associated with Deleted Post ${postId}`);
    }
    logger.info(`Processed Deletion of Media For Post Id: ${postId}`);
    
  } catch (error) {
    logger.error('Error Occured While Deleting Media for Deleted Post:', error);
  }
}

module.exports = {handleDeletedPost}