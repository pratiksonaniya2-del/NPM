export function buildConfigFiles() {
  const dbContent = `import mongoose from "mongoose";
import env from "./env.js";

/**
 * Connect to MongoDB using Mongoose.
 */
async function connectDB() {
  if (!env.mongoUri) {
    throw new Error("MONGO_URI is missing in environment variables.");
  }

  const connection = await mongoose.connect(env.mongoUri);
  console.log(\`MongoDB connected: \${connection.connection.host}\`);
  return connection;
}

export default connectDB;
`;

  const envContent = `const env = Object.freeze({
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  mongoUri: process.env.MONGO_URI || "",
  jwtSecret: process.env.JWT_SECRET || "",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:3000",
});

export default env;
`;

  return [
    { path: "config/db.js", content: dbContent },
    { path: "config/env.js", content: envContent },
  ];
}
