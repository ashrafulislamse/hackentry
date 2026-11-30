# HackEntry — Premium Dark UI Research

> **Date:** 2026-08-01 · **Product:** HackEntry (AI employee platform, built on Coasty) · **Quality bar:** "Linear + Cursor"
> **Scope:** Typography, warm-dark color system, depth/ambient backgrounds, motion, responsive strategy for the 60/40 execution split-pane, component patterns.
> **Method:** Extracted live design tokens from Linear, Raycast, Cursor, Vercel, Arc, Warp, Inngest (via DesignMD / shadcn.io DESIGN.md benchmarks / Refero Styles), plus Apple HIG, Material Design 3, NN/g, and Android adaptive layout guidance. Every recommendation below is grounded in a cited system, not taste.

---

## Decisions at a Glance

| Area | Decision | One-line why |
|---|---|---|
| Display | **Bricolage Grotesque** 600/700 | Variable, optical-size axis, ink-trap personality, not yet played out in AI products |
| UI/Body | **Manrope** 400/500/600 | Closest thing to Inter's crispness with its own voice at 13–14px |
| Mono | **JetBrains Mono** 400/500/600 + italic | Cursor's own mono; weight range gives timeline status hierarchy |
| Canvas | `#0C0B09` warm near-black | Warm-tinted, never pure black (Inngest/Warp precedent) |
| Accent | `#C9A961` champagne gold, ≤8% of any view | Avoids the indigo/violet AI cliché; 8.6:1 on canvas |
| Surfaces | 4 warm steps: `#0C0B09 → #14120F → #1B1815 → #242019` | Depth via lightness ladder + 1px hairlines, zero chrome shadows |
| Breakpoints | **768 / 1024** (+1280 polish) | Split → stack → bottom-sheet |
| Motion | 120ms hover · 220ms reveal · 300ms overlay, `cubic-bezier(0.16,1,0.3,1)` out | Linear/Framer-grade ease-out, no bounce |

---

## 1. Typography

### 1.1 What the reference products actually use

| Product | UI/Display | Mono | Signature move |
|---|---|---|---|
| **Linear** | Inter Variable @ custom weights **510 / 590 / 680**, OpenType `cv01`+`ss03` on | Berkeley Mono (licensed) | Weight 510 — an emphasis that "registers subconsciously without shouting"; Tiempos Headline serif for rare editorial moments |
| **Raycast** | Inter with `font-feature-settings: "calt","kern","liga","ss03"` (single-story `g` = brand signature) | Geist Mono for version strings & micro-labels | 400-weight 56px hero — "most brands shout with 700, Raycast whispers with regular weight and lets the size do the work" |
| **Vercel** | Geist Sans, **aggressive negative tracking** (-2.4px to -2.88px at 48px display), weights 400/500/600 only | Geist Mono (uppercase, `"liga"` on) | Most aggressive negative tracking of any major system |
| **Cursor** | CursorGothic (licensed; display at **weight 400**, -2.16px tracking on 72px hero) | **JetBrains Mono** on every code surface | "Magazine voice, never bold"; open sub: Inter 400 @ -1.5% tracking |
| **Arc** | Marlin Soft SQ 700 display + InterVariable 17px body | ABC Favorit Mono (uppercase, +0.4–1.8px tracking) for eyebrows | Five faces in parallel; mono = taxonomy voice |
| **Warp** | Inter 400/500, -1.44 → -2.04px tracking at display | DM Mono + **Instrument Serif** for rare editorial italics | Warm canvas `#2b2622`; all three faces open-source |

**The pattern:** nobody ships "stock" anything. The premium feel comes from (a) off-grid weight/tracking calibration, (b) a *distinctive mono as a second voice* for technical labels, and (c) negative tracking that scales with size. You don't need licensed fonts to copy the *mechanism* — you need the discipline.

### 1.2 Candidate evaluation

**Display** (need: personality at 28–40px, legible down to ~20px, free):

