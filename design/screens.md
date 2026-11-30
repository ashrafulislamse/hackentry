# HackEntry — Screen-by-Screen Spec (v2)

Design system: `design-system.md` · Tokens: `tokens.css` · Research: `agent-ui-teardowns.md`, `premium-ui-research.md`

Layout validated against Manus, Operator, Skyvern, Devin: **live browser left + reasoning timeline right** is where every serious product converges. Upgrades stolen: Skyvern's click-to-sync, Operator's "screenshots paused" trust cue, Manus's living checklist, Perplexity's phase labels.

---

## Responsive strategy (applies to all screens)

| Breakpoint | Behavior |
|---|---|
| **≥1280px** | Split pane 60/40, draggable resizer (35–75%, double-click resets) |
| **1024–1279** | Split pane 50/50 |
| **768–1023 (tablet)** | Stacked: browser **sticky top ~55vh**, timeline scrolls below — both stay visible |
| **<768 (mobile)** | Browser sticky ~45vh + timeline in **bottom sheet, 3 snap points**; peek = latest live entry (keeps it feeling alive) |
| Touch | 44px hit targets, 16px inputs (no iOS zoom), text ≥13px |

---

## Screen 1 — Landing

**Not a centered hero stack.** Asymmetric split — the page itself demonstrates the product.

**Layout (desktop):**
- Left (45%): wordmark "HackEntry" (Bricolage 700, 32px, gold dot on the "o" — the "status LED"), one line: "Delegate your digital work." (Bricolage 600, 48px, `--text-1`), sub-copy 2 lines max (`--text-2`), primary CTA "Deploy Hackathon Hunter →" (gold), keyboard hint `⏎`
- Right (55%): **a looping mini-demo** — a small fake browser frame where a scripted agent fills a form on repeat (pure CSS/JS animation, no API). Caption below in mono italic: *"watching: hackentry/hackathon-hunter — run #47"*
- Ambient: warm radial glow behind the mini-demo, dot grid across canvas
- Bottom-left hairline row: "Built on Coasty" badge + mono "YC S26"

**Mobile:** copy stack, then mini-demo, then CTA (sticky bottom).
**Mobile CTA** pinned bottom with safe-area padding.

**Animation:** mini-demo loops every ~8s (open form → type → skip one → submit → ✓). CTA glow breathes 3s.

---

## Screen 2 — Mission Brief

**Layout:** 2 columns (1fr / 1.2fr) on desktop; single stack on mobile with section labels.

**Left — "Your profile":**
- Section label: uppercase micro-label "YOUR PROFILE"
- Resume drop zone (dashed hairline; drag-over → gold border + `--accent-dim` bg + scale 1.01; done → file chip with PDF icon + ✓)
- GitHub URL, Portfolio URL — mono inputs with `https://` prefix baked in, optional tag

**Right — "Mission parameters":**
- Platform chips (Devpost / MLH / lablab.ai / DoraHacks): toggle chips, selected = gold-tint bg + gold check
- Preference toggles (4): "Open to all regions", "Deadline < 30 days", "AI/ML focused", "Solo or small team" — pill toggles, default ON, 220ms slide
- Estimated scope line (mono, live-updated): *"≈ 6 platforms · est. 90–120 min of human time"*

**Bottom:** "Start Mission" primary button (full width in column, right-aligned) + ghost "Save as template"
**Micro:** chips animate in 40ms stagger on load.

---

## Screen 3 — Mission Planning

3–5 seconds. Feels like briefing, not a loading screen.

**Layout:** max-width 640px, offset left (not dead center) — rail with nodes.
- Header: "Planning mission" (Bricolage 24px) + phase label cycling in mono (Perplexity pattern): `SCANNING PLATFORMS → READING RULES → BUILDING PLAN`
- Checklist animates in (Manus `todo.md` pattern), each row: `○` → `●` (gold pulse, 150ms) → `✓` (350ms stroke draw):
  1. Scan 4 platforms for matching events
  2. Read eligibility rules per event
  3. Filter: international · AI-focused · <30d deadline
  4. Apply to qualifying events
  5. Compile report + calendar
- Progress hairline at bottom fills as steps land
- Auto-advance to Screen 4 with 220ms cross-fade

---

## Screen 4 — Live Execution ⭐

The money shot. Validated 60/40 split.

### Top bar (full width, 48px, `--surface-1` + bottom hairline)
- Left: `◉ Hackathon Hunter` + status badge — **Running** (gold pulsing dot) / **Paused — needs you** (ember pulse) / **Done** (success)
- Center: mission timer, mono, tabular-nums — `02:34`
- Right: confidence (`94%` mono, `--text-3`), Pause ⏸ / Stop ⏹ icon buttons, kbd hints `ESC pause · SPACE resume`

