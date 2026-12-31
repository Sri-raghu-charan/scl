import { existsSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";

const mode = process.argv[2];
const root = process.cwd();
const codeDirs = ["apps", "packages", "src"];
const hasCodeDir = codeDirs.some((d) => existsSync(path.join(root, d)));

function hasMatchingFiles(dir, extRegex) {
  if (!existsSync(dir)) return false;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (
      entry.name === "node_modules" ||
      entry.name === ".git" ||
      entry.name === "dist"
    )
      continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (hasMatchingFiles(full, extRegex)) return true;
    } else if (extRegex.test(entry.name)) {
      return true;
    }
  }
  return false;
}

const hasAppSource = codeDirs.some((d) =>
  hasMatchingFiles(path.join(root, d), /\.(ts|tsx|js|jsx|mjs|cjs)$/),
);

function run(cmd, args) {
  const res = spawnSync(cmd, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  process.exit(res.status ?? 1);
}

if (mode === "lint") {
  const hasEslintConfig = [
    "eslint.config.js",
    "eslint.config.mjs",
    "eslint.config.cjs",
    "eslint.config.ts",
    ".eslintrc",
    ".eslintrc.js",
    ".eslintrc.json",
    ".eslintrc.cjs",
  ].some((f) => existsSync(path.join(root, f)));
  if (!hasAppSource || !hasEslintConfig) {
    console.log(
      "[gate:lint] No app source or ESLint config yet — skipping until code is added.",
    );
    process.exit(0);
  }
  run("npx", ["--no-install", "eslint", "."]);
} else if (mode === "typecheck") {
  if (!hasAppSource || !existsSync(path.join(root, "tsconfig.json"))) {
    console.log(
      "[gate:typecheck] No app source or tsconfig.json yet — skipping until code is added.",
    );
    process.exit(0);
  }
  run("npx", ["--no-install", "tsc", "--noEmit"]);
} else if (mode === "knip") {
  if (!hasCodeDir || !hasAppSource) {
    console.log(
      "[gate:knip] No app source yet — skipping until code is added.",
    );
    process.exit(0);
  }
  run("npx", ["--no-install", "knip"]);
} else if (mode === "jscpd") {
  if (!hasCodeDir || !hasAppSource) {
    console.log(
      "[gate:jscpd] No app source yet — skipping until code is added.",
    );
    process.exit(0);
  }
  run("npx", ["--no-install", "jscpd", "--config", ".jscpd.json"]);
} else {
  console.error(`Unknown gate mode: ${mode}`);
  process.exit(1);
}
