#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DEPENDENCIES, DEV_DEPENDENCIES } from "../src/constants.js";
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
Scaffold an ES Module Express + MongoDB backend with MVC folders, starter files, and dependencies.

${color.bold("Usage:")}
  npx ${cliName} [project-folder] [options]
  npx ${cliName} . [options]

${color.bold("Options:")}
  -y, --yes         Skip prompts and use default values
  -p, --port <num>  Set initial PORT in .env (default: 5000)
  --no-install      Generate structure without running npm install
  --force           Overwrite conflicting files in target folder
  -h, --help        Show this help message
  -v, --version     Show package version

${color.bold("Included Packages:")}
  Dependencies:     ${Object.keys(DEPENDENCIES).join(", ")}
  DevDependencies:  ${Object.keys(DEV_DEPENDENCIES).join(", ")}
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
