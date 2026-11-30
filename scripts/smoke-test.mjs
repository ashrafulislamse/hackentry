// Local end-to-end smoke test for the Pages Functions stack.
// Starts wrangler pages dev on port 8788, probes the routes, prints results.
import { spawn } from "node:child_process";

const PORT = 8788;
const BASE = `http://127.0.0.1:${PORT}`;
const logFile = "wrangler-dev.log";
const fs = await import("node:fs");

const wrangler = spawn("npx", ["wrangler", "pages", "dev", "--port", String(PORT), "--persist-to", ".data"], {
  cwd: process.cwd(),
  shell: true,
  stdio: ["ignore", "pipe", "pipe"],
});
const logStream = fs.createWriteStream(logFile, { flags: "w" });
wrangler.stdout.pipe(logStream);
wrangler.stderr.pipe(process.stderr);

async function waitForReady(maxSeconds = 40) {
  for (let i = 0; i < maxSeconds; i++) {
    try {
      const res = await fetch(`${BASE}/`, { signal: AbortSignal.timeout(1500) });
      return res.status;
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  return 0;
}

const firstStatus = await waitForReady();
console.log("server first response:", firstStatus || "no response");

async function probe(path, init) {
  try {
    const res = await fetch(`${BASE}${path}`, { ...init, signal: AbortSignal.timeout(20000) });
    const body = await res.text();
    return { status: res.status, body: body.slice(0, 200) };
  } catch (e) {
    return { status: 0, body: e.message };
  }
}

console.log("GET  /                     →", JSON.stringify(await probe("/")).slice(0, 160));
console.log("GET  /mission/live         →", JSON.stringify(await probe("/mission/live")).slice(0, 160));
console.log("GET  /replay               →", JSON.stringify(await probe("/replay")).slice(0, 160));
console.log("GET  /api/coasty/start     →", JSON.stringify(await probe("/api/coasty/start")));
console.log("POST /api/discoveries      →", JSON.stringify(await probe("/api/discoveries", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })));
console.log("GET  /api/missions         →", JSON.stringify(await probe("/api/missions")).slice(0, 200));

wrangler.kill();
await new Promise((r) => setTimeout(r, 1000));
console.log("smoke test done");
