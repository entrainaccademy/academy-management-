import { HttpError } from "../utils/http-error.js";

export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) return next(new HttpError(400, "VALIDATION_ERROR", "Invalid request data"));
    req.validatedBody = result.data;
    next();
  };
}
