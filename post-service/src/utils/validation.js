const joi = require('joi');
const postLogger = require('../utils/postLogger');

const validatePostInput = (data) => {
  const valSchema = joi.object({
    postContent: joi.string().min(2).required(),
    mediaUrl: joi.array()
  })

  return valSchema.validate(data)
}

const inValidatePostCache = async(req, input) => {
  
  const cachePost = `post_${input}`
  await req.redisClient.del(cachePost)

  const keys = await req.redisClient.keys('posts_page:*')
  
  if(keys.length > 0){
    await req.redisClient.del(keys);
    postLogger.info(`Invalidated ${keys.length} cache entries related to posts after ${input} operation`);
  }
}

module.exports = {validatePostInput, inValidatePostCache}