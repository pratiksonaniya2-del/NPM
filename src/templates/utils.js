export function buildUtilFiles() {
  const apiErrorContent = `/**
 * Standardized operational API error.
 */
class ApiError extends Error {
  constructor(statusCode, message = "Something went wrong", errors = [], stack = "") {
    super(message);
    this.statusCode = statusCode;
    this.data = null;
    this.message = message;
    this.success = false;
    this.errors = errors;

    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

export default ApiError;
`;

  const apiResponseContent = `/**
 * Standardized API success response wrapper.
 */
class ApiResponse {
  constructor(statusCode, data = null, message = "Success") {
    this.statusCode = statusCode;
    this.data = data;
    this.message = message;
    this.success = statusCode < 400;
  }
}

export default ApiResponse;
`;

  const asyncHandlerContent = `/**
 * Wraps async Express route handlers and forwards errors to next().
 */
const asyncHandler = (requestHandler) => (req, res, next) => {
  Promise.resolve(requestHandler(req, res, next)).catch(next);
};

export default asyncHandler;
`;

  return [
    { path: "utils/ApiError.js", content: apiErrorContent },
    { path: "utils/ApiResponse.js", content: apiResponseContent },
    { path: "utils/asyncHandler.js", content: asyncHandlerContent },
  ];
}
