/**
 * validate({ body?, query?, params? }) with zod schemas.
 * Parsed values replace the originals, so unknown fields are stripped (S-1, S-11).
 * Express 4 makes req.query a getter-backed object, so the parsed query goes to req.validQuery
 * as well as being copied onto req.query.
 */
module.exports = (schemas) => (req, _res, next) => {
  try {
    if (schemas.params) req.params = schemas.params.parse(req.params);
    if (schemas.query) {
      req.validQuery = schemas.query.parse(req.query);
      req.query = req.validQuery;
    }
    if (schemas.body) req.body = schemas.body.parse(req.body ?? {});
    next();
  } catch (err) {
    next(err);
  }
};
