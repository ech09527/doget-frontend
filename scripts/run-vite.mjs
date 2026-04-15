import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const command = process.argv[2] ?? "dev";
const extraArgs = process.argv.slice(3);
const devFlag = isTruthy(process.env.DEV);
const prodFlag = isTruthy(process.env.PROD);

if (devFlag && prodFlag) {
  console.error("Please set only one of DEV or PROD.");
  process.exit(1);
}

const modeByCommand = {
  dev: "dev",
  build: "prod",
  preview: "prod"
};

const mode = devFlag ? "dev" : prodFlag ? "prod" : modeByCommand[command] ?? "dev";
const viteBin = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../node_modules/vite/bin/vite.js"
);
const viteArgs = [viteBin, command, "--mode", mode, ...extraArgs];

const child = spawn(process.execPath, viteArgs, {
  stdio: "inherit",
  env: process.env
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }

  process.exit(code ?? 0);
});

child.on("error", (error) => {
  console.error(error);
  process.exit(1);
});

function isTruthy(value) {
  if (!value) {
    return false;
  }

  return ["1", "true", "yes", "on"].includes(value.trim().toLowerCase());
}
