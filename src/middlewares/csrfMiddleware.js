const crypto = require('crypto');

const SESSION_KEY = 'csrfToken';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function ensureSessionToken(req) {
  if (!req.session) {
    throw new Error('CSRF middleware vyzaduje express-session.');
  }

  if (!req.session[SESSION_KEY]) {
    req.session[SESSION_KEY] = crypto.randomBytes(32).toString('hex');
  }

  return req.session[SESSION_KEY];
}

function tokensMatch(sessionToken, requestToken) {
  if (!sessionToken || !requestToken) return false;

  const left = Buffer.from(String(sessionToken), 'utf8');
  const right = Buffer.from(String(requestToken), 'utf8');

  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function attachCsrfToken(req, res, next) {
  res.locals.csrfToken = ensureSessionToken(req);
  next();
}

function requireCsrfToken(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const sessionToken = ensureSessionToken(req);
  const requestToken = req.body?._csrf || req.headers['x-csrf-token'];

  if (tokensMatch(sessionToken, requestToken)) {
    return next();
  }

  const error = new Error('Neplatny CSRF token.');
  error.code = 'EBADCSRFTOKEN';
  return next(error);
}

module.exports = {
  attachCsrfToken,
  requireCsrfToken,
};
