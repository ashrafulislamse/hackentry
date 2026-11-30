# X Announcement Thread

## Post 1 (Main)

> Built an AI employee that applies to hackathons for me.
>
> I uploaded my resume. It searched Devpost, read the eligibility rules, skipped 2 I didn't qualify for, filled out 4 registration forms, and paused for a CAPTCHA like a coworker would.
>
> 95 minutes of busywork. Gone.
>
> Self-hosted — my own VPS, my own keys. Open source.
>
> 🎥 [demo video]

## Post 2 (Reply — the story)

> The idea: AI agents shouldn't feel like automation scripts. They should feel like employees.
>
> So I built HackEntry — you don't configure workflows or write selectors. You brief an AI employee and let it work.
>
> "Here's my resume. Find hackathons I qualify for. Apply."
>
> That's the whole interface.

## Post 3 (Reply — technical)

> Under the hood, HackEntry is fully self-hosted:
>
> → FastAPI runner in one Docker container on my VPS
> → browser-use agent drives a real Chromium (vision + actions)
> → LLM: GLM Flash via Fireworks (Gemini/OpenAI also work)
> → Cloudflare-gated sites: residential proxy + auto-clear of the "Verify you are human" checkbox over CDP
> → Discover mode skips the browser entirely: Devpost's free API + LLM scoring
>
> The human-in-the-loop is the part most agent demos skip. Real software has CAPTCHAs. Real agents need to know when to stop.

## Post 4 (Reply — the wow)

> My favorite moment in the demo:
>
> The agent hits a registration form that requires a US phone number. It reads the requirements. It says "SKIPPING — requires US residency." And moves on.
>
> No crash. No retry loop. It *understood* the constraint and made a judgment call.
>
> That's computer use vs. browser automation.

## Post 5 (Reply — what's next)

> HackEntry is a hackathon project today, but the vision is bigger:
>
> AI employees for any repetitive computer work.
> → Job Hunter (applies to roles)
> → Invoice Processor (reads + files)
> → Research Assistant (gathers + synthesizes)
>
> Same pattern: brief it, let it work, approve when needed.
>
> One Docker container, one API key, your own VPS. No agent infra to build.
>
> GitHub: [link]

---

## Posting Strategy

- **Timing:** Post between 9-11am PT (when founder/builder Twitter is active)
- **Video:** Attach directly to Post 1 (native video gets 5x reach vs links)
- **Hashtags:** None. Looks desperate. Let the content work.
- **Engage:** Reply to every comment in the first hour.
- **Follow-up:** Post the architecture diagram as a standalone reply — self-hosted + human-in-the-loop resonates with the "own your infra" crowd.

## What Makes This Get Shared

1. **Self-hosted angle** — your VPS, your keys, no per-run VM bills. Rare in agent demos.
2. **Real use case** — not "hello world" or "automated Twitter"
3. **Production quality** — looks like a product, not a script
4. **Tells a story** — employee metaphor, not automation metaphor
5. **Honest about scope** — "hackathon project today, bigger vision tomorrow"
