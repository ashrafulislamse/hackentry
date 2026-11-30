# HackEntry — Judge-Facing Explanation & Launch Plan

## What Judges (Coasty Team) Want to See

Since this is informal (no rubric), the "judges" are Prateek and Nitish picking what to repost. They want:

1. **Their features showcased clearly** — workflow DSL, human_approval, VM orchestration, vision
2. **Something that looks real** — not a toy, not a "hello world"
3. **Shareable** — they'll repost it, so it needs to look good on X
4. **Novel use case** — not "automated Twitter posting" or "web scraper"
5. **Developer effort visible** — they gave $100 credits, they want to see them used

## Why HackEntry Wins the Repost

| What they see | Why it matters |
|---|---|
| Workflow DSL shown explicitly in UI | Validates their core product bet |
| human_approval as a FEATURE not a limitation | Shows maturity — most demos hide failures |
| VM orchestration visible | Proves their infra works |
| "Employee" framing | Makes their API feel like a platform, not a tool |
| Production-quality UI | They can repost this and look good |
| Real use case (hackathons) | Relatable to their developer audience |
| Startup potential | YC companies love seeing their API enable startups |

## The One-Liner for Judges

> "HackEntry is an AI employee platform. The Hackathon Hunter is the first employee — it searches, evaluates, applies, and asks for help like a real coworker would. Powered entirely by Coasty's workflow engine."

---

## Launch Plan

### Pre-launch (Day 3, before posting)

- [ ] Demo video recorded and edited (75s, 1080p60)
- [ ] Thumbnail: split-view of browser + timeline, dark theme
- [ ] X thread drafted (see x-thread.md)
- [ ] README complete, repo public
- [ ] Vercel deployment live (hackentry.vercel.app or similar)
- [ ] Test: video plays well muted (some people watch muted)
- [ ] Test: first 5 seconds hook without context

### Launch (Day 3, 9-11am PT)

- [ ] Post X thread (Post 1 with video attached natively)
- [ ] Tag @coastyai in Post 1
- [ ] Reply to own thread with Posts 2-5 (stagger 30s apart)
- [ ] Share in Coasty Discord/community if exists
- [ ] Email Prateek/Nitish directly? (LinkedIn DM — "built this for your challenge, would love feedback")
- [ ] Post to relevant communities: r/artificial, Hacker News (Show HN), Product Hunt (later)

### Post-launch (Day 3-4)

- [ ] Monitor replies for 2 hours, respond to all
- [ ] If reposted: quote-tweet with thanks + one new detail
- [ ] If NOT reposted after 48h: DM the founders directly with the demo
- [ ] Write a short blog post (dev.to or personal) — "Building an AI employee in 3 days with Coasty"

### Week 2 (if it gets traction)

- [ ] Open-source the workflow DSL example
- [ ] Add 1-2 more "employees" (Job Hunter, Research Assistant) as README concepts
- [ ] Apply to YC? (Coasty is S26 — their network is valuable)
- [ ] Product Hunt launch (full product, not just demo)

---

## Success Metrics (for this challenge)

| Metric | Target | Stretch |
|---|---|---|
| Reposted by @coastyai | Yes | Pinned/top repost |
| X impressions on thread | 5K | 20K |
| GitHub stars | 20 | 100 |
| Founder response (DM/reply) | Yes | Offer to collab/intro |
| $500 prize | Nice-to-have | Not the real goal |

The REAL win: a YC S26 company's co-founder says "this is cool, let's talk."

---

## Future Roadmap (Post-Hackathon)

**Phase 1 (Month 1):** Validate demand
- Ship Hackathon Hunter as a free tool (email capture)
- Add Job Hunter (same pattern, different workflow)
- Measure: do people actually use it repeatedly?

**Phase 2 (Month 2-3):** Platform
- Multi-employee dashboard
- Custom workflow builder (visual DSL editor)
- Scheduling (Coasty cron integration)
- Team features (share employees)

**Phase 3 (Month 4-6):** Startup
- Pricing: free tier (3 runs/mo) → Pro ($29/mo) → Team ($99/mo)
- Marketplace: community-built employees
- Enterprise: custom VMs, SSO, audit logs
- Fundraising: YC application (warm intro via Coasty?)

**Why this works as a startup:**
- Coasty handles the hard part (computer use infra)
- You handle the product layer (UX, workflows, use cases)
- Margin: Coasty charges $0.05/step, you charge $29/mo for unlimited
- Moat: workflow templates + user data + brand trust