### Left pane (60%) — Live browser
- Screenshot stream from Coasty VM, 150ms crossfade + scanline wipe on update
- Chrome: mono URL bar (12px, `--text-3`) showing current site, padlock glyph
- Bottom overlay chip: current action — *"Filling registration form — page 2/3"* (`--surface-3`, hairline, gold left edge 2px)
- Warm radial glow behind pane while running

### Right pane (40%) — Reasoning timeline
- Scrollable, auto-follows latest (smart: stops auto-follow if user scrolls up, "↓ live" pill to re-attach — Devin trick)
- Entry anatomy:
  ```
  02:31  NAVIGATE   Opening devpost.dev/hackathons        [node ●]
         "searching for AI track, deadline < 30d…"        ← mono italic reasoning
  02:33  DECIDE     US residency required — skipping      [⚠ ember]
  02:35  ACTION     Filling name field                    [● gold]
  ```
- Node states: `○ --text-3` pending · `● gold pulse` active · `✓ --success` done · `⚠ --warning` skipped/warning · `✕ --error` failed
- **Click any entry → left pane jumps to that screenshot** (Skyvern click-to-sync; trivial to fake in demo, reads as deep product)
- Progress header: `STEP 3/7 — APPLYING · AI HACKATHON 2026` micro-label
- Entry types: NAVIGATE (info) · READ (info) · DECIDE (ember when skipping) · ACTION · UPLOAD · WAIT (ember pulse) · VERIFY (success)

### Mobile/tablet
Per responsive table: browser sticky, timeline bottom sheet, peek = latest entry.

---

## Screen 5 — Human Approval (overlay on Screen 4)

**Trigger:** Coasty `human_approval` step. This is the demo's dramatic beat — design it unmissable but calm.

- Backdrop: `rgba(12,11,9,0.7)` + blur(8px). Timeline behind stays visible, frozen.
- Card (max-width 520px, `--surface-3`, **1px ember border**, radius 16, floating shadow):
  - Row 1: ⚠ ember icon 28px + "Your turn" (Bricolage 24px) + badge "AGENT PAUSED" (ember tint)
  - Row 2 (plain language, 14px): "The agent hit a CAPTCHA on **devpost.dev**. Complete it, then hand control back. It resumes from exactly this field."
  - Row 3: embedded live browser view (interactive — real Coasty stream)
  - Row 4: trust chips (mono 11px): `🔒 screenshots paused` + `⏸ agent idle — nothing will be typed while you work` ← **the Operator trust cue**
  - Controls: "Take Control" (secondary, switches stream to interactive) → after action → "Release & Resume Agent →" (primary gold, full-width)
- On resume: card slides up 300ms, timeline appends `✓ Human completed verification — resuming`, action chip updates, glow returns.

**Rule:** user always knows (1) what's needed, (2) that the agent is frozen, (3) what happens next.

---

## Screen 6 — Mission Complete

**Layout:** max-width 720px.
- Header row: animated check draw (350ms) + "Mission complete" (Bricolage 32px) + total time in mono
- Stat cards (3, `--surface-1`, hover raise):
  - **4** Applied — success tint, count-up 900ms ease-out-expo, tabular
  - **2** Skipped — ember tint
  - **95 min** saved — gold tint (the headline number, slightly larger)
- List: applied rows (name + "Registered ✓" + ↗ link icon); skipped rows (name + reason in mono italic: *"US-only"*) — reasons visible = proof of judgment
- Downloads: `mission-report.pdf` chip + "Add to calendar (.ics)" + subtle teaser: "Schedule weekly run →" (hints Coasty scheduling; not built, just a link to README)
- Footer: "Watch replay →" ghost link

---

## Screen 7 — Replay

Same split layout as Screen 4, time-shifted:
- Left: screenshot playback, 1x/2x/4x mono speed toggle
- Right: full timeline, every entry clickable → jumps playback (click-to-sync both directions)
- Bottom: scrubber (video-player style, gold fill) with step markers (small diamonds); hover marker = tooltip with step name
- Keyboard: `←/→` step, `SPACE` play/pause

---

## Global interaction rules

1. One primary action per screen. Everything else recedes.
2. Plain English always; machine detail (URLs, field names, selectors) in mono, secondary color.
3. The agent never silently fails — every state has a visible badge.
4. `prefers-reduced-motion` respected everywhere.
5. Empty states are written like an employee: "Nothing to approve yet — I'll ping you."
