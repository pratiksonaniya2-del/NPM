# create-api-structure

A zero-dependency CLI to scaffold a **Normal Backend (Express + MongoDB)**, **Next.js Setup (standalone or inside an existing Next.js project)**, or **Full-Stack React + Express** workspace—with folders, starter files, `.env` configs, and automatic dependency installation.

---

## Features

- **Smart Interactive Setup** — Asks what you want to set up:
  1. **Normal Backend** (`Express + MongoDB REST API`)
  2. **Next.js Setup** (`App Router + MongoDB + Auth API`) — automatically detects if you run it inside an existing Next.js app!
  3. **Full-Stack React + Express** (`client/` React Vite + `server/` Express & MongoDB)
- **Existing Next.js Auto-Detect** — When run inside an existing `create-next-app` directory, it preserves your existing `package.json`, pages, and `.env.local` keys, injects `lib/db`, `lib/auth`, `models/user.model`, and `app/api/{health,auth/*}` into `src/` or `app/`, and installs `mongoose`, `bcryptjs`, and `jsonwebtoken`.
- **Zero CLI Dependencies** — Instant `npx` / `npm create` startup.
- **Auto-generated Secure `JWT_SECRET`** inside `.env` / `.env.local`.

---

## Usage

Interactive setup (asks Normal Backend vs Next.js Setup vs Full-Stack React + Express):

```bash
npx create-api-structure my-app
```

Or inside an existing folder (for example, inside your Next.js app):

```bash
npx create-api-structure .
```

Or via `npm create`:

```bash
npm create api-structure my-app
```

### Quick Non-Interactive Examples

```bash
# 1. Normal Backend (Express + MongoDB REST API — default)
npx create-api-structure my-backend -y

# 2. Next.js Setup (auto-injects if inside existing Next.js app, or creates new JS/TS app)
npx create-api-structure my-next-app --nextjs -y
npx create-api-structure my-next-ts --nextjs --ts -y

# 3. Full-Stack React (Vite + Tailwind) + Express + MongoDB
npx create-api-structure my-fullstack --react -y
```

### CLI Options

| Flag | Description |
| --- | --- |
| `-s, --stack <name>` | Stack to generate: `express`, `nextjs`, or `react` |
| `--express` | Normal Backend (Express + MongoDB REST API — default) |
| `--next`, `--nextjs` | Next.js Setup (auto-detects existing Next.js app or creates new) |
| `--react` | Full-Stack React (Vite + Tailwind) + Express & MongoDB |
| `--js` / `--ts` | Select JavaScript or TypeScript for Next.js (default: `js`) |
| `--tailwind` / `--no-tailwind` | Toggle Tailwind CSS for standalone Next.js (default: enabled) |
| `-y, --yes` | Skip prompts and use defaults (`express`, or `nextjs` if inside Next.js app) |
| `-p, --port <number>` | Set port (`5000` for Express/React, `3000` for Next.js) |
| `--no-install` | Create files without running `npm install` |
| `--force` | Overwrite conflicting files in target folder |
| `-h, --help` | Show CLI help |
| `-v, --version` | Show CLI version |

---

## Local Development & Publishing

```bash
npm test
npm pack --dry-run
npm publish
```

---

## License

MIT
