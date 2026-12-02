# create-api-structure

A zero-dependency CLI tool to scaffold a production-ready **ES Module (`import/export`) Express + MongoDB** backend with a complete MVC folder layout, starter files, JWT authentication, Multer file uploads, security middleware, and automatic dependency installation.

---

## Features

- **Zero CLI Dependencies** — Fast `npx` / `npm create` startup with no external packages required by the generator itself.
- **Modern ES Modules (`"type": "module"`)** — Clean `import`/`export` syntax across every generated file (Express v5 + Mongoose v9 ready).
- **All Essential Dependencies Installed Automatically**:
  - `express`, `mongoose`, `bcryptjs`, `jsonwebtoken`, `dotenv`, `cors`, `helmet`, `morgan`, `cookie-parser`, `multer`
  - `nodemon` in `devDependencies`
- **Complete MVC Folder & File Structure**:
  - Root: `.env`, `.env.example`, `.gitignore`, `app.js`, `server.js`, `package.json`, `README.md`
  - `config/`: `db.js`, `env.js`
  - `models/`: `user.model.js`
  - `controllers/`: `auth.controller.js`, `health.controller.js`
  - `routes/`: `auth.routes.js`, `health.routes.js`
  - `middlewares/`: `auth.middleware.js`, `error.middleware.js`, `multer.middleware.js`
  - `utils/`: `ApiError.js`, `ApiResponse.js`, `asyncHandler.js`
  - `uploads/`: `.gitkeep`
- **Auto-generated Secure `JWT_SECRET`** inside `.env`.

---

## Usage

Run directly with `npm create`:

```bash
npm create api-structure my-backend
```

Or with `npx`:

```bash
npx create-api-structure my-backend
```

Or initialize inside the current directory:

```bash
npx create-api-structure .
```

Or install globally:

```bash
npm install -g create-api-structure
create-api-structure my-backend
```

### CLI Options

| Flag | Description |
| --- | --- |
| `-y, --yes` | Skip interactive prompts and use defaults |
| `-p, --port <number>` | Set `PORT` in `.env` (default: `5000`) |
| `--no-install` | Create folders & files without running `npm install` |
| `--force` | Overwrite existing conflicting files in target folder |
| `-h, --help` | Show CLI help |
| `-v, --version` | Show CLI version |

Example non-interactive setup:

```bash
npx create-api-structure my-api -y -p 8000
```

---

## Generated Project Structure

```text
my-backend/
├── config/
│   ├── db.js
│   └── env.js
├── controllers/
│   ├── auth.controller.js
│   └── health.controller.js
├── middlewares/
│   ├── auth.middleware.js
│   ├── error.middleware.js
│   └── multer.middleware.js
├── models/
│   └── user.model.js
├── routes/
│   ├── auth.routes.js
│   └── health.routes.js
├── uploads/
│   └── .gitkeep
├── utils/
│   ├── ApiError.js
│   ├── ApiResponse.js
│   └── asyncHandler.js
├── .env
├── .env.example
├── .gitignore
├── app.js
├── package.json
├── README.md
└── server.js
```

---

## Local Development & Publishing

1. Run the automated test suite:

```bash
npm test
```

2. Inspect the exact files that will be included in the npm tarball:

```bash
npm pack --dry-run
```

3. Publish to npm:

```bash
npm publish
```

---

## License

MIT
