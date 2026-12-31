"""Audit B9 (Dec 14 2026): a question the Deck couldn't save to the account (main.py Plugin.save_turn) waits on the Deck
and is sent the next time the account is read or a question saved, so the desktop and web apps get it too; one the
server refuses for good is let go; deleting the playthrough drops its waiting questions; a guest's stay on the Deck until they link an account, then go to it
(Dec 31 2026)."""
import asyncio
import json, os, sys, time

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

# A guest: kept on this Deck, nothing sent.
p = FakePlugin(linked=False)
r = run(p.save_turn(turn(1)))
check("a guest's question stays on this Deck only", r == {"ok": False, "guest": True} and not p.sent and not p.state.get("turnQueue"), r)

def guest_turn(i, game="FINAL FANTASY VI"):
    t = turn(i, game)
    t["turn"].update(at=int(time.time() * 1000) - 100000 + i, companionNow=True, steps=[{"kind": "step", "text": f"s{i}"}])
    return t
def tick(i, done=True):
    return {"mid": f"dt{i}-q", "index": 0, "text": f"s{i}", "done": done}
def ids(rows):
    return [x["turn"]["id"] for x in rows or []]

class LinkingPlugin(FakePlugin):
    """A guest who links: the server's answers to the link check, then saving."""
    def __init__(self):
        super().__init__(linked=False)
        self.pending_link = {"deviceCode": "c", "expiresAt": time.time() + 600}
    def _funnel_soon(self, step):
        pass
    async def _http(self, method, path, *, body=None, token=None, timeout_s=0):
        if path == "/api/device/poll":
            return 200, {"status": "linked", "idToken": "tok", "email": "x"}
        return await super()._http(method, path, body=body, token=token, timeout_s=timeout_s)

p = FakePlugin(linked=False)
for i in (1, 2):
    run(p.save_turn(guest_turn(i)))
run(p.save_turn(guest_turn(2)))
run(p.save_turn(guest_turn(3, "Hollow Knight")))
check("a guest's questions are kept on the Deck, one copy each, and nothing is sent", ids(p.state["guestTurns"]) == ["t1", "t2", "t3"] and not p.sent)
check("a guest's ticked step is kept", run(p.guest_step(tick(1))) and not run(p.guest_step(tick(9))))
back = run(p.guest_turns({"game": {"name": "Final  Fantasy VI"}}))
check("shown again after a restart: this game's only, with the ticks", [(t["mid"], t["answer"], t["doneSteps"]) for t in back["turns"]] == [("dt1-q", "a", [0]), ("dt2-q", "a", [])], back)
json.dumps(p.state)
run(p.guest_step(tick(1, False)))
check("unticked again", run(p.guest_turns({"game": {"name": "FINAL FANTASY VI"}}))["turns"][0]["doneSteps"] == [])
run(p.erase_game({"game": {"name": "FINAL FANTASY VI", "appId": 0}, "gameKey": "x"}))
check("delete this playthrough drops a guest's too", ids(p.state["guestTurns"]) == ["t3"])
p.state["guestTurns"][0]["turn"]["at"] = 5
check("old ones aren't shown", run(p.guest_turns({"game": {"name": "Hollow Knight"}}))["turns"] == [])
for i in range(main.GUEST_TURNS_MAX + 5):
    run(p.save_turn(guest_turn(i)))
check("only the newest are kept", len(p.state["guestTurns"]) == main.GUEST_TURNS_MAX and ids(p.state["guestTurns"])[-1] == f"t{main.GUEST_TURNS_MAX + 4}")

async def link(p):
    r = await p.poll_link()
    for t in asyncio.all_tasks() - {asyncio.current_task()}:
        await t
    return r
def guest():
    p = LinkingPlugin()
    for x in (guest_turn(1), guest_turn(2), guest_turn(3, "Hollow Knight")):
        run(p.save_turn(x))
    run(p.guest_step(tick(2)))
    return p
p = guest()
r = run(link(p))
sent = [b for path, b in p.sent if path == "/api/account/turn"]
check("linking sends the guest's questions to the account, oldest first", r["status"] == "linked" and ids(sent) == ["t1", "t2", "t3"] and not p.state["turnQueue"], p.sent)
check("and they're no longer kept as a guest's", "guestTurns" not in p.state and not run(p.guest_turns({"game": {"name": "Hollow Knight"}}))["turns"])
check("only what the account takes is sent", all("ticks" not in b and "progress" not in b for b in sent))
check("an old question never becomes the current task", [b["turn"]["companionNow"] for b in sent] == [False, False, True])
check("the ticked steps wait to be synced after them", p.state["auth"]["stepQueue"] == [{"game": {"name": "FINAL FANTASY VI", "appId": 0}, "edit": tick(2)}])
p = guest()
p.status = 0
run(link(p))
check("offline just after linking: nothing lost, all wait", ids(p.state["turnQueue"]) == ["t1", "t2", "t3"])
p.status = 200
run(p.save_turn(guest_turn(4)))
check("and go with the next save", ids([b for path, b in p.sent if path == "/api/account/turn"])[-4:] == ["t1", "t2", "t3", "t4"] and not p.state["turnQueue"])
# An answer that arrives after the panel's account was signed out isn't the guest's to keep.
p = FakePlugin(linked=False)
run(p.save_turn({**guest_turn(1), "session": "gone"}))
check("a signed-out account's late answer isn't kept", not p.state.get("guestTurns"))

print(f"\n{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
