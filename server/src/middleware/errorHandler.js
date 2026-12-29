//errorHandler.js: central handler that maps ApiError, Mongoose validation and duplicate-key errors, and JWT errors to clean JSON responses. Hide stack traces in production.

import { ZodError } from "zod";
import mongoose from "mongoose";
import ApiError from "../utils/ApiError.js";
import env from "../config/env.js";

export function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Error Handler Middleware
 * Centralized error handling for the application
 */
export function errorHandler(err, req, res, next) {
  let status = Number.isInteger(err.statusCode)
    && err.statusCode >= 400
    && err.statusCode <= 599
        ? err.statusCode
        : 500;
        
  let message = err.message || "Internal Server Error";
  let details = err.details;

  if (err instanceof ZodError) {
    status = 400;
    message = "Validation failed";
    details = err.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
  } else if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = "Validation failed";
    details = Object.values(err.errors).map((e) => ({ path: e.path, message: e.message }));
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    status = 409;
    message = "Duplicate value";
    details = {
      fields: Object.keys(err.keyValue ?? {}),
    };
  } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    status = 401;
    message = "Invalid or expired token";
  } else if (err.name === "MulterError") {
    status = 400;
  }

  if (status >= 500) {
    console.error(err);
    if (env.NODE_ENV === "production") message = "Internal Server Error";
  }

  res.status(status).json({
    success: false,
    message,
    ...(details && { details }),
    ...(env.NODE_ENV !== "production" && { stack: err.stack }),
  });
}
