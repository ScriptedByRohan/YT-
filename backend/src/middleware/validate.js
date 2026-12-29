import { validationResult } from 'express-validator';

/**
 * Validate request using express-validator chains attached to a route.
 * On failure returns 422 with field-level messages.
 */
export function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      error: 'Validation failed.',
      details: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
}
