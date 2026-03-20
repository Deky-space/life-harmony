const env = require('../config/env');
const authService = require('../services/authService');
const { collectValidationErrors } = require('../middlewares/validationMiddleware');

function renderLogin(req, res) {
  const flashError = req.session.flash?.type === 'error' ? req.session.flash.message : null;
  const oldEmail = req.session.flash?.oldEmail || '';
  req.session.flash = null;

  res.render('admin/login', {
    error: flashError || null,
    formData: { email: oldEmail },
  });
}

async function handleLogin(req, res, next) {
  try {
    const validationErrors = collectValidationErrors(req);
    const { email, password } = req.body;

    if (validationErrors.length) {
      return res.status(422).render('admin/login', {
        error: validationErrors[0],
        formData: { email: email || '' },
      });
    }

    const admin = await authService.verifyAdmin(email, password);

    if (!admin) {
      return res.status(401).render('admin/login', {
        error: 'Neplatne prihlasovaci udaje.',
        formData: { email: email || '' },
      });
    }

    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.user = admin;
      req.session.save((saveError) => {
        if (saveError) return next(saveError);
        return res.redirect('/admin/dashboard');
      });
    });
  } catch (error) {
    next(error);
  }
}

function handleLogout(req, res, next) {
  req.session.destroy((err) => {
    if (err) return next(err);

    res.clearCookie(env.sessionName, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.isProduction,
      path: '/',
    });

    return res.redirect('/admin/login');
  });
}

function renderDashboard(req, res) {
  res.render('admin/dashboard');
}

module.exports = {
  renderLogin,
  handleLogin,
  handleLogout,
  renderDashboard,
};
