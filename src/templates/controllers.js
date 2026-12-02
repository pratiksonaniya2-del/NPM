export function buildControllerFiles() {
  const healthControllerContent = `import mongoose from "mongoose";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

export const healthCheck = asyncHandler(async (_req, res) => {
  const dbReadyState = mongoose.connection.readyState;
  const dbStatusMap = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };

  res.status(200).json(
    new ApiResponse(
      200,
      {
        status: "ok",
        database: dbStatusMap[dbReadyState] || "unknown",
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
      },
      "Server is healthy"
    )
  );
});
`;

  const authControllerContent = `import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

function getCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  };
}

function sanitizeUser(userDoc) {
  const user = userDoc.toObject();
  delete user.password;
  return user;
}

export const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body || {};

  if (!name?.trim() || !email?.trim() || !password) {
    throw new ApiError(400, "Name, email, and password are required");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    throw new ApiError(409, "An account with this email already exists");
  }

  const avatarPath = req.file ? \`/uploads/\${req.file.filename}\` : "";

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    avatar: avatarPath,
  });

  const accessToken = user.generateAccessToken();

  res
    .status(201)
    .cookie("accessToken", accessToken, getCookieOptions())
    .json(
      new ApiResponse(
        201,
        {
          user: sanitizeUser(user),
          accessToken,
        },
        "User registered successfully"
      )
    );
});

export const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  if (!email?.trim() || !password) {
    throw new ApiError(400, "Email and password are required");
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
    "+password"
  );

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, "Invalid email or password");
  }

  const accessToken = user.generateAccessToken();

  res
    .status(200)
    .cookie("accessToken", accessToken, getCookieOptions())
    .json(
      new ApiResponse(
        200,
        {
          user: sanitizeUser(user),
          accessToken,
        },
        "Logged in successfully"
      )
    );
});

export const logoutUser = asyncHandler(async (_req, res) => {
  res
    .status(200)
    .clearCookie("accessToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    })
    .json(new ApiResponse(200, null, "Logged out successfully"));
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  res
    .status(200)
    .json(new ApiResponse(200, { user: req.user }, "Current user fetched"));
});
`;

  return [
    { path: "controllers/health.controller.js", content: healthControllerContent },
    { path: "controllers/auth.controller.js", content: authControllerContent },
  ];
}
