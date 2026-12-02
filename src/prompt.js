import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { DEFAULT_CONFIG } from "./constants.js";

const useColor = Boolean(process.stdout.isTTY && !process.env.NO_COLOR);

const wrap = (code) => (text) => (useColor ? `\x1b[${code}m${text}\x1b[0m` : String(text));

export const color = {
  bold: wrap("1"),
  dim: wrap("2"),
  red: wrap("31"),
  green: wrap("32"),
  yellow: wrap("33"),
  cyan: wrap("36"),
};

export function parseArgs(argv) {
  const result = {
    targetDir: null,
    yes: false,
    install: true,
    force: false,
    port: null,
    help: false,
    version: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];

    if (arg === "-h" || arg === "--help") {
      result.help = true;
    } else if (arg === "-v" || arg === "--version") {
      result.version = true;
    } else if (arg === "-y" || arg === "--yes") {
      result.yes = true;
    } else if (arg === "--no-install") {
      result.install = false;
    } else if (arg === "--force") {
      result.force = true;
    } else if (arg === "-p" || arg === "--port") {
      const nextValue = argv[i + 1];
      if (!nextValue || nextValue.startsWith("-")) {
        throw new Error(`Missing value for ${arg}`);
      }
      result.port = parsePort(nextValue);
      i += 1;
    } else if (arg.startsWith("--port=")) {
      result.port = parsePort(arg.slice("--port=".length));
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown option: ${arg}`);
    } else if (!result.targetDir) {
      result.targetDir = arg;
    } else {
      throw new Error(`Unexpected argument: ${arg}`);
    }
  }

  return result;
}

function parsePort(raw) {
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 1 || num > 65535) {
    throw new Error(`Invalid port "${raw}". Port must be an integer between 1 and 65535.`);
  }
  return num;
}

export async function collectOptions(parsedArgs) {
  const nonInteractive = parsedArgs.yes || !process.stdin.isTTY;

  if (nonInteractive) {
    return {
      targetDir: parsedArgs.targetDir || DEFAULT_CONFIG.projectName,
      port: parsedArgs.port ?? DEFAULT_CONFIG.port,
      install: parsedArgs.install,
      force: parsedArgs.force,
      interactive: false,
    };
  }

  const rl = readline.createInterface({ input, output });
  try {
    let targetDir = parsedArgs.targetDir;
    if (!targetDir) {
      const answer = await rl.question(
        color.cyan(`? Project folder (use "." for current folder) [${DEFAULT_CONFIG.projectName}]: `)
      );
      targetDir = answer.trim() || DEFAULT_CONFIG.projectName;
    }

    let port = parsedArgs.port;
    if (port === null) {
      const portAnswer = await rl.question(
        color.cyan(`? Server port [${DEFAULT_CONFIG.port}]: `)
      );
      port = portAnswer.trim() ? parsePort(portAnswer.trim()) : DEFAULT_CONFIG.port;
    }

    let install = parsedArgs.install;
    if (parsedArgs.install) {
      const installAnswer = await rl.question(
        color.cyan("? Install dependencies with npm now? (Y/n): ")
      );
      const normalized = installAnswer.trim().toLowerCase();
      if (normalized === "n" || normalized === "no") {
        install = false;
      }
    }

    return {
      targetDir,
      port,
      install,
      force: parsedArgs.force,
      interactive: true,
    };
  } finally {
    rl.close();
  }
}

export async function confirmOverwrite(collidingPaths) {
  const rl = readline.createInterface({ input, output });
  try {
    console.log(color.yellow("\nWarning: Target directory already contains conflicting files:"));
    for (const item of collidingPaths.slice(0, 6)) {
      console.log(color.yellow(`  - ${item}`));
    }
    if (collidingPaths.length > 6) {
      console.log(color.yellow(`  ...and ${collidingPaths.length - 6} more`));
    }
    const answer = await rl.question(color.cyan("? Overwrite these files? (y/N): "));
    const normalized = answer.trim().toLowerCase();
    return normalized === "y" || normalized === "yes";
  } finally {
    rl.close();
  }
}
