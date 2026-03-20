const express = require('express');
const { requireAuth } = require('../middlewares/authMiddleware');
const { upload } = require('../middlewares/uploadMiddleware');
const {
  postValidationRules,
  postIdValidationRules,
} = require('../middlewares/validationMiddleware');
const adminPostController = require('../controllers/adminPostController');

const router = express.Router();

router.get('/', requireAuth, adminPostController.listPosts);
router.get('/new', requireAuth, adminPostController.renderCreatePost);
router.post('/', requireAuth, upload.single('coverImage'), postValidationRules, adminPostController.createPost);
router.get('/:id/edit', requireAuth, postIdValidationRules, adminPostController.renderEditPost);
router.put('/:id', requireAuth, postIdValidationRules, upload.single('coverImage'), postValidationRules, adminPostController.updatePost);
router.delete('/:id', requireAuth, postIdValidationRules, adminPostController.deletePost);

module.exports = router;
