const express = require('express');
const rateLimit = require('express-rate-limit');
const env = require('../config/env');
const { slugValidationRules } = require('../middlewares/validationMiddleware');
const publicController = require('../controllers/publicController');

const router = express.Router();

const publicLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.publicRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path.startsWith('/public/'),
});

router.use(publicLimiter);

router.get('/', publicController.renderHome);
router.get('/koucink', publicController.renderCoaching);
router.get('/feng-shui', publicController.renderFengShui);
router.get('/blog', publicController.renderBlogList);
router.get('/blog/:slug', slugValidationRules, publicController.renderBlogDetail);

module.exports = router;
