import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { DEFAULT_CONFIG, STACKS } from "./constants.js";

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

export function normalizeStack(raw) {
  const value = String(raw || "").trim().toLowerCase();
  if (value === "1" || value === "react") {
    return STACKS.REACT;
  }
  if (value === "2" || value === "next" || value === "nextjs" || value === "next.js") {
    return STACKS.NEXTJS;
  }
  if (value === "3" || value === "express") {
    return STACKS.EXPRESS;
  }
  throw new Error(
    `Invalid stack "${raw}". Choose react, nextjs, or express.`
  );
}

export function normalizeLanguage(raw) {
  const value = String(raw || "").trim().toLowerCase();
  if (value === "1" || value === "js" || value === "javascript") {
    return "js";
  }
  if (value === "2" || value === "ts" || value === "typescript") {
    return "ts";
  }
  throw new Error(`Invalid language "${raw}". Choose js or ts.`);
}

function parsePort(raw) {
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 1 || num > 65535) {
    throw new Error(`Invalid port "${raw}". Port must be an integer between 1 and 65535.`);
  }
  return num;
}

export function parseArgs(argv) {
  const result = {
    targetDir: null,
    stack: null,
    language: null,
    tailwind: null,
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
    } else if (arg === "--react") {
      result.stack = STACKS.REACT;
    } else if (arg === "--next" || arg === "--nextjs") {
      result.stack = STACKS.NEXTJS;
    } else if (arg === "--express") {
      result.stack = STACKS.EXPRESS;
    } else if (arg === "--ts" || arg === "--typescript") {
      result.language = "ts";
    } else if (arg === "--js" || arg === "--javascript") {
      result.language = "js";
    } else if (arg === "--tailwind") {
      result.tailwind = true;
    } else if (arg === "--no-tailwind") {
      result.tailwind = false;
    } else if (arg === "-s" || arg === "--stack") {
      const nextValue = argv[i + 1];
      if (!nextValue || nextValue.startsWith("-")) {
        throw new Error(`Missing value for ${arg}`);
      }
      result.stack = normalizeStack(nextValue);
      i += 1;
    } else if (arg.startsWith("--stack=")) {
      result.stack = normalizeStack(arg.slice("--stack=".length));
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

export async function collectOptions(parsedArgs) {
  const nonInteractive = parsedArgs.yes || !process.stdin.isTTY;

  if (nonInteractive) {
    const stack = parsedArgs.stack || DEFAULT_CONFIG.stack;
    const defaultPort =
      stack === STACKS.NEXTJS ? DEFAULT_CONFIG.nextPort : DEFAULT_CONFIG.port;

    return {
      targetDir: parsedArgs.targetDir || DEFAULT_CONFIG.projectName,
      stack,
      language: parsedArgs.language || DEFAULT_CONFIG.language,
      tailwind: parsedArgs.tailwind ?? DEFAULT_CONFIG.tailwind,
      port: parsedArgs.port ?? defaultPort,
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

    let stack = parsedArgs.stack;
    if (!stack) {
      console.log(color.cyan("? Select framework / stack:"));
      console.log("  1) React (Full-Stack: client/ React Vite + server/ Express & MongoDB)");
      console.log("  2) Next.js (App Router + MongoDB + Auth + Tailwind)");
      console.log("  3) Express only (REST API backend)");
      const stackAnswer = await rl.question(color.cyan("  Choice [1]: "));
      stack = stackAnswer.trim()
        ? normalizeStack(stackAnswer.trim())
        : STACKS.REACT;
    }

    let language = parsedArgs.language || DEFAULT_CONFIG.language;
    let tailwind = parsedArgs.tailwind ?? DEFAULT_CONFIG.tailwind;

    if (stack === STACKS.NEXTJS) {
      if (!parsedArgs.language) {
        console.log(color.cyan("? Select Next.js language:"));
        console.log("  1) JavaScript (.js / .jsx)");
        console.log("  2) TypeScript (.ts / .tsx)");
        const langAnswer = await rl.question(color.cyan("  Choice [1]: "));
        language = langAnswer.trim()
          ? normalizeLanguage(langAnswer.trim())
          : "js";
      }

      if (parsedArgs.tailwind === null) {
        const twAnswer = await rl.question(
          color.cyan("? Include Tailwind CSS? (Y/n): ")
        );
        const normalized = twAnswer.trim().toLowerCase();
        tailwind = normalized !== "n" && normalized !== "no";
      }
    }

    const defaultPort =
      stack === STACKS.NEXTJS ? DEFAULT_CONFIG.nextPort : DEFAULT_CONFIG.port;
    let port = parsedArgs.port;
    if (port === null) {
      const portLabel = stack === STACKS.REACT ? "Backend server port" : "Server port";
      const portAnswer = await rl.question(
        color.cyan(`? ${portLabel} [${defaultPort}]: `)
      );
      port = portAnswer.trim() ? parsePort(portAnswer.trim()) : defaultPort;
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
      stack,
      language,
      tailwind,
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
