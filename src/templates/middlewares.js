export function buildMiddlewareFiles() {
  const authMiddlewareContent = `import jwt from "jsonwebtoken";
import env from "../config/env.js";
import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

function extractToken(req) {
  if (req.cookies?.accessToken) {
    return req.cookies.accessToken;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }

  return null;
}

export const verifyJWT = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);

  if (!token) {
    throw new ApiError(401, "Unauthorized: missing authentication token");
  }

  const secret = process.env.JWT_SECRET || env.jwtSecret;
  if (!secret) {
    throw new ApiError(500, "Server configuration error: JWT_SECRET missing");
  }

  const decoded = jwt.verify(token, secret);
  const user = await User.findById(decoded._id).select("-password");

  if (!user) {
    throw new ApiError(401, "Unauthorized: user no longer exists");
  }

  req.user = user;
  next();
});

export const authorizeRoles = (...roles) => {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, "Forbidden: insufficient permissions"));
    }
    return next();
  };
};
`;

  const errorMiddlewareContent = `import ApiError from "../utils/ApiError.js";

export function notFound(req, _res, next) {
  next(new ApiError(404, \`Route not found: \${req.originalUrl}\`));
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal Server Error";
  let errors = Array.isArray(err.errors) ? err.errors : [];

  if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed";
    errors = Object.values(err.errors).map((item) => item.message);
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = \`Invalid \${err.path}: \${err.value}\`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateFields = Object.keys(err.keyValue || {}).join(", ");
    message = duplicateFields
      ? \`Duplicate value for field(s): \${duplicateFields}\`
      : "Duplicate key error";
  } else if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid authentication token";
  } else if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Authentication token has expired";
  } else if (err.name === "MulterError") {
    statusCode = 400;
    message = err.message || "File upload error";
  }

  const response = {
    success: false,
    statusCode,
    message,
    ...(errors.length > 0 ? { errors } : {}),
    ...(process.env.NODE_ENV === "development" && err.stack
      ? { stack: err.stack }
      : {}),
  };

  res.status(statusCode).json(response);
}
`;

  const multerMiddlewareContent = `import fs from "node:fs";
import path from "node:path";
import multer from "multer";
import ApiError from "../utils/ApiError.js";

const uploadDir = path.resolve("uploads");
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const baseName = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .slice(0, 40);
    const uniqueSuffix = \`\${Date.now()}-\${Math.round(Math.random() * 1e9)}\`;
    cb(null, \`\${baseName || "file"}-\${uniqueSuffix}\${ext}\`);
  },
});

function fileFilter(_req, file, cb) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    cb(new ApiError(400, "Only JPEG, PNG, WEBP, and GIF files are allowed"));
    return;
  }
  cb(null, true);
}

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
});
`;

  return [
    { path: "middlewares/auth.middleware.js", content: authMiddlewareContent },
    { path: "middlewares/error.middleware.js", content: errorMiddlewareContent },
    { path: "middlewares/multer.middleware.js", content: multerMiddlewareContent },
  ];
}
