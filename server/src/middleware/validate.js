/**
 * Validate Middleware
 * Validates the request body against a Zod schema
 */
import { ZodError } from "zod";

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
