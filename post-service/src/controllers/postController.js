const Post = require('../models/Post');
const logger = require('../utils/postLogger');
const { publishEvents } = require('../utils/rabbitmq');
const { validatePostInput, inValidatePostCache } = require('../utils/validation');

const createPost = async(req, res) => {
  logger.info('Post Creation Endpoint Hit.....')
  try {
    const {error} = validatePostInput(req.body);

    if(error){
      logger.warn('Validation Error', error.details[0].message)
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      })
    }

    // get info from the request body
    const userId = req.userInfo.userId

    const {postContent, mediaUrl} = req.body;

    const newPost = await Post.create({
      postContent,
      user: userId,
      mediaUrl: mediaUrl || []
    });

    // Publish new post event to RabbitMQ
    await publishEvents('created_post', {
      postId: newPost._id,
      user: newPost.user,
      content: newPost.postContent,
      createdAt: newPost.createdAt
    })

    logger.warn('new post created Successfully', newPost._id);

    inValidatePostCache(req, newPost._id.toString())

    res.status(201).json({
      success: true,
      message: 'New Post Created Successfully',
      newPost,
    })

  } catch (error) {
    logger.error('Error occured During post creation:', error)
    res.status(500).json({
      success: false,
      message: 'Internal Error Occured During Post Creation'
    })
  }
}

const getAllPosts = async(req, res)=>{
  logger.info('Get Post Endpoint Hit....')
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1 ) * limit

    const cachekey = `posts_page:${page}_limit:${limit}`

    // check if the cached key has been sent already if so return immediately from cache
    const cachePost = await req.redisClient.get(cachekey);

    if(cachePost){
      return res.json(JSON.parse(cachePost))
    }

    const allPosts = await Post.find({}).sort({createdAt: -1}).skip(skip).limit(limit)

    const totalPosts = await Post.countDocuments()
    
    const result = {
      allPosts,
      currentPage: page,
      totalPages: Math.ceil(totalPosts/limit),
      totalPosts
    }

    // Save to Redis cache
    await req.redisClient.setex(cachekey, 300, JSON.stringify(result));

    return res.status(200).json({
        result
      })
  } catch (error) {
    logger.error('Error occured While Getting all Posts', error)
    return res.status(400).json({
        success: false,
        message: 'internal Error occured While Getting All posts'
      })
  }
}

const getSinglePost = async(req, res)=>{
  logger.info('Get Post Endpoint Hit.....')
  try {
    const postId = req.params.id;
    const cacheKey = `post_${postId}`;

    // check if the cached key has been sent already if soreturn immediately from cache
    const cachedPost = await req.redisClient.get(cacheKey);

    if(cachedPost){
      return res.json(JSON.parse(cachedPost));
    }

    const singlePost = await Post.findById(postId).populate('mediaUrl');

    if(!singlePost){
      logger.warn('Single Post Not Found')
      return res.status(404).json({
        success: false,
        message: 'Single Post Not Found'
      })
    }

    await req.redisClient.setex(cacheKey, 3600, JSON.stringify(singlePost))

    res.status(200).json({
      success: true,
      message: 'Post Gotten Successfully',
      post: singlePost
    })
  } catch (error) {
    logger.error('Error occured While Getting Singl Post', error)
    return res.status(500).json({
        success: false,
        message: 'Error occured While Getting Singl Post'
      })
  }
}

const DeletePost = async(req, res) =>{
  logger.info('Delete Post Endpoint Reached...........')
  try {
    const post = await Post.findOneAndDelete({
      _id: req.params.id,
      user: req.userInfo.userId
    });

    if(!post){
      logger.warn('Post Not Found')
      return res.status(400).json({
        success: false,
        message: 'Post Not found'
      })
    }

    // Publish deleted post event to RabbitMQ
    await publishEvents('deleted_post', {
      postId: req.params.id,
      user: req.userInfo.userId,
      mediaUrl: post.mediaUrl
    })

    await inValidatePostCache(req, req.params.id)

    logger.info('post Deleted Successfully')
     res.status(200).json({
      success: true,
      message: 'post Deleted Successfully',
    })


  } catch (error) {
    logger.error('Error occured While Deleting Post:', error)
    logger.info('post Deleted Successfully')
    return res.status(500).json({
      success: false,
      message: 'Internal Server Error occurred During Deleting Post',
    })
    
  }
}

module.exports = {
  createPost,
  getAllPosts,
  getSinglePost,
  DeletePost
}
