"""Probe v2: does CLICKING the Cloudflare Turnstile checkbox clear the challenge?

Same as probe_cf.py but after the challenge renders it moves the mouse to the
checkbox and does a real click sequence (move -> down -> up) over the CDP,
then watches whether the page clears. Retries the click once.

Run inside the runner container:
  docker exec -e RUNNER_PROXY=... hackentry-runner python /app/probe_cf2.py [url] [x y]
"""
import asyncio
import os
import subprocess
import sys

from browser_use.browser import BrowserSession
from browser_use.browser.profile import BrowserProfile, ProxySettings

if not os.environ.get("DISPLAY"):
    subprocess.Popen(
        ["Xvfb", ":99", "-screen", "0", "1280x800x24", "-nolisten", "tcp"],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    os.environ["DISPLAY"] = ":99"

PROXY = os.environ.get("RUNNER_PROXY", "")
USER = os.environ.get("RUNNER_PROXY_USER", "")
PASS = os.environ.get("RUNNER_PROXY_PASS", "")

if PROXY and "@" in PROXY:
    scheme, rest = PROXY.split("://", 1)
    creds, hostport = rest.split("@", 1)
    USER, PASS = creds.split(":", 1)
    SERVER = f"{scheme}://{hostport}"
else:
    SERVER = PROXY


def challenged(title: str, state_l: str) -> bool:
    return (
        "just a moment" in title.lower()
        or "verify you are human" in state_l
        or "performing security" in state_l
        or "confirm you are human" in state_l
    )


async def click_at(session: BrowserSession, x: float, y: float) -> None:
    cdp = await session.get_or_create_cdp_session()
    client = cdp.cdp_client
    sid = cdp.session_id
    await client.send_raw(
        "Input.dispatchMouseEvent",
        {"type": "mouseMoved", "x": x, "y": y, "button": "none", "buttons": 0},
        session_id=sid,
    )
    await asyncio.sleep(0.4)
    await client.send_raw(
        "Input.dispatchMouseEvent",
        {"type": "mousePressed", "x": x, "y": y, "button": "left", "buttons": 1, "clickCount": 1},
        session_id=sid,
    )
    await asyncio.sleep(0.12)
    await client.send_raw(
        "Input.dispatchMouseEvent",
        {"type": "mouseReleased", "x": x, "y": y, "button": "left", "buttons": 0, "clickCount": 1},
        session_id=sid,
    )


async def main() -> None:
    await asyncio.sleep(1.0)

    profile = BrowserProfile(
        headless=False,
        window_size={"width": 1280, "height": 800},
        keep_alive=False,
        proxy=ProxySettings(server=SERVER, username=USER or None, password=PASS or None) if SERVER else None,
    )
    session = BrowserSession(browser_profile=profile)
    await session.start()
    await asyncio.sleep(1.0)

    args = sys.argv[1:]
    target = args[0] if args else "https://devpost.com/hackathons"
    # checkbox center from the rendered challenge layout (1280x800)
    cx, cy = (float(args[1]), float(args[2])) if len(args) == 3 else (213.0, 336.0)
    print(f"target={target} click=({cx},{cy})", flush=True)

    try:
        await session.navigate_to(target)
    except Exception as e:  # noqa: BLE001
        print("goto:", str(e)[:160])

    await asyncio.sleep(8)

    cleared = False
    for attempt in range(1, 4):
        try:
            title = await session.get_current_page_title() or ""
            state = await session.get_state_as_text() or ""
            state_l = state.lower()[:20000]
            cf = challenged(title, state_l)
            print(f"[attempt {attempt}] title={title!r} cf_challenge={cf}", flush=True)
            if not cf:
                cleared = True
                break

            print(f"[attempt {attempt}] clicking checkbox at ({cx},{cy})...", flush=True)
            await click_at(session, cx, cy)

            for wait in (10, 15):
                await asyncio.sleep(wait)
                title = await session.get_current_page_title() or ""
                state = await session.get_state_as_text() or ""
                state_l = state.lower()[:20000]
                cf = challenged(title, state_l)
                print(f"[attempt {attempt} +{wait}s] title={title!r} cf_challenge={cf} url={(await session.get_current_page_url())[:80]}", flush=True)
                if not cf:
                    cleared = True
                    break
            if cleared:
                break
        except Exception as e:  # noqa: BLE001
            print(f"[attempt {attempt}] error: {str(e)[:140]}", flush=True)
            break

    print("RESULT:", "CLEARED" if cleared else "STILL_BLOCKED", flush=True)

    try:
        await session.take_screenshot(path="/tmp/probe2-final.png")
        print("screenshot saved: /tmp/probe2-final.png", flush=True)
    except Exception as e:  # noqa: BLE001
        print("screenshot failed:", str(e)[:120])

    await session.stop()


asyncio.run(main())
