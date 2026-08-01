# Relayo — Hackathon Hunter

> An AI employee that discovers and applies to hackathons for you.  
> Built for the [Coasty](https://coasty.ai) Computer-Use Workflow Challenge.

[Live Demo](https://1e500aa3.relayo-d7r.pages.dev) · [How it works](#how-it-works) · [Run locally](#run-locally) · [Deploy](#deploy)

---

## What it does

Relayo spins up a real Linux desktop VM via the Coasty API, launches a browser, and sends an autonomous agent to hunt AI hackathons on Devpost.

- **Discover mode** — browses Devpost, reads eligibility, and reports the best matches.
- **Apply mode** — logs in, fills registration forms, and stops for human approval before any final submit.
- **Live mission control** — watch the real browser screenshot and agent reasoning stream in real time.

## How it works

```mermaid
graph LR
  UI[Next.js UI] -->|POST /api/coasty/start| API[Cloudflare Pages Function]
  API -->|provision + create run| VM[Coasty Linux VM]
  VM -->|logs + screenshots| API
  API -->|status + screenshot| UI
  UI -->|resume| Human[Human approval overlay]
```

- **Frontend:** Next.js 16 + Tailwind CSS 4 + Framer Motion
- **API:** Cloudflare Pages Functions + D1 + R2
- **Agent runtime:** Coasty Computer-Use API (real browser on a real desktop)

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

For the live VM features you need a Coasty API key:

```bash
cp .env.example .env.local
# then add your COASTY_API_KEY to .env.local
```

## Deploy

```bash
npm run deploy
```

This builds a static export and deploys it to Cloudflare Pages. The first deploy will ask you to create the Pages project.

Required Cloudflare resources:
- Pages project named `relayo`
- D1 database bound as `DB`
- R2 bucket bound as `RESUMES` (only needed for resume uploads in Apply mode)

## Environment variables

| Variable | Purpose |
|----------|---------|
| `COASTY_API_KEY` | Your Coasty API key (server-side secret) |

Use `npx wrangler pages secret put COASTY_API_KEY` in production.

## Safety & privacy

- Devpost credentials are only sent to the Coasty VM task prompt; they are never logged, stored, or shown in the UI timeline.
- The live stream redacts emails and passwords from reasoning before it reaches the browser.
- Apply mode pauses before every CAPTCHA and final submission so a human stays in control.

## Coasty Challenge

Submitted for the Coasty Computer-Use Workflow Challenge.  
Post your project and tag [@coastyai](https://x.com/coastyai).

## License

MIT
