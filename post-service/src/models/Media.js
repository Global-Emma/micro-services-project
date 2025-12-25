const mongoose = require('mongoose');

const mediaSchema = new mongoose.Schema({
  originalName: {
    type: String,
    required: true,
  },
  publicId: {
    type: String,
    required: true,
  },
  mimeType: {
    type: String,
    required: true,
  },
  url: {
    type: String,
    required: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
}, { timestamps: true });

module.exports = mongoose.model('Media', mediaSchema);
