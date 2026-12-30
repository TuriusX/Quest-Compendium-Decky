"""Ad blocking in the guide browser (Dec 4 2026): the REAL backend's AdBlocker against a real Chromium started with
debugging on, as Steam's browser is. A local page asks for an ad script and a normal one and has an ad box; with the
blocker attached, the ad request is refused and the box hidden, and YouTube pages are left alone.

    python tests/test_adblock.py        (skips without Chrome / Edge / Chromium)
"""
import asyncio, json, os, shutil, socket, subprocess, sys, tempfile, threading, time
from http.server import HTTPServer, SimpleHTTPRequestHandler

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "fakes"))
sys.path.insert(0, os.path.join(HERE, ".."))
import aiohttp
import main

passed = 0


def check(name, ok, detail=""):
    global passed
    if ok:
        passed += 1
        print("PASS  " + name)
    else:
        print("FAIL  " + name + ("   -> " + detail if detail else ""))
        sys.exitcode = 1
        os.environ["QC_FAILED"] = "1"


# ---- pure parts ----
check("web pages are blocked, YouTube and Steam's own pages aren't",
      main.ad_blocked_page("https://gamefaqs.gamespot.com/pc/1-baldurs-gate-3/faqs")
      and main.ad_blocked_page("https://bg3.wiki/wiki/Main_Page")
      and not main.ad_blocked_page("https://www.youtube.com/watch?v=x")
      and not main.ad_blocked_page("https://m.youtube.com/results?q=x")
      and not main.ad_blocked_page("https://store.steampowered.com/app/1086940")
      and not main.ad_blocked_page("https://steamloopback.host/index.html")
      and not main.ad_blocked_page("about:blank"))
check("watched pages: any web page incl. YouTube (zoom, typing), never Steam's own interface",
      main.watched_page("https://www.youtube.com/results?q=x") and main.watched_page("https://bg3.wiki/")
      and not main.watched_page("https://steamloopback.host/index.html") and not main.watched_page("https://store.steampowered.com/")
      and not main.watched_page("about:blank"))
pats = main.ad_block_patterns()
check("every ad host is blocked with its subdomains", "*://*.doubleclick.net/*" in pats and "*://doubleclick.net/*" in pats and len(pats) == 2 * len(main.AD_HOSTS))


# Watching a page mustn't make its process keep a copy of everything it loads (Dec 30 2026: a streaming video took about
# 190 MB more with DevTools' own limits).
class RecordingSocket:
    closed = False

    def __init__(self):
        self.sent = []

    async def send_str(self, text):
        self.sent.append(json.loads(text))

    def __aiter__(self):
        return self

    async def __anext__(self):
        raise StopAsyncIteration

    async def close(self):
        self.closed = True


async def attach_calls(url):
    ws = RecordingSocket()

    class Http:
        async def ws_connect(self, *_a, **_k):
            return ws

    b = main.AdBlocker()
    b._http = Http()
    await b._attach("t", "ws://page", url)
    return ws.sent


enables = [c["params"] for c in asyncio.run(attach_calls("https://www.youtube.com/watch?v=x")) if c["method"] == "Network.enable"]
check("a watched page's process keeps no copies of what it loads (a video would fill it)",
      enables == [{"maxTotalBufferSize": 0, "maxResourceBufferSize": 0}], str(enables))


