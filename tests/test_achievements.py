"""Achievement help on the Deck (Dec 2 2026): the REAL plugin backend reads a game's achievements and the player's
unlocks from Steam's own files (binary KeyValues), built here the way Steam writes them.  python test_achievements.py"""
import os, struct, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "fakes"))
sys.path.insert(0, os.path.join(HERE, ".."))
import main

results = []
def check(name, cond, detail=""):
    results.append(cond)
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"  -> {detail}"))

def kv(d):
    """A dict as Steam's binary KeyValues (objects, strings, int32)."""
    out = b""
    for k, v in d.items():
        name = k.encode() + b"\x00"
        if isinstance(v, dict):
            out += b"\x00" + name + kv(v) + b"\x08"
        elif isinstance(v, int):
            out += b"\x02" + name + struct.pack("<i", v)
        else:
            out += b"\x01" + name + str(v).encode() + b"\x00"
    return out

APP = 4242
ACCOUNT_64 = 76561197960265728 + 1234
schema = {str(APP): {"gamename": "Test Game", "version": "3", "stats": {
    "1": {"type": "ACHIEVEMENTS", "id": "1", "bits": {
        "0": {"name": "ACH_FIRST", "bit": 0, "display": {"name": {"english": "First Steps", "german": "Erste Schritte"}, "desc": {"english": "Finish the tutorial."}, "hidden": 0}},
        "1": {"name": "ACH_SECRET", "bit": 1, "display": {"name": {"english": "Secret Room"}, "desc": {"english": "Find it."}, "hidden": 1}},
        "2": {"name": "ACH_LAST", "bit": 2, "display": {"name": {"english": "The End"}, "desc": {"english": "Beat the game."}, "hidden": 0}},
    }},
    "2": {"type": "1", "name": "kills"},  # an ordinary stat, not achievements
}}}
mine = {"cache": {"crc": 1, "1": {"data": 0b101, "AchievementTimes": {"0": 1700000000, "2": 1700000500}}, "2": {"data": 99}}}

root = tempfile.mkdtemp()
os.makedirs(os.path.join(root, "appcache", "stats"))
os.makedirs(os.path.join(root, "config"))
open(os.path.join(root, "appcache", "stats", f"UserGameStatsSchema_{APP}.bin"), "wb").write(kv(schema) + b"\x08")
open(os.path.join(root, "appcache", "stats", f"UserGameStats_1234_{APP}.bin"), "wb").write(kv(mine) + b"\x08")
open(os.path.join(root, "config", "loginusers.vdf"), "w").write(
    '"users"\n{\n\t"76561197960265729"\n\t{\n\t\t"MostRecent"\t\t"0"\n\t}\n\t"%d"\n\t{\n\t\t"MostRecent"\t\t"1"\n\t}\n}\n' % ACCOUNT_64)

check("the signed-in account comes from loginusers.vdf (MostRecent)", main.steam_account_id(root) == "1234", main.steam_account_id(root))
r = main.local_achievements(APP, root)
check("every achievement, in English, ordinary stats left out", r and [a["name"] for a in r["list"]] == ["First Steps", "Secret Room", "The End"], r)
check("unlocks read from the bits", r and r["unlocked"] == ["First Steps", "The End"], r and r["unlocked"])
check("hidden kept", r and r["list"][1]["hidden"] is True and r["list"][0]["hidden"] is False, r)
check("a game never played here: None", main.local_achievements(999, root) is None)
check("no Steam folder: None", main.local_achievements(APP, None) is None)

# Another account signed in (never played it): everything locked, the list still there.
open(os.path.join(root, "config", "loginusers.vdf"), "w").write('"users"\n{\n\t"%d"\n\t{\n\t\t"MostRecent"\t\t"1"\n\t}\n}\n' % (ACCOUNT_64 + 1))
r2 = main.local_achievements(APP, root)
check("another account: the list, nothing unlocked", r2 and len(r2["list"]) == 3 and r2["unlocked"] == [], r2)

# A damaged schema file is skipped, never raised.
open(os.path.join(root, "appcache", "stats", f"UserGameStatsSchema_{APP}.bin"), "wb").write(b"\x00bro")
check("a damaged file: None, no crash", main.local_achievements(APP, root) is None)

print(f"\n{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