| Face | Verdict |
|---|---|
| **Bricolage Grotesque** ✅ | Variable font, 3 axes (wght 200–800, **width**, **optical size** — auto-adjusts to stay legible small). Ink traps + Antique Olive/Grotesque №9 DNA = real character. Google Fonts, SIL OFL. Not yet an AI-product cliché. |
| Space Grotesk | Good quirks, but "Space Grotesk + Inter" is now *the* default AI-startup pairing (explicitly flagged as such in 2026 pairing roundups). Read as following, not leading. |
| Sora | Geometric-clean but thin on personality; reads crypto-fintech. |
| Instrument Serif | Gorgeous — but 400 + italic only, and editorial-magazine energy. Excellent *third voice* for one italic flourish (Warp does exactly this); too soft as the sole display of an engineering product. |
| Clash Display | Strong geometric display (Fontshare, 200–700) — viable alt if you want harder edges; self-host via Fontshare. |

**Body/UI** (need: crisp at 13–14px labels, engineered not friendly):

| Face | Verdict |
|---|---|
| **Manrope** ✅ | 200–800 variable. Sharp geometric-humanist; nearly Inter's legibility with visible character. Best "not Inter" for dense product UI. |
| Figtree | Rounder/friendlier — consumer warmth, less precision. (Has italics, Manrope does not — see rule below.) |
| Public Sans | Very neutral (USWDS), less personality per pixel than Manrope. |
| IBM Plex Sans | Distinctive but wide + corporate; fights Bricolage. |

**Mono** (need: timestamps, status codes, URLs, logs, kbd hints):

