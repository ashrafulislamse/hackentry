"""Probe: what exit IP does the container browser really use?

Test A (default): browser -> proxy WITH credentials  -> expect SquidProxies exit (172.56.x.x)
Test B (--noauth): browser -> proxy WITHOUT creds    -> expect load failure if proxy enforces auth

Run inside the runner container:
  docker exec -e RUNNER_PROXY=... hackentry-runner python /app/probe_ip.py [--noauth]
"""
import asyncio
import os
import re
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

NOAUTH = "--noauth" in sys.argv

IP_RE = re.compile(r"\b(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\b")


async def main() -> None:
    await asyncio.sleep(1.0)

    use_user = None if NOAUTH else (USER or None)
    use_pass = None if NOAUTH else (PASS or None)
    profile = BrowserProfile(
        headless=False,
        window_size={"width": 1280, "height": 800},
        keep_alive=False,
        proxy=ProxySettings(server=SERVER, username=use_user, password=use_pass) if SERVER else None,
    )
    session = BrowserSession(browser_profile=profile)
    await session.start()
    await asyncio.sleep(1.0)

    print(f"mode={'NO-AUTH' if NOAUTH else 'WITH-AUTH'} server={SERVER}", flush=True)

    for url in ("https://api.ipify.org", "https://httpbin.org/ip"):
        try:
            await session.navigate_to(url)
        except Exception as e:  # noqa: BLE001
            print(f"{url} goto: {str(e)[:120]}", flush=True)
            continue
        got_ip = None
        for _ in range(4):
            await asyncio.sleep(4)
            try:
                text = await session.get_state_as_text()
                m = IP_RE.search(text or "")
                if m:
                    got_ip = m.group(1)
                    break
            except Exception as e:  # noqa: BLE001
                print(f"{url} state: {str(e)[:120]}", flush=True)
        title = ""
        try:
            title = await session.get_current_page_title() or ""
        except Exception:  # noqa: BLE001
            pass
        print(f"{url} -> ip={got_ip} title={title!r}", flush=True)

    await session.stop()


asyncio.run(main())
