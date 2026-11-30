# HackEntry Design System — "Warm Mission Control"

> Direction: **Champagne gold on warm graphite.** Not cold blue-black SaaS, not neon hacker.
> Feels like a luxury instrument panel: an employee's workbench where serious work is happening.
> Precedent: Inngest (Pilot Gold on umber), Warp (Gold Leaf on brown-tinted canvas), Raycast (accent at ~5%).

Full research: `premium-ui-research.md` + `agent-ui-teardowns.md` (same folder).

---

## 1. Typography

| Role | Face | Weights | Where |
|---|---|---|---|
| **Display** | Bricolage Grotesque | 600, 700 | Wordmark, screen titles, big stats ("95 min saved") |
| **UI / Body** | Manrope | 400, 500, 600 | Everything functional: labels, buttons, descriptions |
| **Mono** | JetBrains Mono | 400, 500, 600 + *italic* | Timestamps, URLs, step IDs, counters — and **reasoning lines in italic** ("the machine's inner voice") |

**Rules:**
- Display tracking: `-0.02em`. Uppercase micro-labels: `+0.08em`, 11px, 600 weight.
- All timers/counters/stats: `font-variant-numeric: tabular-nums` (no jitter on updates).
- Base UI size: 14px. Never below 13px. Inputs 16px on mobile (prevents iOS zoom).
- Why not Inter: calibrated Inter is what Linear/Raycast use — copying the mechanism (off-grid weights, tight display tracking) with Bricolage+Manrope gets the same precision with an actual voice.

**Type scale:**
```
display-xl   48/56  Bricolage 700  (landing headline)
display-lg   32/40  Bricolage 700  (screen titles)
display-md   24/32  Bricolage 600  (section titles)
title        18/26  Manrope 600
body         14/22  Manrope 400
label        11/16  Manrope 600 UPPERCASE +0.08em
mono         13/20  JetBrains Mono 400
mono-sm      11/16  JetBrains Mono 400
```

---

## 2. Color

### Surfaces (warm graphite — never pure black, always warm-tinted)

| Token | Hex | Use |
|---|---|---|
| `--canvas` | `#0C0B09` | Page background |
| `--surface-1` | `#14120F` | Cards, panels |
| `--surface-2` | `#1B1815` | Raised elements, timeline rail |
| `--surface-3` | `#242019` | Hover, active states, takeover card |

### Text

| Token | Hex | Use |
|---|---|---|
| `--text-1` | `#EDE9E0` | Headlines, primary content |
| `--text-2` | `#A6A095` | Descriptions, secondary |
| `--text-3` | `#807A70` | Muted, timestamps, pending |

### Accent (gold) + semantics

| Token | Hex | Use |
|---|---|---|
| `--accent` | `#C9A961` | CTA, Running dot, active node, focus rings, links, progress bar. Contrast 8.6:1 ✓ |
| `--on-accent` | `#171207` | Text ON gold buttons (dark text, not white) |
| `--accent-dim` | `rgba(201,169,97,0.12)` | Gold tint backgrounds (active step row) |
| `--success` | `#7EC792` | Completed ✓, "Registered" |
| `--warning` | `#E0884E` | Paused / needs you / skipped-with-reason. **Ember orange, NOT yellow** (yellow collides with gold at badge size) |
| `--error` | `#E4625F` | Failed steps |
| `--info` | `#7FA8D6` | Navigation events, informational |

### Accent discipline (the whole trick)
- Gold appears on **≤8% of any view**: primary button fills, Running pulse dot, active timeline node, progress fill, links, focus ring.
- Never: card fills, backgrounds, large surfaces.
- Gold button = gold bg + `--on-accent` dark text.

### Borders & depth
- Hairlines: `rgba(237,233,224,0.05)` (default) / `0.08` (emphasized) / `0.14` (focused)
- Depth = lightness ladder + hairlines + `inset 0 1px 0 rgba(255,255,255,0.04)` on raised elements
- Drop shadows ONLY for floating layers (overlays, popovers): `0 16px 48px rgba(0,0,0,0.5)`

---

## 3. Ambient / living background

The canvas is never dead flat:
- **Dot grid:** radial-gradient dots, 24px spacing, warm-white at 0.035 opacity, masked to fade toward edges
- **Warm glow:** one radial gradient behind the live browser pane — `rgba(201,169,97,0.06)`, 600px, centered top — only during an active run
- **Status life:** Running badge dot breathes (scale 1→1.35, opacity, 2.4s loop); Paused badge pulses amber
- **Screenshot updates:** 150ms crossfade + a faint horizontal scanline wipe (100ms) — reads as "live feed" without being noisy
- **`prefers-reduced-motion`:** kills all loops, keeps instant state changes

---

## 4. Motion

| Interaction | Duration | Easing |
|---|---|---|
| Hover states | 120ms | ease-out |
| Reveals (timeline entries, cards) | 220ms, 40ms stagger | `cubic-bezier(0.16, 1, 0.3, 1)` |
| Overlays (takeover sheet) | 300ms | `cubic-bezier(0.16, 1, 0.3, 1)` |
| Screenshot crossfade | 150ms | linear |
| Count-up numbers | 900ms | ease-out-expo + tabular-nums |
| Checkmark draw | 350ms | stroke-dashoffset animation |
| Button press | 100ms | `scale(0.97)` (Linear's exact move) |
| Loading | <300ms: show nothing → skeleton (1.6s gentle shimmer) → reasoning timeline doubles as long-wait progress → 8s timeout = error state |

**Never:** bounce, elastic, spinning loaders for >1s, full-page transitions.

---

## 5. Core components

| Component | Spec |
|---|---|
| **Status badge** | 13px mono, tint bg (12% of semantic color), 1px hairline border, pulsing dot when live |
| **Timeline entry** | 40px gutter rail, node on rail (○ pending `--text-3`, ● active gold pulse, ✓ success, ⚠ ember), content card `--surface-1`, hover raises to `--surface-2`, click = jump-to-screenshot |
| **Reasoning line** | JetBrains Mono *italic*, 13px, `--text-3` — visually distinct from actions (Manrope) |
| **File drop zone** | Dashed 1px `rgba(237,233,224,0.14)`, radius 12px; drag-over: border → gold, bg → `--accent-dim`, scale 1.01 |
| **Approval card** | `--surface-3`, 1px ember border, ⚠ icon, plain-language ask, embedded live view, full-width gold Resume button |
| **Split pane resizer** | 1px hairline → 6px gold-tint grab zone on hover, cursor col-resize, double-click resets 60/40 |
| **Command hint** | kbd chips: 11px mono, `--surface-2`, 1px hairline, radius 6px ("ESC pause · SPACE resume") |
| **Buttons** | Primary: gold/`--on-accent`, radius 10px, press scale 0.97. Secondary: `--surface-2` + hairline. Ghost: text-2 → text-1 on hover |

---

## 6. Anti-default guardrails (how this avoids looking AI-generated)

- ❌ No indigo/violet, no gradient headline text, no glassmorphism blur cards everywhere
- ❌ No pure `#000`, no single neon accent (gold is warm + 3 semantic hues used meaningfully)
- ❌ Not everything rounded-2xl: radii vary by function (6 inputs, 10 buttons, 12 cards, 16 panels)
- ❌ No centered hero stack on landing — asymmetric split with a live looping demo instead
- ✅ Two-voice typography (Bricolage display vs JetBrains Mono machine voice)
- ✅ The interface itself performs the product: the landing shows an agent working
