const mongoose = require('mongoose')
const Media = require('./Media')

const postSchema = new mongoose.Schema({
  postContent:{
    type: String,
    required: true,
  },
  mediaUrl: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Media'
    },
  ],
  user: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now()
  }
}, {timestamps:true});

postSchema.index({})

module.exports = mongoose.model('Post', postSchema)