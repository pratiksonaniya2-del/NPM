import crypto from "node:crypto";
import { DEPENDENCIES, DEV_DEPENDENCIES } from "../constants.js";

export function sanitizePackageName(name) {
  const cleaned = String(name || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^[._-]+|[._-]+$/g, "");

  return cleaned || "express-mongo-backend";
}

export function toDatabaseName(name) {
  return sanitizePackageName(name).replace(/[^a-z0-9]+/g, "_");
}

export function buildRootFiles({
  projectName,
  port,
  corsOrigin = "http://localhost:3000",
}) {
  const pkgName = sanitizePackageName(projectName);
  const dbName = toDatabaseName(pkgName);
  const jwtSecret = crypto.randomBytes(32).toString("hex");

  const packageJson = {
    name: pkgName,
    version: "1.0.0",
    description: "Express + MongoDB (ESM) backend API",
    type: "module",
    main: "server.js",
    scripts: {
      dev: "nodemon server.js",
      start: "node server.js",
    },
    engines: {
      node: ">=18.0.0",
    },
    dependencies: { ...DEPENDENCIES },
    devDependencies: { ...DEV_DEPENDENCIES },
  };

  const envContent = [
    `PORT=${port}`,
    "NODE_ENV=development",
    `MONGO_URI=mongodb://127.0.0.1:27017/${dbName}`,
    `JWT_SECRET=${jwtSecret}`,
    "JWT_EXPIRES_IN=7d",
    `CORS_ORIGIN=${corsOrigin}`,
    "",
  ].join("\n");

  const envExampleContent = [
    `PORT=${port}`,
    "NODE_ENV=development",
    `MONGO_URI=mongodb://127.0.0.1:27017/${dbName}`,
    "JWT_SECRET=replace-with-your-super-secret-jwt-key",
    "JWT_EXPIRES_IN=7d",
    `CORS_ORIGIN=${corsOrigin}`,
    "",
  ].join("\n");

  const gitignoreContent = [
    "# Dependencies",
    "node_modules/",
    "",
    "# Environment variables",
    ".env",
    ".env.local",
    ".env.*.local",
    "",
    "# Uploads (keep folder via .gitkeep)",
    "uploads/*",
    "!uploads/.gitkeep",
    "",
    "# Logs & OS artifacts",
    "logs/",
    "*.log",
    "npm-debug.log*",
    ".DS_Store",
    "Thumbs.db",
    "",
    "# Build & coverage",
    "coverage/",
    "dist/",
    "",
  ].join("\n");

  const appJsContent = `import path from "node:path";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";

import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./routes/auth.routes.js";
import { errorHandler, notFound } from "./middlewares/error.middleware.js";

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin: allowedOrigins.includes("*") ? true : allowedOrigins,
    credentials: true,
  })
);

if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(cookieParser());
app.use("/uploads", express.static(path.resolve("uploads")));

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Express + MongoDB API is running",
    health: "/api/v1/health",
  });
});

app.use("/api/v1/health", healthRoutes);
app.use("/api/v1/auth", authRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
`;

  const serverJsContent = `import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";
import connectDB from "./config/db.js";
import env from "./config/env.js";

let server;

async function startServer() {
  try {
    await connectDB();
    server = app.listen(env.port, () => {
      console.log(
        \`Server running in \${env.nodeEnv} mode on http://localhost:\${env.port}\`
      );
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(\`\\n\${signal} received. Shutting down gracefully...\`);
  try {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error("Error during shutdown:", error.message);
    process.exit(1);
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection:", reason);
  shutdown("unhandledRejection");
});

startServer();
`;

  const readmeContent = `# ${pkgName}

Express + MongoDB (ES Modules) backend API scaffolded with \`create-api-structure\`.

## Project Structure

\`\`\`text
.
├── config/
│   ├── db.js                  # Mongoose connection setup
│   └── env.js                 # Environment configuration
├── controllers/
│   ├── auth.controller.js     # Register, login, logout, current user
│   └── health.controller.js   # Health check handler
├── middlewares/
│   ├── auth.middleware.js     # JWT cookie/bearer verification
│   ├── error.middleware.js    # 404 + centralized error handler
│   └── multer.middleware.js   # File upload storage and filter
├── models/
│   └── user.model.js          # User schema with bcrypt + JWT methods
├── routes/
│   ├── auth.routes.js         # /api/v1/auth/*
│   └── health.routes.js       # /api/v1/health
├── uploads/                   # Uploaded files directory
├── utils/
│   ├── ApiError.js            # Custom HTTP error class
│   ├── ApiResponse.js         # Standard JSON response wrapper
│   └── asyncHandler.js        # Async route wrapper
├── .env                       # Local environment variables
├── .env.example               # Example environment template
├── .gitignore
├── app.js                     # Express app & middleware pipeline
├── package.json
└── server.js                  # Entry point & DB bootstrap
\`\`\`

## Quick Start

1. Make sure MongoDB is running locally or update \`MONGO_URI\` in \`.env\`.
2. Start the development server:

\`\`\`bash
npm run dev
\`\`\`

Or start in production mode:

\`\`\`bash
npm start
\`\`\`

## Starter API Endpoints

- \`GET /\` — API welcome message
- \`GET /api/v1/health\` — Health & uptime status
- \`POST /api/v1/auth/register\` — Register user (supports JSON or \`multipart/form-data\` with \`avatar\`)
- \`POST /api/v1/auth/login\` — Login and receive JWT cookie + token
- \`POST /api/v1/auth/logout\` — Clear JWT cookie (protected)
- \`GET /api/v1/auth/me\` — Fetch authenticated user profile (protected)
`;

  return [
    { path: "package.json", content: `${JSON.stringify(packageJson, null, 2)}\n` },
    { path: ".env", content: envContent },
    { path: ".env.example", content: envExampleContent },
    { path: ".gitignore", content: gitignoreContent },
    { path: "app.js", content: appJsContent },
    { path: "server.js", content: serverJsContent },
    { path: "README.md", content: readmeContent },
  ];
}
