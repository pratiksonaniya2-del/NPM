import {
  REACT_CLIENT_DEPENDENCIES,
  REACT_CLIENT_DEV_DEPENDENCIES,
  REACT_ROOT_DEV_DEPENDENCIES,
} from "../constants.js";
import { sanitizePackageName } from "./root.js";

function buildReactRootFiles({ projectName, port }) {
  const pkgName = sanitizePackageName(projectName);

  const rootPackageJson = {
    name: pkgName,
    version: "1.0.0",
    private: true,
    description: "Full-stack React (Vite) + Express & MongoDB workspace",
    scripts: {
      dev: 'concurrently -n SERVER,CLIENT -c cyan,magenta "npm run dev --prefix server" "npm run dev --prefix client"',
      "dev:server": "npm run dev --prefix server",
      "dev:client": "npm run dev --prefix client",
      build: "npm run build --prefix client",
      "install:all": "npm install --prefix server && npm install --prefix client",
    },
    engines: {
      node: ">=18.0.0",
    },
    devDependencies: {
      ...REACT_ROOT_DEV_DEPENDENCIES,
    },
  };

  const gitignore = [
    "node_modules/",
    "client/node_modules/",
    "server/node_modules/",
    "client/dist/",
    ".env",
    ".env.local",
    ".env.*.local",
    "server/.env",
    "client/.env",
    "server/uploads/*",
    "!server/uploads/.gitkeep",
    "*.log",
    "npm-debug.log*",
    ".DS_Store",
    "Thumbs.db",
    "",
  ].join("\n");

  const readme = `# ${pkgName}

Full-stack **React (Vite + Tailwind CSS) + Express + MongoDB** workspace scaffolded with \`create-api-structure\`.

## Workspace Structure

\`\`\`text
.
├── client/                    # React + Vite + Tailwind CSS + React Router + Axios
│   ├── src/
│   │   ├── api/axios.js       # Pre-configured Axios client (/api/v1 proxy)
│   │   ├── pages/             # Home, Login, Register starter pages
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── vite.config.js         # Vite proxy to http://localhost:${port}
│   └── package.json
├── server/                    # Express + MongoDB (ESM) REST API
│   ├── config/
│   ├── controllers/
│   ├── middlewares/
│   ├── models/
│   ├── routes/
│   ├── uploads/
│   ├── utils/
│   ├── .env
│   ├── app.js
│   ├── server.js
│   └── package.json
└── package.json               # Root scripts to run both client & server together
\`\`\`

## Quick Start

1. Make sure MongoDB is running or update \`MONGO_URI\` inside \`server/.env\`.
2. Start both the Express API (\`:${port}\`) and React frontend (\`:5173\`) with one command:

\`\`\`bash
npm run dev
\`\`\`

Or run them individually:

\`\`\`bash
npm run dev:server
npm run dev:client
\`\`\`
`;

  return [
    { path: "package.json", content: `${JSON.stringify(rootPackageJson, null, 2)}\n` },
    { path: ".gitignore", content: gitignore },
    { path: "README.md", content: readme },
  ];
}

function buildReactClientFiles({ projectName, port }) {
  const clientPkgName = sanitizePackageName(`${projectName}-client`);

  const clientPackageJson = {
    name: clientPkgName,
    version: "1.0.0",
    private: true,
    type: "module",
    scripts: {
      dev: "vite",
      build: "vite build",
      preview: "vite preview",
    },
    dependencies: {
      ...REACT_CLIENT_DEPENDENCIES,
    },
    devDependencies: {
      ...REACT_CLIENT_DEV_DEPENDENCIES,
    },
  };

  const clientGitignore = [
    "node_modules/",
    "dist/",
    ".env",
    ".env.local",
    "*.log",
    ".DS_Store",
    "",
  ].join("\n");

  const viteConfig = `import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:${port}",
        changeOrigin: true,
      },
      "/uploads": {
        target: "http://localhost:${port}",
        changeOrigin: true,
      },
    },
  },
});
`;

  const indexHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${sanitizePackageName(projectName)}</title>
  </head>
  <body class="bg-slate-950 text-slate-100 antialiased">
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
`;

  const indexCss = `@import "tailwindcss";\n`;

  const axiosFile = `import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api/v1",
  withCredentials: true,
});

export default api;
`;

  const mainJsx = `import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
`;

  const appJsx = `import { Link, Route, Routes } from "react-router-dom";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";

