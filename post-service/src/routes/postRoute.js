const express = require('express');
const { createPost, getAllPosts, getSinglePost, DeletePost } = require('../controllers/postController');
const { validateUser } = require('../middlewares/authMiddleware');

const router = express.Router()

router.use(validateUser)

router.post('/new-post', createPost)
router.get('/all-posts', getAllPosts)
router.get('/get-post/:id', getSinglePost)
router.delete('/delete-post/:id', DeletePost)

module.exports = router