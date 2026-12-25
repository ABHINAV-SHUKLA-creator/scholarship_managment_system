//validate.js: validate(schema) runs a zod schema on req.body and returns 400 with details

export function validate(schema) {
  return (req, res, next) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          details: error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
        });
      }
      next(error);
    }
  };
}
