import asyncio, os, sys, types
sys.path[:0] = [os.path.join(os.path.dirname(__file__), 'fakes'),os.path.join(os.path.dirname(__file__), '..')]
try:
    import aiohttp
except ImportError:
    sys.modules['aiohttp']=types.ModuleType('aiohttp')
if not hasattr(os,'getuid'):
    os.getuid=lambda:1000
import main

class Preview(main.Plugin):
    def __init__(self):
        self.state={'auth':{'progressSession':'test'}}
        self.status=0
        self.sent=[]
    def _save(self): pass
    async def _account_token(self): return 'mock'
    async def _http(self,method,path,*,body=None,**kwargs):
        self.sent.append((path,body))
        if 'edit' in body or 'turn' in body:
            return self.status, {'ok':self.status==200}
        return 200,{'ok':True,'turns':[]}

async def check():
    # An update must keep an existing link working without a new QR sign-in.
    existing=Preview()
    existing.state={'auth':{'email':'example.invalid'},'settings':{'model':'pro','mode':'standard','include_screenshot':True}}
    session=(await existing.get_state())['progressSession']
    assert session and (await existing.get_state())['progressSession']==session
    assert existing.state['auth']['email']=='example.invalid'
    existing.state['auth']=None
    assert not (await existing.get_state())['progressSession']
    game={'name':'Game'}
    req={'game':game,'session':'test','since':1}
    edit=dict(mid='d1-q',index=1,done=True,text='Unlock')
    p=Preview()
    assert (await p.companion_sync(dict(req,session='stale',edit=edit)))['guest'] and not p.sent
    assert (await p.companion_sync(dict(req,edit=edit)))['pending']
    assert (await p.companion_sync(dict(req,edit=dict(edit,done=False))))['pending']
    assert len(p.state['auth']['stepQueue'])==1
    p.status=200
    assert (await p.companion_sync(req))['ok']
    assert not p.sent[-2][1]['edit']['done'] and not p.state['auth']['stepQueue']
    p.status=409
    assert (await p.companion_sync(dict(req,edit=edit)))['conflict']
    assert not p.state['auth']['stepQueue']
    p.status=0
    assert (await p.save_turn(dict(req,progress=[edit],turn={'id':'t','q':'Where','answer':'Go','at':10})))['queued']
    p.status=200
    assert (await p.companion_sync(req))['ok']
    assert p.sent[-3][0]=='/api/account/turn' and 'edit' in p.sent[-2][1]
    assert 'progress' not in p.sent[-3][1] and 'session' not in p.sent[-3][1]
    print('Passed session isolation, offline save, undo, conflict, answer and progress replay.')

asyncio.run(check())
