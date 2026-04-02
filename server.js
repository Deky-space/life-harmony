const fs = require('fs');
const path = require('path');
const express = require('express');
const session = require('express-session');
const methodOverride = require('method-override');
const helmet = require('helmet');
const multer = require('multer');
const FileStoreFactory = require('session-file-store');

const env = require('./src/config/env');
const { ensureDb } = require('./src/db/jsonDb');
const { attachCsrfToken, requireCsrfToken } = require('./src/middlewares/csrfMiddleware');
const publicRoutes = require('./src/routes/publicRoutes');
const adminAuthRoutes = require('./src/routes/adminAuthRoutes');
const adminPostRoutes = require('./src/routes/adminPostRoutes');
const postService = require('./src/services/postService');
const { getSiteOrigin, buildAbsoluteUrl, escapeXml } = require('./src/utils/seo');

if (env.isProduction && !env.sessionSecret) {
  throw new Error('SESSION_SECRET musi byt nastaven v production.');
}

ensureDb();
fs.mkdirSync(env.uploadDir, { recursive: true });
fs.mkdirSync(env.sessionFileDir, { recursive: true });

const app = express();
const bundledUploadsDir = path.join(__dirname, 'public', 'uploads');
const staticSitemapEntries = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/koucink', changefreq: 'monthly', priority: '0.8' },
  { path: '/feng-shui', changefreq: 'monthly', priority: '0.8' },
  { path: '/blog', changefreq: 'weekly', priority: '0.9' },
];

function formatSitemapDate(value) {
  if (!value) return '';

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';

  return parsed.toISOString().slice(0, 10);
}

function renderSitemapXml(origin) {
  const urls = [
    ...staticSitemapEntries.map((entry) => ({
      loc: buildAbsoluteUrl(origin, entry.path),
      changefreq: entry.changefreq,
      priority: entry.priority,
      lastmod: '',
    })),
    ...postService.getPublishedPosts().map((post) => ({
      loc: buildAbsoluteUrl(origin, `/blog/${post.slug}`),
      changefreq: 'monthly',
      priority: '0.7',
      lastmod: formatSitemapDate(post.updated_at || post.published_at || post.created_at),
    })),
  ];

  const urlNodes = urls.map((entry) => {
    const lastmodNode = entry.lastmod ? `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>\n` : '';
    return [
      '  <url>',
      `    <loc>${escapeXml(entry.loc)}</loc>`,
      lastmodNode.trimEnd(),
      `    <changefreq>${entry.changefreq}</changefreq>`,
      `    <priority>${entry.priority}</priority>`,
      '  </url>',
    ].filter(Boolean).join('\n');
  }).join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urlNodes,
    '</urlset>',
  ].join('\n');
}

if (env.trustProxy) {
  app.set('trust proxy', 1);
}

app.disable('x-powered-by');

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use((req, res, next) => {
  const siteOrigin = getSiteOrigin(req, env.siteUrl);
  res.locals.siteOrigin = siteOrigin;
  res.locals.siteName = env.appName;
  res.locals.currentUrl = buildAbsoluteUrl(siteOrigin, req.originalUrl || req.url || '/');
  next();
});

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'none'"],
      formAction: ["'self'"],
      upgradeInsecureRequests: env.isProduction ? [] : null,
    },
  },
  crossOriginEmbedderPolicy: false,
}));

app.use(express.urlencoded({ extended: false }));
app.use(express.json({ limit: '1mb' }));
app.use(methodOverride('_method'));

app.get('/robots.txt', (req, res) => {
  const siteOrigin = getSiteOrigin(req, env.siteUrl);

  res.type('text/plain').send([
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    '',
    `Sitemap: ${buildAbsoluteUrl(siteOrigin, '/sitemap.xml')}`,
  ].join('\n'));
});

app.get('/sitemap.xml', (req, res) => {
  const siteOrigin = getSiteOrigin(req, env.siteUrl);
  res.type('application/xml').send(renderSitemapXml(siteOrigin));
});

app.use('/public', express.static(path.join(__dirname, 'public'), {
  maxAge: env.isProduction ? '7d' : 0,
  etag: true,
}));

app.use(express.static(path.join(__dirname, 'public'), {
  index: false,
  maxAge: env.isProduction ? '1d' : 0,
  etag: true,
}));

if (env.uploadDir !== bundledUploadsDir) {
  app.use(env.uploadUrlBasePath, express.static(env.uploadDir, {
    index: false,
    maxAge: env.isProduction ? '7d' : 0,
    etag: true,
  }));
}

const FileStore = FileStoreFactory(session);
const sessionStore = env.isProduction
  ? new FileStore({
      path: env.sessionFileDir,
      retries: 1,
      ttl: 60 * 60 * 8,
      logFn: function () {},
    })
  : undefined;

app.use(session({
  name: env.sessionName,
  secret: env.sessionSecret || 'dev_only_change_me_please',
  proxy: env.trustProxy,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  ...(sessionStore ? { store: sessionStore } : {}),
  cookie: {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 8,
  },
}));

app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  res.locals.csrfToken = null;
  res.locals.flash = req.session.flash || null;
  res.locals.currentPath = req.path;
  req.session.flash = null;
  next();
});

app.use('/admin', attachCsrfToken, requireCsrfToken);

app.use('/', publicRoutes);
app.use('/admin', adminAuthRoutes);
app.use('/admin/posts', adminPostRoutes);

app.use((req, res) => {
  if (req.path.startsWith('/admin')) {
    return res.status(404).send('404 - Stranka nebyla nalezena');
  }

  return res.status(404).render('public/404', {
    pageTitle: 'Stránka nenalezena | Life Harmony',
    pageDescription: 'Požadovaná stránka nebyla nalezena.',
    metaRobots: 'noindex,follow',
  });
});

app.use((err, req, res, next) => {
  if (!err) return next();

  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? `Soubor je prilis velky. Maximalni velikost je ${env.uploadMaxFileSizeMb} MB.`
      : 'Nahrani souboru se nezdarilo.';

    req.session.flash = { type: 'error', message };
    return res.redirect(req.get('Referrer') || '/admin/posts');
  }

  if (err.code === 'EBADCSRFTOKEN') {
    req.session.flash = { type: 'error', message: 'Platnost formulare vyprsela. Odeslete formular znovu.' };
    const fallback = req.path.startsWith('/admin') ? '/admin/login' : '/';
    return res.redirect(req.get('Referrer') || fallback);
  }

  const statusCode = Number.isInteger(err.status) ? err.status : 500;
  console.error('[ERROR]', {
    path: req.originalUrl,
    method: req.method,
    statusCode,
    message: err.message,
    stack: env.isProduction ? undefined : err.stack,
  });

  if (req.path.startsWith('/admin')) {
    return res.status(statusCode).send(env.isProduction ? 'Doslo k chybe.' : `Doslo k chybe: ${err.message}`);
  }

  return res.status(statusCode).render('public/500', {
    pageTitle: 'Došlo k chybe | Life Harmony',
    pageDescription: 'Omlouváme se, nastala neocekávaná chyba.',
    metaRobots: 'noindex,follow',
    errorMessage: env.isProduction ? null : err.message,
  });
});

const server = app.listen(env.port, () => {
  console.log(`[BOOT] ${env.appName} bezi na portu ${env.port} (${env.nodeEnv})`);
});

function shutdown(signal) {
  console.log(`[SHUTDOWN] Received ${signal}, closing server...`);
  server.close(() => {
    console.log('[SHUTDOWN] HTTP server closed.');
    process.exit(0);
  });

  setTimeout(() => {
    console.error('[SHUTDOWN] Force exit after timeout.');
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
