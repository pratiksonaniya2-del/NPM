export const DEFAULT_CONFIG = {
  projectName: "express-mongo-backend",
  port: 5000,
  mongoUri: "mongodb://127.0.0.1:27017",
};

export const DEPENDENCIES = {
  express: "^5.0.0",
  mongoose: "^9.0.0",
  bcryptjs: "^3.0.0",
  jsonwebtoken: "^9.0.2",
  dotenv: "^18.0.0",
  cors: "^2.8.5",
  helmet: "^8.0.0",
  morgan: "^1.10.0",
  "cookie-parser": "^1.4.7",
  multer: "^2.0.0",
};

export const DEV_DEPENDENCIES = {
  nodemon: "^3.1.9",
};

export const PROJECT_FOLDERS = [
  "config",
  "controllers",
  "middlewares",
  "models",
  "routes",
  "uploads",
  "utils",
];
