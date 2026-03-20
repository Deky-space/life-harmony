const fs = require('fs');
const path = require('path');
const postService = require('../services/postService');
const env = require('../config/env');
const { collectValidationErrors } = require('../middlewares/validationMiddleware');

function safeDeleteUploadedFile(file) {
  if (!file?.filename) return;
  const absolutePath = path.join(env.uploadDir, file.filename);
  fs.unlink(absolutePath, () => {});
}

function listPosts(req, res) {
  const posts = postService.getAllPosts();
  const flash = req.session.flash || null;
  req.session.flash = null;

  res.render('admin/posts-list', {
    posts,
    flash,
  });
}

function renderCreatePost(req, res) {
  const flash = req.session.flash || null;
  req.session.flash = null;

  res.render('admin/post-create', {
    errors: [],
    formData: {
      title: '',
      excerpt: '',
      content: '',
      isPublished: false,
    },
    flash,
  });
}

function createPost(req, res, next) {
  try {
    const validationErrors = collectValidationErrors(req);
    const { title, excerpt, content, isPublished } = req.body;
    const coverImage = req.file ? `${env.uploadUrlBasePath}/${req.file.filename}` : null;

    if (validationErrors.length) {
      safeDeleteUploadedFile(req.file);
      return res.status(422).render('admin/post-create', {
        errors: validationErrors,
        formData: {
          title: title || '',
          excerpt: excerpt || '',
          content: content || '',
          isPublished: isPublished === 'on',
        },
        flash: null,
      });
    }

    postService.createPost({
      title,
      excerpt,
      content,
      coverImage,
      isPublished: isPublished === 'on',
    });

    req.session.flash = { type: 'success', message: 'Clanek byl vytvoren.' };
    return res.redirect('/admin/posts');
  } catch (error) {
    return next(error);
  }
}

function renderEditPost(req, res) {
  const post = postService.getPostById(req.params.id);

  if (!post) {
    req.session.flash = { type: 'error', message: 'Clanek nebyl nalezen.' };
    return res.redirect('/admin/posts');
  }

  const flash = req.session.flash || null;
  req.session.flash = null;

  return res.render('admin/post-edit', {
    post,
    errors: [],
    formData: {
      title: post.title,
      excerpt: post.excerpt || '',
      content: post.content,
      isPublished: Boolean(post.is_published),
    },
    flash,
  });
}

function updatePost(req, res, next) {
  try {
    const post = postService.getPostById(req.params.id);
    if (!post) {
      safeDeleteUploadedFile(req.file);
      req.session.flash = { type: 'error', message: 'Clanek nebyl nalezen.' };
      return res.redirect('/admin/posts');
    }

    const validationErrors = collectValidationErrors(req);
    const { title, excerpt, content, isPublished } = req.body;
    const coverImage = req.file ? `${env.uploadUrlBasePath}/${req.file.filename}` : null;

    if (validationErrors.length) {
      safeDeleteUploadedFile(req.file);
      return res.status(422).render('admin/post-edit', {
        post,
        errors: validationErrors,
        formData: {
          title: title || '',
          excerpt: excerpt || '',
          content: content || '',
          isPublished: isPublished === 'on',
        },
        flash: null,
      });
    }

    postService.updatePost(req.params.id, {
      title,
      excerpt,
      content,
      coverImage,
      isPublished: isPublished === 'on',
    });

    req.session.flash = { type: 'success', message: 'Clanek byl upraven.' };
    return res.redirect('/admin/posts');
  } catch (error) {
    return next(error);
  }
}

function deletePost(req, res) {
  const deleted = postService.deletePost(req.params.id);
  req.session.flash = deleted
    ? { type: 'success', message: 'Clanek byl smazan.' }
    : { type: 'error', message: 'Clanek nebyl nalezen.' };

  res.redirect('/admin/posts');
}

module.exports = {
  listPosts,
  renderCreatePost,
  createPost,
  renderEditPost,
  updatePost,
  deletePost,
};