| Face | Verdict |
|---|---|
| **JetBrains Mono** ✅ | 100–800 + **italics** + ligatures, tall x-height, battle-tested (it *is* Cursor's mono). Weight range = status hierarchy (400 logs, 500 timestamps, 600 status). |
| Spline Sans Mono | Soft humanist mono, 300–700 — pretty for UI labels, weaker for dense logs. |
| Fragment Mono | Helvetica-as-mono, stunning — but **400 only**; one weight caps hierarchy. Refined alt if you never need bold mono. |
| IBM Plex Mono | Solid, generic. |

### 1.3 ✅ Recommendation: Bricolage Grotesque + Manrope + JetBrains Mono

**Why this trio:** Bricolage gives the brand a face Inter/Space Grotesk can't (wordmark, screen display titles, big stat numbers); Manrope keeps the dense product UI crisp with a non-default voice; JetBrains Mono matches the Cursor standard and doubles as *the agent's voice* (see italic rule). All three are free, variable, and on Google Fonts.

**Load exactly this (self-host woff2 for perf; API string shown for reference):**

```
Bricolage Grotesque:  opsz,wght@12..96,500..800   → use 600, 700
Manrope:              wght@400..700               → use 400, 500, 600
JetBrains Mono:       wght@400;500;600 + ital@400
```

**Type scale (product UI; marketing can go one step larger):**

| Role | Family | Size/Line | Weight | Tracking |
|---|---|---|---|---|
| Display XL (landing hero) | Bricolage | clamp(30px, 5vw, 40px) / 1.1 | 700 | -0.02em |
| Screen display ("Live Execution") | Bricolage | 28/32 | 600 | -0.015em |
| Big stat (4 Applied · 95 min saved) | Bricolage | 32/36 | 700 | -0.02em |
| Card/section title | Manrope | 16/24 | 600 | -0.01em |
| Body (marketing) | Manrope | 16/26 | 400 | 0 |
| UI body / timeline action label | Manrope | 14/22 | 400 | 0 |
| Label / nav | Manrope | 13/20 | 500–600 | 0 |
| Eyebrow | Manrope | 11/16, UPPERCASE | 600 | +0.08em |
| Caption | Manrope | 12/18 | 400 | 0 |
| Code / logs / URLs | JetBrains Mono | 13/20 | 400 | 0 |
| Timestamps / status codes (`NAVIGATE`, `02:34`) | JetBrains Mono | 11–12/16, UPPERCASE | 500 | +0.02em |
| Agent reasoning (inner voice) | JetBrains Mono *italic* | 13/20 | 400 | 0 |
| kbd hints | JetBrains Mono | 11/16 | 500 | 0 |

**Rules:**
- **Reasoning lines in JetBrains Mono italic, not Manrope italic** — Manrope has *no italic face*; a faux-italic (browser-synthesized slant) looks broken. Mono-italic reasoning reads as "the machine's inner voice," which fits the product narrative better anyway. (Your current ui-spec says reasoning is "13px, secondary, italic" — swap the family, keep the intent.)
- `font-variant-numeric: tabular-nums` on every timer, counter, and confidence % — otherwise count-ups jitter as digits change width.
- JetBrains Mono ligatures ON (`"liga" 1, "calt" 1`) for log blocks only; OFF in input fields.
- Never fake bold/italic. If a weight isn't loaded, change size or color instead.
- Negative tracking only ≥24px; slight *positive* tracking on uppercase micro-labels.

---

## 2. Color System — Warm Graphite + Champagne Gold

### 2.1 Evidence: warm accents on dark are a proven premium lane

| Product | Canvas | Warm accent | Discipline |
|---|---|---|---|
| **Inngest** | `#0c0a09` (umber-tinted "obsidian"), surfaces `#1c1917 → #292524 → #44403c` | **Pilot Gold `#cab16a`** — only chromatic color permitted on functional UI | Gold pill CTA with dark text; "used sparingly so it always feels switched on" |
| **Warp** | `#2b2622` (brown-tinted near-charcoal — "the tint IS the brand") | **Gold Leaf `#bd9f65`** (syntax only) + off-white `#f7f5f0` CTAs | Every neutral amber-tinged; "does this color lean toward the candle or the moon?" |
| **Raycast** | `#07080a` → `#0d0d0d → #101111 → #121212` | **Coral `#ff6363`** + warm-tint backdrop "Ember Hush" `#452324` | Accent sits on **~5% of any view**; ~4.7:1 contrast, deliberately restrained |
| **Mesh** | `#0f0f10` | **Copper `#f2b98b`** — outlines/underlines only, never fills | "Actions feel invited rather than pushed" |
| **Cursor** | cream (light), but **`#f54e00`** orange | Single voltage for CTA + wordmark only | "Most pages are 90% canvas + ink" |

Conclusion: the cliché to avoid is specifically *indigo/violet glow* (Linear's `#5e6ad2` family + every AI wrapper since). Champagne gold on warm graphite is equally premium and far less crowded — Inngest and Warp prove it reads as "instrument-grade," which is exactly HackEntry's story.

### 2.2 ✅ Recommended palette (copy-paste tokens)

```css
:root {
  /* ── Surface ladder (warm, ~6–8 luminance points per step) ── */
  --bg-0: #0C0B09;      /* canvas — never pure black */
  --bg-1: #14120F;      /* panes: timeline, browser frame */
  --bg-2: #1B1815;      /* cards, top bar, modals */
  --bg-3: #242019;      /* hover rows, kbd caps, popovers */
  /* (optional --bg-4: #2D2820 for pressed/strong hover) */

  /* ── Text hierarchy ── */
  --text-1: #EDE9E0;    /* primary — warm off-white, ~15:1 on bg-0 */
  --text-2: #A6A095;    /* secondary — ~7.4:1 */
  --text-3: #807A70;    /* muted — ~4.6:1 (smallest usable text) */
  --text-4: #5D5850;    /* disabled/pending only */

  /* ── Accent: champagne gold ── */
  --accent:        #C9A961;   /* 8.6:1 on bg-0 — safe for small text */
  --accent-hover:  #DDBE7C;
  --accent-soft:   rgba(201, 169, 97, 0.12);  /* tinted fills */
  --accent-border: rgba(201, 169, 97, 0.35);  /* focus rings, active edges */
  --on-accent:     #171207;   /* dark text ON gold CTA — ~8:1 */

  /* ── Semantics (warm-tuned, hue-separated from the gold) ── */
  --success: #7EC792;   /* ✓ done — green ~135° */
  --warning: #E0884E;   /* ⚠ paused/needs-you — ember orange ~24° (NOT yellow: would collide with the gold accent) */
  --error:   #E4625F;   /* ✕ failed — red ~2° */
  --info:    #7FA8D6;   /* links/neutral info — cool counterpoint, like Warp's muted cobalt */

  /* ── Borders (warm white, 3 strengths) ── */
  --border-subtle: rgba(240, 234, 222, 0.05);  /* row dividers inside lists */
  --border:        rgba(240, 234, 222, 0.08);  /* default 1px pane/card edges */
  --border-strong: rgba(240, 234, 222, 0.14);  /* focused input, active pane, drop-zone idle */
}
```

**Contrast note:** `--text-3` passes 4.5:1 for essential small text; anything purely decorative can drop to `--text-4`.

### 2.3 Accent discipline (the actual premium move)

**Budget: ≤8% of any view** (Raycast runs at ~5%; your current spec already says <10% — hold the line). The gold should feel like a pilot light, not paint.

**Gets the accent:** primary CTA fill (with `--on-accent` dark text — the Inngest move), focus rings, the "Running" status dot + badge text, active timeline node, links, progress bar fill, the one hero stat per screen, selected nav item, split-pane resizer *while dragging*, drop-zone *while drag-over*.

**Never gets the accent:** card/pane fills, section backgrounds, generic icons, headings, borders at rest, more than one CTA per screen.

⚠️ **Your current ui-spec.md conflicts with this research** — it specifies cool `#0a0a0f`, indigo `#6366f1`, and amber *warning* `#f59e0b`. If you adopt the warm system: warning must move to ember orange `#E0884E` (yellow warning + gold accent are indistinguishable at 12px), and "Accent bg + white text" CTAs become "gold bg + `#171207` text." Migration map in §7.

---

## 3. Depth, Texture & "Alive" Backgrounds

### 3.1 Depth without shadows (the house style of every reference product)

1. **Lightness ladder first.** Each layer one step up the `bg-0→3` scale. Raycast: "6–8 luminance points per step… elements clearly occupy different Z-levels without needing borders or heavy shadows."
2. **1px hairlines carry edges.** Linear separates containers with 1px borders, "not drop shadows." Use `--border` (8%) between panes, `--border-subtle` (5%) for rows *inside* a pane.
3. **Inset top highlight** on raised surfaces = the "machined edge" that reads premium on dark:
   ```css
   box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
   ```
4. **Shadows reserved for floating layers only** (approval modal, command palette, popovers) — on dark, shadows read as *glow-absence* and only work against an elevated surface:
   ```css
   /* overlay */  box-shadow: 0 8px 24px rgba(0,0,0,0.45), 0 24px 64px rgba(0,0,0,0.55), 0 0 0 1px var(--border);
   ```
5. **Vercel's shadow-as-border trick** (`box-shadow: 0 0 0 1px ...`) is handy when a border would shift layout (e.g., adding a ring on hover).

### 3.2 Texture recipes (with exact opacities)

| Texture | Where | Recipe | Opacity |
|---|---|---|---|
| **Film grain** | Landing canvas (Linear/Arc/Vercel trick) | SVG `feTurbulence` data-URI, tiled 256px, `mix-blend-mode: overlay` | **2–3%** |
| **Dot grid** | Landing + behind Mission Brief | `background-image: radial-gradient(rgba(237,233,224,0.05) 1px, transparent 1px); background-size: 24px 24px;` + radial mask to fade edges | dots ≤5% |
| **Warm radial glow** | Landing hero, top-center | `radial-gradient(600px 300px at 50% 0%, rgba(201,169,97,0.08), transparent 70%)` | ≤8% |
| **Scanline wipe** | Live browser pane **on screenshot update only** (per your spec) | 1px gold line sweeping top→bottom | ~10%, 100ms |
| **Ambient gradient drift** | Landing *only*, never product chrome | two warm glows animating position | ≤6%, 40–60s loop |

**Rule:** product screens (Brief, Execution, Approval, Complete) stay **flat canvas + hairlines**. Texture is landing-only seasoning — grain on the execution screen competes with the actual screenshot stream.

### 3.3 Living elements that don't get noisy

- **Status pulse** (Running dot): dot scales 1→1.35 while an echoed ring expands and fades, `2s cubic-bezier(0.4,0,0.6,1) infinite`. One pulse per screen, max.
- **Breathing "thinking" state** (Planning screen): opacity 0.5→1, 1.8s ease-in-out.
- **Progress**: indeterminate = a short 20%-width gold segment sliding with soft-blurred tails; flips to determinate the moment step count is known (your spec already does this — keep it).
- **Tabular count-ups** (§4.5) make numbers feel live without motion graphics.
- **Kill switch:** everything looping respects `prefers-reduced-motion: reduce` → static states.

---

## 4. Motion & Micro-interactions

### 4.1 Duration & easing tokens

Industry bands (NN/g: 100–500ms total; Material 3: desktop **150–200ms**, mobile ~300ms, enter 225ms / exit 195ms; Apple HIG: keep frequent interactions near-instant; Linear: "swift" + `scale(0.97)` press states):

```css
:root {
  --ease-out:   cubic-bezier(0.16, 1, 0.3, 1);   /* entrances & most transitions — the "swift" premium curve */
  --ease-std:   cubic-bezier(0.4, 0, 0.2, 1);    /* position/size changes */
  --ease-in:    cubic-bezier(0.4, 0, 1, 1);      /* exits */
  --t-instant: 120ms;   /* hover, press, toggle, kbd highlight */
  --t-fast:    180ms;   /* badge state, row expand, tooltip */
  --t-reveal:  220ms;   /* timeline entry, card in (stagger 40ms) */
  --t-exit:    150ms;   /* always faster than entrance */
  --t-overlay: 300ms;   /* approval modal, command palette, sheet */
}
```

Principles: **ease-out on everything entering, ease-in on everything leaving** (NN/g); exits ≈ 2/3 the entrance duration; no bounce/spring on chrome (your spec says "no bounce" — correct, keep it); `transform`/`opacity` only, never animate layout properties.

### 4.2 Per-element recipes

| Element | Recipe |
|---|---|
| Timeline entry appears | `translateY(10px) → 0` + `opacity 0 → 1`, **220ms** `--ease-out`, **40ms stagger** when multiple arrive; auto-scroll stays pinned to bottom |
| Screenshot crossfade | two stacked `<img>`/frames, **150ms** opacity crossfade + the 100ms gold scanline wipe |
| Status badge pulse | §3.3 — 2s loop |
| Progress update | width **200ms** `--ease-std`; label swaps with 120ms fade |
| Count-up numbers (Mission Complete) | **900ms**, ease-out-expo (`1 - (1-t)^4`), `tabular-nums`, kick off 150ms after card lands; "95 min saved" rounds to integer |
| Checkmark draw | SVG path, `stroke-dasharray = pathLength`, `stroke-dashoffset → 0` over **350ms** `--ease-out`, after a 120ms scale-pop (0.8→1) of the circle |
| Approval overlay | backdrop fade 200ms + card `translateY(16px) scale(0.98) → 1`, **300ms**; exit 200ms; resume button gets a one-time gold ring pulse on enable |
| Button press | `scale(0.97)` on `:active`, 120ms (Linear's exact move) |
| Hover states | background-color/opacity change **120ms**; never move elements on hover in product UI (reserve motion for state) |

### 4.3 Loading states — premium vs cheap

Decision rules (NN/g + 2026 audit guides):

| Wait | Pattern |
|---|---|
| <300ms | **Nothing** — an indicator here reads as flicker |
| 300ms–3s, predictable shape | **Skeleton** mirroring real layout (same padding/radius/proportions → zero CLS) |
| 300ms–3s, user-triggered action | Small **spinner in the button** + label if >1s ("Processing…") |
| >3s | **Progress steps / streamed content** — HackEntry's reasoning timeline *is* this, which is why it's the strongest loading UX in the product |
| Anything with cached data | Render partial now, skeleton only the pending region |

Skeleton recipe (premium, not slot-machine):

```css
.skeleton {
  background: var(--bg-2);
  background-image: linear-gradient(90deg, transparent, rgba(255,255,255,0.04), transparent);
  background-size: 200% 100%;
  animation: shimmer 1.6s ease-in-out infinite;   /* gentle sweep — or a plain pulse */
}
@media (prefers-reduced-motion: reduce) { .skeleton { animation: none; opacity: 0.7; } }
```

Cheap tells to avoid: full-screen spinners, frame-only skeletons (no content shape), infinite shimmer with no **~8s timeout → error + retry state**, mismatched skeleton shape (CLS jolt), hardcoded greys that ignore dark tokens. Add `aria-busy="true"` on the loading container, `aria-live="polite"` on the target region.

---

## 5. Responsive Strategy — the 60/40 Execution Split

### 5.1 Breakpoint plan

| Range | Layout | What changes |
|---|---|---|
| **≥1280px** desktop | **60/40 split**, draggable resizer (35–75%), full top bar | Baseline — the judge's screen |
| **1024–1279px** small desktop / landscape tablet | **50/50 split**, resizer still available | Compress timeline padding; URL bar truncates middle (`devpost.dev/…/apply`) |
| **768–1023px** tablet portrait | **Stacked, both visible**: browser pane **sticky at top, ~55vh**, timeline scrolls beneath it with its own mini progress header | Resizer hidden; "Live" / action label overlays on the browser; timeline gets `scroll-padding-top` |
| **<768px** mobile | Browser **sticky ~45vh** + timeline in a **draggable bottom sheet** | See 5.2. Top bar condenses: status dot + timer left, pause right |

Why 768/1024 and not Material's 600/840: your existing spec and demo flow are built on them; either grid works, but pick one and stay.

### 5.2 The mobile pattern: bottom sheet with peek (not tabs)

Android's canonical **supporting-pane layout** guidance is explicit: expanded width → panes side-by-side (70/30); compact width → *"place the supporting content below the main content or inside a bottom sheet."* That maps exactly onto browser (primary) + timeline (supporting).

**Spec:**
- Sheet **peek (~112px)** shows: current status line ("Step 3/7 — Applying to AI Hackathon 2026") + the **latest timeline entry live-updating**. This keeps the "alive" feeling even at phone size — the whole point of the product.
- Snap points: **peek → 50% → 92%**; drag handle 36×4px, `--bg-3`, top radius 16px.
- Auto-scroll inside the sheet follows the same pinned-bottom logic as desktop.
- When an **approval** triggers, the sheet force-expands and hands off to the approval surface.
- **Simpler fallback if time-boxed** (it's a hackathon): a 2-segment control `[Live] [Timeline]` with a badge count on Timeline when a `WAIT` entry arrives. Ship the sheet if you can; tabs are an honest fallback. (Flutter's morph_kit docs confirm the premium bar: pane *state* — scroll position, in-flight animation — should survive breakpoint crossings, not rebuild.)

### 5.3 Approval overlay & palette on mobile

- Approval card (<768px): becomes a **full-screen sheet** sliding up (300ms), safe-area-inset padding, interactive browser region gets min-height 220px. Never a centered floating card on a phone.
- Command palette: **92vw**, anchored top-third, keyboard hints hidden on touch.

### 5.4 Touch & type scaling

- **44px minimum hit targets** (Apple HIG) / 48dp (Material) on touch — desktop's 32px icon buttons keep their look but grow *hit area* via padding (`min-width/min-height: 44px` on the button box).
- **Input fields: 16px font on <768px** — below that iOS Safari zooms on focus, which destroys the execution-view demo.
- **Never shrink text below 13px** (body/labels) on mobile; mono timestamps may sit at 11px but not lower.
- Display headings: `clamp()` per §1.3 scale; everything else holds size — density drops, sizes don't.
- Resizer: hidden on touch (<1024px); expose a double-tap "reset split" affordance if you keep it on landscape tablets.

---

## 6. Component Patterns (one line each)

- **Status badges** — pill (9999px), 12px/600, ~12%-tint of the semantic color as background + same-hue text + 6px dot; "Running" dot pulses (§3.3); never solid-fill badges.
- **Timeline** — 1px `--border` rail, 8px status dots on the rail, entries 12–16px apart, entries reveal per §4.2, pinned auto-scroll with a "↓ new" chip when the user scrolls up.
- **Command palette** — `Ctrl/⌘K`, 640px centered at top-third, opens 150ms (scale 0.98→1 + fade), grouped results with uppercase mono section labels, right-aligned kbd hints per row, ↑↓/Enter/Esc, footer row with shortcut legend.
- **File drop zone** — dashed 1px `--border-strong`, 12px radius; drag-over → `--accent-soft` fill + solid 1px `--accent` border + `scale(1.01)` (150ms); dropped state shows filename + size + ✕; keyboard-accessible (Enter to browse).
- **Approval cards** — 440–480px, `--bg-2`, 1px border + overlay shadow (§3.1), 24px warning icon top-left, full-width gold CTA *disabled until the embedded action completes*, backdrop `blur(8px) + rgba(12,11,9,0.6)`; full-screen sheet on mobile.
- **Split-pane resizer** — 5px hit zone around a 1px visible line, hover → 40% accent, active drag → solid accent; **double-click resets 60/40**; keyboard: focus + ←/→ = 2%, Shift+arrow = 10%; clamps 35–75%.
- **kbd shortcut hints** — JetBrains Mono 11px, `--bg-3` fill, 1px `--border`, 4px radius, `inset 0 -1px 0 rgba(0,0,0,0.4)` for a keycap lip (Raycast's tactile key treatment).

---

## 7. Migrating the Existing `ui-spec.md`

The current spec is solid structurally (lightness-step depth, <10% accent, 200–300ms ease-out, no-bounce) — only the *temperature* and *voice* change:

| Current token | New token | Note |
|---|---|---|
| bg `#0a0a0f` (cool) | `#0C0B09` (warm) | Whole ladder shifts: `#141419→#14120F`, `#1c1c24→#1B1815` |
| accent `#6366f1` indigo / hover `#818cf8` | `#C9A961` / `#DDBE7C` | The cliché-removal |
| CTA "accent bg, white text" | gold bg, **`#171207` text** | Contrast ~8:1; white on gold fails |
| warning `#f59e0b` | `#E0884E` ember | Yellow now belongs to the accent family — must separate |
| border `rgba(255,255,255,0.06)` | warm-white 0.05 / 0.08 / 0.14 trio | Three strengths instead of one |
| Inter + JetBrains Mono | **Bricolage + Manrope + JetBrains Mono** | Manrope swaps 1:1 for Inter; Bricolage layers on top for display |
| reasoning "italic" | JetBrains Mono *italic* | Manrope has no italic face |
| "Mobile: not a priority" | §5 plan | 30 extra minutes to stack + sheet; cheap insurance |

Everything else in the spec (spacing grid, radii 12/8/6, Framer Motion, scanline-on-update, count-ups, checkmark draw) survives as-is — it was already Linear-grade thinking.

---

## Sources

**Design-token benchmarks (primary):**
- Linear — DesignMD benchmark (designmd.cc/benchmarks/linear); Duply DESIGN.md (duply.ai/linear/design-md); shadcn.io/design/linear; educlopez/design-bites + soulcore-dev/soul-design-md GitHub DESIGN.md files; wtfont.app/site/linear.app
- Raycast — shadcn.io/design/raycast; Refero Styles raycast style profile; SeedFlip "Raycast Design System: Every Color Token and Dark UI Rule" (seedflip.co)
- Cursor — shadcn.io/design/cursor (CursorGothic, #f54e00, JetBrains Mono)
- Vercel — vercel.com/geist (typography + introduction); oh-my-design.kr Vercel design system profile
- Arc — shadcn.io/design/arc
- Warp — shadcn.io/design/warp; Refero Styles Warp profile (Gold Leaf #bd9f65, warm canvas #2b2622); warp-ds.github.io elevation docs
- Inngest — Refero Styles Inngest profile (Pilot Gold #cab16a, warm-black surface stack)
- Mesh — Refero Styles Mesh profile (copper #f2b98b on #0f0f10)

**Typography:**
- Google Fonts — Bricolage Grotesque specimen + ateliertriay.github.io/bricolage (axes, optical sizing); Space Grotesk specimen; weiweihuanghuang/Fragment-Mono GitHub (400-only, ligatures)
- madegooddesigns.com "Best Google Font Pairings 2026" (Space Grotesk+Inter flagged as the default pairing)

**Motion & loading:**
- NN/g "Executing UX Animations: Duration and Motion Characteristics" (100–500ms bands, ease-out guidance)
- Material Design 3 — m3.material.io easing & duration; m1.material.io duration-easing (desktop 150–200ms)
- Apple HIG — developer.apple.com/design/human-interface-guidelines/motion
- NN/g "Skeleton Screens 101"; 72Technologies skeleton-vs-spinner decision guides (2026); LogRocket skeleton loading design

**Responsive:**
- Android Developers — Canonical layouts (supporting pane: bottom sheet on compact, 70/30 expanded); Window size classes (breakpoints)
- whuppi/morph_kit GitHub (pane state preservation across breakpoints, dialog↔sheet morphing)

**Background texture:**
- shadcn.io/background/grain ("film-grain… of Linear, Notion, Arc, Vercel", 24fps 256px tile); shadcnblocks.com multi-corner radial glow block; Starwind Pro dot-grid-with-radial-fade
- UX Planet "The One Color Decision That Makes a UI Look Expensive" (hue-tinted neutrals & shadows)
