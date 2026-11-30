# Agent Execution UI Teardowns

> **Purpose:** Reverse-engineer how the best computer-use / browser-agent products show *live agent execution* — to inform **HackEntry**'s core screen (live browser + reasoning timeline + progress).
>
> **Research date:** Aug 1, 2026 · **Method:** docs, hands-on reviews, demo walkthroughs, design analyses (sources cited inline). No screenshots reproduced — patterns extracted from primary/secondary sources.
>
> **Bottom line up front:** HackEntry's existing `ui-spec.md` Screen 4 (60/40 split) and Screen 5 (takeover overlay) are already aligned with best-in-class. This doc confirms what works, flags what to avoid, and adds 5 specific upgrades at the end.

---

## Quick Reference: The Universal Layout

Nearly every live-execution agent product converges on the **same skeleton**:

```
┌──────────────────────────────────────────────────────────┐
│  STATUS BAR: mission name · elapsed · status badge · ⏸  │
├─────────────────────────────┬────────────────────────────┤
│                             │  PLAN / PROGRESS (collap-  │
│   LIVE BROWSER  (~55-60%)   │  sible checklist "3/7")    │
│   screenshot/video stream   │  ─────────────────────────│
│   + 1-line "current action" │  REASONING TIMELINE        │
│                             │  (scrolling, clickable)    │
│                             │  ─────────────────────────│
│                             │  INPUT (interrupt/redirect)│
└─────────────────────────────┴────────────────────────────┘
```

- **Browser = proof.** Timeline = **why**. Neither works alone.
- Products that nail it: Skyvern, Operator, Manus. Products that overcomplicate it: Devin, early Claude Computer Use.

---

# 1. Manus (manus.im)

**The reference standard for "watch an AI employee work."**

**Layout structure**
- Three zones: **left rail** (task/session list) · **center panel** (ChatGPT-style chat) · **third panel "Manus's Computer"** — a live visual feed of the agent's VM screen.
- "Manus's Computer" shows the page it opens, searches it runs, forms it fills — in real time. You can also flip it to a **VS Code-style view** (files, logs, scripts updating live).
- The agent also runs a full cloud VM per task (networking, filesystem, headless Chromium, shell) that sleeps when idle and wakes on return.

**Plan / steps**
- The agent writes and maintains a literal **`todo.md` file** with markdown checkboxes (`- [ ]` → `- [x]`), updating it **every iteration**. This is the on-screen checklist — it "checks itself off" as the agent works.
- Design intent (from their context-engineering docs): rewriting `todo.md` each step keeps the current goal at the *recent end of context* so the agent doesn't drift across ~50-step runs. The UI pattern doubles as an alignment mechanism.

**Live browser / execution**
- Real-time screen feed of the agent operating the browser (purely visual — it scrolls page by page like a human). Replayable & shareable sessions with a **screenshot timeline** for later review.

**Progress + reasoning + current action**
- Live feed + narrated actions in chat + self-checking `todo.md`. MIT Tech Review: "explains its reasoning clearly."
- **Plan Mode** (Jul 2026): toggle on via `/` — Manus pauses, generates a **full editable Markdown plan** (goals, steps, constraints). Nothing executes until you Confirm. Can be toggled mid-task to re-plan the next phase.

**Wide Research (parallel fan-out) UI**
- Shows a **counter** ("Wide Research — 0 of 15"), a **credit-cost warning with three choices** (start now / adjust subtasks / continue without), then a **real-time overview grid** of all sub-agent instances.
- You can **click into any individual sub-agent instance** to watch its specific work (drill-down), then zoom back out. Centralized orchestration — sub-agents never talk to each other.

**Human takeover / approval**
- On CAPTCHA / SMS / MFA: system prompts **"Take Over"** → you complete verification → hand control back → Manus resumes. Flow is documented but reviewers flagged that the **pause prompt was sometimes not obvious** (weak CTA).

**ONE thing it does brilliantly**
> **Transparency as the trust engine.** "Watching Manus interact with real web pages while narrating its actions gave me more confidence in the results" — you watch it work like looking over an intern's shoulder, then **replay the whole session** to audit *why* an output has a gap.

