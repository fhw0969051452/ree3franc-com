import { spawn } from "node:child_process";

const [secondsText, command, ...args] = process.argv.slice(2);
const seconds = Number(secondsText);

if (!Number.isFinite(seconds) || seconds <= 0 || !command) {
  console.error("Usage: node scripts/run-with-timeout.mjs <seconds> <command> [args...]");
  process.exit(2);
}

const child = spawn(command, args, { stdio: "inherit" });
let timedOut = false;
let finished = false;
let timer;

const finish = (code) => {
  if (finished) return;
  finished = true;
  clearTimeout(timer);
  process.exitCode = code;
};

timer = setTimeout(() => {
  timedOut = true;
  console.error(`[timeout] ${command} exceeded ${seconds}s`);
  child.kill();
}, seconds * 1000);

child.once("error", (error) => {
  console.error(`[timeout] could not start ${command}: ${error.message}`);
  finish(1);
});

child.once("close", (code) => {
  finish(timedOut ? 124 : (code ?? 1));
});
