"""The game quieter on the Deck (Dec 1 2026): the REAL plugin backend's game_quiet with pactl stood in for (what it
runs is recorded, and `list sink-inputs` answers like PipeWire does).  python test_quiet.py"""
import asyncio, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "fakes"))
sys.path.insert(0, os.path.join(HERE, ".."))
import main

LIST = """Sink Input #57
\tDriver: PipeWire
\tVolume: front-left: 65536 / 100% / 0.00 dB,   front-right: 65536 / 100% / 0.00 dB
\t        balance 0.00
\tProperties:
\t\tapplication.name = "steamwebhelper"
\t\tapplication.process.binary = "steamwebhelper"
Sink Input #61
\tDriver: PipeWire
\tVolume: front-left: 52429 / 80% / -5.81 dB,   front-right: 52429 / 80% / -5.81 dB
\tProperties:
\t\tapplication.name = "FF6.exe"
\t\tapplication.process.binary = "wine64-preloader"
Sink Input #63
\tVolume: mono: 65536 / 100% / 0.00 dB
\tProperties:
\t\tapplication.name = "Spotify"
\t\tapplication.process.binary = "spotify"
"""
results = []
def check(name, cond, detail=""):
    results.append(cond)
    print(("PASS  " if cond else "FAIL  ") + name + (f"   -> {detail}" if (detail and not cond) else ""))

async def run():
    p = main.Plugin()
    await p._main()
    ran = []
    def fake(*args):
        ran.append(args)
        return (0, LIST) if args[:2] == ("list", "sink-inputs") else (0, "")
    p._pactl = fake
    s = main.parse_sink_inputs(LIST)
    check("pactl's list read: index, volume, program", [(x["index"], x["volume"], x["binary"]) for x in s] == [(57, 65536, "steamwebhelper"), (61, 52429, "wine64-preloader"), (63, 65536, "spotify")], s)
    r = await p.game_quiet(True)
    sets = [a for a in ran if a[0] == "set-sink-input-volume"]
    check("every stream but Steam's own goes to 30% of its volume", r["ok"] and sets == [("set-sink-input-volume", "61", "15728"), ("set-sink-input-volume", "63", "19660")], sets)
    ran.clear()
    await p.game_quiet(True)
    sets = [a for a in ran if a[0] == "set-sink-input-volume"]
    check("quieter twice is still 30% of the original, not 9%", sets == [("set-sink-input-volume", "61", "15728"), ("set-sink-input-volume", "63", "19660")], sets)
    check("what to put back is kept on disk (a crash mid-Talk)", main._read_json(main.SETTINGS_PATH).get("quieted") == {"61": 52429, "63": 65536})
    ran.clear()
    r = await p.game_quiet(False)
    check("back exactly where each was", r["ok"] and ran == [("set-sink-input-volume", "61", "52429"), ("set-sink-input-volume", "63", "65536")], ran)
    check("nothing left to put back", not p.state.get("quieted"))
    # A plugin that stopped mid-Talk: its next start puts the volumes back.
    await p.game_quiet(True)
    q = main.Plugin()
    ran.clear()
    q._pactl = fake
    orig = main.Plugin._pactl
    main.Plugin._pactl = lambda self, *a: fake(*a)
    try:
        await q._main()
    finally:
        main.Plugin._pactl = orig
    check("the next start restores what a stopped plugin left quiet", ("set-sink-input-volume", "61", "52429") in ran and not q.state.get("quieted"), ran)
    p._pactl = lambda *a: (127, "pactl not found")
    r = await p.game_quiet(True)
    check("no pactl: says so, changes nothing", r["ok"] is False and "pactl" in r["error"], r)

asyncio.run(run())
print(f"\n{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
