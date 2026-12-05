"""The game's story (main.py Plugin.chronicle; the server's /api/chronicle): "Previously on…" writes through
/api/chronicle/previously with the device's time zone and gives the recap; the plain call asks whether it's open; a
guest or an account it isn't open to gets nothing."""
import asyncio
import os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "fakes"))
sys.path.insert(0, os.path.join(HERE, ".."))
try:
    import aiohttp  # noqa: F401
except ImportError:
    import types
    sys.modules["aiohttp"] = types.ModuleType("aiohttp")
if not hasattr(os, "getuid"):
    os.getuid = lambda: 1000
import main

results = []
def check(name, cond, detail=""):
    results.append(cond)
    print(("PASS  " if cond else "FAIL  ") + name + ("" if cond else f"  ({detail})"))

class FakePlugin(main.Plugin):
    def __init__(self, token="tok", status=200, data=None):
        self.token = token
        self.status = status
        self.data = data if data is not None else {"ok": True, "wrote": 2, "recap": "Jason fixed the house. Next: pick up Lucia.", "chapters": [{"id": "c1"}]}
        self.sent = []
    async def _account_token(self):
        return self.token
    async def _http(self, method, path, *, body=None, token=None, timeout_s=0):
        self.sent.append((method, path, body, token, timeout_s))
        return self.status, self.data

async def go():
    p = FakePlugin()
    r = await p.chronicle({"game": {"name": "Grand Theft Auto VI", "appId": 0}, "tz": "America/Chicago", "write": True})
    m, path, body, tok, timeout = p.sent[0]
    check("Previously on writes through the server", m == "POST" and path == "/api/chronicle/previously" and tok == "tok", p.sent)
    check("with the game and the time zone", body == {"game": {"name": "Grand Theft Auto VI", "appId": 0}, "tz": "America/Chicago"}, body)
    check("and time to write", timeout >= 120, timeout)
    check("the recap comes back", r["ok"] and r["recap"].startswith("Jason") and r["wrote"] == 2 and "chapters" not in r, r)

    q = FakePlugin(data={"ok": True, "on": True, "chapters": [], "pending": 3, "recap": ""})
    s = await q.chronicle({"game": {"name": "FINAL FANTASY VI", "appId": 382330}, "tz": "Europe/Berlin"})
    check("the plain call asks whether it's open", q.sent[0][0] == "GET" and q.sent[0][1].startswith("/api/chronicle?game=FINAL+FANTASY+VI&appId=382330&tz=Europe%2FBerlin"), q.sent)
    check("open, with the days waiting", s["on"] is True and s["pending"] == 3, s)

    g = FakePlugin(token=None)
    check("a guest gets nothing", (await g.chronicle({"game": {"name": "x"}, "write": True})) == {"ok": False, "guest": True, "on": False} and not g.sent)
    o = FakePlugin(status=403, data={"error": "Not available yet."})
    check("not open to the account: off", (await o.chronicle({"game": {"name": "x"}, "write": True})) == {"ok": False, "on": False, "reason": "off"})
    n = FakePlugin()
    check("no game: nothing sent", (await n.chronicle({"game": {}})) == {"ok": False, "on": False} and not n.sent)

asyncio.run(go())
print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
