const fs = require('fs');
const path = require('path');
const { ensureDb, writeDb, DB_PATH } = require('../src/db/jsonDb');
const slugify = require('../src/utils/slugify');

function parseJsonFile(jsonPath) {
  if (!fs.existsSync(jsonPath)) {
    throw new Error(`JSON source file not found: ${jsonPath}`);
  }

  const raw = fs.readFileSync(jsonPath, 'utf8');
  const parsed = JSON.parse(raw);

  return {
    adminUsers: Array.isArray(parsed.admin_users) ? parsed.admin_users : [],
    posts: Array.isArray(parsed.posts) ? parsed.posts : [],
  };
}

function toIso(value) {
  if (!value) return new Date().toISOString();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function normalizePost(post) {
  return {
    id: Number.isInteger(post.id) && post.id > 0 ? post.id : null,
    title: String(post.title || '').trim(),
    slug: String(post.slug || '').trim(),
    excerpt: post.excerpt == null ? '' : String(post.excerpt),
    content: String(post.content || '').trim(),
    cover_image: post.cover_image || null,
    is_published: post.is_published === 1 || post.is_published === true ? 1 : 0,
    published_at: post.published_at ? toIso(post.published_at) : null,
    created_at: toIso(post.created_at),
    updated_at: toIso(post.updated_at),
  };
}

function createUniqueSlugForImport(posts, inputSlug, title, idHint) {
  const slugBase = (slugify(inputSlug) || slugify(title) || (idHint ? `clanek-${idHint}` : 'clanek')).toLowerCase();
  let slug = slugBase;
  let counter = 1;

  while (true) {
    const found = posts.find((post) => post.slug === slug);
    if (!found) return slug;
    if (idHint && found.id === idHint) return slug;
    slug = `${slugBase}-${counter++}`;
  }
}

function importData(jsonPath) {
  ensureDb();
  const source = parseJsonFile(jsonPath);
  const target = {
    admin_users: [],
    posts: [],
  };

  let importedAdmins = 0;
  let importedPosts = 0;

  for (const admin of source.adminUsers) {
    const email = String(admin.email || '').trim().toLowerCase();
    const passwordHash = String(admin.password_hash || '').trim();
    if (!email || !passwordHash) continue;
    if (target.admin_users.some((user) => user.email === email)) continue;

    target.admin_users.push({
      id: target.admin_users.length + 1,
      email,
      password_hash: passwordHash,
      created_at: toIso(admin.created_at),
    });
    importedAdmins += 1;
  }

  for (const rawPost of source.posts) {
    const post = normalizePost(rawPost);
    if (!post.title || !post.content) continue;

    target.posts.push({
      id: target.posts.length + 1,
      title: post.title,
      slug: createUniqueSlugForImport(target.posts, post.slug, post.title, post.id),
      excerpt: post.excerpt,
      content: post.content,
      cover_image: post.cover_image,
      is_published: post.is_published,
      published_at: post.published_at,
      created_at: post.created_at,
      updated_at: post.updated_at,
    });
    importedPosts += 1;
  }

  writeDb(target);

  return {
    importedAdmins,
    importedPosts,
    sourceAdmins: source.adminUsers.length,
    sourcePosts: source.posts.length,
  };
}

const jsonPath = path.resolve(process.env.JSON_IMPORT_PATH || path.join(process.cwd(), 'data.json'));

try {
  const result = importData(jsonPath);
  console.log(`[OK] JSON storage import completed from ${jsonPath} to ${DB_PATH}`);
  console.log(`[INFO] Admins imported: ${result.importedAdmins}/${result.sourceAdmins}`);
  console.log(`[INFO] Posts processed: ${result.importedPosts}/${result.sourcePosts}`);
  process.exit(0);
} catch (error) {
  console.error('[ERROR] JSON import failed:', error.message);
  process.exit(1);
}
