"""Agent Runner — browser-use 0.13.x behind the Coasty-shaped API.

Serves two products from one container:
  - HackEntry (modes: discover | apply)
  - PortalSentry (mode: priorauth — EHR → payer portal → human approval → submit)

State (in-memory; a restarted container loses run history — missions are
short-lived by design, like Coasty VMs):

    runs[run_id] = {
        status: queued|running|awaiting_human|succeeded|failed|stopped,
        mode, steps, timeline: [{step, label, reasoning, action}],
        screenshot_b64: str|None,   # latest frame (b64, no data: prefix)
        result, error, awaiting_human: bool,
        pause_gate: asyncio.Event,  # cleared => paused until /resume
        task: asyncio.Task,
    }

Auth: every route except /health requires `X-Runner-Key: $RUNNER_KEY`.
"""

from __future__ import annotations

import asyncio
import logging
import os
import subprocess
import time
import uuid
from typing import Any

from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.responses import JSONResponse

from agent_prompt import build_priorauth_task, build_task
from browser_use import Agent
from browser_use.browser import BrowserSession
from browser_use.browser.profile import BrowserProfile, ProxySettings
from browser_use.llm.google import ChatGoogle
from browser_use.llm.litellm import ChatLiteLLM

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(message)s")
logging.getLogger("browser_use").setLevel(logging.WARNING)
log = logging.getLogger("hackentry")


