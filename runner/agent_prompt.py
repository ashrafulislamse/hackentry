"""Mission prompts for the Hackathon Hunter — mirrors functions/api/coasty/start.ts
but addressed to a browser-use agent (which writes its own Python cells and can
use type_secret() for credentials)."""

CAPTCHA_PAUSE = (
    "IMPORTANT — PAUSE PROTOCOL: If you encounter a CAPTCHA, reCAPTCHA, or any "
    "human verification challenge, or you reach a final Submit/Confirm button on a "
    "registration form, STOP before clicking it. Start your thinking with the exact "
    "phrase 'await human approval' followed by a short note on what is pending, e.g. "
    "'await human approval — final Submit button on the registration form'. Do NOT "
    "click Submit yourself. The runner will pause you and a human will resume you."
)


def build_task(
    mode: str,
    preferences: list[str] | None,
    max_hackathons: int,
    name: str = "Builder",
    github: str | None = None,
    portfolio: str | None = None,
    resume_url: str | None = None,
) -> str:
    prefs = "; ".join(preferences) if preferences else "AI/ML focused; open to all regions; deadline within 60 days"

    if mode == "discover":
        return f"""You are the Hackathon Hunter, an AI employee for HackEntry. You operate a real Chromium browser.

MISSION: Discover and analyze AI hackathons on Devpost. Produce an eligibility report with direct links.

STEPS:
1. Open https://devpost.com/hackathons and search "AI".
2. Read listings. For each interesting one, open its detail page and read: name, prize, registration deadline, eligibility (region, team size, who can join), whether registration is open, themes/tracks.
3. Analyze exactly {max_hackathons} hackathons — no more, no less. After the {max_hackathons}th, stop browsing and write the report.
4. Filter by preferences: {prefs}. Mark each ELIGIBLE or NOT ELIGIBLE (with the reason).
5. FINAL ANSWER (this is what gets saved): a report listing
   - total found, eligible count
   - for each ELIGIBLE hackathon: name | prize | deadline | URL | why it matches
   - for each NOT ELIGIBLE: name | URL | reason

RULES: Be precise; wait for pages to load; do not log in; do not submit any form; do not open more than {max_hackathons} detail pages."""

    profile_lines = [
        f"- Name: {name}",
        "- Track/interest: AI agents / AI employees",
    ]
    if github:
        profile_lines.append(f"- GitHub: https://github.com/{github}")
    if portfolio:
        profile_lines.append(f"- Portfolio: {portfolio}")
    if resume_url:
        profile_lines.append(
            f"- Resume: download from {resume_url} and upload it if the form asks. "
            "If the file cannot be downloaded, skip the resume field and continue."
        )

    return f"""You are the Hackathon Hunter, an AI employee for HackEntry. You operate a real Chromium browser.

MISSION: Log into Devpost, find AI hackathons, and register for them.

STEP 1 — LOG IN FIRST:
- Go to https://devpost.com/users/login
- Scroll past OAuth buttons to the email login section
- Use type_secret('x_user') for the email and type_secret('x_pass') for the password
- Submit and confirm you are logged in. If login fails, finish immediately with a report saying login failed.
- Never write the password anywhere in your output.

STEP 2 — SEARCH:
- Go to https://devpost.com/hackathons?search=AI
- Read listings: name, prize, deadline, open/closed. Filter by preferences: {prefs}
- Pick the top {max_hackathons} that match and are still open.

STEP 3 — REGISTER (EXACTLY {max_hackathons}, no more):
For each: open the page → confirm eligibility → click "Join hackathon" → if a form appears, fill it with:
{chr(10).join(profile_lines)}
{CAPTCHA_PAUSE}
- Once the human approves and resumes you, click Submit, then read the confirmation.

STEP 4 — FINAL ANSWER: which hackathons you registered for, which you skipped and why, anything needing manual follow-up.

RULES: Stop after exactly {max_hackathons}. Clear fields before typing. Wait for slow pages. Never click a final Submit button yourself — the pause protocol covers it. If a page shows a 'Verify you are human' checkbox or similar Cloudflare check, click the checkbox once and wait up to 15 seconds for the page to load. Never repeat the password in any output."""
