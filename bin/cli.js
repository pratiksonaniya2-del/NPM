#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEPENDENCIES,
  DEV_DEPENDENCIES,
  NEXTJS_DEPENDENCIES,
  REACT_CLIENT_DEPENDENCIES,
} from "../src/constants.js";
import { collectOptions, color, parseArgs } from "../src/prompt.js";
import { scaffoldProject } from "../src/scaffold.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const pkg = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "..", "package.json"), "utf8")
);

function printHelp() {
  const cliName = pkg.name;
  console.log(`
${color.bold(cliName)} v${pkg.version}
Scaffold React (Vite + Express + MongoDB), Next.js (App Router + MongoDB), or Express-only projects.

${color.bold("Usage:")}
  npx ${cliName} [project-folder] [options]
  npm create api-structure [project-folder] -- [options]

${color.bold("Stack Options:")}
  -s, --stack <name>  Select stack: react | nextjs | express
  --react             Full-stack React (Vite + Tailwind) + Express & MongoDB
  --next, --nextjs    Next.js App Router + MongoDB + Auth + Tailwind CSS
  --express           Express + MongoDB REST API backend only
  --js / --ts         Language for Next.js (default: js)
  --tailwind          Include Tailwind CSS in Next.js (default: true)
  --no-tailwind       Skip Tailwind CSS in Next.js

${color.bold("General Options:")}
  -y, --yes           Skip prompts and use defaults (default stack: react)
  -p, --port <num>    Set server port (default: 5000 for react/express, 3000 for nextjs)
  --no-install        Generate structure without running npm install
  --force             Overwrite conflicting files in target folder
  -h, --help          Show this help message
  -v, --version       Show package version

${color.bold("Included Packages:")}
  Express/Server:   ${Object.keys(DEPENDENCIES).join(", ")} (+ ${Object.keys(DEV_DEPENDENCIES).join(", ")})
  React Client:     ${Object.keys(REACT_CLIENT_DEPENDENCIES).join(", ")}, vite, tailwindcss
  Next.js:          ${Object.keys(NEXTJS_DEPENDENCIES).join(", ")}, tailwindcss
`);
}

async function main() {
  const parsed = parseArgs(process.argv.slice(2));

  if (parsed.help) {
    printHelp();
    return;
  }

  if (parsed.version) {
    console.log(`${pkg.name} v${pkg.version}`);
    return;
  }

  console.log(color.bold(color.cyan(`\n${pkg.name} v${pkg.version}\n`)));
  const options = await collectOptions(parsed);
  await scaffoldProject(options);
}

main().catch((error) => {
  if (error?.name === "AbortError") {
    console.log(color.yellow("\nCancelled."));
    process.exit(130);
  }
  console.error(color.red(`\nError: ${error.message}`));
  process.exit(1);
});
