const express = require('express');
const rateLimit = require('express-rate-limit');
const env = require('../config/env');
const { requireAuth, requireGuest } = require('../middlewares/authMiddleware');
const { loginValidationRules } = require('../middlewares/validationMiddleware');
const adminAuthController = require('../controllers/adminAuthController');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.loginRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: 'Prilis mnoho pokusu o prihlaseni. Zkuste to pozdeji.',
});

router.get('/login', requireGuest, adminAuthController.renderLogin);
router.post('/login', requireGuest, loginLimiter, loginValidationRules, adminAuthController.handleLogin);
router.post('/logout', requireAuth, adminAuthController.handleLogout);
router.get('/dashboard', requireAuth, adminAuthController.renderDashboard);

module.exports = router;
