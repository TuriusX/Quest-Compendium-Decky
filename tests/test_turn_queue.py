"""Audit B9 (Dec 14 2026): a question the Deck couldn't save to the account (main.py Plugin.save_turn) waits on the Deck
and is sent the next time the account is read or a question saved, so the desktop and web apps get it too; one the
server refuses for good is let go; deleting the playthrough drops its waiting questions; a guest's never leave the Deck."""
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
    def __init__(self, token="tok", linked=True):
        self.token = token
        self.status = 200
        self.state = {"auth": {"x": 1} if linked else None}
        self.sent = []
        self.saved = 0
    def _save(self):
        self.saved += 1
    async def _account_token(self):
        return self.token
    async def _http(self, method, path, *, body=None, token=None, timeout_s=0):
        self.sent.append((path, body))
        if path == "/api/account/turns":
            return 200, {"turns": []}
        return self.status, ({"ok": True} if self.status == 200 else {"error": "x"})

def turn(i, game="FINAL FANTASY VI"):
    return {"game": {"name": game, "appId": 0}, "turn": {"id": f"t{i}", "q": f"q{i}", "at": i, "answer": "a"}, "place": None}

def run(c):
    return asyncio.run(c)

# Offline: kept, then sent (oldest first) when the account is read.
p = FakePlugin()
p.status = 0
r = run(p.save_turn(turn(1)))
check("offline: not saved, kept on the Deck", r == {"ok": False, "queued": True} and len(p.state["turnQueue"]) == 1, r)
run(p.save_turn(turn(2)))
check("a second one waits behind it", [x["turn"]["id"] for x in p.state["turnQueue"]] == ["t1", "t2"])
p.status = 200
p.sent.clear()
run(p.account_turns({"game": {"name": "FINAL FANTASY VI"}}))
saves = [b["turn"]["id"] for path, b in p.sent if path == "/api/account/turn"]
check("back online: sent oldest first before the account is read", saves == ["t1", "t2"] and p.sent[-1][0] == "/api/account/turns", p.sent)
check("and then no longer waiting", p.state["turnQueue"] == [])

# The next save sends what waits first.
p = FakePlugin()
p.state["turnQueue"] = [turn(1)]
run(p.save_turn(turn(2)))
check("a new save sends the waiting one first", [b["turn"]["id"] for _, b in p.sent] == ["t1", "t2"] and p.state["turnQueue"] == [])

# Refused for good (a bad request): let go, not kept forever.
p = FakePlugin()
p.status = 400
r = run(p.save_turn(turn(1)))
check("a refused question isn't kept", r == {"ok": False} and not p.state.get("turnQueue"), r)

# Signed in but the token can't be had (offline): kept.
p = FakePlugin(token=None)
r = run(p.save_turn(turn(1)))
check("no token for a moment: kept", r.get("queued") and len(p.state["turnQueue"]) == 1 and not p.sent, r)

# The same question twice is kept once; at most TURN_QUEUE_MAX, newest kept.
p = FakePlugin()
p.status = 503
run(p.save_turn(turn(1)))
run(p.save_turn(turn(1)))
check("one copy per question", len(p.state["turnQueue"]) == 1)
for i in range(2, main.TURN_QUEUE_MAX + 6):
    run(p.save_turn(turn(i)))
q = p.state["turnQueue"]
check("at most %d kept, the newest" % main.TURN_QUEUE_MAX, len(q) == main.TURN_QUEUE_MAX and q[-1]["turn"]["id"] == f"t{main.TURN_QUEUE_MAX + 5}")

# Deleting the playthrough: its waiting questions go too, other games' stay.
p = FakePlugin()
p.state["turnQueue"] = [turn(1), turn(2, "Hollow Knight"), turn(3, "final  fantasy vi")]
run(p.erase_game({"game": {"name": "FINAL FANTASY VI", "appId": 0}, "gameKey": "name:ff6"}))
check("delete this playthrough drops its waiting questions", [x["turn"]["id"] for x in p.state["turnQueue"]] == ["t2"], p.state["turnQueue"])

# Still offline: the first waiting one fails and the rest aren't tried (one timeout, not twenty).
p = FakePlugin()
p.status = 0
p.state["turnQueue"] = [turn(1), turn(2), turn(3)]
run(p.account_turns({"game": {"name": "FINAL FANTASY VI"}}))
check("still offline: one try, all still waiting", [path for path, _ in p.sent].count("/api/account/turn") == 1 and len(p.state["turnQueue"]) == 3, p.sent)

# A guest: nothing kept, nothing sent.
p = FakePlugin(linked=False)
r = run(p.save_turn(turn(1)))
check("a guest's question stays on this Deck only", r == {"ok": False, "guest": True} and not p.sent and not p.state.get("turnQueue"), r)

print(f"\n{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
