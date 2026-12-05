"""From install to first question (main.py funnel_init / funnel_on_open / Plugin.funnel_step): the install's record,
the steps the panel opening sends, and each step sent once, with the linked account's token only."""
import asyncio
import time, os, sys, tempfile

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

# A new install: an id, today, not from before.
st = {}
f = main.funnel_init(st, False, "2026-12-04")
check("new install gets an id", len(f["id"]) == 36 and f["first"] == "2026-12-04" and f["existing"] is False)
check("the record is kept", main.funnel_init(st, True, "2026-12-09")["id"] == f["id"])
check("an install from before says so", main.funnel_init({}, True, "2026-12-04")["existing"] is True)
check("opening the first time: open", main.funnel_on_open(f, "2026-12-04") == ["open"])
f["steps"]["open"] = 1
check("same day again: nothing", main.funnel_on_open(f, "2026-12-04") == [])
check("a later day: returned", main.funnel_on_open(f, "2026-12-06") == ["returned"])

# The backend sends each step once; the token only for a linked account.
class FakePlugin(main.Plugin):
    def __init__(self, auth=None):
        self.state = {"funnel": {"id": "00000000-0000-4000-8000-000000000001", "first": time.strftime("%Y-%m-%d"), "existing": False, "steps": {}}, "auth": auth}  # today: the clock is real here
        self._funnel_sending = set()
        self.sent = []
    async def _http(self, method, path, *, body=None, token=None, timeout_s=0):
        self.sent.append((path, body["step"], token, body["app"]))
        return 200, {"ok": True}
    def _save(self):
        pass

async def go():
    p = FakePlugin()
    await p.funnel_step("question")
    await p.funnel_step("question")
    check("a step is sent once", [s[1] for s in p.sent] == ["question"], p.sent)
    check("as the Deck, without a token for a guest", p.sent[0][2] is None and p.sent[0][3] == "deck" and p.sent[0][0] == "/api/funnel")
    check("an unknown step is not sent", (await p.funnel_step("hack")) is False and len(p.sent) == 1)
    q = FakePlugin(auth={"idToken": "tok"})
    await q.funnel_opened()
    check("opened: open, with the linked account's token", q.sent == [("/api/funnel", "open", "tok", "deck")], q.sent)

asyncio.run(go())
print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
