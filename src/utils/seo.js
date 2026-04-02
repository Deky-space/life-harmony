function normalizeSiteUrl(value) {
  return String(value || '').trim().replace(/\/+$/, '');
}

function getSiteOrigin(req, configuredSiteUrl) {
  const normalizedConfiguredUrl = normalizeSiteUrl(configuredSiteUrl);
  if (normalizedConfiguredUrl) {
    return normalizedConfiguredUrl;
  }

  if (!req) return '';

  return `${req.protocol}://${req.get('host')}`;
}

function buildAbsoluteUrl(origin, targetPath) {
  if (!targetPath) return origin || '';

  if (/^https?:\/\//i.test(targetPath)) {
    return targetPath;
  }

  if (!origin) return targetPath;

  const normalizedOrigin = normalizeSiteUrl(origin);
  const normalizedPath = String(targetPath).startsWith('/') ? targetPath : `/${targetPath}`;
  return `${normalizedOrigin}${normalizedPath}`;
}

function stripHtml(value) {
  return String(value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeXml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

module.exports = {
  normalizeSiteUrl,
  getSiteOrigin,
  buildAbsoluteUrl,
  stripHtml,
  escapeXml,
};
