const { validationResult } = require('express-validator');
const postService = require('../services/postService');

function renderHome(req, res) {
  const latestPosts = postService.getPublishedPosts().slice(0, 3);
  res.render('public/home', {
    latestPosts,
    pageTitle: 'Life Harmony | Koucink a Feng Shui pro zeny 50+',
    pageDescription: 'Restart zivota pro zeny 50+: koucink, feng shui, harmonie domova a vnitrni klid.',
  });
}

function renderBlogList(req, res) {
  const posts = postService.getPublishedPosts();
  res.render('public/blog-list', {
    posts,
    pageTitle: 'Blog | Life Harmony',
    pageDescription: 'Clanky o harmonii domova, feng shui a zenskem restartu zivota.',
  });
}

function renderBlogDetail(req, res) {
  const validation = validationResult(req);
  if (!validation.isEmpty()) {
    return res.status(404).render('public/404', {
      pageTitle: 'Stranka nenalezena | Life Harmony',
      pageDescription: 'Pozadovana stranka nebyla nalezena.',
    });
  }

  const post = postService.getPostBySlug(req.params.slug);

  if (!post) {
    return res.status(404).render('public/404', {
      pageTitle: 'Stranka nenalezena | Life Harmony',
      pageDescription: 'Pozadovana stranka nebyla nalezena.',
    });
  }

  return res.render('public/blog-detail', {
    post,
    pageTitle: `${post.title} | Life Harmony Blog`,
    pageDescription: post.excerpt || 'Clanek z blogu Life Harmony.',
  });
}

module.exports = {
  renderHome,
  renderBlogList,
  renderBlogDetail,
};
