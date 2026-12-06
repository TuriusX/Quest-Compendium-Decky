"""Delete this playthrough (main.py Plugin.erase_game; the server's /api/account/erase-game, owner Dec 6 2026): a linked
Deck asks the server to take it off the account and forgets the game's "Where was I?"; offline, the request waits and
is sent the next time the account is read (with the time it was deleted); a guest's is on this Deck only. account_turns
passes on when the game was deleted elsewhere."""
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
    def __init__(self, token="tok", status=200, linked=True, data=None):
        self.token = token
        self.status = status
        self.data = data if data is not None else {"ok": True}
        self.state = {"auth": {"x": 1} if linked else None, "recaps": {"steam:1173820": {"title": "South Figaro"}, "steam:1": {"title": "Other"}}}
        self.sent = []
        self.saved = 0
    def _save(self):
        self.saved += 1
    async def _account_token(self):
        return self.token
    async def _http(self, method, path, *, body=None, token=None, timeout_s=0):
        self.sent.append((method, path, body, token))
        return self.status, self.data

async def go():
    p = FakePlugin()
    r = await p.erase_game({"game": {"name": "  FINAL FANTASY VI ", "appId": 1173820}, "gameKey": "steam:1173820"})
    m, path, body, tok = p.sent[0]
    check("sent to the server's erase", m == "POST" and path == "/api/account/erase-game" and tok == "tok", p.sent)
    check("with the game and when it was deleted", body["game"] == {"name": "FINAL FANTASY VI", "appId": 1173820} and body["at"] > 1_700_000_000_000, body)
    check("done on the account", r == {"ok": True, "account": True}, r)
    check("its Where was I? forgotten, the others kept", "steam:1173820" not in p.state["recaps"] and "steam:1" in p.state["recaps"] and p.saved, p.state)

    off = FakePlugin(status=0)
    r = await off.erase_game({"game": {"name": "Elden Ring"}, "gameKey": "steam:1"})
    check("offline: gone from the Deck, waiting for the account", r == {"ok": True, "account": False} and len(off.state["eraseQueue"]) == 1, r)
    at = off.state["eraseQueue"][0]["at"]
    off.status, off.data, off.sent = 200, {"ok": True, "turns": [], "talk": [], "erasedAt": at}, []
    t = await off.account_turns({"game": {"name": "Elden Ring", "appId": 0}})
    check("sent the next time the account is read, with its time", off.sent[0][1] == "/api/account/erase-game" and off.sent[0][2]["at"] == at and off.state["eraseQueue"] == [], off.sent)
    check("account_turns passes on when it was deleted", t.get("erasedAt") == at, t)

    g = FakePlugin(token=None, linked=False)
    r = await g.erase_game({"game": {"name": "Hades"}, "gameKey": "steam:2"})
    check("a guest's: this Deck only, nothing sent", r == {"ok": True, "guest": True} and not g.sent, r)
    n = FakePlugin()
    check("no game: nothing", (await n.erase_game({"game": {}})) == {"ok": False} and not n.sent)

asyncio.run(go())
print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