def browser_path():
    for p in (shutil.which("chromium"), shutil.which("chromium-browser"), shutil.which("google-chrome"),
              r"C:\Program Files\Google\Chrome\Application\chrome.exe",
              r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"):
        if p and os.path.exists(p):
            return p
    return None


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    return port


PAGE = """<!doctype html><html><head><title>Guide</title></head><body>
<h1>Walkthrough</h1>
<ins class="adsbygoogle" style="display:block;width:300px;height:250px"></ins>
<input id="box" placeholder="Search this guide">
<script>
window.__r = {};
fetch('https://securepubads.g.doubleclick.net/tag/js/gpt.js', {mode: 'no-cors'}).then(() => __r.ad = 'loaded', (e) => __r.ad = 'blocked');
fetch('/ok.txt').then((r) => r.text()).then((t) => __r.own = t, () => __r.own = 'failed');
</script></body></html>"""


async def cdp_eval(session, ws_url, expr):
    async with session.ws_connect(ws_url, max_msg_size=0) as ws:
        await ws.send_str(json.dumps({"id": 1, "method": "Runtime.evaluate", "params": {"expression": expr, "returnByValue": True}}))
        async for m in ws:
            d = json.loads(m.data)
            if d.get("id") == 1:
                return d.get("result", {}).get("result", {}).get("value")


async def cdp_call(session, ws_url, method, params=None):
    async with session.ws_connect(ws_url, max_msg_size=0) as ws:
        await ws.send_str(json.dumps({"id": 1, "method": method, "params": params or {}}))
        async for m in ws:
            if json.loads(m.data).get("id") == 1:
                return


async def live_test(exe):
    site = tempfile.mkdtemp()
    with open(os.path.join(site, "index.html"), "w") as f:
        f.write(PAGE)
    with open(os.path.join(site, "ok.txt"), "w") as f:
        f.write("ok")
    web_port, dbg_port = free_port(), free_port()
    handler = lambda *a: SimpleHTTPRequestHandler(*a, directory=site)
    httpd = HTTPServer(("127.0.0.1", web_port), handler)
    SimpleHTTPRequestHandler.log_message = lambda *a: None
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    profile = tempfile.mkdtemp()
    proc = subprocess.Popen([exe, "--headless=new", f"--remote-debugging-port={dbg_port}", f"--user-data-dir={profile}",
                             "--no-first-run", "--no-default-browser-check", "--remote-allow-origins=*",
                             # GitHub's Ubuntu 24.04 runners don't let Chrome start its sandbox (this throwaway test
                             # browser only, in CI; the Deck's own browser is never started here).
                             *(["--no-sandbox"] if os.environ.get("CI") else []),
                             f"http://127.0.0.1:{web_port}/index.html"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    typed = []

    async def on_typing(url):
        typed.append(url)

    blocker = main.AdBlocker(base=f"http://127.0.0.1:{dbg_port}", interval=0.3, on_typing=on_typing)
    try:
        async with aiohttp.ClientSession() as http:
            page = None
            for _ in range(120 if os.environ.get("CI") else 60):
                try:
                    async with http.get(f"http://127.0.0.1:{dbg_port}/json") as r:
                        ts = await r.json(content_type=None)
                    page = next((t for t in ts if t.get("type") == "page" and "index.html" in t.get("url", "")), None)
                    if page:
                        break
                except Exception:
                    pass
                await asyncio.sleep(0.25)
            if not page:
                check("the test browser started", False)
                return
            ws_url = page["webSocketDebuggerUrl"]
            await asyncio.sleep(1.5)
            before = await cdp_eval(http, ws_url, "JSON.stringify(window.__r)")
            blocker.start()
            await asyncio.sleep(1.0)
            check("the blocker attaches to the web page", len(blocker.sessions) == 1, str(blocker.sessions.keys()))
            await cdp_call(http, ws_url, "Page.reload")
            await asyncio.sleep(2.5)
            after = json.loads(await cdp_eval(http, ws_url, "JSON.stringify(window.__r)") or "{}")
            hidden = await cdp_eval(http, ws_url, "getComputedStyle(document.querySelector('ins.adsbygoogle')).display")
            box = await cdp_eval(http, ws_url, "getComputedStyle(document.getElementById('box')).display")
            check("the ad request is refused (blocked by the client)", after.get("ad") == "blocked", f"before {before}, after {after}")
            check("the page's own requests still load", after.get("own") == "ok", str(after))
            check("the empty ad box is hidden, the page's own boxes aren't", hidden == "none" and box != "none", f"{hidden} / {box}")
            # The Guides tab's zoom (owner, Dec 4 2026: pages "super zoomed in and cramped"): now, after a reload, and back to 1.
            zoom = lambda: cdp_eval(http, ws_url, "document.documentElement.style.zoom")
            await blocker.set_zoom(0.7)
            await asyncio.sleep(0.5)
            now = await zoom()
            await cdp_call(http, ws_url, "Page.reload")
            await asyncio.sleep(2.0)
            reloaded = await zoom()
            await blocker.set_zoom(1)
            await asyncio.sleep(0.5)
            back = await zoom()
            await cdp_call(http, ws_url, "Page.reload")
            await asyncio.sleep(2.0)
            back_reloaded = await zoom()
            check("the Guides tab's zoom: now, on the next page, and back to 1 (also on the next page)",
                  now == "0.7" and reloaded == "0.7" and back == "" and back_reloaded == "", f"{now!r} {reloaded!r} {back!r} {back_reloaded!r}")
            # A text box tapped says so (the Guides tab then goes full screen for typing); one a page focuses itself doesn't.
            await cdp_eval(http, ws_url, "document.getElementById('box').focus(), 1")
            await asyncio.sleep(0.6)
            by_page = list(typed)
            await cdp_eval(http, ws_url, "document.getElementById('box').blur(), 1")
            r = json.loads(await cdp_eval(http, ws_url, "JSON.stringify(document.getElementById('box').getBoundingClientRect())"))
            x, y = r["x"] + 10, r["y"] + r["height"] / 2
            for kind in ("mousePressed", "mouseReleased"):
                await cdp_call(http, ws_url, "Input.dispatchMouseEvent", {"type": kind, "x": x, "y": y, "button": "left", "clickCount": 1})
            await asyncio.sleep(0.6)
            check("a tapped text box is reported (with the page), a box the page focuses by itself isn't",
                  by_page == [] and len(typed) == 1 and "index.html" in typed[0], f"{by_page} / {typed}")
            await cdp_eval(http, ws_url, "window.__f = 0; document.getElementById('box').addEventListener('focus', () => __f++), 1")
            again_ok = await blocker.refocus()
            await asyncio.sleep(0.4)
            check("full screen: the box is focused again", again_ok and await cdp_eval(http, ws_url, "__f") == 1, str(again_ok))
            # Stopping lets the page load ads again (nothing left behind).
            await blocker.stop()
            await cdp_call(http, ws_url, "Page.reload")
            await asyncio.sleep(2.5)
            again = json.loads(await cdp_eval(http, ws_url, "JSON.stringify(window.__r)") or "{}")
            check("stopped: nothing is blocked any more", again.get("ad") != "blocked" or not after, str(again))
    finally:
        await blocker.stop()
        proc.terminate()
        httpd.shutdown()


exe = browser_path()
if exe:
    asyncio.run(live_test(exe))
else:
    print("SKIP  no Chrome / Edge / Chromium for the live test")
print(f"\n{passed} passed")
sys.exit(1 if os.environ.get("QC_FAILED") else 0)
