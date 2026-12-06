import fs from "node:fs";
import path from "node:path";

/**
 * Detect whether targetPath is an existing Next.js project.
 * Returns null if not a Next.js app.
 */
export function detectExistingNextjs(targetPath) {
  const pkgPath = path.join(targetPath, "package.json");
  if (!fs.existsSync(pkgPath)) {
    return null;
  }

  let pkg;
  try {
    pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
  } catch {
    return null;
  }

  const hasNext = Boolean(
    pkg?.dependencies?.next || pkg?.devDependencies?.next
  );
  if (!hasNext) {
    return null;
  }

  const tsconfigPath = path.join(targetPath, "tsconfig.json");
  const jsconfigPath = path.join(targetPath, "jsconfig.json");
  const hasTsConfig = fs.existsSync(tsconfigPath);
  const language = hasTsConfig ? "ts" : "js";

  const hasSrcApp = fs.existsSync(path.join(targetPath, "src", "app"));
  const hasSrc = fs.existsSync(path.join(targetPath, "src"));
  const hasRootApp = fs.existsSync(path.join(targetPath, "app"));
  const useSrcDir = hasSrcApp || (hasSrc && !hasRootApp) || (!hasRootApp && !hasSrc);

  let hasAtAlias = false;
  for (const configPath of [tsconfigPath, jsconfigPath]) {
    if (fs.existsSync(configPath)) {
      const raw = fs.readFileSync(configPath, "utf8");
      if (/["']@\/\*["']/.test(raw)) {
        hasAtAlias = true;
        break;
      }
    }
  }

  return {
    isNextjs: true,
    pkgPath,
    pkg,
    projectName: pkg.name || path.basename(targetPath),
    language,
    useSrcDir,
    hasAtAlias,
  };
}
