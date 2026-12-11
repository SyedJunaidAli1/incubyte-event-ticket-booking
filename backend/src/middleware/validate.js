/**
 * Validate `req.body` against a Zod schema. On success the parsed (and
 * coerced) value replaces the body; on failure the ZodError flows into the
 * central error handler.
 */
function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) return next(result.error);
    req.body = result.data;
    return next();
  };
}

module.exports = { validate };
