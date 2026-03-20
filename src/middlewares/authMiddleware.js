function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.redirect('/admin/login');
  }

  return next();
}

function requireGuest(req, res, next) {
  if (req.session.user) {
    return res.redirect('/admin/dashboard');
  }

  return next();
}

module.exports = {
  requireAuth,
  requireGuest,
};
