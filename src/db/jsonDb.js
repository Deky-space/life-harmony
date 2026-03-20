const fs = require('fs');
const path = require('path');
const env = require('../config/env');

const DB_PATH = env.dbPath;
const DB_DIR = path.dirname(DB_PATH);

function ensureDb() {
  fs.mkdirSync(DB_DIR, { recursive: true });

  if (!fs.existsSync(DB_PATH)) {
    const initial = {
      admin_users: [],
      posts: [],
    };
    atomicWrite(initial);
  }
}

function normalizeAdminUser(adminUser, fallbackId) {
  return {
    id: Number.isInteger(adminUser?.id) && adminUser.id > 0 ? adminUser.id : fallbackId,
    email: String(adminUser?.email || '').trim().toLowerCase(),
    password_hash: String(adminUser?.password_hash || '').trim(),
    created_at: String(adminUser?.created_at || new Date().toISOString()),
  };
}

function normalizePost(post, fallbackId) {
  return {
    id: Number.isInteger(post?.id) && post.id > 0 ? post.id : fallbackId,
    title: String(post?.title || '').trim(),
    slug: String(post?.slug || '').trim(),
    excerpt: post?.excerpt == null ? '' : String(post.excerpt),
    content: String(post?.content || '').trim(),
    cover_image: post?.cover_image || null,
    is_published: post?.is_published === 1 || post?.is_published === true ? 1 : 0,
    published_at: post?.published_at || null,
    created_at: String(post?.created_at || new Date().toISOString()),
    updated_at: String(post?.updated_at || new Date().toISOString()),
  };
}

function normalizeDbShape(data) {
  const source = data && typeof data === 'object' ? data : {};

  return {
    admin_users: Array.isArray(source.admin_users)
      ? source.admin_users.map((adminUser, index) => normalizeAdminUser(adminUser, index + 1))
      : [],
    posts: Array.isArray(source.posts)
      ? source.posts.map((post, index) => normalizePost(post, index + 1))
      : [],
  };
}

function atomicWrite(data) {
  const tempPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tempPath, DB_PATH);
}

function readDb() {
  ensureDb();

  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Datove uloziste ma neplatny format.');
    }

    return normalizeDbShape(parsed);
  } catch (error) {
    error.message = `Nepodarilo se nacist DB soubor (${DB_PATH}): ${error.message}`;
    throw error;
  }
}

function writeDb(data) {
  ensureDb();
  atomicWrite(normalizeDbShape(data));
}

function nextId(items) {
  return items.reduce((maxId, item) => {
    const itemId = Number.isInteger(item?.id) ? item.id : 0;
    return itemId > maxId ? itemId : maxId;
  }, 0) + 1;
}

module.exports = {
  ensureDb,
  readDb,
  writeDb,
  nextId,
  DB_PATH,
};
