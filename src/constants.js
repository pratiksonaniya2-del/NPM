export const STACKS = Object.freeze({
  REACT: "react",
  NEXTJS: "nextjs",
  EXPRESS: "express",
});

export const DEFAULT_CONFIG = {
  projectName: "express-mongo-backend",
  stack: STACKS.EXPRESS,
  language: "js",
  tailwind: true,
  port: 5000,
  nextPort: 3000,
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

export const REACT_CLIENT_DEPENDENCIES = {
  react: "^19.0.0",
  "react-dom": "^19.0.0",
  "react-router-dom": "^7.0.0",
  axios: "^1.7.9",
};

export const REACT_CLIENT_DEV_DEPENDENCIES = {
  vite: "^8.0.0",
  "@vitejs/plugin-react": "^6.0.0",
  tailwindcss: "^4.2.2",
  "@tailwindcss/vite": "^4.2.2",
};

export const REACT_ROOT_DEV_DEPENDENCIES = {
  concurrently: "^9.1.2",
};

export const NEXTJS_INJECT_DEPENDENCIES = {
  mongoose: "^9.0.0",
  bcryptjs: "^3.0.0",
  jsonwebtoken: "^9.0.2",
};

export const NEXTJS_DEPENDENCIES = {
  next: "^16.0.0",
  react: "^19.0.0",
  "react-dom": "^19.0.0",
  ...NEXTJS_INJECT_DEPENDENCIES,
};

export const NEXTJS_TAILWIND_DEV_DEPENDENCIES = {
  tailwindcss: "^4.2.2",
  "@tailwindcss/postcss": "^4.2.2",
  postcss: "^8.4.0",
};

export const NEXTJS_TS_DEV_DEPENDENCIES = {
  typescript: "^5.1.0",
  "@types/node": "^22.0.0",
  "@types/react": "^19.0.0",
  "@types/react-dom": "^19.0.0",
  "@types/jsonwebtoken": "^9.0.7",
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

export const NEXTJS_FOLDERS = [
  "src",
  "src/app",
  "src/app/api",
  "src/app/api/auth",
  "src/app/api/auth/login",
  "src/app/api/auth/logout",
  "src/app/api/auth/me",
  "src/app/api/auth/register",
  "src/app/api/health",
  "src/app/login",
  "src/app/register",
  "src/lib",
  "src/models",
];
