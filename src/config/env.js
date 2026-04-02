require('dotenv').config();
const path = require('path');

function toBool(value, defaultValue = false) {
  if (value === undefined) return defaultValue;
  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
}

function toInt(value, defaultValue) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : defaultValue;
}

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const projectRoot = path.resolve(__dirname, '..', '..');

function resolveAppPath(value, fallbackValue) {
  const targetPath = value || fallbackValue;
  return path.isAbsolute(targetPath) ? targetPath : path.resolve(projectRoot, targetPath);
}

function normalizeBasePath(value, fallbackValue) {
  const normalized = String(value || fallbackValue || '').trim() || fallbackValue;
  const withLeadingSlash = normalized.startsWith('/') ? normalized : `/${normalized}`;
  return withLeadingSlash.length > 1 ? withLeadingSlash.replace(/\/+$/, '') : withLeadingSlash;
}

const defaultDbPath = isProduction ? '/var/data/app.sqlite' : path.join(projectRoot, 'data.json');
const defaultSessionFileDir = isProduction ? '/var/data/sessions' : path.join(projectRoot, 'sessions');
const defaultUploadDir = isProduction ? '/var/data/uploads' : path.join(projectRoot, 'public', 'uploads');

module.exports = {
  nodeEnv,
  isProduction,
  projectRoot,
  port: toInt(process.env.PORT, 30001),
  appName: process.env.APP_NAME || 'Life Harmony',
  siteUrl: (process.env.SITE_URL || '').trim(),
  sessionName: process.env.SESSION_NAME || 'lh.sid',
  sessionSecret: process.env.SESSION_SECRET || (isProduction ? '' : 'dev_only_change_me_please'),
  sessionFileDir: resolveAppPath(process.env.SESSION_FILE_DIR, defaultSessionFileDir),
  trustProxy: toBool(process.env.TRUST_PROXY, isProduction),
  loginRateLimitMax: toInt(process.env.LOGIN_RATE_LIMIT_MAX, 5),
  publicRateLimitMax: toInt(process.env.PUBLIC_RATE_LIMIT_MAX, 300),
  uploadMaxFileSizeMb: toInt(process.env.UPLOAD_MAX_FILE_SIZE_MB, 5),
  dbPath: resolveAppPath(process.env.DB_PATH, defaultDbPath),
  uploadDir: resolveAppPath(process.env.UPLOAD_DIR, defaultUploadDir),
  uploadUrlBasePath: normalizeBasePath(process.env.UPLOAD_URL_BASE_PATH, '/uploads'),
  seedAdminEmail: process.env.SEED_ADMIN_EMAIL || process.env.ADMIN_EMAIL || 'admin@example.com',
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || '',
};
