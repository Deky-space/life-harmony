const sanitizeHtml = require('sanitize-html');
const { readDb, writeDb, nextId } = require('../db/jsonDb');
const slugify = require('../utils/slugify');

function sortPostsByPublishDate(posts) {
  return posts
    .slice()
    .sort((a, b) => String(b.published_at || b.created_at).localeCompare(String(a.published_at || a.created_at)));
}

function getPublishedPosts() {
  return sortPostsByPublishDate(readDb().posts.filter((post) => post.is_published === 1));
}

function getAllPosts() {
  return sortPostsByPublishDate(readDb().posts);
}

function getPostBySlug(slug) {
  return readDb().posts.find((post) => post.slug === slug && post.is_published === 1) || null;
}

function getPostById(id) {
  const numericId = Number.parseInt(id, 10);
  if (!Number.isInteger(numericId) || numericId <= 0) return null;

  return readDb().posts.find((post) => post.id === numericId) || null;
}

function slugExists(slug, excludeId = null) {
  return readDb().posts.some((post) => post.slug === slug && post.id !== excludeId);
}

function createUniqueSlug(title, excludeId = null) {
  const base = slugify(title) || 'clanek';
  let slug = base;
  let counter = 1;

  while (slugExists(slug, excludeId)) {
    slug = `${base}-${counter++}`;
  }

  return slug;
}

function sanitizePostInput({ title, excerpt, content, coverImage, isPublished }) {
  const cleanTitle = String(title || '').trim();
  const cleanExcerpt = String(excerpt || '').trim();

  const cleanContent = sanitizeHtml(String(content || ''), {
    allowedTags: [
      'p', 'br', 'strong', 'em', 'u', 'blockquote', 'ul', 'ol', 'li',
      'h2', 'h3', 'h4', 'a', 'hr', 'img',
    ],
    allowedAttributes: {
      a: ['href', 'target', 'rel'],
      img: ['src', 'alt', 'title'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    transformTags: {
      a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer nofollow' }),
    },
  }).trim();

  return {
    title: cleanTitle,
    excerpt: cleanExcerpt,
    content: cleanContent,
    coverImage: coverImage || null,
    isPublished: Boolean(isPublished),
  };
}

function createPost(payload) {
  const clean = sanitizePostInput(payload);
  const db = readDb();
  const now = new Date().toISOString();
  const postId = nextId(db.posts);

  db.posts.push({
    id: postId,
    title: clean.title,
    slug: createUniqueSlug(clean.title),
    excerpt: clean.excerpt,
    content: clean.content,
    cover_image: clean.coverImage,
    is_published: clean.isPublished ? 1 : 0,
    published_at: clean.isPublished ? now : null,
    created_at: now,
    updated_at: now,
  });

  writeDb(db);
  return postId;
}

function updatePost(id, payload) {
  const numericId = Number.parseInt(id, 10);
  if (!Number.isInteger(numericId) || numericId <= 0) return null;

  const db = readDb();
  const postIndex = db.posts.findIndex((post) => post.id === numericId);
  if (postIndex === -1) return null;

  const existing = db.posts[postIndex];
  const clean = sanitizePostInput(payload);
  const now = new Date().toISOString();
  const nextPublishedAt = clean.isPublished
    ? (existing.published_at || now)
    : null;

  db.posts[postIndex] = {
    ...existing,
    title: clean.title,
    slug: createUniqueSlug(clean.title, numericId),
    excerpt: clean.excerpt,
    content: clean.content,
    cover_image: clean.coverImage || existing.cover_image,
    is_published: clean.isPublished ? 1 : 0,
    published_at: nextPublishedAt,
    updated_at: now,
  };

  writeDb(db);
  return db.posts[postIndex];
}

function deletePost(id) {
  const numericId = Number.parseInt(id, 10);
  if (!Number.isInteger(numericId) || numericId <= 0) return false;

  const db = readDb();
  const nextPosts = db.posts.filter((post) => post.id !== numericId);

  if (nextPosts.length === db.posts.length) {
    return false;
  }

  db.posts = nextPosts;
  writeDb(db);
  return true;
}

module.exports = {
  getPublishedPosts,
  getAllPosts,
  getPostBySlug,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  createUniqueSlug,
};
