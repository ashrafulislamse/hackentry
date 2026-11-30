# Coasty Challenge — Research Log & Notes

## 2026-08-01: Initial Research

### Challenge Verification (5-Phase)

**Phase 1 — Discovery:**
- Coasty = YC S26 computer-use AI agent API (coasty.ai)
- Founders: Prateek Jannu (Stanford), Nitish Kovuru (Columbia)
- Challenge announced July 29, 2026 by co-founder on LinkedIn/X
- Format: build → post on X → tag @coastyai → $500 for top submission
- $100 free API credits for all participants

**Phase 2 — Multi-Verify:**
- ❌ NOT on Devpost, lablab.ai, DoraHacks, MLH
- ❌ No /challenge page on coasty.ai (404)
- ✅ LinkedIn post verified (co-founder's account)
- ✅ X/Twitter announcements via @coastyai
- ⚠️ Conclusion: REAL but informal marketing giveaway, not structured hackathon

**Phase 3 — Worth-It Assessment:**
- Prize: $500 (low) — but YC S26 relationship value is high
- Competition: very low (187 followers, informal format)
- Skill match: EXCELLENT (full-stack + AI + speed)
- Time: 3 days (feasible given deadline ~Aug 4-5)
- Strategic value: demo doubles as HackEntry founding artifact

**Phase 4 — Score: 32/50 (MEDIUM)**
- Adjusted upward from raw prize-based score due to strategic factors
- Would be LOW (<20) on prize alone, MEDIUM on strategy

**Phase 5 — Decision: ACCEPT WITH RECALIBRATION**
- Build the demo sprint, not a full SaaS
- Priorities: repost by Coasty > $500 > startup seed

### Coasty Technical Deep-Dive

**API Endpoints:**
- POST /v1/predict — screenshot → actions (core computer use)
- POST /v1/ground — element grounding at (x,y)
- POST /v1/sessions — stateful multi-step agent sessions
- POST /v1/machines — provision cloud VMs (Linux/Windows)
- POST /v1/runs — execute a workflow
- POST /v1/workflows — define workflow in JSON DSL
- POST /v1/schedules — cron/one-shot jobs
- POST /v1/tasks — task management

**Workflow DSL Step Types:**
`task`, `assert`, `if`, `loop`, `parallel`, `human_approval`, `retry`, `succeed`, `fail`

**Key Params:**
- `on_awaiting_human`: pause / fail / cancel (for human_approval steps)

**Differentiators vs. Competitors:**
| Feature | Coasty | Operator | Anthropic CU | Browser Use |
|---|---|---|---|---|
| OSWorld score | 82.81% ✓ | ~38% | 22-72.7% | n/a |
| Full desktop | ✅ | ❌ browser only | ✅ | ❌ browser only |
| Workflow DSL | ✅ | ❌ | ❌ | ❌ |
| human_approval native | ✅ | partial | ❌ build own | ❌ build own |
| VM orchestration | ✅ | managed | ❌ self-host | ❌ self-host |
| Scheduling | ✅ | ❌ | ❌ | ❌ |
| Agent swarms | ✅ | ❌ | ❌ | partial |
| Price | $0.05/step | $200/mo Pro | per-token | free (infra cost) |

**Open Source:**
- `open-cowork` — full-stack supervision app (Electron + web + mobile)
- `coasty-osworld` — benchmark harness

### Human-in-the-Loop Research Summary

**When to pause (gate by consequence, not confidence):**
- Tier 1 (auto): read-only actions
- Tier 2 (auto+log): reversible actions
- Tier 3 (review queue): external-facing actions
- Tier 4 (always approve): payments, deletes, deploys, legal, CAPTCHA, 2FA

**Handoff patterns:**
- Operator: pauses managed browser, user takes over visually, resumes
- Browser Use cloud: live_view_url → human operates → resume same session_id
- Key: serialize state + idempotency key + re-validate on resume

**Anti-pattern:** confirmation fatigue. Over-gating trains rubber-stamping.

### Demo Craft Research Summary

- Judges: "strong project with confusing demo loses to simpler project judges understand"
- Working within ~90 seconds; one flow, one "oh" moment
- Lead with problem → solution → demo → proof
- AI agent demos: make HITL handoff THE demo moment (every judge has seen agents die on popups)
- Speed contrast creates wow: "15 min human time" → "8 sec agent time"
- First 5 seconds decide if judge keeps watching

### Safe Demo Sites

- ✅ Build own mock registration form (Vercel, static, never changes, zero bot detection)
- ✅ Devpost for 10s real-world cutaway
- ✅ MLH as secondary real target
- ❌ Eventbrite (hCaptcha), Luma (aggressive bot detection)
- ❌ Google Forms for primary (looks cheap)

### Sources

- YC: ycombinator.com/companies/coasty
- LinkedIn: linkedin.com/posts/prateekjannu_... (challenge announcement)
- Coasty: coasty.ai, coasty.ai/pricing, coasty.ai/computer-use
- GitHub: github.com/coasty-ai
- HN: news.ycombinator.com/item?id=48922706
- OSWorld: os-world.github.io (leaderboard)
- OpenAI: openai.com/index/computer-using-agent/
- Anthropic: platform.claude.com/docs (computer use tool)
- Browser Use: docs.browser-use.com
- JetBrains judges: blog.jetbrains.com/ai (hackathon judging notes)

Full landscape research: `Research/Computer-Use-Agent-Landscape-2026.md`
Full UI/demo research: `Research/AI-Product-UI-Demo-Research.md`

## 2026-08-01: UI/UX Deep-Dive (design/ folder)

- `design/agent-ui-teardowns.md` — 8 product teardowns (Manus, Devin, Operator, Genspark, Skyvern, Browser Use, Replit/Lovable/v0, Perplexity). Universal layout: 55-60% browser + 40-45% timeline. Key upgrades adopted: click-to-sync (Skyvern), "screenshots paused" trust chip (Operator), living checklist (Manus), phase labels (Perplexity).
- `design/premium-ui-research.md` — typography, palette, motion, responsive research.
- `design/design-system.md` — FINAL design system: "Warm Mission Control" — champagne gold `#C9A961` on warm graphite `#0C0B09`, Bricolage Grotesque + Manrope + JetBrains Mono (italic = machine voice), accent budget ≤8%, ember-orange warnings.
- `design/screens.md` — v2 screen specs (replaces deleted ui-spec.md). Responsive: 768/1024 breakpoints, sticky browser + bottom-sheet timeline on mobile.
- `design/tokens.css` — paste-ready CSS tokens.

**Decision:** dropped indigo `#6366f1` + Inter (default AI-startup look) for gold/graphite + Bricolage/Manrope. Landing redesigned from centered hero to asymmetric split with a looping mini agent demo.

## 2026-08-01: Scaffold Built

Code project created at `E:\Project Research\Projects\relayo` (Next.js 16 + Tailwind 4 + Framer Motion + lucide). **Production build verified — all 7 routes compile clean.**

- All screens implemented and working on a simulated mission (`src/lib/mission.ts` + `use-run.ts`) — the full demo flow runs end-to-end with zero setup
- Live Execution: 60/40 draggable split, auto-following reasoning timeline, fake VM browser with scanline/crossfade, live status bar
- Approval overlay: Take Control → solve CAPTCHA → Release & Resume (interactive)
- Replay: scrubber with step markers + click-to-sync on timeline
- `src/lib/coasty.ts` = typed Coasty API client stub; `src/data/workflow.json` = Hackathon Hunter workflow DSL
- **Day 1 wiring work:** replace `useRun()` simulator with `getRun()` polling against real Coasty runs
- Run: `npm --prefix relayo run dev` → localhost:3000
