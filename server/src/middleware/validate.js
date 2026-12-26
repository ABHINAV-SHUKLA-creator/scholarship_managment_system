/**
 * Validate Middleware
 * Validates the request body against a Zod schema
 */

export function validate(schema, source = "body") {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return next(result.error); // errorHandler already formats ZodError as a 400
    }
    req.validated = { ...(req.validated ?? {}), [source]: result.data };
    if (source === "body") req.body = result.data;
    next();
  };
}
