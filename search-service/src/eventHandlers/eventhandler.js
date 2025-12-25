const Search = require('../models/Search');
const logger = require('../utils/searchLogger');

const handleCreatedPost = async(event) => {
  console.log(event, 'event in search service');
  try {

    const newSearchPost = await Search.create({
      postId: event.postId,
      userId: event.user,
      content: event.content,
      createdAt: event.createdAt
    });


    logger.info(`Search Post Created successfully ${event.postId}, ${newSearchPost._id.toString()}`);

  } catch (error) {
    logger.error('Error handling created post event:', error);
  }
}

const handleDeletedPost = async(event) => {
  try {

    await Search.findOneAndDelete({postId: event.postId});

    logger.info(`Search Post Deleted successfully ${event.postId}`);

  } catch (error) {
    logger.error('Error handling deleted post event:', error);
  }
}

module.exports = { handleCreatedPost, handleDeletedPost };
