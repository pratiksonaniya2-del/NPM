import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import {
  DEPENDENCIES,
  DEV_DEPENDENCIES,
  NEXTJS_DEPENDENCIES,
  NEXTJS_FOLDERS,
  NEXTJS_INJECT_DEPENDENCIES,
  NEXTJS_TAILWIND_DEV_DEPENDENCIES,
  NEXTJS_TS_DEV_DEPENDENCIES,
  PROJECT_FOLDERS,
  REACT_CLIENT_DEPENDENCIES,
  REACT_CLIENT_DEV_DEPENDENCIES,
  STACKS,
} from "./constants.js";
import { color, confirmOverwrite } from "./prompt.js";
import { buildProjectFiles } from "./templates/index.js";
import { sanitizePackageName } from "./templates/root.js";

function findCollisions(targetPath, files, force) {
  const collisions = [];
  for (const file of files) {
    const fullPath = path.join(targetPath, file.path);
    if (!fs.existsSync(fullPath)) {
      continue;
    }
    if (file.envAppendOnly && !force) {
      continue;
    }
    collisions.push(file.path);
  }
  return collisions;
}

function mergeEnvFile(destination, incomingContent) {
  const existing = fs.readFileSync(destination, "utf8");
  const existingKeys = new Set(
    existing
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => line.slice(0, line.indexOf("=")).trim())
  );

  const missingLines = incomingContent
    .split(/\r?\n/)
    .filter((line) => {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.includes("=")) {
        return false;
      }
      const key = trimmed.slice(0, trimmed.indexOf("=")).trim();
      return !existingKeys.has(key);
    });

  if (missingLines.length === 0) {
    return;
  }

  const separator = existing.endsWith("\n") || existing.length === 0 ? "" : "\n";
  fs.writeFileSync(
    destination,
    `${existing}${separator}${missingLines.join("\n")}\n`,
    "utf8"
  );
}

function mergeNextjsPackageJson(targetPath, language) {
  const pkgPath = path.join(targetPath, "package.json");
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));

  pkg.dependencies = pkg.dependencies || {};
  for (const [dep, version] of Object.entries(NEXTJS_INJECT_DEPENDENCIES)) {
    if (!pkg.dependencies[dep]) {
      pkg.dependencies[dep] = version;
    }
  }

  if (language === "ts") {
    pkg.devDependencies = pkg.devDependencies || {};
    if (!pkg.devDependencies["@types/jsonwebtoken"]) {
      pkg.devDependencies["@types/jsonwebtoken"] =
        NEXTJS_TS_DEV_DEPENDENCIES["@types/jsonwebtoken"];
    }
  }

  fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");
}

function writeProjectStructure(targetPath, files, options) {
  const { stack, inject, useSrcDir = true, force } = options;
  fs.mkdirSync(targetPath, { recursive: true });

  if (stack === STACKS.NEXTJS && !inject) {
    for (const folder of NEXTJS_FOLDERS) {
      fs.mkdirSync(path.join(targetPath, folder), { recursive: true });
    }
  } else if (stack === STACKS.NEXTJS && inject) {
    const prefix = useSrcDir ? "src" : "";
    for (const folder of [
      "lib",
      "models",
      "app/api",
      "app/api/health",
      "app/api/auth/register",
      "app/api/auth/login",
      "app/api/auth/logout",
      "app/api/auth/me",
    ]) {
      fs.mkdirSync(path.join(targetPath, prefix, folder), { recursive: true });
    }
  } else if (stack === STACKS.REACT) {
    for (const folder of PROJECT_FOLDERS) {
      fs.mkdirSync(path.join(targetPath, "server", folder), { recursive: true });
    }
  } else {
    for (const folder of PROJECT_FOLDERS) {
      fs.mkdirSync(path.join(targetPath, folder), { recursive: true });
    }
  }

  for (const file of files) {
    const destination = path.join(targetPath, file.path);
    fs.mkdirSync(path.dirname(destination), { recursive: true });

    if (file.envAppendOnly && fs.existsSync(destination) && !force) {
      mergeEnvFile(destination, file.content);
      continue;
    }

    fs.writeFileSync(destination, file.content, "utf8");
  }
}

function runNpmInstall(cwd, label) {
  console.log(color.cyan(`\nInstalling ${label}...\n`));

  const result =
    process.platform === "win32"
      ? spawnSync("npm install", {
          cwd,
          stdio: "inherit",
          shell: true,
        })
      : spawnSync("npm", ["install"], {
          cwd,
          stdio: "inherit",
        });

  if (result.error) {
    throw new Error(`Failed to invoke npm in ${cwd}: ${result.error.message}`);
  }

  if (result.status !== 0) {
    throw new Error(
      `npm install exited with status ${result.status} in ${cwd}. You can run "npm install" manually inside ${cwd}.`
    );
  }
}

function installDependenciesForStack(targetPath, stack, inject) {
  if (stack === STACKS.REACT) {
    runNpmInstall(targetPath, "[1/3] root workspace dependencies");
    runNpmInstall(path.join(targetPath, "server"), "[2/3] server dependencies");
    runNpmInstall(path.join(targetPath, "client"), "[3/3] client dependencies");
    return;
  }

  if (stack === STACKS.NEXTJS && inject) {
    runNpmInstall(targetPath, "Next.js API dependencies (mongoose, bcryptjs, jsonwebtoken)");
    return;
  }

  runNpmInstall(targetPath, "dependencies with npm");
}

