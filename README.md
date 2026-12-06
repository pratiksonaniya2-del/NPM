# create-api-structure

A zero-dependency CLI to scaffold **React (Vite + Express + MongoDB)**, **Next.js (App Router + MongoDB + Auth + Tailwind CSS)**, or **Express-only** REST API projects—complete with folders, starter code, environment files, and automatic dependency installation.

---

## Features

- **Interactive Stack Choice** — Prompts you to choose **React**, **Next.js**, or **Express only**, then installs the exact matching packages and project structure automatically.
- **Zero CLI Dependencies** — Instant `npx` / `npm create` startup.
- **Modern Stacks**:
  - **React Full-Stack (`--react`)**: `client/` (React 19 + Vite 8 + Tailwind CSS v4 + React Router + Axios with `/api` proxy) + `server/` (Express 5 + Mongoose 9 + bcryptjs + JWT + Multer + Helmet + Morgan + Nodemon) + root `npm run dev` via `concurrently`.
  - **Next.js (`--nextjs`)**: App Router (`src/app/`), **JavaScript or TypeScript** (`--js` / `--ts`), Tailwind CSS v4 (`--no-tailwind` to disable), cached Mongoose DB helper (`src/lib/db`), User model, JWT cookie helpers (`src/lib/auth`), `/api/health` + `/api/auth/*` route handlers, and starter `/`, `/login`, `/register` pages.
  - **Express Backend Only (`--express`)**: Modular ESM MVC backend (`config`, `controllers`, `middlewares`, `models`, `routes`, `uploads`, `utils`, `.env`, `.gitignore`, `app.js`, `server.js`).
- **Auto-generated Secure `JWT_SECRET`** inside `.env` / `.env.local`.

---

## Usage

Interactive setup (asks React vs Next.js vs Express):

```bash
npm create api-structure my-app
```

Or with `npx`:

```bash
npx create-api-structure my-app
```

Or scaffold directly inside the current folder:

```bash
npx create-api-structure .
```

### Quick Non-Interactive Examples

```bash
# React (Vite + Tailwind) + Express + MongoDB full-stack
npx create-api-structure my-react-app --react -y

# Next.js (JavaScript) + MongoDB + Auth + Tailwind
npx create-api-structure my-next-app --nextjs -y

# Next.js (TypeScript) + MongoDB + Auth + Tailwind
npx create-api-structure my-next-ts --nextjs --ts -y

# Express + MongoDB REST API only
npx create-api-structure my-api --express -y
```

### CLI Options

| Flag | Description |
| --- | --- |
| `-s, --stack <name>` | Stack to generate: `react`, `nextjs`, or `express` |
| `--react` | Shortcut for `--stack react` |
| `--next`, `--nextjs` | Shortcut for `--stack nextjs` |
| `--express` | Shortcut for `--stack express` |
| `--js` / `--ts` | Select JavaScript or TypeScript for Next.js (default: `js`) |
| `--tailwind` / `--no-tailwind` | Toggle Tailwind CSS for Next.js (default: enabled) |
| `-y, --yes` | Skip interactive prompts and use defaults |
| `-p, --port <number>` | Set port (`5000` for React/Express server, `3000` for Next.js) |
| `--no-install` | Create files without running `npm install` |
| `--force` | Overwrite conflicting files in target folder |
| `-h, --help` | Show CLI help |
| `-v, --version` | Show CLI version |

---

## Generated Project Structures

### 1. React Full-Stack (`--react`)

```text
my-app/
├── client/
│   ├── src/
│   │   ├── api/axios.js
│   │   ├── pages/{Home,Login,Register}.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── server/
│   ├── config/{db,env}.js
│   ├── controllers/{auth,health}.controller.js
│   ├── middlewares/{auth,error,multer}.middleware.js
│   ├── models/user.model.js
│   ├── routes/{auth,health}.routes.js
│   ├── uploads/.gitkeep
│   ├── utils/{ApiError,ApiResponse,asyncHandler}.js
│   ├── .env
│   ├── .env.example
│   ├── app.js
│   ├── server.js
│   └── package.json
├── .gitignore
├── README.md
└── package.json
```

### 2. Next.js (`--nextjs`)

```text
my-next-app/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/{login,logout,me,register}/route.js
│   │   │   └── health/route.js
│   │   ├── login/page.jsx
│   │   ├── register/page.jsx
│   │   ├── globals.css
│   │   ├── layout.jsx
│   │   └── page.jsx
│   ├── lib/{auth,db}.js
│   └── models/user.model.js
├── .env.local
├── .env.example
├── .gitignore
├── jsconfig.json / tsconfig.json
├── next.config.mjs / next.config.ts
├── postcss.config.mjs
├── README.md
└── package.json
```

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
