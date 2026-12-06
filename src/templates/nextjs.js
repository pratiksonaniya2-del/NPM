import crypto from "node:crypto";
import {
  NEXTJS_DEPENDENCIES,
  NEXTJS_TAILWIND_DEV_DEPENDENCIES,
  NEXTJS_TS_DEV_DEPENDENCIES,
} from "../constants.js";
import { sanitizePackageName, toDatabaseName } from "./root.js";

function buildDbFile(isTs) {
  if (isTs) {
    return `import mongoose from "mongoose";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

const globalForMongoose = globalThis as typeof globalThis & {
  mongooseCache?: MongooseCache;
};

const cached: MongooseCache = globalForMongoose.mongooseCache ?? {
  conn: null,
  promise: null,
};

globalForMongoose.mongooseCache = cached;

export default async function connectDB(): Promise<typeof mongoose> {
  if (cached.conn) {
    return cached.conn;
  }

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI is missing in .env.local");
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(mongoUri).then((instance) => instance);
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}
`;
  }

  return `import mongoose from "mongoose";

const cached = globalThis.mongooseCache ?? {
  conn: null,
  promise: null,
};

globalThis.mongooseCache = cached;

export default async function connectDB() {
  if (cached.conn) {
    return cached.conn;
  }

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI is missing in .env.local");
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(mongoUri).then((instance) => instance);
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}
`;
}

function buildUserModelFile(isTs) {
  if (isTs) {
    return `import mongoose, { Schema, type Document, type Model } from "mongoose";
import bcrypt from "bcryptjs";

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: "user" | "admin";
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [80, "Name cannot exceed 80 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\\S+@\\S+\\.\\S+$/, "Please provide a valid email address"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

const User: Model<IUser> =
  (mongoose.models.User as Model<IUser>) ||
  mongoose.model<IUser>("User", userSchema);

export default User;
`;
  }

  return `import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [80, "Name cannot exceed 80 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\\S+@\\S+\\.\\S+$/, "Please provide a valid email address"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
`;
}

function resolveImport(hasAtAlias, aliasPath, relativePath) {
  return hasAtAlias ? aliasPath : relativePath;
}

function buildAuthLibFile(isTs, hasAtAlias = true) {
  const dbImport = resolveImport(hasAtAlias, "@/lib/db", "./db");
  const userImport = resolveImport(
    hasAtAlias,
    "@/models/user.model",
    "../models/user.model"
  );

  if (isTs) {
    return `import { cookies } from "next/headers";
import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import connectDB from "${dbImport}";
import User, { type IUser } from "${userImport}";

export const COOKIE_NAME = "accessToken";

export interface TokenPayload extends JwtPayload {
  _id: string;
  email: string;
  role: string;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is missing in .env.local");
  }
  return secret;
}

export function signAccessToken(payload: {
  _id: string;
  email: string;
  role: string;
}): string {
  const expiresIn = (process.env.JWT_EXPIRES_IN || "7d") as SignOptions["expiresIn"];
  return jwt.sign(payload, getJwtSecret(), { expiresIn });
}

export function verifyAccessToken(token: string): TokenPayload {
  return jwt.verify(token, getJwtSecret()) as TokenPayload;
}

export function getCookieOptions(maxAge = 7 * 24 * 60 * 60) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function getCurrentUserFromCookies(): Promise<IUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  try {
    const decoded = verifyAccessToken(token);
    await connectDB();
    return await User.findById(decoded._id).select("-password");
  } catch {
    return null;
  }
}
`;
  }

  return `import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import connectDB from "${dbImport}";
import User from "${userImport}";

export const COOKIE_NAME = "accessToken";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is missing in .env.local");
  }
  return secret;
}

export function signAccessToken(payload) {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, getJwtSecret());
}

export function getCookieOptions(maxAge = 7 * 24 * 60 * 60) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  };
}

export async function getCurrentUserFromCookies() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  try {
    const decoded = verifyAccessToken(token);
    await connectDB();
    return await User.findById(decoded._id).select("-password");
  } catch {
    return null;
  }
}
`;
}

