import { createRun, getMachine, provisionMachine } from "../../../src/lib/coasty";
import { runnerStart, runnerUrl } from "../../../src/lib/runner";
import { Env, getResumeById } from "../../lib/db";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function buildTask(
  mode: "discover" | "apply",
  body: { devpostEmail?: string; devpostPassword?: string },
  ctx: {
    maxHackathons: number;
    prefs: string;
    applicantName: string;
    github?: string;
    portfolio?: string;
    resumeUrl?: string;
  },
): string {
  if (mode === "discover") {
    return `You are the Hackathon Hunter, an AI employee for HackEntry. You operate a real browser on a Linux desktop.

MISSION: Discover and analyze AI hackathons on Devpost. Produce a detailed eligibility report with direct links.

STEP 1 — SEARCH:
- Open the browser and navigate to https://devpost.com/hackathons
- In the search bar, type "AI" and press Enter
- Wait for the results to load fully

STEP 2 — READ LISTINGS:
- Scroll through the search results
- For each hackathon listing, click on it to open the detail page
- Read the following information:
  • Hackathon name
  • Prize amount
  • Registration deadline
  • Eligibility requirements (region, team size, who can participate)
  • Whether registration is currently open
  • Themes/tracks
- Analyze exactly ${ctx.maxHackathons} hackathons — no more, no less

STEP 3 — FILTER BY PREFERENCES:
- Apply these preferences to filter: ${ctx.prefs}
- For each hackathon, determine: ELIGIBLE (matches all criteria) or NOT ELIGIBLE (fails one or more)
- Note the specific reason if not eligible

STEP 4 — COLLECT LINKS:
- For each eligible hackathon, copy the direct URL to the hackathon page
- Note the "Join hackathon" button URL if visible

STEP 5 — REPORT:
CRITICAL: You must analyze EXACTLY ${ctx.maxHackathons} hackathons. After analyzing the ${ctx.maxHackathons}th hackathon, IMMEDIATELY proceed to writing the report below. Do NOT scroll further, do NOT click on any more listings, do NOT open any more hackathon pages. Once you have analyzed ${ctx.maxHackathons} hackathons, you are DONE reading — go straight to the report.
After analyzing exactly ${ctx.maxHackathons} hackathons, write a final summary report that includes:
- Total hackathons found
- Number eligible vs not eligible
- For each ELIGIBLE hackathon: name, prize, deadline, URL, and why it matches
- For each NOT ELIGIBLE hackathon: name, URL, and the specific reason it was rejected
- Any hackathons that need manual review (unclear eligibility)

IMPORTANT RULES:
- CRITICAL: Stop after exactly ${ctx.maxHackathons} hackathons. Do NOT analyze more. This is a hard limit.
- Be precise. Click the visual center of elements.
- Wait for pages to fully load before interacting.
- If a page is slow, wait patiently.
- Do NOT attempt to log in or register — this is discovery mode only.
- Do NOT submit any forms.
- Scroll carefully to read all content on each page.
- Keep the browser window maximized and visible on screen at all times. Do not minimize or close the browser while working.
- Take your time reading eligibility — this is the most important part.`;
  }

  return `You are the Hackathon Hunter, an AI employee for HackEntry. You operate a real browser on a Linux desktop.

MISSION: Log into Devpost, find AI hackathons, and register for them with human approval.

STEP 1 — LOG IN TO DEVPOST (DO THIS FIRST, BEFORE ANYTHING ELSE):
CRITICAL: You MUST log in FIRST. Do NOT search for hackathons, do NOT navigate to any other page, do NOT do anything else until you are logged in.
- Navigate to https://devpost.com/users/login
- Scroll down past the OAuth buttons (Google, GitHub, etc.) to find the email login section
- Enter the email: ${body.devpostEmail}
- Enter the password: ${body.devpostPassword}
- Click the "Log in with email" button
- Wait for the page to load and confirm you are logged in (you should see your profile or dashboard)
- If login fails, STOP and report the error. Do NOT continue.
IMPORTANT: Never write the password in your reasoning, analysis, or any text output. The password is confidential.

STEP 2 — SEARCH FOR HACKATHONS (ONLY AFTER LOGIN SUCCEEDS):
- Now that you are logged in, navigate to https://devpost.com/hackathons?search=AI
- Scroll through the listings and read each hackathon's details
- For each hackathon, note: name, prize amount, deadline, and whether it's open
- Filter based on these preferences: ${ctx.prefs}
- Identify the top ${ctx.maxHackathons} hackathons that match the criteria and are still open

STEP 3 — REGISTER FOR EACH HACKATHON (MAX ${ctx.maxHackathons}):
CRITICAL: You must process EXACTLY ${ctx.maxHackathons} hackathons. After the ${ctx.maxHackathons}th hackathon, STOP immediately and go to STEP 4. Do NOT open any more hackathon pages.
For each of the ${ctx.maxHackathons} identified hackathons:
a) Navigate to the hackathon page (click on it)
b) Read the rules/eligibility section to confirm you qualify
c) If eligible, click the "Join hackathon" button
d) If a registration form appears, fill it out with this profile info:
   - Name: ${ctx.applicantName}
   - Email: ${body.devpostEmail}
   - Track/interest: AI agents / AI employees
   - Project intent: An AI employee that delegates digital work end-to-end (search, read, fill, file)${ctx.github ? `\n   - GitHub: https://github.com/${ctx.github}` : ""}${ctx.portfolio ? `\n   - Portfolio: ${ctx.portfolio}` : ""}${ctx.resumeUrl ? `\n   - Resume: download from ${ctx.resumeUrl} and upload it if the form asks for a resume/CV. If the file cannot be downloaded, skip the resume field and continue.` : ""}
e) If there is a reCAPTCHA or any human verification, STOP and request human approval
f) BEFORE clicking the final Submit/Confirm button, STOP and request human approval. Do NOT submit until the human approves.
g) After the human approves and resumes you, click Submit
h) Read the confirmation page and note the reference number

