import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { parseArgs } from "../src/prompt.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");
const cliPath = path.join(repoRoot, "bin", "cli.js");
const rootPkg = JSON.parse(
  fs.readFileSync(path.join(repoRoot, "package.json"), "utf8")
);

const EXPECTED_FILES = [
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

function runCli(args, cwd = repoRoot) {
  return spawnSync(process.execPath, [cliPath, ...args], {
    cwd,
    encoding: "utf8",
  });
}

test("bin/cli.js uses LF line endings for cross-platform npx compatibility", () => {
  const raw = fs.readFileSync(cliPath, "utf8");
  assert.ok(raw.startsWith("#!/usr/bin/env node\n"), "Missing Unix shebang with LF");
  assert.equal(raw.includes("\r\n"), false, "bin/cli.js must not contain CRLF");
});

test("parseArgs handles flags, port options, and errors", () => {
  const parsed = parseArgs(["my-api", "-y", "--no-install", "-p", "8080", "--force"]);
  assert.deepEqual(parsed, {
    targetDir: "my-api",
    yes: true,
    install: false,
    force: true,
    port: 8080,
    help: false,
    version: false,
  });

  const eqPort = parseArgs(["--port=4000"]);
  assert.equal(eqPort.port, 4000);

  assert.throws(() => parseArgs(["--port", "99999"]), /Invalid port/);
  assert.throws(() => parseArgs(["--unknown-flag"]), /Unknown option/);
});

test("CLI --help and --version print expected output", () => {
  const helpRes = runCli(["--help"]);
  assert.equal(helpRes.status, 0);
  assert.ok(helpRes.stdout.includes(rootPkg.name));
  assert.match(helpRes.stdout, /--no-install/);

  const verRes = runCli(["--version"]);
  assert.equal(verRes.status, 0);
  assert.ok(verRes.stdout.includes(`${rootPkg.name} v${rootPkg.version}`));
});

test("CLI scaffolds full ESM Express + MongoDB structure with valid JS files", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ces-test-"));
  const targetName = "sample-backend";
  const targetDir = path.join(tmpRoot, targetName);

  try {
    const res = runCli([targetName, "--yes", "--no-install", "-p", "4321"], tmpRoot);
    assert.equal(res.status, 0, res.stderr || res.stdout);

    for (const relPath of EXPECTED_FILES) {
      const fullPath = path.join(targetDir, relPath);
      assert.ok(fs.existsSync(fullPath), `Missing expected file: ${relPath}`);
    }

    const pkg = JSON.parse(
      fs.readFileSync(path.join(targetDir, "package.json"), "utf8")
    );
    assert.equal(pkg.name, "sample-backend");
    assert.equal(pkg.type, "module");
    assert.equal(pkg.main, "server.js");
    assert.equal(pkg.scripts.dev, "nodemon server.js");
    assert.equal(pkg.scripts.start, "node server.js");

    for (const dep of [
      "express",
      "mongoose",
      "bcryptjs",
      "jsonwebtoken",
      "dotenv",
      "cors",
      "helmet",
      "morgan",
      "cookie-parser",
      "multer",
    ]) {
      assert.ok(pkg.dependencies[dep], `Missing dependency: ${dep}`);
    }
    assert.ok(pkg.devDependencies.nodemon, "Missing devDependency: nodemon");

    const envText = fs.readFileSync(path.join(targetDir, ".env"), "utf8");
    assert.match(envText, /PORT=4321/);
    assert.match(envText, /MONGO_URI=mongodb:\/\/127\.0\.0\.1:27017\/sample_backend/);
    assert.match(envText, /JWT_SECRET=[a-f0-9]{64}/);

    const envExampleText = fs.readFileSync(
      path.join(targetDir, ".env.example"),
      "utf8"
    );
    assert.match(envExampleText, /JWT_SECRET=replace-with-your-super-secret-jwt-key/);

    const userModelText = fs.readFileSync(
      path.join(targetDir, "models", "user.model.js"),
      "utf8"
    );
    assert.ok(
      userModelText.includes("/^\\S+@\\S+\\.\\S+$/"),
      "User model email regex was escaped improperly"
    );
    assert.ok(
      userModelText.includes('userSchema.pre("save", async function ()'),
      "User model should use Mongoose 9 compatible async pre-save hook"
    );

    for (const relPath of EXPECTED_FILES.filter((file) => file.endsWith(".js"))) {
      const check = spawnSync(process.execPath, ["--check", path.join(targetDir, relPath)], {
        encoding: "utf8",
      });
      assert.equal(
        check.status,
        0,
        `Syntax check failed for ${relPath}: ${check.stderr}`
      );
    }

    // Re-running without --force must fail safely on collisions
    const collisionRes = runCli([targetName, "--yes", "--no-install"], tmpRoot);
    assert.equal(collisionRes.status, 1);
    assert.match(collisionRes.stderr, /conflicting files/);

    // Re-running with --force succeeds
    const forceRes = runCli([targetName, "--yes", "--no-install", "--force"], tmpRoot);
    assert.equal(forceRes.status, 0, forceRes.stderr);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("CLI supports scaffolding into current directory via '.'", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ces-dot-"));
  const projectDir = path.join(tmpRoot, "My Custom API");
  fs.mkdirSync(projectDir, { recursive: true });

  try {
    const res = runCli([".", "--yes", "--no-install"], projectDir);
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