function buildHealthRouteFile(isTs, hasAtAlias = true) {
  const dbImport = resolveImport(hasAtAlias, "@/lib/db", "../../../lib/db");
  return `import mongoose from "mongoose";
import { NextResponse } from "next/server";
import connectDB from "${dbImport}";

const DB_STATUS_MAP${isTs ? ": Record<number, string>" : ""} = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

export async function GET() {
  try {
    await connectDB();
    return NextResponse.json(
      {
        success: true,
        data: {
          status: "ok",
          database: DB_STATUS_MAP[mongoose.connection.readyState] || "unknown",
          timestamp: new Date().toISOString(),
        },
        message: "Next.js API is healthy",
      },
      { status: 200 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Database connection failed";
    return NextResponse.json(
      {
        success: false,
        message,
      },
      { status: 500 }
    );
  }
}
`;
}

function buildRegisterRouteFile(isTs, hasAtAlias = true) {
  const typeImport = isTs ? "import { NextRequest, NextResponse } from \"next/server\";" : "import { NextResponse } from \"next/server\";";
  const reqParam = isTs ? "request: NextRequest" : "request";
  const dbImport = resolveImport(hasAtAlias, "@/lib/db", "../../../../lib/db");
  const userImport = resolveImport(
    hasAtAlias,
    "@/models/user.model",
    "../../../../models/user.model"
  );
  const authImport = resolveImport(hasAtAlias, "@/lib/auth", "../../../../lib/auth");

  return `${typeImport}
import connectDB from "${dbImport}";
import User from "${userImport}";
import { COOKIE_NAME, getCookieOptions, signAccessToken } from "${authImport}";

export async function POST(${reqParam}) {
  try {
    const body = await request.json().catch(() => ({}));
    const { name, email, password } = body;

    if (!name?.trim() || !email?.trim() || !password) {
      return NextResponse.json(
        { success: false, message: "Name, email, and password are required" },
        { status: 400 }
      );
    }

    if (String(password).length < 6) {
      return NextResponse.json(
        { success: false, message: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    await connectDB();

    const normalizedEmail = String(email).trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return NextResponse.json(
        { success: false, message: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
    });

    const accessToken = signAccessToken({
      _id: String(user._id),
      email: user.email,
      role: user.role,
    });

    const safeUser = user.toObject();
    delete safeUser.password;

    const response = NextResponse.json(
      {
        success: true,
        data: { user: safeUser, accessToken },
        message: "User registered successfully",
      },
      { status: 201 }
    );

    response.cookies.set(COOKIE_NAME, accessToken, getCookieOptions());
    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Registration failed";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
`;
}

function buildLoginRouteFile(isTs, hasAtAlias = true) {
  const typeImport = isTs ? "import { NextRequest, NextResponse } from \"next/server\";" : "import { NextResponse } from \"next/server\";";
  const reqParam = isTs ? "request: NextRequest" : "request";
  const dbImport = resolveImport(hasAtAlias, "@/lib/db", "../../../../lib/db");
  const userImport = resolveImport(
    hasAtAlias,
    "@/models/user.model",
    "../../../../models/user.model"
  );
  const authImport = resolveImport(hasAtAlias, "@/lib/auth", "../../../../lib/auth");

  return `${typeImport}
import connectDB from "${dbImport}";
import User from "${userImport}";
import { COOKIE_NAME, getCookieOptions, signAccessToken } from "${authImport}";

export async function POST(${reqParam}) {
  try {
    const body = await request.json().catch(() => ({}));
    const { email, password } = body;

    if (!email?.trim() || !password) {
      return NextResponse.json(
        { success: false, message: "Email and password are required" },
        { status: 400 }
      );
    }

    await connectDB();

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select(
      "+password"
    );

    if (!user || !(await user.comparePassword(String(password)))) {
      return NextResponse.json(
        { success: false, message: "Invalid email or password" },
        { status: 401 }
      );
    }

    const accessToken = signAccessToken({
      _id: String(user._id),
      email: user.email,
      role: user.role,
    });

    const safeUser = user.toObject();
    delete safeUser.password;

    const response = NextResponse.json(
      {
        success: true,
        data: { user: safeUser, accessToken },
        message: "Logged in successfully",
      },
      { status: 200 }
    );

    response.cookies.set(COOKIE_NAME, accessToken, getCookieOptions());
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Login failed";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
`;
}

function buildLogoutRouteFile(hasAtAlias = true) {
  const authImport = resolveImport(hasAtAlias, "@/lib/auth", "../../../../lib/auth");
  return `import { NextResponse } from "next/server";
import { COOKIE_NAME, getCookieOptions } from "${authImport}";

export async function POST() {
  const response = NextResponse.json(
    { success: true, data: null, message: "Logged out successfully" },
    { status: 200 }
  );

  response.cookies.set(COOKIE_NAME, "", getCookieOptions(0));
  return response;
}
`;
}

