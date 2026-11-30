// Diagnostic: is the Coasty API up, and is OUR key accepted?
// Usage: node scripts/check-coasty.mjs   (reads COASTY_API_KEY from .env)
// Cost: free — only uses cheap GET endpoints, no machines are provisioned.
import fs from "node:fs";

const env = fs.readFileSync(new URL("../.env", import.meta.url), "utf8");
const key = env.match(/^COASTY_API_KEY=(.+)$/m)?.[1]?.trim();

console.log("1) API health (no key):");
const health = await fetch("https://coasty.ai/v1/machines/health").then(
  async (r) => ({ status: r.status, body: await r.text() }),
  (e) => ({ status: 0, body: e.message }),
);
const healthCode = safeCode(health.body);
console.log(`   HTTP ${health.status} ${healthCode}`);

console.log("2) Key check (GET /v1/machines):");
if (!key) {
  console.log("   COASTY_API_KEY not found in .env — add it, or get one at https://coasty.ai");
} else if (key.startsWith("sk-coasty-live-REPLACE")) {
  console.log("   .env still contains the placeholder key — replace it with a real key from coasty.ai");
} else {
  const res = await fetch("https://coasty.ai/v1/machines", {
    headers: { "X-API-Key": key },
  }).then(
    async (r) => ({ status: r.status, body: await r.text() }),
    (e) => ({ status: 0, body: e.message }),
  );
  const code = safeCode(res.body);
  if (res.status === 200) {
    console.log("   HTTP 200 — key is valid and the API is up. You are good to go.");
  } else if (res.status === 401 || res.status === 403) {
    console.log(`   HTTP ${res.status} ${code} — key rejected. Get a new key at https://coasty.ai (API keys page).`);
  } else if (res.status === 503 || res.status === 0) {
    console.log(`   HTTP ${res.status} ${code} — Coasty's API backend is down (or unreachable).`);
    console.log("   Not your key, not your code. Check https://coasty.ai/status and retry later.");
  } else {
    console.log(`   HTTP ${res.status} ${code} — ${res.body.slice(0, 200)}`);
  }
}

function safeCode(body) {
  try {
    return JSON.parse(body)?.error?.code ?? "";
  } catch {
    return "";
  }
}