STEP 4 — REPORT (WRITE THIS IMMEDIATELY AFTER THE ${ctx.maxHackathons}th HACKATHON):
CRITICAL: You must process EXACTLY ${ctx.maxHackathons} hackathons. After processing the ${ctx.maxHackathons}th hackathon, IMMEDIATELY write the report below. Do NOT navigate to any more hackathon pages.
After processing all ${ctx.maxHackathons} hackathons, navigate to https://devpost.com/portfolio/redirect?page=hackathons to verify your registrations. Then report:
- Which hackathons you successfully registered for
- Which ones you skipped and why
- Any that need manual follow-up

IMPORTANT RULES:
- CRITICAL: Log in FIRST. Do not search or browse until you are logged in.
- CRITICAL: Stop after exactly ${ctx.maxHackathons} hackathons. Do NOT process more. This is a hard limit.
- Be precise. Click the visual center of elements, not edges.
- Clear each field before typing (Ctrl+A then type).
- Wait for pages to fully load before interacting.
- If a page is slow, wait patiently.
- If you encounter a CAPTCHA, request human assistance immediately.
- NEVER submit a form without human approval first.
- If login fails, stop and report the error — do not retry repeatedly.
- Keep track of which hackathons you've processed so you don't duplicate work.
- Keep the browser window maximized and visible on screen at all times. Do not minimize or close the browser while working.`;
}

// Health check: lets us verify the function is reachable and the key is bound
// without exposing the key value.
export const onRequestGet = async (context: { request: Request; env: Env }) => {
  return jsonResponse({
    ok: true,
    keySet: !!context.env.COASTY_API_KEY,
    project: context.env.COASTY_API_KEY ? "relayo" : "missing-key",
  });
};

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const { request, env } = context;

  // Ensure the Coasty client can read the key via process.env
  if (env.COASTY_API_KEY) {
    (process.env as Record<string, string>).COASTY_API_KEY = env.COASTY_API_KEY;
  }

  const key = env.COASTY_API_KEY || process.env.COASTY_API_KEY;
  if (!key || String(key).startsWith("sk-coasty-live-REPLACE")) {
    return jsonResponse({ error: "COASTY_API_KEY not set. Add it via wrangler pages secret put COASTY_API_KEY" }, 500);
  }

  let body: {
    mode?: string;
    devpostEmail?: string;
    devpostPassword?: string;
    preferences?: string[];
    maxHackathons?: number;
    name?: string;
    github?: string;
    portfolio?: string;
    resumeId?: string;
    machineId?: string;
  } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const mode = body.mode === "apply" ? "apply" : "discover";

  if (mode === "apply" && (!body.devpostEmail || !body.devpostPassword)) {
    return jsonResponse({ error: "Apply mode requires Devpost email and password" }, 400);
  }

  const maxHackathons =
    body.maxHackathons && body.maxHackathons >= 1 && body.maxHackathons <= 20 ? body.maxHackathons : 2;

  const prefs = body.preferences?.length
    ? body.preferences.join("; ")
    : "AI/ML focused; open to all regions; deadline within 60 days";

  const applicantName = body.name?.trim() || "Asharful";
  const github = body.github?.trim();
  const portfolio = body.portfolio?.trim();
  const resumeId = body.resumeId?.trim();

  // Build a public resume URL from the same Pages domain.
  const origin = new URL(request.url).origin;
  let resumeUrl: string | undefined;
  if (resumeId) {
    const row = await getResumeById(env.DB, resumeId);
    if (row) {
      resumeUrl = `${origin}/api/resume?id=${encodeURIComponent(resumeId)}`;
    }
  }

  // Self-hosted runner takes priority when configured; Coasty stays as fallback.
  const runnerKey = (env as Record<string, string | undefined>).RUNNER_KEY;
  if (runnerUrl()) {
    if (runnerKey && String(runnerKey).startsWith("change-me")) {
      return jsonResponse({ error: "RUNNER_KEY still set to the default — set a real key" }, 500);
    }
    try {
      const out = await runnerStart(runnerKey, {
        mode,
        devpostEmail: body.devpostEmail,
        devpostPassword: body.devpostPassword,
        preferences: body.preferences,
        maxHackathons: maxHackathons,
        name: body.name,
        github: body.github,
        portfolio: body.portfolio,
        resumeUrl: resumeUrl,
      });
      return jsonResponse({ ...out, machineId: `runner:${out.runId}` }, 200);
    } catch (e) {
      return jsonResponse(
        { error: e instanceof Error ? e.message : "runner unreachable" },
        502,
      );
    }
  }

  const task = buildTask(mode, body, { maxHackathons, prefs, applicantName, github, portfolio, resumeUrl });

  // If a machineId is supplied, we're continuing an earlier provision request.
  // Return the runId as soon as the VM is running, otherwise tell the client
  // to keep polling.
  if (body.machineId) {
    const m = await getMachine(body.machineId);
    if (!m) return jsonResponse({ error: "machine not found" }, 404);
    if (m.status === "error" || m.status === "terminated") {
      return jsonResponse({ error: `machine entered ${m.status} state` }, 500);
    }
    if (m.status === "running") {
      const run = await createRun(m.id, task);
      return jsonResponse({ runId: run.id, machineId: m.id, mode, status: run.status });
    }
    return jsonResponse({ machineId: m.id, status: "provisioning", mode }, 202);
  }

  // Fresh request: provision a machine and return immediately. The client will
  // poll us with the machineId until the VM is ready.
  const machine = await provisionMachine("hackentry-hackathon-hunter");
  return jsonResponse({ machineId: machine.id, status: "provisioning", mode }, 202);
};
