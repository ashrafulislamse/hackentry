<p align="center">
  <img src="public/hackentry-logo.svg" alt="HackEntry logo" width="100" />
</p>

<h1 align="center">HackEntry — Hackathon Hunter</h1>

<p align="center">
  <strong>An AI employee that discovers and applies to hackathons for you.</strong><br>
  Self-hosted. No per-run VM bills. You own the agent.
</p>

<p align="center">
  <a href="https://hackentry.ashrafulislam.dev">
    <img src="https://img.shields.io/badge/🔗_Live_Demo-View%20Site-C9A961?style=for-the-badge" alt="Live Demo" />
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-C9A961?style=for-the-badge" alt="License" />
  </a>
  <a href="https://nextjs.org">
    <img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=next.js" alt="Next.js" />
  </a>
  <a href="https://docs.browser-use.com">
    <img src="https://img.shields.io/badge/Powered%20by-browser--use-C9A961?style=for-the-badge" alt="browser-use" />
  </a>
</p>

---

## Table of Contents

- [What is HackEntry?](#what-is-hackentry)
- [Live Demo](#live-demo)
- [The two modes](#the-two-modes)
- [How it works](#how-it-works)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Run locally](#run-locally)
- [Runner setup (VPS)](#runner-setup-vps)
- [Deploy](#deploy)
- [Environment Variables](#environment-variables)
- [Safety & Privacy](#safety--privacy)
- [Contributing](#contributing)
- [License](#license)

---

## What is HackEntry?

HackEntry is an **AI employee** that operates a real Chromium browser on **your own VPS** and hunts hackathons on Devpost end-to-end.

It runs in two modes:

- **🔍 Discover** — reads Devpost's open hackathon API, scores eligibility against your preferences with an LLM, and delivers a structured report with direct links. No browser, no login, done in ~30 seconds.
- **✅ Apply** — logs into Devpost, reads listings, fills registration forms, uploads your resume, and **pauses for human approval** before every CAPTCHA or final submit.

You get a live mission-control view: the real browser screenshot and the agent's reasoning stream in real time.

---

## Live Demo

**[https://hackentry.ashrafulislam.dev](https://hackentry.ashrafulislam.dev)**

https://github.com/user-attachments/assets/e6bbedc3-5033-4c72-8577-ffa7397a7842

*First live demo — the agent working inside a real browser, recorded when the project was still called Relayo.*

Open the demo, click **Deploy Hackathon Hunter**, and watch the agent work inside a real browser on the runner.

> Started as `relayo-d7r.pages.dev`, then moved to `hackentry.pages.dev`; now lives at **hackentry.ashrafulislam.dev**.

---

## The two modes

| | 🔍 Discover | ✅ Apply |
|---|---|---|
| **Browser** | None — free Devpost JSON API | Real Chromium on your VPS |
| **Login** | Not needed | Your Devpost account |
| **LLM use** | Eligibility scoring only | Full agent (vision + actions) |
| **Speed** | ~30 s | Minutes (real browsing) |
| **Cost** | Fraction of a cent | LLM tokens only |

Apply mode includes a **Cloudflare auto-clear**: the runner detects the "Verify you are human" interstitial, clicks the checkbox over CDP, and confirms the gate is clear before the agent starts. A residential proxy (`RUNNER_PROXY`) is recommended since datacenter IPs get challenged aggressively.

---

## How it works

```mermaid
graph LR
  UI[Next.js UI] -->|POST mission| API[Cloudflare Pages Function]
  API -->|RUNNER_URL + X-Runner-Key| R[Self-hosted runner<br/>FastAPI + browser-use on VPS]
  R -->|drives| B[Real Chromium]
  B -->|screenshots + steps| R
  R -->|status + frame| API --> UI
  UI -->|resume| Human[Human approval overlay]
```

1. The user picks a mode, sets preferences, and uploads a resume (stored in R2).
2. The Pages Function forwards the mission to **your runner** — a small FastAPI service wrapping [browser-use](https://docs.browser-use.com).
3. Discover mode: the runner calls the free Devpost API and scores results with the LLM. Apply mode: the runner warms up past Cloudflare, then the agent browses Devpost with its own Chromium.
4. The UI polls the status endpoint for the latest screenshot and reasoning timeline.
5. In **Apply** mode, the agent pauses when it needs human approval and resumes when you click.

---

## Tech Stack

- **Frontend:** [Next.js 16](https://nextjs.org) (static export) + [Tailwind CSS 4](https://tailwindcss.com) + [Framer Motion](https://www.framer.com/motion/)
- **Backend:** [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/)
- **Database:** [Cloudflare D1](https://developers.cloudflare.com/d1/)
- **Storage:** [Cloudflare R2](https://developers.cloudflare.com/r2/) (resume uploads in Apply mode)
- **Agent Runtime:** [browser-use](https://docs.browser-use.com) 0.13 on a self-hosted FastAPI runner (Docker)
- **LLM:** GLM 5.3 Flash via [Fireworks AI](https://fireworks.ai) by default — Gemini or OpenAI also work

---

## Project Structure

```text
hackentry/
├── functions/api/      # Cloudflare Pages Functions (missions, discoveries, resumes)
├── src/
│   ├── app/            # Next.js pages (landing, mission brief, live view, replay)
│   ├── components/     # UI components (browser pane, timeline, approval overlay)
│   └── lib/            # Runner client, API clients, stores
├── runner/             # Self-hosted FastAPI + browser-use runner (Dockerfile)
├── scripts/            # Smoke tests, sample CV generator
├── public/             # Static assets (logo, favicon, sample resume)
├── schema.sql          # D1 schema
└── wrangler.jsonc      # Cloudflare config (D1, R2 bindings)
```

---

## Run locally

```bash
# Clone the repo
git clone https://github.com/ashrafulislamse/hackentry.git
cd hackentry

# Install dependencies
npm install

# Point the app at your runner
cat > .dev.vars <<'EOF'
RUNNER_URL=http://127.0.0.1:8787
RUNNER_KEY=your-runner-key
EOF

# If the runner runs on a VPS, tunnel to it (runner binds to 127.0.0.1 there)
ssh -f -N -L 8787:127.0.0.1:8787 root@YOUR_VPS_IP

# Run the FULL stack (builds the static site + Pages Functions + local D1/R2)
npm run preview
```

Open [http://localhost:8788](http://localhost:8788).

> **Note:** plain `npm run dev` (Next.js dev server) serves the UI but **not**
> the `/api/*` endpoints — those are Cloudflare Pages Functions in `functions/`,
> which only run under `wrangler pages dev` (or when deployed). `npm run preview`
> rebuilds first, so new files in `public/` are picked up.

Useful diagnostics:

```bash
npm run check:local   # Smoke-test the local Pages stack (build required first)
curl http://127.0.0.1:8787/health   # Runner health (no auth needed)
```

---

## Runner setup (VPS)

The runner is a single Docker container: FastAPI app + browser-use + Chromium under Xvfb.

```bash
# On the VPS
cd runner
docker build -t hackentry-runner .

# Secrets live in one env file (chmod 600)
cat > .env <<'EOF'
RUNNER_KEY=your-runner-key
FIREWORKS_API_KEY=fw_...
# Optional:
# GEMINI_API_KEY=...      # used instead of Fireworks if set
# OPENAI_API_KEY=...      # fallback
# RUNNER_PROXY=http://user:pass@proxy-host:port
# RUNNER_ALLOWED_DOMAINS=devpost.com,google.com   # or * for unrestricted
EOF
chmod 600 .env

# Run (bind to loopback; expose via SSH tunnel or a tunnel service)
docker run -d --name hackentry-runner \
  -p 127.0.0.1:8787:8787 \
  --memory=2g --shm-size=1g \
  --restart unless-stopped \
  --env-file .env \
  -v /opt/hackentry/data:/data \
  hackentry-runner
```

Runner API (auth via `X-Runner-Key` header):

| Endpoint | Purpose |
|---|---|
| `POST /runs` | Start a discover or apply mission |
| `GET /runs/{id}` | Status, steps, timeline, result |
| `GET /runs/{id}/screenshot` | Latest live frame |
| `POST /runs/{id}/resume` | Release the human-approval pause |
| `DELETE /runs/{id}` | Stop a run |
| `GET /health` | `{ok, llmSet, keySet}` (no auth) |

---

## Deploy

```bash
npm run deploy
```

This builds a static export and deploys it to Cloudflare Pages. The first deploy will ask you to create the Pages project.

Required Cloudflare resources:
- Pages project named `hackentry` (`npm run deploy` handles the name)
- D1 database bound as `DB` (`wrangler d1 execute relayo-db --remote --file schema.sql`)
- R2 bucket bound as `RESUMES` (only needed for resume uploads in Apply mode)

Point production at your runner:

```bash
npx wrangler pages secret put RUNNER_URL
npx wrangler pages secret put RUNNER_KEY
```

---

## Environment Variables

**App (Cloudflare Pages) side:**

| Variable | Required | Purpose |
|----------|----------|---------|
| `RUNNER_URL` | Yes | Base URL of your self-hosted runner |
| `RUNNER_KEY` | Yes | Shared secret, sent as `X-Runner-Key` |

**Runner side (in `runner/.env`):**

| Variable | Required | Purpose |
|----------|----------|---------|
| `RUNNER_KEY` | Yes | Must match the app's `RUNNER_KEY` |
| `FIREWORKS_API_KEY` | One of these | LLM for the agent + scoring (GLM 5.3 Flash) |
| `GEMINI_API_KEY` | ↵ | Used first if set (Gemini Flash) |
| `OPENAI_API_KEY` | ↵ | Fallback (GPT-4o mini for scoring) |
| `RUNNER_PROXY` | No | `http://user:pass@host:port` — residential proxy for Cloudflare-gated sites |
| `RUNNER_ALLOWED_DOMAINS` | No | Comma-separated allowlist, or `*` (default: devpost.com + google.com) |

---

## Safety & Privacy

- **Credentials are never stored.** Devpost email and password go straight to your own runner and are injected via browser-use `sensitive_data` placeholders — they never appear in the reasoning timeline or screenshots.
- **Human approval required.** Apply mode pauses before every CAPTCHA and final submission; nothing is submitted without you.
- **You own the infrastructure.** The agent runs on your VPS, under your keys, with no third-party VM service in the loop.
- **Runner stays private.** It binds to `127.0.0.1` on the VPS by default — expose it only via SSH tunnel or a trusted tunnel service.

---

## Contributing

Contributions are welcome! Please:

1. Fork the repo and create a branch.
2. Run `npm run lint` and `npm run build` before opening a PR.
3. Keep changes focused on one thing at a time.

---

## License

[MIT](LICENSE) © Asharful