function buildMeRouteFile(hasAtAlias = true) {
  const authImport = resolveImport(hasAtAlias, "@/lib/auth", "../../../../lib/auth");
  return `import { NextResponse } from "next/server";
import { getCurrentUserFromCookies } from "${authImport}";

export async function GET() {
  const user = await getCurrentUserFromCookies();

  if (!user) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  return NextResponse.json(
    {
      success: true,
      data: { user },
      message: "Current user fetched",
    },
    { status: 200 }
  );
}
`;
}

function buildLayoutFile(pkgName, isTs) {
  if (isTs) {
    return `import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "${pkgName}",
  description: "Next.js App Router + MongoDB + Auth starter",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased">
        <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur">
          <nav className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
            <Link href="/" className="text-lg font-semibold text-white">
              ${pkgName}
            </Link>
            <div className="flex items-center gap-4 text-sm">
              <Link href="/" className="text-slate-300 hover:text-white">
                Home
              </Link>
              <Link href="/login" className="text-slate-300 hover:text-white">
                Login
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-indigo-600 px-3 py-1.5 font-medium text-white hover:bg-indigo-500"
              >
                Register
              </Link>
            </div>
          </nav>
        </header>
        <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
      </body>
    </html>
  );
}
`;
  }

  return `import Link from "next/link";
import "./globals.css";

export const metadata = {
  title: "${pkgName}",
  description: "Next.js App Router + MongoDB + Auth starter",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased">
        <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur">
          <nav className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
            <Link href="/" className="text-lg font-semibold text-white">
              ${pkgName}
            </Link>
            <div className="flex items-center gap-4 text-sm">
              <Link href="/" className="text-slate-300 hover:text-white">
                Home
              </Link>
              <Link href="/login" className="text-slate-300 hover:text-white">
                Login
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-indigo-600 px-3 py-1.5 font-medium text-white hover:bg-indigo-500"
              >
                Register
              </Link>
            </div>
          </nav>
        </header>
        <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
      </body>
    </html>
  );
}
`;
}

function buildHomePageFile(isTs) {
  const healthType = isTs
    ? `interface HealthStatus {
  status: string;
  database: string;
}

interface AuthUser {
  _id: string;
  name: string;
  email: string;
  role: string;
}
`
    : "";

  return `"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

${healthType}export default function HomePage() {
  const [health, setHealth] = useState${isTs ? "<HealthStatus | null>" : ""}(null);
  const [user, setUser] = useState${isTs ? "<AuthUser | null>" : ""}(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadStatus() {
      try {
        const res = await fetch("/api/health");
        const json = await res.json();
        if (active && res.ok) {
          setHealth(json.data);
        } else if (active) {
          setError(json.message || "Database health check failed");
        }
      } catch {
        if (active) {
          setError("Could not reach /api/health");
        }
      }

      try {
        const meRes = await fetch("/api/auth/me");
        if (active && meRes.ok) {
          const meJson = await meRes.json();
          setUser(meJson.data?.user || null);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      }
    }

    loadStatus();
    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <h1 className="text-2xl font-bold text-white">
          Next.js + MongoDB Full-Stack Starter
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          App Router routes are connected to MongoDB via{" "}
          <code className="text-indigo-400">/api/health</code> and{" "}
          <code className="text-indigo-400">/api/auth/*</code>.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Database Health
            </h2>
            {health ? (
              <div className="mt-2 space-y-1 text-sm">
                <p className="text-emerald-400">Status: {health.status}</p>
                <p className="text-slate-300">Database: {health.database}</p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-amber-400">
                {error || "Checking database connection..."}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Authentication
            </h2>
            {user ? (
              <div className="mt-2 space-y-2 text-sm">
                <p className="text-white">
                  Signed in as <span className="font-semibold">{user.name}</span>
                </p>
                <p className="text-slate-400">{user.email}</p>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-500"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="mt-2 flex gap-3 text-sm">
                <Link
                  href="/login"
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-slate-200 hover:bg-slate-800"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-white hover:bg-indigo-500"
                >
                  Create Account
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
`;
}

function buildLoginPageFile(isTs) {
  const eventType = isTs ? "event: React.FormEvent<HTMLFormElement>" : "event";

  return `"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(${eventType}) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.message || "Login failed");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error while signing in");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <h1 className="text-xl font-bold text-white">Login</h1>
      <p className="mt-1 text-sm text-slate-400">Sign in to your account</p>

      {error && (
        <p className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="mb-1 block text-sm text-slate-300">Email</label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm text-slate-300">Password</label>
          <input
            type="password"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {loading ? "Signing in..." : "Login"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-400">
        Need an account?{" "}
        <Link href="/register" className="text-indigo-400 hover:underline">
          Register
        </Link>
      </p>
    </div>
  );
}
`;
}

