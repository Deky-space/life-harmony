const { body, param, validationResult } = require('express-validator');

const loginValidationRules = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Zadejte platny email.')
    .normalizeEmail(),
  body('password')
    .isString()
    .isLength({ min: 8, max: 128 })
    .withMessage('Heslo musi mit 8-128 znaku.'),
];

const postValidationRules = [
  body('title')
    .trim()
    .isLength({ min: 3, max: 180 })
    .withMessage('Nazev musi mit 3-180 znaku.'),
  body('excerpt')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 600 })
    .withMessage('Perex muze mit maximalne 600 znaku.'),
  body('content')
    .trim()
    .isLength({ min: 20, max: 120000 })
    .withMessage('Obsah musi mit alespon 20 znaku.'),
  body('isPublished')
    .optional({ values: 'falsy' })
    .isIn(['on'])
    .withMessage('Neplatna hodnota publikace.'),
];

const postIdValidationRules = [
  param('id').isInt({ min: 1 }).withMessage('Neplatne ID clanku.').toInt(),
];

const slugValidationRules = [
  param('slug')
    .matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .withMessage('Neplatny slug.'),
];

function collectValidationErrors(req) {
  const result = validationResult(req);
  if (result.isEmpty()) return [];
  return result.array({ onlyFirstError: true }).map((err) => err.msg);
}

module.exports = {
  loginValidationRules,
  postValidationRules,
  postIdValidationRules,
  slugValidationRules,
  collectValidationErrors,
};