**Cluttered / weak**
- Raw terminal commands in the same panel → cognitive overload for non-technical users.
- Pause-for-input moments lack a clear, unmissable CTA.
- Purely-visual browsing is slow/inefficient (latency, low info density).
- Instability — "Manus's Computer froze on a certain page for a long period."

**Sources:** [manus.im/docs/features/cloud-browser](https://www.manus.im/docs/features/cloud-browser) · [manus.im/blog/manus-sandbox](https://manus.im/blog/manus-sandbox) · [manus.im/blog/manus-plan-mode](https://manus.im/blog/manus-plan-mode) · [manus.im/blog/introducing-wide-research](https://manus.im/blog/introducing-wide-research) · [Agent Patterns Catalog — Manus](https://www.agentpatternscatalog.org/compositions/manus/) · [MIT Tech Review hands-on](https://www.technologyreview.com/2025/03/11/1113133/manus-ai-review/amp/) · [Medium UI self-eval (Jared Bogrett)](https://medium.com/design-bootcamp/i-asked-an-manus-ai-to-evaluate-itself-heres-what-happened-69c90a148e80) · [Ordo review](https://www.ordoh.com/manus-ai-review/) · [Bojie Li analysis](https://01.me/en/2025/03/manus/) · [Minyang Chen — todo.md detail](https://mychen76.medium.com/manus-beta-impression-70f45eaf8fd3) · [All About AI — Wide Research demo](https://www.youtube.com/watch?v=Kn_8Cku9yfk)

---

# 2. Devin (devin.ai)

**The "full IDE" approach — powerful but cluttered.**

**Layout structure**
- **Left:** chat session. **Right:** "Devin's Workspace." Either can be collapsed so the other goes full-screen.
- Workspace is **4 tabbed tools**: **Planner** · **Shell** · **Editor** (VS Code fork) · **Desktop** (interactive browser, renamed from "Browser").
- A **Progress tab** unifies all three tools in one chronological view — every shell command, code edit, and browser action logged together.

**Plan / steps**
- Planner shows a **DSL/pseudocode plan** with control flow (`if`, `goto`, `for`).
- **Known flaw:** Devin generates *two* plans — plain text in chat + DSL in Planner — and they **don't always align** (planner may miss steps mentioned in chat).

**Live browser / execution**
- Desktop tab: automated browser it can view + operate (Playwright-style), taking screenshots. Parallel execution — can view browser while running a shell command while reading files.
- Can attach screenshots as proof (in PRs, in Slack).

**Progress + reasoning**
- **Progress tab "live mode"** shows all actions as they happen; **"hover mode"** lets you hover over past tasks to inspect them; **arrow keys scrub back/forward** through history.
- Session Insights: auto-generated timeline of what happened + feedback + an improved prompt.
- Top-right **alerts** when parallel agents finish or need feedback.

**Human takeover**
- The Desktop tab *is* the takeover surface — you complete CAPTCHAs, MFA/OAuth, complex navigation directly in it.

**ONE thing it does brilliantly**
> **Time-travel debugging of an agent run** — the Progress tab's hover-mode + arrow-key scrubbing lets you reconstruct exactly what the agent did at any moment, across shell + editor + browser simultaneously.

**Cluttered / weak**
- Four heavyweight tool tabs = IDE-grade power but **overwhelming**; feels built for engineers, not end users.
- Dual-plan misalignment erodes trust in the plan view.
- Can't visually verify UI "with human eyes" (aspect ratios, layout nuance) — screenshot perception has gaps.

**Sources:** [docs.devin.ai/work-with-devin/devin-session-tools](https://docs.devin.ai/work-with-devin/devin-session-tools) · [docs.devin.ai/get-started/first-run](https://docs.devin.ai/get-started/first-run) · [The Ground Truth — first impressions](https://thegroundtruth.media/p/devin-first-impressions) · [Developers Digest — 14-min demo](https://www.youtube.com/watch?v=-0bBQ4BXZ14) · [fahimai tutorial](https://www.fahimai.com/how-to-use-devin-ai) · [mspoweruser review](https://mspoweruser.com/devin-ai-review/)

---

# 3. ChatGPT Agent / OpenAI Operator

**The consumer-grade split-screen + the privacy-first takeover.**

**Layout structure**
- **Split-screen:** chat panel **left**, **live browser feed right** (Simon Willison noted it closely mirrors Anthropic's Claude Computer Use demo layout). A "miniaturized browser window" the CUA model controls via screenshots + mouse/keyboard.

**Plan / steps**
- Steps shown **inside a toggled/collapsible panel** (can be hidden) — deliberately *not* dumped into the chat. Written in **plain English** ("Accessing Cambridge Dictionary," "Clicking button to access grammar quizzes," "Scrolling for recommended quiz") vs. Claude's raw `Tool Use: computer, Input: {...}`.
- **Clicking a past step shows the screenshot captured at that step** — time-travel to see what the agent saw. Great for diagnosing where it went wrong.

**Live browser / execution**
- Live feed of the remote browser; the agent types/clicks/scrolls visibly. **On-screen narration** runs alongside so you always know the current action.

**Progress + reasoning**
- Narration + collapsible step list. A second monitoring model can **pause execution and ask "Mark safe and resume"** if it detects suspicious on-screen content (prompt-injection guard).

**Human takeover / approval**
- **Takeover mode:** click the browser window → **"Take Over."** Immediately a **"Screenshots stopped" notification** appears — the agent stops capturing frames so passwords/credentials you type are **never seen by the model**. You act, then click the pinned **"Return Control"** button; the agent resumes (re-screenshots to figure out what changed).
- **Watch mode:** on sensitive sites (email, banking) the agent **auto-pauses when you go inactive or navigate away**, resuming when you return.
- **User confirmations** before any significant action (submit order, send email).

**On the "orange banner":** the takeover/watch state is signaled by a prominent warning banner + pinned "Return Control" control bar over the browser. Hands-on write-ups describe it as amber/warning-colored chrome, but the *function* (unmissable takeover indicator + screenshots-stopped privacy notice) is the durable pattern — the exact hue varies by build. Treat "amber warning band during takeover" as the pattern, not a spec.

**ONE thing it does brilliantly**
> **Trust via privacy theater + clean narration.** Stopping screenshots the moment you take over is a *visible, legible* privacy guarantee. And hiding steps in a collapsible panel keeps chat readable — the explicit anti-pattern to Claude's clutter.

**Cluttered / weak**
- The step list "feels like a debugging interface for developers" — **50–100 steps isn't user-friendly** (Alfred Lua).
- **Interruption fatigue:** TechCrunch's tester was "coaching Operator through each problem" — too many permission/confirm prompts defeated the point of autonomy.

**Sources:** [openai.com/index/introducing-operator](https://openai.com/index/introducing-operator/) · [openai.com/index/computer-using-agent](https://openai.com/index/computer-using-agent/) · [Operator System Card (PDF)](https://cdn.openai.com/operator_system_card.pdf) · [help.openai.com — ChatGPT agent](https://help.openai.com/en/articles/11752874-chatgpt-agent) · [Simon Willison](https://simonwillison.net/2025/Jan/23/introducing-operator/) · [Alfred Lua — design details](https://letters.alfredlua.com/p/alfred-intelligence-3a-openai-operator) · [PandaiTech — takeover walkthrough](https://pandaitech.my/alpha/manually-taking-control-of-the-browser-in-openai-o-1d8b28f7) · [TechCrunch hands-on](https://techcrunch.com/2025/02/04/openais-operator-agent-helped-me-move-but-i-had-to-help-it-too/) · [Leon Furze hands-on](https://leonfurze.com/2025/02/28/hands-on-with-openais-operator/)

---

# 4. Genspark

**The "agent workspace" — specialized canvases, less live-browser focus.**

**Layout structure**
- Home: central chat box + **tool grid** (AI Slides, Sheets, Docs, Developer, Designer…). Left sidebar lists chats with a **model icon** per task.
- Each specialized agent gets its **own canvas/environment**: Sheet agent → tables, Slides agent → presentation preview, Code agent → isolated sandbox + **file explorer**.
- Artifact **preview window on the right** (slides preview with "presentation mode," app preview with **edit mode**, **mobile/web toggle**).

**Plan / steps**
- Super Agent **displays its thinking/planning process**: identifies needed data sources, tools, and the sequence of actions before executing. You can watch it break the request into sub-steps.
- **Proposes options before spending** — e.g., offers "show me example slides + sample sheet first," and warns "this will take longer and cost extra credits."

**Live browser / execution**
- Real-time progress + intermediate results. Multi-agent orchestration runs sub-agents **in parallel**, each in its own environment, but Genspark keeps a **linear context** (each sub-agent gets the same snapshot; lead agent synthesizes).

**Human takeover**
- Not a live-browser-takeover product — control comes via the **propose-then-confirm** flow and connections (Gmail/Notion/Slack).

**ONE thing it does brilliantly**
> **Cost/commitment transparency before autonomous spend** — the "this will take longer and cost extra credits, here's a cheaper preview first" pattern. Great trust mechanic for an "AI employee" that burns budget.

**Cluttered / weak**
- Feature sprawl — the "all-agents interface" is hard to keep up with; agents-as-tools means the live-execution surface is secondary to the artifact canvas.

**Sources:** [genspark.ai/helpcenter/super-agent](https://www.genspark.ai/helpcenter/super-agent) · [genspark.ai/blog/genspark-ai-workspace-6](https://www.genspark.ai/blog/genspark-ai-workspace-6) · [genspark.ai/blog/genspark-multiagent-orchestration](https://www.genspark.ai/blog/genspark-multiagent-orchestration) · [Internet Made Coder — workspace demo](https://www.youtube.com/watch?v=U8NlnL1hYiI&vl=en)

---

# 5. Skyvern

**The cleanest three-panel execution view in the category — study this one.**

**Layout structure — live execution screen (three panels)**
| Panel | Content |
|---|---|
| **Left** | Task configuration: block being executed, URL, prompt, status badge |
| **Center** | **Live browser** — pages load, forms fill, buttons click, in real time |
| **Right** | **Agent logs** — real-time LLM reasoning + action decisions (*why* each choice) |

**Run detail page (after completion):** left = browser state (live stream while running → screenshots after), right = **AI reasoning timeline**.

**Plan / steps — the reasoning timeline (3 card types)**
| Card | Shows |
|---|---|
| **Thought** | Internal reasoning: what it sees, what it plans, why. Tagged "Decision." |
| **Block** | Agent block start/finish (e.g. "Extraction"). Green checkmark = success. |
| **Action** | Individual browser op ("#1 Extract Data") with description. |

- For agents: a **block timeline** — all blocks listed, completed = ✓, **currently-executing block highlighted**.
- **Actions + Steps counters** at top for at-a-glance effort.

**Live browser / execution**
- Live stream only while `running`; then it flips to **recording** (full video replay, 0.5x/1x/2x speed, scrub, step-by-step nav). Streaming via CDP + VNC.

**Progress + reasoning — the killer interaction**
> **Click any timeline item → the left panel jumps to that exact screenshot.** Reasoning and visual state are *synchronized*. The docs literally tell you: "When a run produces wrong results, start with the Thought cards."

**Human takeover**
- **"Take Control" button in the live browser panel** → AI pauses → you get full mouse/keyboard (like your own Chrome) → solve CAPTCHA, dismiss popup, type → **"Release Control"** → AI resumes **from the current page state**.

**ONE thing it does brilliantly**
> **The Thought / Block / Action card taxonomy + click-to-sync-screenshot.** It turns an opaque run into an inspectable, debuggable narrative. The single best "reasoning timeline" implementation found.

**Cluttered / weak**
- It's an automation/developer tool — status jargon (`terminated`, `timed_out`), per-step billing, parameters tab. The execution view is great; the surrounding product is utilitarian, not an "employee" metaphor.

**Sources:** [skyvern.com/docs/cloud/viewing-results/run-details](https://www.skyvern.com/docs/cloud/viewing-results/run-details) · [skyvern.com/docs/cloud/getting-started/monitor-a-run](https://www.skyvern.com/docs/cloud/getting-started/monitor-a-run) · [skyvern.com/docs/cloud/getting-started/core-concepts](https://www.skyvern.com/docs/cloud/getting-started/core-concepts) · [skyvern.com/docs/cloud/building-agents/run-an-agent](https://www.skyvern.com/docs/cloud/building-agents/run-an-agent) · [Skyvern livestreaming docs](https://mintlify.wiki/Skyvern-AI/Skyvern/advanced/livestreaming)

---

# 6. Browser Use Cloud

**The embeddable live-view primitive — most directly reusable for HackEntry.**

**Layout structure**
- Not a full app UI — it's an **API + embeddable live view**. The `browser.ready` event returns a **`live_view_url`**.

**Live browser / execution — the embed pattern**
```html
<iframe
  src="{LIVE_VIEW_URL}"
  style="width: 100%; aspect-ratio: 16/9; border: 0;"
  allow="autoplay"></iframe>
```
- Hosted on `live.browser-use.com`; add to CSP `frame-src`. **16:9 aspect-ratio iframe** is the canonical way to drop a live agent browser into your own app.

**Human takeover — the session-continuity model**
- Run **stops** at a checkpoint → fetch `live_view_url` → human opens it and acts → a **new run continues the same session** (`session_id` preserved): "Continue from the current page." Conversation + workspace persist; the live browser is reused while available.
- Security stance: **"Treat live-view URLs as credentials"** — anyone with the URL can drive the active browser.
- OSS/infra side: **Camoufox + noVNC** is the recommended backend when a human may need to watch/take over (Playwright alone gives screenshots but no live takeover).

**Plan / steps**
- Progress events, recordings, webhooks, observability via SDK — you build the timeline UI yourself.

**ONE thing it does brilliantly**
> **Takeover = same-session handoff with zero state loss.** The checkpoint → human acts → resume-from-exact-state loop is precisely the model HackEntry's Screen 5 needs.

**Cluttered / weak**
- Deliberately minimal — it's plumbing, not a finished UX. The URL-as-credential model is a real security surface to design around (don't leak the live URL into the public DOM).

**Sources:** [docs.browser-use.com/cloud/agent/human-in-the-loop](https://docs.browser-use.com/cloud/agent/human-in-the-loop) · [docs.browser-use.com/cloud/browser/live-preview](https://docs.browser-use.com/cloud/browser/live-preview) · [CloudCLI — Browser Use integration](https://cloudcli.ai/docs/features/browser-use) · [Cloudflare Browser Run — Live View](https://developers.cloudflare.com/browser-run/features/live-view/)

---

# 7. Replit Agent / Lovable / v0 (chat + action splits)

These are app-builders, not browser agents — but their **chat↔artifact split** and **interrupt UX** are directly transferable.

## Replit Agent
- **Three panes:** chat (left) · file tree + editor (middle) · **live preview (right)** — the preview is a *real running app*, not a mockup. Panes are resizable/floatable.
- **Task board = Kanban:** `Drafts → Active → Ready → Done`. Tasks move left-to-right; at-a-glance status for parallel work.
- **Background tasks** run in **isolated copies** of the project, each with its own thread + live status indicator. **Nothing touches your main version until you explicitly Apply** (or Dismiss).
- **Plan mode:** ordered task list you review/edit/approve before build. Agent 4 does **plan-while-building** (plan in a side thread while the main build runs).
- **Brilliant:** the **Apply/Dismiss gate + Kanban** — autonomous work that can't damage your main artifact until you approve.
- **Weak:** IDE-heavy; overwhelming for non-developers.

## Lovable
- **Chat panel left, preview right** — the canvas takes **up to ~80% of desktop width**; chat collapses with `Cmd+B`.
- **Activity cards** in chat: expandable cards for file edits, commands, web searches, browser tests, and **subagent** investigations. For big builds, visible **tasks** show current step, files being modified, tools in use.
- **Question cards** (best structured-pause pattern found): the agent **pauses and shows up to 4 questions with selectable answer options** instead of guessing. Pick an option or type your own.
- **Message queue** above the input: visible, pausable, reorderable, editable — you can keep feeding prompts while the agent works (it runs one task at a time, in order).
- **Stop button** halts but keeps completed work; **Undo** reverts. **Preview toolbar** (floating, docked bottom-center) turns the preview into an editing surface: select element / inline text edit / draw annotation / comment.
- **Brilliant:** **question cards** — turning an ambiguous pause into a multiple-choice decision.
- **Weak:** sequential task execution; preview sleeps after inactivity.

## v0 (Vercel)
- **Chat left, live preview right; Code tab below/behind.** Design + Preview combined in one view.
- **Design mode:** overlays selection tools on the *running* app — hover highlights, click selects, visual panel (typography/color/layout/shadow) **plus** a natural-language box that **auto-attaches a screenshot of the selected element**.
- **Every edit commits as a new version** — diffable, reviewable, revertable. Generates **A/B/C variants simultaneously** for comparison. Timeline history with branch/undo.
- **Brilliant:** **versioned, revertable edits** — every change is a safe checkpoint.
- **Weak:** frontend-only, fast generations mean there's little "live agent working" narrative to show — less relevant to long-running execution.

**Sources:** [docs.replit.com — Project Editor](https://docs.replit.com/learn/projects-and-artifacts/project-editor) · [docs.replit.com — task system](https://docs.replit.com/core-concepts/agent/task-system) · [Replit — Agent 3→4 changes](https://replit.com/blog/whats-changed-agent3-to-agent4) · [docs.lovable.dev — editor map](https://docs.lovable.dev/features/projects/editor) · [docs.lovable.dev — chat](https://docs.lovable.dev/features/projects/chat) · [docs.lovable.dev — Build mode](https://docs.lovable.dev/features/agent-mode.md) · [vibecodingux — canvas-panel pattern](https://vibecodingux.lovable.app/patterns/canvas-panel) · [v0 docs — design mode](https://v0.app/docs/design-mode) · [v0 docs — quickstart](https://v0.app/docs/quickstart)

---

# 8. Perplexity

**Best-in-class at showing *reasoning phases* — no browser, but the progress UX is the gold standard.**

**Layout structure**
- Single-column answer view. **Sources panel stays visible** alongside the answer (favicon + domain + snippet). Inline numbered citations on every claim; hover expands the cited snippet.

**Progress / phases — the pattern everyone copies**
- **Phase indicator** with icon + label + loading dots, cycling: **`Searching the web…` → `Reading sources…` → `Writing answer…`** (Pro adds `Analyzing` / `Synthesizing` / conditional `Refining`).
- Streaming via SSE: **sources render first** (builds trust *before* the answer), then the answer typewrites in with a blinking cursor.
- Deep Research shows a **visible multi-step plan** (dozens of searches, hundreds of sources, iterative read→reason loop) — and reports it takes 2–4 minutes, setting expectations.

**ONE thing it does brilliantly**
> **"Show the process, not just the result."** Phase labels convert dead wait time into visible progress — they *reduce perceived latency* and build trust simultaneously. The cheapest, highest-leverage pattern in this whole doc.

**Cluttered / weak**
- No live execution surface (text-only), and the phases can read as cosmetic — there's no way to *inspect* what it actually did (contrast with Skyvern's clickable timeline).

**Sources:** [blakecrosley.com — Perplexity AI-native search design](https://blakecrosley.com/guides/design/perplexity) · [WiseChecker — Pro Search steps](https://wisechecker.com/perplexity-pro-search-steps-reasoning-phase/) · [Perplexity — Introducing Deep Research](https://www.perplexity.ai/hub/blog/introducing-perplexity-deep-research) · [LLM Pulse — how Perplexity works](https://llmpulse.ai/blog/how-perplexity-works/)

---

# Synthesis

## The 5 most effective patterns for showing "the agent is working"

Ranked by how consistently they appear across winners and how strongly reviewers tie them to *trust*:

1. **Live visual feed paired with a reasoning timeline.** The browser stream is the *proof*, the timeline is the *why*. Skyvern (3-panel), Operator (split), Manus ("Manus's Computer") all converge here. A live browser with no narration is an untrustworthy black box; a timeline with no visual is just logs. **They only work together.**

2. **A living plan that checks itself off.** Manus's `todo.md`, Replit's Kanban (`Drafts→Active→Ready→Done`), Skyvern's block timeline with a highlighted current block. The plan is a *first-class object that updates in real time* (`○ pending → ● active → ✓ done`) — not a one-time dump at the start. This is the single strongest "is it making progress?" signal.

3. **Plain-English action narration, never raw tool calls.** Operator's "Clicking button to access grammar quizzes" vs. Claude's `Tool Use: computer, Input: {...}`. One visible "current action" line (Perplexity's phases, Lovable's activity cards, Manus's narration). Translate every tool call into a human verb; hide the JSON.

4. **Click-to-sync time travel.** Skyvern's "click any timeline item → see that screenshot," Operator's "click a past step → its screenshot," Devin's arrow-key scrub, Manus's replay. The ability to **go back to any moment and see what the agent saw** is what makes a run auditable — and auditability is what makes an "AI employee" trustworthy.

5. **Ambient status signals for peripheral awareness.** Color-coded status badges (green/yellow/red/orange), a pulsing "Running" dot, elapsed timer, `Actions/Steps` counters, top-right "agent finished / needs you" alerts (Devin). The user should be able to glance for 2 seconds and know: *working / paused-needs-me / done / failed* — without reading the timeline.

## The 3 most common UI mistakes (what NOT to do)

1. **Dumping raw telemetry into the chat stream.** Claude Computer Use cluttered chat with thoughts + actions + screenshots until "it's almost impossible to browse previous messages" (Alfred Lua). Manus shows raw terminal commands that intimidate non-technical users. Operator's deliberate fix — a *collapsible* step panel — is why its interface reads as "clean." **Rule: the chat is for conversation; execution detail lives in a separate, collapsible surface.**

2. **Broken pause moments — both directions.** (a) *Invisible pauses:* Manus reviewers hit "waiting for my input — but the prompt wasn't obvious." A pause the user misses is a dead agent. (b) *Interruption fatigue:* TechCrunch's Operator tester spent the whole session "coaching" it — too many permission prompts "defeats the point." **Rule: pauses must be unmissable (full-width banner + badge change + glow) AND rare (only for genuinely human-only steps).**

3. **The kitchen-sink IDE.** Devin's 4 heavyweight tool tabs; Operator's step list that "feels like a debugging interface for developers" at 50–100 steps; Replit's multi-pane IDE. Exposing the agent's *full toolbox* serves engineers and alienates everyone else. **Rule for an "AI employee" product: one curated view by default, power-user surfaces (terminal/files/diffs) one click away, never default-visible.**

## Best layout for "live browser + reasoning timeline + progress"

The convergent best answer (and a validation of HackEntry's existing Screen 4 spec):

```
STATUS BAR      mission name · ⏱ elapsed · badge [● Running | ⚠ Paused—Needs you] · pause/stop
─────────────────────────────────────────┬──────────────────────────────────────
LIVE BROWSER  (~55-60%)                  │  PROGRESS  "Step 3/7" + living checklist (COLLAPSIBLE)
  · screenshot/video stream, 16:9        │    ☑ Search platforms   ☑ Read rules   ◉ Applying …
  · top: current URL (mono, muted)       │  ─────────────────────────────────────
  · bottom overlay: ONE current-action   │  REASONING TIMELINE (scrolling)
    line ("Filling registration form…")  │    12:04 NAVIGATE devpost.dev  ✓
  · click a timeline entry → jump frame  │    12:05 DECIDE US-only → skip ⚠
                                         │    12:06 ACTION filling name… ●
─────────────────────────────────────────┤  ─────────────────────────────────────
                                         │  INPUT — always available to interrupt/redirect
```

Key decisions, each grounded above:
- **Browser dominant (≥55%)** — it's the proof; the timeline annotates it.
- **Progress is *layered*, not a third pane:** a summary counter in the status bar + a **collapsible checklist** pinned atop the right rail (Manus/Skyvern), with the scrolling timeline below. Don't give "progress" its own full panel — that's how you end up with Devin's 4 tabs.
- **One current-action line overlaid on the browser itself** — glanceable without reading the timeline.
- **Timeline entries are clickable → browser jumps to that frame** (Skyvern's sync). This one interaction doubles the timeline's value.
- **Keep the input visible** so the user can redirect mid-flight ("looks wrong, stop and do X") — Manus's core collaborative affordance.
- **Default-hide the terminal/shell** entirely for an employee metaphor; surface it behind a toggle for power users.

## How best-in-class handles the "pause for human" moment

No single product has the whole answer — the ideal is a composite, and **HackEntry's Screen 5 spec is already ~80% of the way there**:

| Ingredient | Source | In HackEntry spec? |
|---|---|---|
| Explicit **Take Control / Release Control** buttons; agent fully pauses, human gets native input, resumes **from current page state** | Skyvern | ✅ (overlay + Resume) |
| **Unmissable visual state change** — warning banner/control band, badge flips to "Paused — Needs you" | Operator (watch-mode banner, takeover band) | ⚠️ partial — spec has badge, add full-width amber band + browser border glow |
| **Privacy cue during takeover** — "Screenshots paused" so credentials are never captured | Operator | ❌ missing — add it; it's a huge trust signal for resume/log-in steps |
| **Structured question, not open-ended** — "Complete the CAPTCHA" / up-to-4 option cards, not "what now?" | Lovable question cards | ✅ (specific CAPTCHA instruction) |
| **Session continuity** — resume exact state, no re-plan from scratch | Browser Use `session_id` | ✅ ("continues from exactly where it stopped") |
| **Confirmation in timeline after resume** — "Human completed CAPTCHA — resuming ✓" | (composite) | ✅ |
| **Auto-pause on inactivity** for sensitive steps (agent waits for you to be present) | Operator watch mode | ❌ optional nice-to-have |

The cautionary tale is Manus: the pause existed but *wasn't obvious*. The pause must be the loudest element on screen — amber band + glow + badge + (optionally) a system notification — because a missed pause is the moment an "AI employee" feels like a broken script.

---

## 5 concrete upgrades for HackEntry (delta vs. current `ui-spec.md`)

1. **Add click-to-sync on the timeline** (Screen 4): clicking any reasoning entry scrubs the browser pane to that frame. Cheap to fake for a demo (store a screenshot per timeline entry), massive perceived polish. *Source: Skyvern, Operator.*
2. **Make the checklist collapsible at the top of the right rail** with a `Step 3/7` counter, rather than only the flat timeline — gives instant progress gestalt. *Source: Manus `todo.md`, Skyvern block timeline, Replit Kanban.*
3. **Add a "Screenshots paused" privacy chip to the Screen 5 takeover overlay** when the paused step involves login/credentials. One line of text, huge trust payoff. *Source: Operator.*
4. **Amplify the pause state:** full-width amber band across the top + amber glow on the browser pane border (in addition to the badge). The pause must be the loudest thing on screen. *Source: Operator watch-mode + Manus's cautionary tale.*
5. **Hide terminal/raw logs by default**; add a small `</>` toggle in the browser pane header for judges/power-users who want to see the Coasty calls. *Source: Operator's collapsible steps, Manus's terminal-overload complaint.*

**Validation note:** HackEntry's 60/40 split, the one-line current-action overlay, the interactive (not-screenshot) takeover browser, the resume confirmation, and the replay screen (Screen 7 ≈ Skyvern's recording + Operator's time-travel) are all independently validated by this research. The spec is sound; the upgrades above are polish, not rework.