function buildRegisterPageFile(isTs) {
  const eventType = isTs ? "event: React.FormEvent<HTMLFormElement>" : "event";

  return `"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(${eventType}) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.message || "Registration failed");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error while creating account");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <h1 className="text-xl font-bold text-white">Create Account</h1>
      <p className="mt-1 text-sm text-slate-400">
        Register a new user account
      </p>

      {error && (
        <p className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="mb-1 block text-sm text-slate-300">Name</label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm text-slate-300">Email</label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm text-slate-300">Password</label>
          <input
            type="password"
            minLength={6}
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {loading ? "Creating account..." : "Register"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-400">
        Already have an account?{" "}
        <Link href="/login" className="text-indigo-400 hover:underline">
          Login
        </Link>
      </p>
    </div>
  );
}
`;
}

export function buildNextjsProjectFiles({
  projectName,
  port = 3000,
  language = "js",
  tailwind = true,
  inject = false,
  useSrcDir = true,
  hasAtAlias = true,
}) {
  const isTs = language === "ts";
  const ext = isTs ? "ts" : "js";
  const jsxExt = isTs ? "tsx" : "jsx";
  const pkgName = sanitizePackageName(projectName);
  const dbName = toDatabaseName(pkgName);
  const jwtSecret = crypto.randomBytes(32).toString("hex");
  const prefix = useSrcDir ? "src/" : "";

  const envLocal = [
    `MONGODB_URI=mongodb://127.0.0.1:27017/${dbName}`,
    `JWT_SECRET=${jwtSecret}`,
    "JWT_EXPIRES_IN=7d",
    `NEXT_PUBLIC_APP_URL=http://localhost:${port}`,
    "",
  ].join("\n");

  const envExample = [
    `MONGODB_URI=mongodb://127.0.0.1:27017/${dbName}`,
    "JWT_SECRET=replace-with-your-super-secret-jwt-key",
    "JWT_EXPIRES_IN=7d",
    `NEXT_PUBLIC_APP_URL=http://localhost:${port}`,
    "",
  ].join("\n");

  const apiFiles = [
    { path: `${prefix}lib/db.${ext}`, content: buildDbFile(isTs) },
    { path: `${prefix}models/user.model.${ext}`, content: buildUserModelFile(isTs) },
    { path: `${prefix}lib/auth.${ext}`, content: buildAuthLibFile(isTs, hasAtAlias) },
    {
      path: `${prefix}app/api/health/route.${ext}`,
      content: buildHealthRouteFile(isTs, hasAtAlias),
    },
    {
      path: `${prefix}app/api/auth/register/route.${ext}`,
      content: buildRegisterRouteFile(isTs, hasAtAlias),
    },
    {
      path: `${prefix}app/api/auth/login/route.${ext}`,
      content: buildLoginRouteFile(isTs, hasAtAlias),
    },
    {
      path: `${prefix}app/api/auth/logout/route.${ext}`,
      content: buildLogoutRouteFile(hasAtAlias),
    },
    {
      path: `${prefix}app/api/auth/me/route.${ext}`,
      content: buildMeRouteFile(hasAtAlias),
    },
  ];

  if (inject) {
    return [
      { path: ".env.local", content: envLocal, envAppendOnly: true },
      { path: ".env.example", content: envExample, envAppendOnly: true },
      ...apiFiles,
    ];
  }

  const devScript = port === 3000 ? "next dev" : `next dev -p ${port}`;
  const startScript = port === 3000 ? "next start" : `next start -p ${port}`;

  const packageJson = {
    name: pkgName,
    version: "0.1.0",
    private: true,
    scripts: {
      dev: devScript,
      build: "next build",
      start: startScript,
      ...(isTs ? { typecheck: "tsc --noEmit" } : {}),
    },
    engines: {
      node: ">=20.9.0",
    },
    dependencies: {
      ...NEXTJS_DEPENDENCIES,
    },
    ...(tailwind || isTs
      ? {
          devDependencies: {
            ...(tailwind ? NEXTJS_TAILWIND_DEV_DEPENDENCIES : {}),
            ...(isTs ? NEXTJS_TS_DEV_DEPENDENCIES : {}),
          },
        }
      : {}),
  };

  const nextConfigFile = isTs
    ? {
        path: "next.config.ts",
        content: `import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["mongoose"],
};

export default nextConfig;
`,
      }
    : {
        path: "next.config.mjs",
        content: `/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["mongoose"],
};

export default nextConfig;
`,
      };

  const aliasConfigFile = isTs
    ? {
        path: "tsconfig.json",
        content: `${JSON.stringify(
          {
            compilerOptions: {
              target: "ES2017",
              lib: ["dom", "dom.iterable", "esnext"],
              allowJs: true,
              skipLibCheck: true,
              strict: true,
              noEmit: true,
              esModuleInterop: true,
              module: "esnext",
              moduleResolution: "bundler",
              resolveJsonModule: true,
              isolatedModules: true,
              jsx: "preserve",
              incremental: true,
              plugins: [{ name: "next" }],
              paths: {
                "@/*": ["./src/*"],
              },
            },
            include: [
              "next-env.d.ts",
              "**/*.ts",
              "**/*.tsx",
              ".next/types/**/*.ts",
            ],
            exclude: ["node_modules"],
          },
          null,
          2
        )}\n`,
      }
    : {
        path: "jsconfig.json",
        content: `${JSON.stringify(
          {
            compilerOptions: {
              paths: {
                "@/*": ["./src/*"],
              },
            },
          },
          null,
          2
        )}\n`,
      };

  const gitignore = [
    "# Dependencies",
    "node_modules/",
    "",
    "# Next.js build output",
    ".next/",
    "out/",
    "next-env.d.ts",
    "*.tsbuildinfo",
    "",
    "# Environment files",
    ".env",
    ".env*.local",
    "!.env.example",
    "",
    "# Logs & OS",
    "*.log",
    "npm-debug.log*",
    ".DS_Store",
    "Thumbs.db",
    "",
  ].join("\n");

  const globalsCss = tailwind
    ? `@import "tailwindcss";\n`
    : `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: system-ui, -apple-system, sans-serif;
  background-color: #020617;
  color: #f1f5f9;
}
`;

  const readme = `# ${pkgName}

Next.js App Router + MongoDB + JWT Auth${tailwind ? " + Tailwind CSS" : ""} (${isTs ? "TypeScript" : "JavaScript"}) starter scaffolded with \`create-api-structure\`.

## Project Structure

\`\`\`text
.
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   │   ├── login/route.${ext}
│   │   │   │   ├── logout/route.${ext}
│   │   │   │   ├── me/route.${ext}
│   │   │   │   └── register/route.${ext}
│   │   │   └── health/route.${ext}
│   │   ├── login/page.${jsxExt}
│   │   ├── register/page.${jsxExt}
│   │   ├── globals.css
│   │   ├── layout.${jsxExt}
│   │   └── page.${jsxExt}
│   ├── lib/
│   │   ├── auth.${ext}
│   │   └── db.${ext}
│   └── models/
│       └── user.model.${ext}
├── .env.local
├── .env.example
├── .gitignore
├── ${aliasConfigFile.path}
├── ${nextConfigFile.path}
${tailwind ? "├── postcss.config.mjs\n" : ""}└── package.json
\`\`\`

## Quick Start

1. Make sure MongoDB is running or update \`MONGODB_URI\` inside \`.env.local\`.
2. Start the development server:

\`\`\`bash
npm run dev
\`\`\`

Open \`http://localhost:${port}\` in your browser.
`;

  return [
    { path: "package.json", content: `${JSON.stringify(packageJson, null, 2)}\n` },
    nextConfigFile,
    aliasConfigFile,
    ...(tailwind
      ? [
          {
            path: "postcss.config.mjs",
            content: `const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
`,
          },
        ]
      : []),
    { path: ".env.local", content: envLocal },
    { path: ".env.example", content: envExample },
    { path: ".gitignore", content: gitignore },
    { path: "README.md", content: readme },
    ...apiFiles,
    { path: "src/app/globals.css", content: globalsCss },
    { path: "src/app/layout." + jsxExt, content: buildLayoutFile(pkgName, isTs) },
    { path: "src/app/page." + jsxExt, content: buildHomePageFile(isTs) },
    { path: "src/app/login/page." + jsxExt, content: buildLoginPageFile(isTs) },
    {
      path: "src/app/register/page." + jsxExt,
      content: buildRegisterPageFile(isTs),
    },
  ];
}
