"""Full answers on the Deck, streamed (Dec 12 2026, owner: "I like how the web app tells the player what its doing as its
searching for the answer"): the REAL plugin backend (main.py ask) against a fake server that answers like the real one
(/api/chat with stream: true: NDJSON step / searching / text lines, then "done"), and against one that doesn't stream
(a refused sign-in).  python test_ask_steps.py"""
import asyncio, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "fakes"))
sys.path.insert(0, os.path.join(HERE, ".."))
from aiohttp import web
import decky, main

PORT = 3124
seen = {}
results = []
def check(name, cond, detail=""):
    results.append(cond)
    print(("PASS  " if cond else "FAIL  ") + name + (f"   -> {detail}" if (detail and not cond) else ""))

async def chat(req):
    body = await req.json()
    seen["chat"] = body
    if body.get("question") == "refused":
        return web.json_response({"error": "Unauthorized: Missing or invalid token"}, status=403)
    if body.get("question") == "cut":
        resp = web.StreamResponse(headers={"Content-Type": "application/x-ndjson; charset=utf-8"})
        await resp.prepare(req)
        await resp.write((json.dumps({"t": "step", "text": "Checking the map"}) + "\n").encode())
        await resp.write_eof()
        return resp
    resp = web.StreamResponse(headers={"Content-Type": "application/x-ndjson; charset=utf-8"})
    await resp.prepare(req)
    lines = [{"t": "step", "text": "Checking Barcus's path"}, {"t": "searching"}, {"t": "step", "text": "Tracking Barcus's travels"},
             {"t": "text", "add": "He's in "}, {"t": "text", "add": "Westcliff."},
             {"t": "done", "status": 200, "text": "He's in Westcliff.", "modelUsed": "Pro", "answeredWith": "pro", "title": "Find Barcus", "nowGoal": True, "place": {"name":"Old camp"}, "placeRead":{"area":"Market"},
              "steps": [{"kind": "step", "text": "Go to Westcliff"}]}]
    if body.get('question') == 'Mark the missing button':
        lines[-1]['pointRequested']=True
    elif body.get('precision') and body.get('imageBase64'):
        lines[-1]['precision']={'still':True,'targets':[{'x':.67,'y':.31,'label':'Open gate'}]}
    for l in lines:
        await resp.write((json.dumps(l) + "\n").encode())
        await asyncio.sleep(0.02)
    await resp.write_eof()
    return resp

async def run():
    app = web.Application()
    app.router.add_post("/api/chat", chat)

    async def visual(req):
        seen["visual"] = await req.json()
        return web.json_response({"visual":{"kind":"video","actionStarts":{"0":31,"1":61}}})

    async def icon(req):
        return web.json_response({"key":"example","card":{"rid":"original","pic":"/api/wiki-pic/" + "a"*32}})

    app.router.add_post("/api/visual", visual)
    app.router.add_get("/api/worth/item", icon)
    runner = web.AppRunner(app)
    await runner.setup()
    await web.TCPSite(runner, "127.0.0.1", PORT).start()
    p = main.Plugin()
    await p._main()
    p.state["settings"]["api_base"] = f"http://127.0.0.1:{PORT}"

    decky.emitted.clear()
    r = await p.ask({"question": "Where is Barcus?", "game": {"name": "Fable"}, "language": "English", "answerModel": "pro", "checkedSteps": ["  Buy a  Memory Stone", "", None],
                    "objective": {"title":"Spell slots", "steps":[{"i": 2, "text":"Check spell slots"}]}})
    b = seen.get("chat", {})
    check("only checked tasks go to done and the active step keeps its original index",
          b.get("done") == ["Step: Buy a Memory Stone"] and b["objective"]["steps"] == [{"i":2,"text":"Check spell slots"}] and r.get("nowGoal") is True)
    check("screen location overrides the old area", r.get("place") == {"name":"Market","sure":True})
    check("the question goes streamed", b.get("stream") is True and b.get("question") == "Where is Barcus?" and b.get("activeGame", {}).get("name") == "Fable", b)
    ev = [e[1] for e in decky.emitted if e[0] == "qc_ask_step"]
    check("what it's doing reaches the panel, in order", ev == [{"text": "Checking Barcus's path"}, {"searching": True}, {"text": "Tracking Barcus's travels"}], ev)
    check("the finished answer comes back as before", r.get("ok") is True and r.get("text") == "He's in Westcliff." and r.get("answeredWith") == "pro"
          and r.get("title") == "Find Barcus", r)

    picks = main._steps_from({"steps":[{"kind":"step","text":"Take the silver key",
                                       "pick":{"name":"Silver Key","kind":"progression","effect":"Opens the gate","url":"untrusted"}}]})
    check("action items keep the effect but no arbitrary URL", picks[0]["pick"] == {
          "name":"Silver Key","kind":"progression","effect":"Opens the gate"})
    context = {"actions":["Unlock the gate", "Cross the bridge"], "completed":["Take the key"], "place":"Gate"}
    v = await p.visual({"game":"Example", "question":"Where now?", "answer":"Cross the bridge.",
                        "focus":dict(context,unrelated="excluded")})
    check("visual context reaches the server and offsets return", seen["visual"].get("focus")==context
          and v["visual"]["actionStarts"]["1"] == 61)
    ic = await p.step_icon("Example", 192, "Silver Key")
    check("inventory icon uses the app image route", ic.get("card",{}).get("pic")==
          f"http://127.0.0.1:{PORT}/api/wiki-pic/"+"a"*32)

    await p.ask({"question":"gear", "quick":"gear", "game":{"name":"Example Collection"},
                 "installment":"Example II", "place":{"name":"  Harbor  ","confirmed":True}})
    check("area and chosen game survive the bridge", seen["chat"].get("place")=={"name":"Harbor","confirmed":True}
          and seen["chat"].get("installment")=="Example II")
    await p.ask({"question":"gear", "quick":"gear", "generalAdvice":True})
    check("general advice is explicit", seen["chat"].get("generalAdvice") is True)
    async def preview_capture():
        return {"ok":True,"mime":"image/jpeg","b64":"c2FtcGxl"}
    p._capture=preview_capture
    r=await p.ask({"question":"Which gate?", "includeScreenshot":True})
    check("single screenshot and streamed precision data without legacy checks",r.get("precision")==[{'x':.67,'y':.31,'label':'Open gate'}]
        and r.get("shot")==seen['chat'].get("imageBase64") and not r.get("points"))
    r=await p.ask({"question":"Mark the missing button", "includeScreenshot":True})
    check("requested but ambiguous keeps the answer without a screenshot", r.get("pointRequested") and r.get("text") and not r.get("shot"))
    r=await p.ask({"question":"Mark the missing button"})
    check("no marker message without an attached frame", not r.get("pointRequested"))
    async def fail_capture():
        return {"ok":False,"error":"capture unavailable"}
    p._capture = fail_capture
    before = seen["chat"]
    r = await p.ask({"question":"where now?", "requireArea":True,"includeScreenshot":True})
    check("a failed capture asks locally without sending", r.get("needsArea") and seen["chat"] is before)
    r = await p.ask({"question": "refused", "language": "English"})
    check("a refused question (not streamed) reads as before", r.get("ok") is False and "Unauthorized" in str(r.get("error")), r)

    r = await p.ask({"question": "cut", "language": "English"})
    check("a stream that stops before the answer is an error, not a blank answer", r.get("ok") is False and "stopped" in str(r.get("error")), r)

    await runner.cleanup()
    print(f"\n{sum(results)}/{len(results)} passed")
    sys.exit(0 if all(results) else 1)

asyncio.run(run())
