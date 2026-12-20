import { renameSync, writeFileSync } from "node:fs";

const retryBuffer = new Int32Array(new SharedArrayBuffer(4));

export function writeFileAtomically(path, content) {
  const temporaryPath = `${path}.${process.pid}.tmp`;
  for (let attempt = 0; ; attempt++) {
    try {
      writeFileSync(temporaryPath, content);
      renameSync(temporaryPath, path);
      return;
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
      if (process.platform !== "win32" || !["EPERM", "UNKNOWN", "EUNKNOWN"].includes(String(code)) || attempt >= 4) throw error;
      Atomics.wait(retryBuffer, 0, 0, 50 * (attempt + 1));
    }
  }
}
