// Copies the runtime source into dist/ so the deploy ships a self-contained
// build output (the app keeps its CommonJS sources and resolves packages from
// the staged node_modules).
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const dist = path.join(root, "dist");

if (dist !== path.join(root, "dist")) throw new Error("Unexpected build directory");
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

const entries = [
  "app.js",
  "server.js",
  "package.json",
  "config",
  "controllers",
  "docs",
  "middleware",
  "models",
  "routes",
  "services",
  "utils",
  "service.mjs",
  "compute.mjs",
];

for (const entry of entries) {
  const from = path.join(root, entry);
  if (!fs.existsSync(from)) continue;
  fs.cpSync(from, path.join(dist, entry), { recursive: true });
}

console.log("build: copied runtime files to dist/");