function printSummary({ targetPath, stack, language, tailwind, inject, useSrcDir }) {
  if (stack === STACKS.NEXTJS && inject) {
    const base = useSrcDir ? "src/" : "";
    console.log(
      color.green(
        `\nAdded Next.js API, MongoDB & Auth structure (${language === "ts" ? "TypeScript" : "JavaScript"}) in ${targetPath}`
      )
    );
    console.log(
      color.dim(
        `Added under ${base}: lib/db, lib/auth, models/user.model, app/api/health, app/api/auth/*`
      )
    );
    console.log(
      color.dim(
        `Added Dependencies: ${Object.keys(NEXTJS_INJECT_DEPENDENCIES).join(", ")}`
      )
    );
    return;
  }

  if (stack === STACKS.NEXTJS) {
    const devDeps = [
      ...(tailwind ? Object.keys(NEXTJS_TAILWIND_DEV_DEPENDENCIES) : []),
      ...(language === "ts" ? Object.keys(NEXTJS_TS_DEV_DEPENDENCIES) : []),
    ];
    console.log(
      color.green(
        `\nCreated Next.js (${language === "ts" ? "TypeScript" : "JavaScript"} + MongoDB${tailwind ? " + Tailwind CSS" : ""}) structure in ${targetPath}`
      )
    );
    console.log(color.dim(`Folders: ${NEXTJS_FOLDERS.join(", ")}`));
    console.log(color.dim(`Dependencies: ${Object.keys(NEXTJS_DEPENDENCIES).join(", ")}`));
    if (devDeps.length > 0) {
      console.log(color.dim(`DevDependencies: ${devDeps.join(", ")}`));
    }
    return;
  }

  if (stack === STACKS.REACT) {
    console.log(
      color.green(
        `\nCreated React (Vite + Tailwind) + Express + MongoDB workspace in ${targetPath}`
      )
    );
    console.log(color.dim(`Client Dependencies: ${Object.keys(REACT_CLIENT_DEPENDENCIES).join(", ")}`));
    console.log(color.dim(`Client DevDependencies: ${Object.keys(REACT_CLIENT_DEV_DEPENDENCIES).join(", ")}`));
    console.log(color.dim(`Server Dependencies: ${Object.keys(DEPENDENCIES).join(", ")}`));
    console.log(color.dim(`Server DevDependencies: ${Object.keys(DEV_DEPENDENCIES).join(", ")}`));
    return;
  }

  console.log(color.green(`\nCreated Normal Backend (Express + MongoDB ESM) structure in ${targetPath}`));
  console.log(color.dim(`Folders: ${PROJECT_FOLDERS.join(", ")}`));
  console.log(color.dim(`Dependencies: ${Object.keys(DEPENDENCIES).join(", ")}`));
  console.log(color.dim(`DevDependencies: ${Object.keys(DEV_DEPENDENCIES).join(", ")}`));
}

export async function scaffoldProject(options) {
  const {
    targetDir,
    stack = STACKS.EXPRESS,
    language = "js",
    tailwind = true,
    port,
    install,
    force,
    interactive,
    inject = false,
    useSrcDir = true,
    hasAtAlias = true,
    existingNext = null,
  } = options;
  const targetPath = path.resolve(process.cwd(), targetDir);

  if (fs.existsSync(targetPath) && !fs.statSync(targetPath).isDirectory()) {
    throw new Error(`Target path "${targetPath}" exists and is not a directory.`);
  }

  const rawProjectName = existingNext?.projectName || path.basename(targetPath);
  const projectName = sanitizePackageName(rawProjectName);
  const files = buildProjectFiles({
    projectName,
    stack,
    language,
    tailwind,
    port,
    inject,
    useSrcDir,
    hasAtAlias,
  });

  if (fs.existsSync(targetPath) && !force) {
    const collisions = findCollisions(targetPath, files, force);
    if (collisions.length > 0) {
      if (interactive) {
        const confirmed = await confirmOverwrite(collisions);
        if (!confirmed) {
          console.log(color.yellow("\nScaffolding cancelled. No files were modified."));
          return { cancelled: true, targetPath, filesCreated: 0 };
        }
      } else {
        throw new Error(
          `Target directory already contains conflicting files (${collisions.join(", ")}). Re-run with --force to overwrite.`
        );
      }
    }
  }

  writeProjectStructure(targetPath, files, { stack, inject, useSrcDir, force });
  if (stack === STACKS.NEXTJS && inject) {
    mergeNextjsPackageJson(targetPath, language);
  }

  printSummary({ targetPath, stack, language, tailwind, inject, useSrcDir });

  if (install) {
    installDependenciesForStack(targetPath, stack, inject);
  } else {
    console.log(color.yellow("\nSkipped dependency installation (--no-install)."));
  }

  const cdTarget = targetDir === "." ? null : targetDir;
  console.log(color.bold("\nNext steps:"));
  if (cdTarget) {
    console.log(`  cd ${cdTarget}`);
  }
  if (!install) {
    if (stack === STACKS.REACT) {
      console.log("  npm install && npm run install:all");
    } else {
      console.log("  npm install");
    }
  }
  console.log("  npm run dev\n");

  return {
    cancelled: false,
    targetPath,
    projectName,
    stack,
    language,
    inject,
    filesCreated: files.length,
    installed: install,
  };
}