def _ensure_display() -> None:
    """Start a virtual X display when running containerized without one.

    BrowserProfile uses headless=False (real window → desktop-looking frames),
    so Chromium needs an X server. The playwright base image ships Xvfb but
    nothing starts it, so spawn one on :99 before the first session.
    """
    if os.environ.get("DISPLAY"):
        return
    try:
        subprocess.Popen(
            ["Xvfb", ":99", "-screen", "0", "1280x800x24", "-nolisten", "tcp"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        os.environ["DISPLAY"] = ":99"
        time.sleep(1.0)  # give the server a moment to bind
        log.info("started Xvfb on :99")
    except FileNotFoundError:
        log.warning("Xvfb not found and DISPLAY unset — browser may fail to start")


_ensure_display()

RUNNER_KEY = os.environ.get("RUNNER_KEY", "")
MAX_CONCURRENT = int(os.environ.get("MAX_CONCURRENT_RUNS", "1"))
MAX_STEPS = int(os.environ.get("MAX_STEPS", "200"))

app = FastAPI(title="HackEntry Agent Runner")
runs: dict[str, dict[str, Any]] = {}
session: BrowserSession | None = None


def auth(key: str | None) -> None:
    if not RUNNER_KEY:
        raise HTTPException(503, "RUNNER_KEY is not set on the runner")
    if key != RUNNER_KEY:
        raise HTTPException(401, "bad X-Runner-Key")


def make_llm():
    """Cheapest available brain. Gemini free tier > Fireworks GLM > OpenAI."""
    if os.environ.get("GEMINI_API_KEY"):
        return ChatGoogle(model=os.environ.get("AGENT_MODEL", "gemini-3.5-flash-lite"))
    if os.environ.get("FIREWORKS_API_KEY") or os.environ.get("FIREWORKS_AI_API_KEY"):
        # Fireworks serverless, e.g. GLM 5.3 Flash (multimodal + function calling).
        # max_tokens must headroom the agent's structured JSON — the default
        # 4096 truncates it mid-string on heavy portal DOMs (reasoning tokens
        # share the same cap), and browser-use then burns its retry budget on
        # unparseable output until it kills the run. 8192 bounds GLM's
        # thinking while leaving room for the JSON; llm_timeout=180 gives
        # slow generations room without hanging the run forever.
        return ChatLiteLLM(
            model=os.environ.get(
                "AGENT_MODEL", "fireworks_ai/accounts/fireworks/models/glm-5p3-flash"
            ),
            max_tokens=int(os.environ.get("AGENT_MAX_TOKENS", "8192")),
        )
    if os.environ.get("OPENAI_API_KEY"):
        return ChatLiteLLM(model=os.environ.get("AGENT_MODEL", "gpt-4o-mini"))
    raise HTTPException(503, "No LLM key configured (set GEMINI_API_KEY, FIREWORKS_API_KEY or OPENAI_API_KEY)")


async def get_session() -> BrowserSession:
    global session
    if session is None:
        proxy = None
        proxy_server = os.environ.get("RUNNER_PROXY")
        if proxy_server:
            # Playwright-style settings; residential exit IP for the agent's
            # browser so Cloudflare-gated sites don't challenge all day.
            # Chromium rejects credentials inside the server URL
            # (ERR_NO_SUPPORTED_PROXIES) — split them into the dedicated
            # username/password fields.
            from urllib.parse import urlparse

            parsed = urlparse(proxy_server)
            server = parsed.geturl().replace(f"{parsed.username}:@{parsed.hostname}", parsed.hostname) if parsed.username else proxy_server
            if parsed.username:
                # rebuild without credentials: scheme://host:port
                server = f"{parsed.scheme or 'http'}://{parsed.hostname}:{parsed.port or 80}"
            proxy = ProxySettings(
                server=server,
                username=os.environ.get("RUNNER_PROXY_USER") or parsed.username,
                password=os.environ.get("RUNNER_PROXY_PASS") or (parsed.password or None),
            )
            log.info(
                "browser proxy enabled (server=%s, user=%s)",
                server.split("//")[-1],
                bool(proxy["username"]),
            )

        raw_domains = os.environ.get("RUNNER_ALLOWED_DOMAINS", "").strip()
        if raw_domains == "*":
            allowed = None
        elif raw_domains:
            allowed = [d.strip() for d in raw_domains.split(",") if d.strip()]
        else:
            allowed = ["devpost.com", "*.devpost.com", "google.com", "www.google.com"]

        profile = BrowserProfile(
            headless=False,  # real window under Xvfb → desktop-looking frames
            window_size={"width": 1280, "height": 800},
            user_data_dir="/data/chrome-profile",
            allowed_domains=allowed,
            proxy=proxy,
            keep_alive=True,
        )
        session = BrowserSession(browser_profile=profile)
        await session.start()
    return session


async def reset_browser() -> None:
    """Clear stale state before a new run in the kept-alive browser.

    The session persists across runs (keep_alive=True + a shared chrome
    profile), so the next agent's first observation would otherwise be
    whatever page the previous run left open. That bit us for real: a run
    ended on the portal confirmation page and the very next run 'succeeded'
    in one step by reading the leftover reference number off it. Close every
    extra tab and park the remaining one on about:blank.
    """
    try:
        s = await get_session()
        pages = await s.get_pages()
        for page in pages[1:]:
            try:
                await s.close_page(page)
            except Exception:
                log.exception("tab close failed during reset (continuing)")
        pages = await s.get_pages()
        if pages:
            try:
                await pages[0].goto("about:blank")
            except Exception:
                log.exception("parking tab on about:blank failed (continuing)")
    except Exception:
        log.exception("browser reset failed (continuing with existing state)")


def active_count() -> int:
    return sum(1 for r in runs.values() if r["status"] in ("queued", "running", "awaiting_human"))


# Only concrete signals: a CAPTCHA visible on the page, or the exact marker the
# pause protocol asks the agent to emit at the real pause point. Generic phrases
# like "human approval" / "click submit" matched the mission wording the model
# echoes at step 1, causing an instant false pause.
PAUSE_KEYWORDS = ("captcha", "recaptcha", "turnstile", "verify you are human",
                  "human verification", "await human approval")


def looks_like_pause(text: str) -> bool:
    t = (text or "").lower()
    return any(k in t for k in PAUSE_KEYWORDS)


async def warm_cf_gate(r: dict) -> bool:
    """Clear the Cloudflare 'Verify you are human' interstitial before an apply run.

    Probed 2026-11-30: through the residential proxy devpost.com shows the
    interactive checkbox and it does NOT auto-clear; a raw CDP coordinate click
    at (213, 336) on the 1280x800 interstitial clears it on the 1st-2nd try.
    The cf_clearance cookie then lives in the shared chrome profile, so the
    agent's own navigation usually skips the challenge afterwards.
    Returns True when the page is confirmed clear (or never challenged).
    """
    s = await get_session()
    try:
        await s.navigate_to("https://devpost.com/hackathons")
    except Exception as e:  # noqa: BLE001 — interstitials sometimes abort goto
        log.warning("cf warmup goto: %s", str(e)[:120])

    for attempt in range(1, 4):
        await asyncio.sleep(6)
        try:
            title = (await s.get_current_page_title() or "").lower()
            state_l = (await s.get_state_as_text() or "").lower()[:20000]
        except Exception as e:  # noqa: BLE001
            log.warning("cf warmup state: %s", str(e)[:120])
            return False
        challenged = (
            "just a moment" in title
            or "verify you are human" in state_l
            or "performing security" in state_l
            or "confirm you are human" in state_l
        )
        r["timeline"].append({
            "step": 0,
            "label": f"Cloudflare check {attempt}",
            "reasoning": ("challenge present — clicking Verify-you-are-human checkbox"
                          if challenged else "no challenge — gate clear"),
        })
        if not challenged:
            return True
        try:
            cdp = await s.get_or_create_cdp_session()
            for mtype, extra in (
                ("mouseMoved", {"button": "none", "buttons": 0}),
                ("mousePressed", {"button": "left", "buttons": 1, "clickCount": 1}),
                ("mouseReleased", {"button": "left", "buttons": 0, "clickCount": 1}),
            ):
                await cdp.cdp_client.send_raw(
                    "Input.dispatchMouseEvent",
                    {"type": mtype, "x": 213, "y": 336, **extra},
                    session_id=cdp.session_id,
                )
                await asyncio.sleep(0.15)
        except Exception as e:  # noqa: BLE001
            log.warning("cf warmup click: %s", str(e)[:120])
    return False


async def agent_main(run_id: str, task_text: str, sensitive: dict | None) -> None:
    r = runs[run_id]

    async def on_step(state, output, n: int) -> None:
        """Called after each model step. Sync-captured frame + pause gate.

        Must live inside agent_main: browser-use hands the callback a
        BrowserStateSummary, so run_id has to be closed over, not smuggled
        through the state object.
        """
        # 1) capture the live frame (b64)
        try:
            if getattr(state, "screenshot", None):
                r["screenshot_b64"] = state.screenshot
        except Exception:  # noqa: BLE001 — a missed frame must never kill the run
            pass

        # 2) timeline entry
        last_action = ""
        try:
            if output and output.action:
                last_action = str(output.action[0])[:140] if isinstance(output.action, list) else str(output.action)[:140]
        except Exception:
            pass
        plan_text = str(getattr(output, "current_memory", "") or "") + " " + str(getattr(output, "thinking", "") or "")
        r["steps"] = n
        r["timeline"].append({"step": n, "label": f"step {n}", "action": last_action,
                              "reasoning": plan_text[:300]})
        r["timeline"] = r["timeline"][-200:]

        # 3) human-approval gate — skipped when the agent is already finishing
        # (a DoneAction report can legitimately mention "captcha" in prose,
        # e.g. "no captcha appeared", which must not trigger a pause)
        done_action = False
        try:
            acts = output.action if output else None
            if acts:
                a0 = acts[0] if isinstance(acts, list) else acts
                done_action = type(a0).__name__ == "DoneAction"
        except Exception:  # noqa: BLE001
            pass
        if not r.get("resumed_once") and not done_action and looks_like_pause(last_action + " " + plan_text):
            r["status"] = "awaiting_human"
            r["awaiting_human"] = True
            r["awaiting_human_reason"] = "Possible CAPTCHA or final submit — human approval required"
            r["pause_gate"].clear()
            await r["pause_gate"].wait()  # released by POST /runs/{id}/resume
            r["awaiting_human"] = False
            r["status"] = "running"
            r["resumed_once"] = True

    try:
        if r.get("mode") == "apply":
            cleared = await warm_cf_gate(r)
            if not cleared:
                # Not fatal: the agent may still clear the checkbox itself.
                r["timeline"].append({
                    "step": 0,
                    "label": "Cloudflare warm-up inconclusive",
                    "reasoning": "continuing — agent will try the checkbox itself",
                })
        agent = Agent(
            task=task_text,
            llm=make_llm(),
            browser_session=await get_session(),
            max_steps=MAX_STEPS,
            sensitive_data=sensitive,
            register_new_step_callback=on_step,
            llm_timeout=180,
        )
        history = await agent.run()
        ok = history.is_done()
        r["result"] = {
            "passed": ok,
            "status": "succeeded" if ok else "failed",
            "summary": str(history.final_result() or "")[:4000],
        }
        r["status"] = "succeeded" if ok else "failed"
    except asyncio.CancelledError:
        r["status"] = "stopped"
        r["result"] = {"passed": False, "status": "cancelled", "summary": "stopped by user"}
    except Exception as e:  # noqa: BLE001
        log.exception("run %s failed", run_id)
        r["status"] = "failed"
        r["error"] = {"code": "RUNNER_ERROR", "message": str(e)[:500]}
        r["result"] = {"passed": False, "status": "failed", "summary": ""}
    finally:
        r["finished_at"] = time.time()


# ── Discover mode: free Devpost JSON API + LLM scoring (no browser) ──
# devpost.com's HTML pages sit behind Cloudflare (hard for datacenter IPs),
# but their public JSON API is open and keyless. Discover missions skip the
# browser entirely: fetch → LLM-score eligibility → structured report.


def _fetch_devpost(page: int) -> list:
    import json as _json
    import urllib.request

    url = f"https://devpost.com/api/hackathons?status[]=open&search=ai&page={page}"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) HackEntry/1.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = _json.loads(resp.read().decode("utf-8", "replace"))
    return data.get("hackathons") or []


def _llm_route() -> str:
    """LiteLLM model string for scoring, mirroring make_llm() priority."""
    if os.environ.get("GEMINI_API_KEY"):
        return "gemini/" + os.environ.get("SCORING_MODEL", "gemini-3.5-flash-lite")
    if os.environ.get("FIREWORKS_API_KEY") or os.environ.get("FIREWORKS_AI_API_KEY"):
        return os.environ.get("SCORING_MODEL", "fireworks_ai/accounts/fireworks/models/glm-5p3-flash")
    return os.environ.get("SCORING_MODEL", "openai/gpt-4o-mini")


def _score_with_llm(items: list, preferences: list[str], max_n: int) -> list:
    import json as _json
    import re as _re

    import litellm

    def clean_prize(p: Any) -> str:
        return _re.sub(r"<[^>]+>", "", str(p or "")).strip() or "n/a"

    listing = "\n".join(
        f"- {it.get('title', '?')} | {it.get('url', '')} | prize: {clean_prize(it.get('prize_amount'))} | "
        f"themes: {', '.join(t.get('name', '') for t in (it.get('themes') or []))} | "
        f"dates: {it.get('submission_period_dates') or 'n/a'} | "
        f"registrations: {it.get('registrations_count', '?')} | "
        f"invite_only: {bool(it.get('invite_only'))} | location: {it.get('displayed_location') or 'anywhere'}"
        for it in items
    )
    prefs = "; ".join(preferences) or "AI/ML focused; open to all regions"
    system = (
        "You are a hackathon eligibility analyst. Given open hackathons from Devpost and the "
        "user's preferences, pick the TOP N best matches and mark them eligible=true with a "
        "one-line reason. Mark every other entry eligible=false with a short reason. "
        'Respond with STRICT JSON only, no markdown fences, exactly: '
        '{"hackathons":[{"name":"...","url":"...","prize":"$150","deadline":"Dec 30, 2026",'
        '"eligible":true,"reason":"..."}]} '
        "Prize like $150 or 'No prize'. Deadline like 'Dec 30, 2026' or 'n/a'."
    )
    user = f"PREFERENCES: {prefs}\nTOP N (eligible) = {max_n}\n\nHACKATHONS:\n{listing}"
    resp = litellm.completion(
        model=_llm_route(),
        messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
        temperature=0.2,
        max_tokens=4000,
        timeout=120,
    )
    text = (resp.choices[0].message.content or "").strip()
    start, end = text.find("{"), text.rfind("}")
    if start == -1 or end <= start:
        raise RuntimeError(f"LLM returned unparseable verdicts: {text[:120]}")
    parsed = _json.loads(text[start : end + 1])
    return parsed.get("hackathons") or []


async def discover_main(run_id: str, preferences: list[str], max_n: int) -> None:
    r = runs[run_id]

    def step(label: str, reasoning: str = "", action: str = "") -> None:
        # Labels follow the "HACKATHON N: name; URL: ..." shape the UI's
        # parseHackathonsFromTimeline() knows how to extract.
        r["timeline"].append({"step": len(r["timeline"]), "label": label[:200],
                              "reasoning": reasoning[:300], "action": action[:140]})
        r["steps"] = len(r["timeline"]) - 1

    try:
        step("Fetching open AI hackathons from Devpost",
             "Using Devpost's public JSON API — faster and free, no browser needed")
        items = await asyncio.to_thread(_fetch_devpost, 1)
        if len(items) < max_n + 4:
            try:
                items += await asyncio.to_thread(_fetch_devpost, 2)
            except Exception:  # noqa: BLE001 — second page is best-effort
                pass
        if not items:
            raise RuntimeError("Devpost API returned no open AI hackathons")
        step(f"Found {len(items)} open hackathons — scoring eligibility",
             "Preferences: " + ("; ".join(preferences) or "AI/ML focused; open to all regions"))

        verdicts = await asyncio.to_thread(_score_with_llm, items, preferences, max_n)

        for i, v in enumerate(verdicts[:12], 1):
            name = str(v.get("name") or "Untitled")[:80]
            url = str(v.get("url") or "")[:120]
            prize = str(v.get("prize") or "n/a")[:24]
            deadline = str(v.get("deadline") or "n/a")[:28]
            ok = bool(v.get("eligible"))
            reason = str(v.get("reason") or "")[:160]
            step(f"HACKATHON {i}: {name}; URL: {url}; {prize}; "
                 f"{'eligible' if ok else 'not eligible'}; deadline {deadline} — {reason}",
                 "Verified against preferences using live Devpost data")

        eligible_count = sum(1 for v in verdicts if v.get("eligible"))
        report = "\n".join(
            f"- {v.get('name')} — {'ELIGIBLE' if v.get('eligible') else 'not eligible'}: "
            f"{v.get('reason', '')} ({v.get('url', '')})"
            for v in verdicts[:12]
        )
        summary = (
            f"Analyzed {len(items)} open AI hackathons from Devpost; "
            f"top {eligible_count} match your preferences:\n{report}"
        )
        r["result"] = {"passed": True, "status": "succeeded", "summary": summary[:4000]}
        r["status"] = "succeeded"
    except asyncio.CancelledError:
        r["status"] = "stopped"
        r["result"] = {"passed": False, "status": "cancelled", "summary": "stopped by user"}
    except Exception as e:  # noqa: BLE001
        log.exception("discover run %s failed", run_id)
        r["status"] = "failed"
        r["error"] = {"code": "RUNNER_ERROR", "message": str(e)[:500]}
        r["result"] = {"passed": False, "status": "failed", "summary": ""}
    finally:
        r["finished_at"] = time.time()


@app.get("/health")
async def health():
    return {
        "ok": True,
        "service": "hackentry-runner",
        "llmSet": bool(
            os.environ.get("GEMINI_API_KEY")
            or os.environ.get("FIREWORKS_API_KEY")
            or os.environ.get("FIREWORKS_AI_API_KEY")
            or os.environ.get("OPENAI_API_KEY")
        ),
        "keySet": bool(RUNNER_KEY),
        "activeRuns": active_count(),
    }


@app.post("/runs")
async def start_run(request: Request, x_runner_key: str | None = Header(None)):
    auth(x_runner_key)
    if not (
        os.environ.get("GEMINI_API_KEY")
        or os.environ.get("FIREWORKS_API_KEY")
        or os.environ.get("FIREWORKS_AI_API_KEY")
        or os.environ.get("OPENAI_API_KEY")
    ):
        raise HTTPException(503, "No LLM key configured (set GEMINI_API_KEY, FIREWORKS_API_KEY or OPENAI_API_KEY)")
    if active_count() >= MAX_CONCURRENT:
        raise HTTPException(429, "runner busy — try again later")
    body = await request.json()
    mode = "apply" if body.get("mode") == "apply" else (
        "priorauth" if body.get("mode") == "priorauth" else "discover")
    if mode == "apply" and (not body.get("devpostEmail") or not body.get("devpostPassword")):
        raise HTTPException(400, "apply mode requires devpostEmail and devpostPassword")
    if mode == "priorauth" and (not body.get("ehrUrl") or not body.get("portalUrl")):
        raise HTTPException(400, "priorauth mode requires ehrUrl and portalUrl")

    run_id = uuid.uuid4().hex
    max_hackathons = int(body.get("maxHackathons") or 2)

    runs[run_id] = {
        "status": "queued", "mode": mode, "steps": 0,
        "timeline": [{"step": 0, "label": "Starting browser-use agent for the prior-auth mission" if mode == "priorauth"
                      else "Starting Chromium on the runner" if mode == "apply"
                      else "Starting discover mission on the runner",
                      "reasoning": "browser-use agent on self-hosted VPS" if mode in ("apply", "priorauth")
                      else "Devpost API + LLM eligibility scoring"}],
        "screenshot_b64": None, "result": None, "error": None,
        "awaiting_human": False, "awaiting_human_reason": None,
        "pause_gate": asyncio.Event(), "resumed_once": False,
        "created_at": time.time(), "finished_at": None, "task": None,
    }

    if mode == "discover":
        # Free fast path: Devpost JSON API + LLM scoring, no browser.
        runs[run_id]["task"] = asyncio.create_task(
            discover_main(run_id, body.get("preferences") or [], max_hackathons)
        )
    elif mode == "priorauth":
        # PortalSentry prior-auth mission: the agent reads the EHR, fills the
        # payer portal, pauses for human approval, then submits. No secrets —
        # every value it types is read from the EHR page itself.
        await reset_browser()
        task_text = build_priorauth_task(
            body["ehrUrl"], body["portalUrl"], body.get("patientName") or "the patient"
        )
        runs[run_id]["task"] = asyncio.create_task(agent_main(run_id, task_text, None))
    else:
        task_text = build_task(
            mode,
            preferences=body.get("preferences") or [],
            max_hackathons=max_hackathons,
            name=body.get("name") or "Builder",
            github=body.get("github"),
            portfolio=body.get("portfolio"),
            resume_url=body.get("resumeUrl"),
        )
        sensitive = {"https://devpost.com": {"x_user": body["devpostEmail"], "x_pass": body["devpostPassword"]}}
        await reset_browser()
        runs[run_id]["task"] = asyncio.create_task(agent_main(run_id, task_text, sensitive))

    runs[run_id]["status"] = "running"
    return {"runId": run_id, "status": "running", "mode": mode}


@app.get("/runs/{run_id}")
async def run_status(run_id: str, x_runner_key: str | None = Header(None)):
    auth(x_runner_key)
    r = runs.get(run_id)
    if not r:
        raise HTTPException(404, "run not found or expired")
    return {
        "runId": run_id, "status": r["status"], "mode": r["mode"],
        "stepsCompleted": r["steps"], "timeline": r["timeline"],
        "awaitingHuman": r["awaiting_human"],
        "awaitingHumanReason": r["awaiting_human_reason"],
        "result": r["result"], "error": r["error"],
    }


@app.get("/runs/{run_id}/screenshot")
async def run_screenshot(run_id: str, x_runner_key: str | None = Header(None)):
    auth(x_runner_key)
    r = runs.get(run_id)
    if not r:
        raise HTTPException(404, "run not found or expired")
    if not r["screenshot_b64"]:
        return {"screenshot": None}
    src = r["screenshot_b64"]
    if not src.startswith("data:"):
        src = "data:image/jpeg;base64," + src
    return {"screenshot": {"src": src, "index": r["steps"]}}


@app.post("/runs/{run_id}/resume")
async def run_resume(run_id: str, x_runner_key: str | None = Header(None)):
    auth(x_runner_key)
    r = runs.get(run_id)
    if not r:
        raise HTTPException(404, "run not found or expired")
    r["pause_gate"].set()
    return {"ok": True, "status": "running"}


@app.delete("/runs/{run_id}")
async def run_stop(run_id: str, x_runner_key: str | None = Header(None)):
    auth(x_runner_key)
    r = runs.get(run_id)
    if not r:
        raise HTTPException(404, "run not found or expired")
    if r["task"]:
        r["task"].cancel()
    r["status"] = "stopped"
    return {"ok": True}


@app.exception_handler(Exception)
async def unhandled(request: Request, exc: Exception):
    log.exception("unhandled error")
    return JSONResponse(status_code=500, content={"error": str(exc)[:300]})
