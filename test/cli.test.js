import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { normalizeLanguage, normalizeStack, parseArgs } from "../src/prompt.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");
const cliPath = path.join(repoRoot, "bin", "cli.js");
const rootPkg = JSON.parse(
  fs.readFileSync(path.join(repoRoot, "package.json"), "utf8")
);

const EXPRESS_FILES = [
  ".env",
  ".env.example",
  ".gitignore",
  "app.js",
  "server.js",
  "package.json",
  "README.md",
  "config/db.js",
  "config/env.js",
  "controllers/auth.controller.js",
  "controllers/health.controller.js",
  "middlewares/auth.middleware.js",
  "middlewares/error.middleware.js",
  "middlewares/multer.middleware.js",
  "models/user.model.js",
  "routes/auth.routes.js",
  "routes/health.routes.js",
  "uploads/.gitkeep",
  "utils/ApiError.js",
  "utils/ApiResponse.js",
  "utils/asyncHandler.js",
];

const REACT_CLIENT_FILES = [
  "client/package.json",
  "client/.gitignore",
  "client/.env",
  "client/.env.example",
  "client/vite.config.js",
  "client/index.html",
  "client/src/index.css",
  "client/src/api/axios.js",
  "client/src/main.jsx",
  "client/src/App.jsx",
  "client/src/pages/Home.jsx",
  "client/src/pages/Login.jsx",
  "client/src/pages/Register.jsx",
];

function runCli(args, cwd = repoRoot) {
  return spawnSync(process.execPath, [cliPath, ...args], {
    cwd,
    encoding: "utf8",
  });
}

function assertValidJsSyntax(filePath) {
  const check = spawnSync(process.execPath, ["--check", filePath], {
    encoding: "utf8",
  });
  assert.equal(check.status, 0, `Syntax check failed for ${filePath}: ${check.stderr}`);
}

test("bin/cli.js uses LF line endings for cross-platform npx compatibility", () => {
  const raw = fs.readFileSync(cliPath, "utf8");
  assert.ok(raw.startsWith("#!/usr/bin/env node\n"), "Missing Unix shebang with LF");
  assert.equal(raw.includes("\r\n"), false, "bin/cli.js must not contain CRLF");
});

test("parseArgs and normalizers handle stack, language, tailwind, and port flags", () => {
  const reactArgs = parseArgs(["my-app", "--react", "-y", "--no-install", "-p", "8080"]);
  assert.equal(reactArgs.targetDir, "my-app");
  assert.equal(reactArgs.stack, "react");
  assert.equal(reactArgs.yes, true);
  assert.equal(reactArgs.install, false);
  assert.equal(reactArgs.port, 8080);

  const nextArgs = parseArgs([
    "web-app",
    "--nextjs",
    "--ts",
    "--no-tailwind",
    "--force",
    "--port=3001",
  ]);
  assert.equal(nextArgs.stack, "nextjs");
  assert.equal(nextArgs.language, "ts");
  assert.equal(nextArgs.tailwind, false);
  assert.equal(nextArgs.force, true);
  assert.equal(nextArgs.port, 3001);

  assert.equal(normalizeStack("1"), "express");
  assert.equal(normalizeStack("normal"), "express");
  assert.equal(normalizeStack("2"), "nextjs");
  assert.equal(normalizeStack("Next.js"), "nextjs");
  assert.equal(normalizeStack("3"), "react");
  assert.equal(normalizeLanguage("2"), "ts");
  assert.equal(normalizeLanguage("js"), "js");

  assert.throws(() => parseArgs(["--stack", "django"]), /Invalid stack/);
  assert.throws(() => parseArgs(["--port", "99999"]), /Invalid port/);
  assert.throws(() => parseArgs(["--unknown-flag"]), /Unknown option/);
});

