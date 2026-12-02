import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { DEPENDENCIES, DEV_DEPENDENCIES, PROJECT_FOLDERS } from "./constants.js";
import { color, confirmOverwrite } from "./prompt.js";
import { buildProjectFiles } from "./templates/index.js";
import { sanitizePackageName } from "./templates/root.js";

function findCollisions(targetPath, files) {
  const collisions = [];
  for (const file of files) {
    const fullPath = path.join(targetPath, file.path);
    if (fs.existsSync(fullPath)) {
      collisions.push(file.path);
    }
  }
  return collisions;
}

function writeProjectStructure(targetPath, files) {
  fs.mkdirSync(targetPath, { recursive: true });

  for (const folder of PROJECT_FOLDERS) {
    fs.mkdirSync(path.join(targetPath, folder), { recursive: true });
  }

  for (const file of files) {
    const destination = path.join(targetPath, file.path);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, file.content, "utf8");
  }
}

function installDependencies(targetPath) {
  console.log(color.cyan("\nInstalling dependencies with npm...\n"));

  const result =
    process.platform === "win32"
      ? spawnSync("npm install", {
          cwd: targetPath,
          stdio: "inherit",
          shell: true,
        })
      : spawnSync("npm", ["install"], {
          cwd: targetPath,
          stdio: "inherit",
        });

  if (result.error) {
    throw new Error(`Failed to invoke npm: ${result.error.message}`);
  }

  if (result.status !== 0) {
    throw new Error(
      `npm install exited with status ${result.status}. You can run "npm install" manually inside ${targetPath}.`
    );
  }
}

export async function scaffoldProject(options) {
  const { targetDir, port, install, force, interactive } = options;
  const targetPath = path.resolve(process.cwd(), targetDir);

  if (fs.existsSync(targetPath) && !fs.statSync(targetPath).isDirectory()) {
    throw new Error(`Target path "${targetPath}" exists and is not a directory.`);
  }

  const rawProjectName =
    targetDir === "." ? path.basename(targetPath) : path.basename(targetPath);
  const projectName = sanitizePackageName(rawProjectName);
  const files = buildProjectFiles({ projectName, port });

  if (fs.existsSync(targetPath) && !force) {
    const collisions = findCollisions(targetPath, files);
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

  writeProjectStructure(targetPath, files);

  console.log(color.green(`\nCreated Express + MongoDB (ESM) structure in ${targetPath}`));
  console.log(color.dim(`Folders: ${PROJECT_FOLDERS.join(", ")}`));
  console.log(color.dim(`Dependencies: ${Object.keys(DEPENDENCIES).join(", ")}`));
  console.log(color.dim(`DevDependencies: ${Object.keys(DEV_DEPENDENCIES).join(", ")}`));

  if (install) {
    installDependencies(targetPath);
  } else {
    console.log(color.yellow("\nSkipped dependency installation (--no-install)."));
  }

  const cdTarget = targetDir === "." ? null : targetDir;
  console.log(color.bold("\nNext steps:"));
  if (cdTarget) {
    console.log(`  cd ${cdTarget}`);
  }
  if (!install) {
    console.log("  npm install");
  }
  console.log("  npm run dev\n");

  return {
    cancelled: false,
    targetPath,
    projectName,
    filesCreated: files.length,
    installed: install,
  };
}
