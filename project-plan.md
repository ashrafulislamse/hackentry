# HackEntry — Build Plan

## The Play

Build ONE exceptional Coasty workflow (Hackathon Hunter), wrap it in a minimal premium UI, record a 60-90s demo, post on X.

**NOT building:** Auth, billing, multi-employee platform, admin, settings, analytics.

**Building:** A single-page app that shows the Hackathon Hunter executing via Coasty's API, with a stunning live execution view.

---

## Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | Next.js 15 + Tailwind + Framer Motion | Speed, polish, your strength |
| UI components | shadcn/ui | Fast premium look |
| Backend | Next.js API routes + Coasty API | Minimal infra |
| Agent orchestration | Coasty Workflow DSL | Their unique feature — SHOWCASE IT |
| VM | Coasty-managed VMs (POST /v1/machines) | Zero infra |
| State | Zustand or React context | Simple, no DB needed |
| Demo data | Mock + 1-2 real registrations | Reliability |
| Hosting | Vercel | Free, instant |
| Mock site | Static registration form on Vercel | Safe demo target |

---

## Coasty Feature Mapping (what the demo MUST show)

| Coasty Feature | How HackEntry Demonstrates It |
|---|---|
| Computer Use (screenshot → predict → act) | Agent navigates hackathon sites visually |
| VM Execution | Each run provisions an isolated VM |
| Workflow DSL (JSON) | Mission plan shown as structured steps in UI |
| `human_approval` step | CAPTCHA/2FA pause → user takes over → resume |
| Session management | Multi-step trajectory with memory |
| Vision + grounding | Agent reads eligibility text on page |
| Scheduling | "Run every Monday" hint in mission complete screen |
| Agent swarms (parallel) | Apply to multiple hackathons simultaneously |
| File operations | Upload resume to registration forms |

---

## Architecture

```
┌─────────────────────────────────────────────────┐
│  HackEntry UI (Next.js on Vercel)                  │
│                                                 │
│  [Landing] → [Mission Brief] → [Planning] →     │
│  [Live Execution] → [Approval] → [Complete]     │
└────────────────────┬────────────────────────────┘
                     │ API calls
                     ▼
┌─────────────────────────────────────────────────┐
│  Next.js API Routes                             │
│                                                 │
│  /api/mission/start → creates Coasty session    │
│  /api/mission/status → polls Coasty run state   │
│  /api/mission/approve → sends human_approval    │
│  /api/mission/replay → fetches trajectory       │
└────────────────────┬────────────────────────────┘
                     │ Coasty API
                     ▼
┌─────────────────────────────────────────────────┐
│  Coasty Platform                                │
│                                                 │
│  POST /v1/machines → provision VM               │
│  POST /v1/sessions → create agent session       │
│  POST /v1/runs → execute workflow               │
│  GET  /v1/runs/:id → poll status/screenshots    │
│  POST /v1/workflows → define mission steps      │
│  human_approval → pause for user                │
└────────────────────┬────────────────────────────┘
                     │ Controls
                     ▼
┌─────────────────────────────────────────────────┐
│  Cloud VM (Linux)                               │
│                                                 │
│  Browser → Devpost / MLH / Mock site            │
│  Reads pages → Fills forms → Uploads resume     │
│  Screenshots streamed back to UI                │
└─────────────────────────────────────────────────┘
```

---

## Workflow DSL (the actual Coasty workflow for Hackathon Hunter)

```json
{
  "name": "hackathon-hunter",
  "steps": [
    {
      "type": "task",
      "name": "search-platforms",
      "prompt": "Search Devpost, MLH, and lablab.ai for hackathons matching: AI, open to all, deadline within 30 days. List up to 10 results."
    },
    {
      "type": "task",
      "name": "evaluate-eligibility",
      "prompt": "For each hackathon found, read the rules page. Determine eligibility based on: open internationally, no company sponsorship required, individual or small team allowed. Skip any that don't match."
    },
    {
      "type": "loop",
      "name": "apply-to-each",
      "over": "{{eligible_hackathons}}",
      "steps": [
        {
          "type": "task",
          "name": "open-registration",
          "prompt": "Navigate to the registration page for {{current.name}}. Click register/sign-up."
        },
        {
          "type": "task",
          "name": "fill-form",
          "prompt": "Fill the registration form using the user profile: name, email, experience, skills. Upload resume.pdf if required."
        },
        {
          "type": "if",
          "condition": "{{page.has_captcha}}",
          "then": [
            {
              "type": "human_approval",
              "name": "captcha-handoff",
              "message": "CAPTCHA detected. Please complete verification, then resume."
            }
          ]
        },
        {
          "type": "task",
          "name": "submit",
          "prompt": "Submit the registration form. Confirm success by checking for a confirmation message or email."
        },
        {
          "type": "assert",
          "condition": "{{page.contains('confirmed') || page.contains('registered') || page.contains('success')}}"
        }
      ]
    },
    {
      "type": "task",
      "name": "generate-report",
      "prompt": "Compile a summary: applications submitted (with URLs), events skipped (with reasons), time saved estimate."
    }
  ]
}
```

---

## Build Timeline (3 days)

### Day 1: Core workflow
- [ ] Get $100 Coasty API credits
- [ ] Read Coasty docs end-to-end (API reference + workflow DSL)
- [ ] Build + test the Hackathon Hunter workflow via API (CLI/curl first)
- [ ] Build mock registration site (static HTML form, deploy to Vercel)
- [ ] Verify: workflow completes against mock site

### Day 2: UI
- [ ] Scaffold Next.js app with shadcn/ui + Tailwind + Framer Motion
- [ ] Build screens: Landing → Mission Brief → Planning → Live Execution → Approval → Complete
- [ ] Wire Live Execution to Coasty API (poll run status, stream screenshots)
- [ ] Human approval flow (overlay → user acts → resume)
- [ ] Polish animations, dark theme, micro-interactions

### Day 3: Demo + ship
- [ ] Rehearse demo flow end-to-end (3x minimum)
- [ ] Record demo video (60-90s, screen capture + voiceover)
- [ ] Write X thread
- [ ] Post on X, tag @coastyai
- [ ] Write README + push to GitHub

---

## Risk Mitigation

| Risk | Mitigation |
|---|---|
| Coasty API unstable/new | Test Day 1. If broken, use recorded demo + Browser Use as fallback |
| Live demo fails on camera | Pre-record backup. Live is bonus. |
| Real sites block bot | Use mock site as primary, real sites as 10s cutaway |
| Deadline already passed | Post anyway — "this week" is soft; YC companies extend for good entries |
| CAPTCHA in demo | Script it: trigger human_approval on mock site intentionally |

---

## What NOT to Build

- ❌ Authentication / user accounts
- ❌ Billing / payments
- ❌ Multiple AI employees (just Hackathon Hunter)
- ❌ Admin dashboard
- ❌ Settings page
- ❌ Analytics / metrics dashboard
- ❌ Team management
- ❌ Marketplace
- ❌ Database (stateless demo is fine)
