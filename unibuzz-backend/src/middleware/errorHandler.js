export function notFound(req, res, next) {
  res.status(404);
  next(new Error(`Route not found — ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  let message = statusCode >= 500 ? "Internal server error" : err.message;

  // Mongoose bad ObjectId
  if (err.name === "CastError" && err.kind === "ObjectId") {
    statusCode = 404;
    message = "Resource not found";
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid value for ${err.path || "field"}`;
  }

  // Mongoose validation error
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
  }

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    statusCode = 400;
    message = "Request body must contain valid JSON";
  }

  if (err.message?.startsWith("CORS blocked")) {
    statusCode = 403;
    message = "Origin is not allowed";
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    const accountFields = new Set(["email", "username", "collegeRegistrationNumber"]);
    message = fields.some((field) => accountFields.has(field))
      ? "An account already exists with one or more of these details"
      : "This value is already in use";
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
}