export default function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur">
        <nav className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link to="/" className="text-lg font-semibold text-white">
            ${sanitizePackageName(projectName)}
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link to="/" className="text-slate-300 hover:text-white">
              Home
            </Link>
            <Link to="/login" className="text-slate-300 hover:text-white">
              Login
            </Link>
            <Link
              to="/register"
              className="rounded-lg bg-indigo-600 px-3 py-1.5 font-medium text-white hover:bg-indigo-500"
            >
              Register
            </Link>
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Routes>
      </main>
    </div>
  );
}
`;

  const homeJsx = `import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios.js";

export default function Home() {
  const [health, setHealth] = useState(null);
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadStatus() {
      try {
        const healthRes = await api.get("/health");
        if (active) {
          setHealth(healthRes.data?.data || null);
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || "Could not reach backend API");
        }
      }

      try {
        const meRes = await api.get("/auth/me");
        if (active) {
          setUser(meRes.data?.data?.user || null);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      }
    }

    loadStatus();
    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    await api.post("/auth/logout");
    setUser(null);
  }

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <h1 className="text-2xl font-bold text-white">
          React + Express + MongoDB Starter
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Your Vite React frontend is connected to the Express API via{" "}
          <code className="text-indigo-400">/api/v1</code>.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              API Health
            </h2>
            {health ? (
              <div className="mt-2 space-y-1 text-sm">
                <p className="text-emerald-400">Status: {health.status}</p>
                <p className="text-slate-300">Database: {health.database}</p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-amber-400">
                {error || "Checking backend connection..."}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Authentication
            </h2>
            {user ? (
              <div className="mt-2 space-y-2 text-sm">
                <p className="text-white">
                  Signed in as <span className="font-semibold">{user.name}</span>
                </p>
                <p className="text-slate-400">{user.email}</p>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-500"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="mt-2 flex gap-3 text-sm">
                <Link
                  to="/login"
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-slate-200 hover:bg-slate-800"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-white hover:bg-indigo-500"
                >
                  Create Account
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
`;

  const loginJsx = `import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios.js";

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/auth/login", form);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <h1 className="text-xl font-bold text-white">Login</h1>
      <p className="mt-1 text-sm text-slate-400">
        Sign in to your account
      </p>

      {error && (
        <p className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="mb-1 block text-sm text-slate-300">Email</label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm text-slate-300">Password</label>
          <input
            type="password"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {loading ? "Signing in..." : "Login"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-400">
        Need an account?{" "}
        <Link to="/register" className="text-indigo-400 hover:underline">
          Register
        </Link>
      </p>
    </div>
  );
}
`;

  const registerJsx = `import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios.js";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/auth/register", form);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <h1 className="text-xl font-bold text-white">Create Account</h1>
      <p className="mt-1 text-sm text-slate-400">
        Register a new user account
      </p>

      {error && (
        <p className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="mb-1 block text-sm text-slate-300">Name</label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm text-slate-300">Email</label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm text-slate-300">Password</label>
          <input
            type="password"
            minLength={6}
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {loading ? "Creating account..." : "Register"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-400">
        Already have an account?{" "}
        <Link to="/login" className="text-indigo-400 hover:underline">
          Login
        </Link>
      </p>
    </div>
  );
}
`;

  return [
    { path: "client/package.json", content: `${JSON.stringify(clientPackageJson, null, 2)}\n` },
    { path: "client/.gitignore", content: clientGitignore },
    { path: "client/.env", content: "VITE_API_URL=/api/v1\n" },
    { path: "client/.env.example", content: "VITE_API_URL=/api/v1\n" },
    { path: "client/vite.config.js", content: viteConfig },
    { path: "client/index.html", content: indexHtml },
    { path: "client/src/index.css", content: indexCss },
    { path: "client/src/api/axios.js", content: axiosFile },
    { path: "client/src/main.jsx", content: mainJsx },
    { path: "client/src/App.jsx", content: appJsx },
    { path: "client/src/pages/Home.jsx", content: homeJsx },
    { path: "client/src/pages/Login.jsx", content: loginJsx },
    { path: "client/src/pages/Register.jsx", content: registerJsx },
  ];
}

export function buildReactProjectFiles({ projectName, port }, buildExpressFiles) {
  const serverFiles = buildExpressFiles({
    projectName: `${projectName}-server`,
    port,
    corsOrigin: "http://localhost:5173",
  }).map((file) => ({
    ...file,
    path: `server/${file.path}`,
  }));

  return [
    ...buildReactRootFiles({ projectName, port }),
    ...serverFiles,
    ...buildReactClientFiles({ projectName, port }),
  ];
}
