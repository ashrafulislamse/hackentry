# HackEntry — GitHub Structure & README

## Repository Name

`hackentry`

## Structure

```
hackentry/
├── README.md
├── LICENSE                    # MIT
├── package.json
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── .env.example               # COASTY_API_KEY=your_key_here
├── .gitignore
│
├── public/
│   ├── logo.svg               # HackEntry wordmark
│   ├── coasty-badge.svg       # "Built on Coasty" badge
│   └── demo-resume.pdf        # Sample resume for demo
│
├── src/
│   ├── app/
│   │   ├── layout.tsx         # Root layout, Inter font, dark bg
│   │   ├── page.tsx           # Landing (Screen 1)
│   │   ├── mission/
│   │   │   ├── page.tsx       # Mission Brief (Screen 2)
│   │   │   ├── planning/page.tsx    # Planning (Screen 3)
│   │   │   ├── live/page.tsx        # Live Execution (Screen 4)
│   │   │   └── complete/page.tsx    # Mission Complete (Screen 6)
│   │   ├── replay/page.tsx    # Replay (Screen 7)
│   │   └── api/
│   │       ├── mission/
│   │       │   ├── start/route.ts    # POST: create session + run
│   │       │   ├── status/route.ts   # GET: poll run state
│   │       │   └── approve/route.ts  # POST: human approval response
│   │       └── replay/route.ts       # GET: fetch trajectory
│   │
│   ├── components/
│   │   ├── ui/                # shadcn components
│   │   ├── landing/
│   │   │   └── hero.tsx
│   │   ├── mission/
│   │   │   ├── brief-form.tsx
│   │   │   ├── planning-steps.tsx
│   │   │   ├── live-view.tsx         # Split pane
│   │   │   ├── browser-pane.tsx      # Screenshot stream
│   │   │   ├── reasoning-timeline.tsx
│   │   │   ├── approval-overlay.tsx
│   │   │   └── complete-stats.tsx
│   │   └── replay/
│   │       ├── scrubber.tsx
│   │       └── playback.tsx
│   │
│   ├── lib/
│   │   ├── coasty.ts          # Coasty API client
│   │   ├── workflow.ts        # Workflow DSL builder
│   │   └── types.ts           # Shared types
│   │
│   └── data/
│       └── workflow.json      # The Hackathon Hunter workflow definition
│
├── mock-site/                 # Safe demo target
│   ├── index.html             # Fake hackathon registration form
│   └── deploy.sh              # Deploy to Vercel as separate project
│
└── demo/
    ├── script.md              # Demo script (voiceover + timing)
    └── assets/                # Recorded demo video, thumbnails
```

---

## README.md

```markdown
# HackEntry

> Delegate your digital work.

An AI employee that applies to hackathons for you. Brief it, let it work, approve when needed.

Built on [Coasty](https://coasty.ai) — the computer-use agent API.

## What it does

1. You upload your resume and set preferences
2. HackEntry's AI employee searches hackathon platforms
3. It reads eligibility rules and skips what doesn't fit
4. It fills registration forms, uploads your resume
5. It pauses for CAPTCHAs (you solve in 3 seconds, it resumes)
6. It delivers a report + calendar reminders

## Why this isn't browser automation

- **It reads and reasons.** "US-only requirement → skipping." No selector to break.
- **It handles the unexpected.** Popups, multi-page forms, dynamic content.
- **It knows when to stop.** CAPTCHA? It asks you. Payment? It won't proceed.
- **It works on any site.** Vision-based. No per-site configuration.

## Tech

- **Agent:** Coasty API (computer-use, workflow DSL, human_approval, VM orchestration)
- **Frontend:** Next.js 15, Tailwind CSS, Framer Motion, shadcn/ui
- **Infra:** Vercel (frontend) + Coasty VMs (agent execution)

## Run locally

```bash
git clone https://github.com/yourname/hackentry.git
cd hackentry
cp .env.example .env  # Add your Coasty API key
npm install
npm run dev
```

Requires a Coasty API key. Get $100 free credits at [coasty.ai](https://coasty.ai).

## The workflow

The Hackathon Hunter is defined as a Coasty workflow (JSON DSL):

```
search-platforms → evaluate-eligibility → loop(apply):
  open-registration → fill-form → [if CAPTCHA: human_approval] → submit → verify
→ generate-report
```

See `src/data/workflow.json` for the full definition.

## Built for

[Coasty Computer-Use Workflow Challenge](https://x.com/coastyai) — July 2026

## License

MIT
```

---

## Git Strategy

- **Branch:** `main` (keep it simple)
- **Commits:** Small, frequent, descriptive
  - `scaffold: Next.js app with Tailwind + shadcn`
  - `feat: Coasty API client + workflow DSL`
  - `feat: live execution split-pane view`
  - `feat: human approval overlay`
  - `feat: mission complete + replay`
  - `demo: mock registration site`
  - `polish: animations + dark theme`
  - `docs: README + demo script`
- **Tag:** `v0.1.0-demo` when shipping
