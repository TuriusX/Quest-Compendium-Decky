"""Talk on the Deck (Dec 1 2026): the REAL plugin backend (main.py talk / speak / save_talk) against a fake server that
answers like the real one (/api/chat with chat + stream: NDJSON lines; /api/tts; the 429 Talk limit).  python test_talk.py"""
import asyncio, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "fakes"))
sys.path.insert(0, os.path.join(HERE, ".."))
from aiohttp import web
import decky, main

PORT = 3123
seen = {}
results = []
def check(name, cond, detail=""):
    results.append(cond)
    print(("PASS  " if cond else "FAIL  ") + name + (f"   -> {detail}" if (detail and not cond) else ""))

async def chat(req):
    body = await req.json()
    seen["chat"] = body
    if body.get("question") == "tell me more":
        return web.json_response({"text": "", "deeper": "Where is the Elixir in Final Fantasy VI and how do I get it?", "talkLeft": 10})
    if body.get("question") == "limit":
        return web.json_response({"text": "You've used today's 12 Talk replies.", "talkLimit": True, "talkLeft": 0}, status=429)
    resp = web.StreamResponse(headers={"Content-Type": "application/x-ndjson; charset=utf-8"})
    await resp.prepare(req)
    lines = [{"t": "heard", "text": "where is the elixir"}, {"t": "text", "add": "In the house "}, {"t": "text", "add": "south of the inn."},
             {"t": "done", "status": 200, "text": "In the house south of the inn.", "talkLeft": 11, "heard": "where is the elixir", "chat": True}]
    for l in lines:
        await resp.write((json.dumps(l) + "\n").encode())
        await asyncio.sleep(0.02)
    await resp.write_eof()
    return resp

async def tts(req):
    body = await req.json()
    seen["tts"] = body
    return web.json_response({"audioBase64": "UklGRg==", "mimeType": "audio/wav", "voice": "Puck"})

async def run():
    app = web.Application()
    app.router.add_post("/api/chat", chat)
    app.router.add_post("/api/tts", tts)
    runner = web.AppRunner(app)
    await runner.setup()
    await web.TCPSite(runner, "127.0.0.1", PORT).start()
    p = main.Plugin()
    await p._main()
    p.state["settings"]["api_base"] = f"http://127.0.0.1:{PORT}"

    r = await p.talk({"id": "dk1", "audio": "data:audio/wav;base64,AAAA", "game": {"name": "FINAL FANTASY VI", "appId": 1173820},
                      "history": [{"role": "user", "text": "hi"}, {"role": "assistant", "text": "hello"}], "immersive": True, "language": "English"})
    b = seen.get("chat", {})
    check("Talk asks the server as the desktop's Talk does", b.get("chat") is True and b.get("stream") is True and b.get("aiMode") == "roleplay"
          and b.get("answerModel") == "fast" and b.get("audioBase64", "").startswith("data:audio/") and b.get("activeGame", {}).get("name") == "FINAL FANTASY VI"
          and len(b.get("history", [])) == 2 and b.get("markers") is False and b.get("deeperOk") is True, b)
    check("the finished reply, what was heard and the Talk count come back", r.get("ok") and r.get("text") == "In the house south of the inn."
          and r.get("heard") == "where is the elixir" and r.get("talkLeft") == 11, r)
    ev = [e[1] for e in decky.emitted if e[0] == "qc_talk"]
    check("the words reach the panel while they're written", [e.get("t") for e in ev] == ["heard", "text", "text"]
          and ev[-1].get("text") == "In the house south of the inn." and all(e.get("id") == "dk1" for e in ev), ev)

    # Talk sees the screen while a game runs: the screenshot goes with the turn, flagged for the server.
    async def fake_capture():
        return {"ok": True, "mime": "image/jpeg", "b64": "AAAA"}
    p._capture = fake_capture
    await p.talk({"id": "dk9", "text": "who is this", "game": {"name": "FINAL FANTASY VI", "appId": 1173820}, "history": [], "screen": True})
    b = seen.get("chat", {})
    check("with a game running, the screenshot goes with Talk, flagged", b.get("imageBase64") == "data:image/jpeg;base64,AAAA" and b.get("talkScreen") is True, {k: b.get(k) for k in ("imageBase64", "talkScreen")})
    await p.talk({"id": "dk10", "text": "best relic for sabin", "game": None, "history": [], "screen": True})
    b = seen.get("chat", {})
    check("no game: no screenshot", "imageBase64" not in b and "talkScreen" not in b, b)

    r = await p.talk({"id": "dk4", "text": "tell me more", "game": None, "history": []})
    check("\"tell me more\" comes back as the question for a full answer, with no words", r.get("ok") is True and r.get("text") == ""
          and r.get("deeper") == "Where is the Elixir in Final Fantasy VI and how do I get it?" and r.get("talkLeft") == 10, r)

    r = await p.talk({"id": "dk2", "text": "limit", "game": None, "history": []})
    check("out of Talk replies: not ok, the limit and its message", r.get("ok") is False and r.get("limit") is True and "Talk replies" in (r.get("error") or ""), r)

    r = await p.talk({"id": "dk3", "text": "", "history": []})
    check("nothing said: refused without asking the server", r.get("ok") is False)

    r = await p.speak({"text": "In the house south of the inn.", "game": "FINAL FANTASY VI", "immersive": True})
    check("a sentence comes back as audio to play, in the narrator's voice", r.get("ok") and r.get("audio", "").startswith("data:audio/wav;base64,")
          and seen.get("tts", {}).get("style") == "immersive" and seen["tts"].get("game") == "FINAL FANTASY VI" and seen["tts"].get("stream") is False, (r, seen.get("tts")))

    r = await p.save_talk({"game": {"name": "FINAL FANTASY VI"}, "messages": [{"id": "dk1-q", "role": "user", "text": "x", "timestamp": 1}]})
    check("a guest's Talk stays on the Deck", r.get("ok") is False and r.get("guest") is True, r)
    await runner.cleanup()

asyncio.run(run())
print(f"\n{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
