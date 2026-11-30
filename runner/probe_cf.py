"""Probe: does the Cloudflare challenge auto-clear through the proxy?

Uses browser-use's BrowserSession directly (no Agent, no LLM) to load a URL
through the configured proxy and watch whether the CF interstitial clears.
Run inside the runner container:
  docker exec -e RUNNER_PROXY=... hackentry-runner python /app/probe_cf.py [url]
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


async def main() -> None:
    if not os.environ.get("DISPLAY_SET_BEFORE"):
        await asyncio.sleep(1.0)  # give a freshly spawned Xvfb a moment

    profile = BrowserProfile(
        headless=False,
        window_size={"width": 1280, "height": 800},
        keep_alive=False,
        proxy=ProxySettings(server=SERVER, username=USER or None, password=PASS or None) if SERVER else None,
    )
    session = BrowserSession(browser_profile=profile)
    await session.start()
    await asyncio.sleep(1.0)

    target = sys.argv[1] if len(sys.argv) > 1 else "https://devpost.com/hackathons"
    try:
        await session.navigate_to(target)
    except Exception as e:  # noqa: BLE001
        print("goto:", str(e)[:160])

    cf = False
    for i in range(6):  # ~60s of observation
        await asyncio.sleep(10)
        try:
            title = await session.get_current_page_title()
            url = await session.get_current_page_url()
            state = await session.get_state_as_text()
            state_l = state.lower()[:20000]
            cf = (
                "verify you are human" in state_l
                or "performing security" in state_l
                or "just a moment" in state_l
                or "challenge" in state_l
            )
            print(f"[{(i + 1) * 10}s] title={title!r} cf_challenge={cf} url={url[:80]}")
            if not cf:
                break
        except Exception as e:  # noqa: BLE001
            print(f"[{(i + 1) * 10}s] error: {str(e)[:140]}")
            break

    try:
        await session.take_screenshot(path="/tmp/probe-final.png")
        print("screenshot saved: /tmp/probe-final.png")
    except Exception as e:  # noqa: BLE001
        print("screenshot failed:", str(e)[:120])

    await session.stop()


asyncio.run(main())