test("CLI --help and --version print expected output", () => {
  const helpRes = runCli(["--help"]);
  assert.equal(helpRes.status, 0);
  assert.ok(helpRes.stdout.includes(rootPkg.name));
  assert.match(helpRes.stdout, /--react/);
  assert.match(helpRes.stdout, /--nextjs/);
  assert.match(helpRes.stdout, /--express/);

  const verRes = runCli(["--version"]);
  assert.equal(verRes.status, 0);
  assert.ok(verRes.stdout.includes(`${rootPkg.name} v${rootPkg.version}`));
});

test("CLI --express scaffolds full ESM Express + MongoDB structure with valid JS files", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "cas-express-"));
  const targetName = "sample-backend";
  const targetDir = path.join(tmpRoot, targetName);

  try {
    const res = runCli(
      [targetName, "--express", "--yes", "--no-install", "-p", "4321"],
      tmpRoot
    );
    assert.equal(res.status, 0, res.stderr || res.stdout);

    for (const relPath of EXPRESS_FILES) {
      const fullPath = path.join(targetDir, relPath);
      assert.ok(fs.existsSync(fullPath), `Missing expected file: ${relPath}`);
    }

    const pkg = JSON.parse(
      fs.readFileSync(path.join(targetDir, "package.json"), "utf8")
    );
    assert.equal(pkg.name, "sample-backend");
    assert.equal(pkg.type, "module");
    assert.equal(pkg.scripts.dev, "nodemon server.js");

    const envText = fs.readFileSync(path.join(targetDir, ".env"), "utf8");
    assert.match(envText, /PORT=4321/);
    assert.match(envText, /MONGO_URI=mongodb:\/\/127\.0\.0\.1:27017\/sample_backend/);
    assert.match(envText, /JWT_SECRET=[a-f0-9]{64}/);

    const userModelText = fs.readFileSync(
      path.join(targetDir, "models", "user.model.js"),
      "utf8"
    );
    assert.ok(userModelText.includes("/^\\S+@\\S+\\.\\S+$/"));
    assert.ok(userModelText.includes('userSchema.pre("save", async function ()'));

    for (const relPath of EXPRESS_FILES.filter((file) => file.endsWith(".js"))) {
      assertValidJsSyntax(path.join(targetDir, relPath));
    }

    const collisionRes = runCli([targetName, "--express", "--yes", "--no-install"], tmpRoot);
    assert.equal(collisionRes.status, 1);
    assert.match(collisionRes.stderr, /conflicting files/);

    const forceRes = runCli(
      [targetName, "--express", "--yes", "--no-install", "--force"],
      tmpRoot
    );
    assert.equal(forceRes.status, 0, forceRes.stderr);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("CLI --react scaffolds full-stack client/ React Vite + server/ Express & MongoDB", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "cas-react-"));
  const targetName = "mern-workspace";
  const targetDir = path.join(tmpRoot, targetName);

  try {
    const res = runCli([targetName, "--react", "--yes", "--no-install", "-p", "5050"], tmpRoot);
    assert.equal(res.status, 0, res.stderr || res.stdout);

    assert.ok(fs.existsSync(path.join(targetDir, "package.json")));
    assert.ok(fs.existsSync(path.join(targetDir, ".gitignore")));
    assert.ok(fs.existsSync(path.join(targetDir, "README.md")));

    const rootWorkspacePkg = JSON.parse(
      fs.readFileSync(path.join(targetDir, "package.json"), "utf8")
    );
    assert.ok(rootWorkspacePkg.devDependencies.concurrently);
    assert.match(rootWorkspacePkg.scripts.dev, /concurrently/);

    for (const relPath of EXPRESS_FILES) {
      assert.ok(
        fs.existsSync(path.join(targetDir, "server", relPath)),
        `Missing server/${relPath}`
      );
    }

    for (const relPath of REACT_CLIENT_FILES) {
      assert.ok(fs.existsSync(path.join(targetDir, relPath)), `Missing ${relPath}`);
    }

    const serverEnv = fs.readFileSync(path.join(targetDir, "server", ".env"), "utf8");
    assert.match(serverEnv, /PORT=5050/);
    assert.match(serverEnv, /CORS_ORIGIN=http:\/\/localhost:5173/);

    const clientPkg = JSON.parse(
      fs.readFileSync(path.join(targetDir, "client", "package.json"), "utf8")
    );
    assert.ok(clientPkg.dependencies.react);
    assert.ok(clientPkg.dependencies["react-router-dom"]);
    assert.ok(clientPkg.dependencies.axios);
    assert.ok(clientPkg.devDependencies.vite);
    assert.ok(clientPkg.devDependencies["@tailwindcss/vite"]);

    const viteConfig = fs.readFileSync(
      path.join(targetDir, "client", "vite.config.js"),
      "utf8"
    );
    assert.match(viteConfig, /http:\/\/localhost:5050/);
    assertValidJsSyntax(path.join(targetDir, "client", "vite.config.js"));
    assertValidJsSyntax(path.join(targetDir, "client", "src", "api", "axios.js"));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("CLI --nextjs scaffolds JavaScript and TypeScript Next.js App Router + MongoDB structures", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "cas-next-"));

  try {
    // 1. JavaScript + Tailwind (default)
    const jsDir = path.join(tmpRoot, "next-js-app");
    const jsRes = runCli(["next-js-app", "--nextjs", "--yes", "--no-install"], tmpRoot);
    assert.equal(jsRes.status, 0, jsRes.stderr || jsRes.stdout);

    for (const relPath of [
      "package.json",
      "next.config.mjs",
      "jsconfig.json",
      "postcss.config.mjs",
      ".env.local",
      ".env.example",
      ".gitignore",
      "src/lib/db.js",
      "src/lib/auth.js",
      "src/models/user.model.js",
      "src/app/api/health/route.js",
      "src/app/api/auth/register/route.js",
      "src/app/api/auth/login/route.js",
      "src/app/api/auth/logout/route.js",
      "src/app/api/auth/me/route.js",
      "src/app/globals.css",
      "src/app/layout.jsx",
      "src/app/page.jsx",
      "src/app/login/page.jsx",
      "src/app/register/page.jsx",
    ]) {
      assert.ok(fs.existsSync(path.join(jsDir, relPath)), `Missing JS file: ${relPath}`);
    }

    const jsPkg = JSON.parse(fs.readFileSync(path.join(jsDir, "package.json"), "utf8"));
    assert.ok(jsPkg.dependencies.next);
    assert.ok(jsPkg.dependencies.mongoose);
    assert.ok(jsPkg.dependencies.bcryptjs);
    assert.ok(jsPkg.dependencies.jsonwebtoken);
    assert.ok(jsPkg.devDependencies["@tailwindcss/postcss"]);
    assert.equal(jsPkg.devDependencies.typescript, undefined);

    const jsUserModel = fs.readFileSync(
      path.join(jsDir, "src", "models", "user.model.js"),
      "utf8"
    );
    assert.ok(jsUserModel.includes("/^\\S+@\\S+\\.\\S+$/"));
    assert.ok(jsUserModel.includes("mongoose.models.User || mongoose.model"));

    const jsAuthLib = fs.readFileSync(path.join(jsDir, "src", "lib", "auth.js"), "utf8");
    assert.ok(jsAuthLib.includes("await cookies()"));

    for (const jsRel of [
      "next.config.mjs",
      "postcss.config.mjs",
      "src/lib/db.js",
      "src/lib/auth.js",
      "src/models/user.model.js",
      "src/app/api/health/route.js",
      "src/app/api/auth/register/route.js",
      "src/app/api/auth/login/route.js",
      "src/app/api/auth/logout/route.js",
      "src/app/api/auth/me/route.js",
    ]) {
      assertValidJsSyntax(path.join(jsDir, jsRel));
    }

    // 2. TypeScript + --no-tailwind + custom port
    const tsDir = path.join(tmpRoot, "next-ts-app");
    const tsRes = runCli(
      ["next-ts-app", "--nextjs", "--ts", "--no-tailwind", "-p", "3100", "--yes", "--no-install"],
      tmpRoot
    );
    assert.equal(tsRes.status, 0, tsRes.stderr || tsRes.stdout);

    for (const relPath of [
      "package.json",
      "next.config.ts",
      "tsconfig.json",
      ".env.local",
      "src/lib/db.ts",
      "src/lib/auth.ts",
      "src/models/user.model.ts",
      "src/app/api/health/route.ts",
      "src/app/api/auth/register/route.ts",
      "src/app/api/auth/login/route.ts",
      "src/app/api/auth/logout/route.ts",
      "src/app/api/auth/me/route.ts",
      "src/app/layout.tsx",
      "src/app/page.tsx",
      "src/app/login/page.tsx",
      "src/app/register/page.tsx",
    ]) {
      assert.ok(fs.existsSync(path.join(tsDir, relPath)), `Missing TS file: ${relPath}`);
    }
    assert.equal(fs.existsSync(path.join(tsDir, "postcss.config.mjs")), false);

    const tsPkg = JSON.parse(fs.readFileSync(path.join(tsDir, "package.json"), "utf8"));
    assert.equal(tsPkg.scripts.dev, "next dev -p 3100");
    assert.ok(tsPkg.devDependencies.typescript);
    assert.ok(tsPkg.devDependencies["@types/jsonwebtoken"]);
    assert.equal(tsPkg.devDependencies.tailwindcss, undefined);

    const tsConfig = JSON.parse(fs.readFileSync(path.join(tsDir, "tsconfig.json"), "utf8"));
    assert.deepEqual(tsConfig.compilerOptions.paths, { "@/*": ["./src/*"] });
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("CLI --yes without stack flag defaults to Normal Backend (express)", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "cas-default-"));
  const targetDir = path.join(tmpRoot, "default-api");

  try {
    const res = runCli(["default-api", "--yes", "--no-install"], tmpRoot);
    assert.equal(res.status, 0, res.stderr || res.stdout);
    assert.ok(fs.existsSync(path.join(targetDir, "app.js")));
    assert.ok(fs.existsSync(path.join(targetDir, "server.js")));
    assert.ok(fs.existsSync(path.join(targetDir, "models", "user.model.js")));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("CLI auto-detects existing Next.js TS (src/) and JS (root app/ without alias) projects", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "cas-next-inject-"));

  try {
    // 1. Existing Next.js TypeScript project with src/ and @/* alias
    const tsProj = path.join(tmpRoot, "existing-next-ts");
    fs.mkdirSync(path.join(tsProj, "src", "app"), { recursive: true });
    fs.writeFileSync(
      path.join(tsProj, "package.json"),
      JSON.stringify(
        {
          name: "my-existing-next",
          version: "0.1.0",
          scripts: { dev: "next dev" },
          dependencies: { next: "16.0.0", react: "19.0.0" },
        },
        null,
        2
      )
    );
    fs.writeFileSync(
      path.join(tsProj, "tsconfig.json"),
      JSON.stringify({ compilerOptions: { paths: { "@/*": ["./src/*"] } } }, null, 2)
    );
    fs.writeFileSync(path.join(tsProj, "src", "app", "page.tsx"), "export default function Page() { return null; }\n");
    fs.writeFileSync(path.join(tsProj, ".env.local"), "EXISTING_KEY=keep_me");

    const tsRes = runCli([".", "--yes", "--no-install"], tsProj);
    assert.equal(tsRes.status, 0, tsRes.stderr || tsRes.stdout);

    assert.ok(fs.existsSync(path.join(tsProj, "src", "lib", "db.ts")));
    assert.ok(fs.existsSync(path.join(tsProj, "src", "lib", "auth.ts")));
    assert.ok(fs.existsSync(path.join(tsProj, "src", "models", "user.model.ts")));
    assert.ok(fs.existsSync(path.join(tsProj, "src", "app", "api", "health", "route.ts")));
    assert.ok(fs.existsSync(path.join(tsProj, "src", "app", "api", "auth", "register", "route.ts")));
    assert.equal(fs.existsSync(path.join(tsProj, "src", "app", "login", "page.tsx")), false);
    assert.equal(
      fs.readFileSync(path.join(tsProj, "src", "app", "page.tsx"), "utf8"),
      "export default function Page() { return null; }\n"
    );

    const envLocal = fs.readFileSync(path.join(tsProj, ".env.local"), "utf8");
    assert.match(envLocal, /EXISTING_KEY=keep_me/);
    assert.match(envLocal, /MONGODB_URI=mongodb:\/\/127\.0\.0\.1:27017\/my_existing_next/);
    assert.match(envLocal, /JWT_SECRET=[a-f0-9]{64}/);

    const updatedPkg = JSON.parse(fs.readFileSync(path.join(tsProj, "package.json"), "utf8"));
    assert.equal(updatedPkg.name, "my-existing-next");
    assert.ok(updatedPkg.dependencies.next);
    assert.ok(updatedPkg.dependencies.mongoose);
    assert.ok(updatedPkg.dependencies.bcryptjs);
    assert.ok(updatedPkg.dependencies.jsonwebtoken);
    assert.ok(updatedPkg.devDependencies["@types/jsonwebtoken"]);

    // 2. Existing Next.js JavaScript project with root app/ and NO @/* alias
    const jsProj = path.join(tmpRoot, "existing-next-js");
    fs.mkdirSync(path.join(jsProj, "app"), { recursive: true });
    fs.writeFileSync(
      path.join(jsProj, "package.json"),
      JSON.stringify(
        {
          name: "plain-next-js",
          dependencies: { next: "16.0.0", react: "19.0.0" },
        },
        null,
        2
      )
    );

    const jsRes = runCli([".", "--nextjs", "--yes", "--no-install"], jsProj);
    assert.equal(jsRes.status, 0, jsRes.stderr || jsRes.stdout);

    assert.ok(fs.existsSync(path.join(jsProj, "lib", "db.js")));
    assert.ok(fs.existsSync(path.join(jsProj, "models", "user.model.js")));
    assert.ok(fs.existsSync(path.join(jsProj, "app", "api", "health", "route.js")));
    assert.equal(fs.existsSync(path.join(jsProj, "src")), false);

    const healthRoute = fs.readFileSync(
      path.join(jsProj, "app", "api", "health", "route.js"),
      "utf8"
    );
    assert.match(healthRoute, /\.\.\/\.\.\/\.\.\/lib\/db/);
    assertValidJsSyntax(path.join(jsProj, "lib", "db.js"));
    assertValidJsSyntax(path.join(jsProj, "lib", "auth.js"));
    assertValidJsSyntax(path.join(jsProj, "models", "user.model.js"));
    assertValidJsSyntax(path.join(jsProj, "app", "api", "health", "route.js"));
    assertValidJsSyntax(path.join(jsProj, "app", "api", "auth", "register", "route.js"));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("CLI supports scaffolding into current directory via '.'", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "cas-dot-"));
  const projectDir = path.join(tmpRoot, "My Custom API");
  fs.mkdirSync(projectDir, { recursive: true });

  try {
    const res = runCli([".", "--express", "--yes", "--no-install"], projectDir);
    assert.equal(res.status, 0, res.stderr || res.stdout);

    const pkg = JSON.parse(
      fs.readFileSync(path.join(projectDir, "package.json"), "utf8")
    );
    assert.equal(pkg.name, "my-custom-api");
    assert.ok(fs.existsSync(path.join(projectDir, "app.js")));
    assert.ok(fs.existsSync(path.join(projectDir, "server.js")));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
