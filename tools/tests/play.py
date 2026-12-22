"""Plays the whole game with real, hit-tested mouse clicks. env: FROM=s1 W=1280 H=720 TIER=high TOUCH=0 LEDS/LAY/HOOD = setting to sign, MAX=900"""
import asyncio, os, pathlib, time
from playwright.async_api import async_playwright
E = os.environ.get; D = (pathlib.Path(__file__).resolve().parents[2]/'dist'/'index.html').as_uri(); OUT = pathlib.Path(E('OUT', '/tmp/play')); OUT.mkdir(exist_ok=True); [f.unlink() for f in OUT.glob('*.jpg')]
FIND = r"""(P)=>{
 const sc=+document.getElementById('app').dataset.scale; const vis=e=>{if(!e||!e.isConnected||e.disabled)return 0;let o=1,x=e;while(x&&x.id!=='overlay'&&x!==document.body){o*=+getComputedStyle(x).opacity;x=x.parentElement}return o>.6&&getComputedStyle(e).pointerEvents!=='none'};
 const at=e=>{const r=e.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;const t=document.elementFromPoint(x,y);return {x,y,hit:!!t&&(t===e||e.contains(t)),w:r.width,h:r.height,off:r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1,t:(e.textContent||'').slice(0,40)}};
 const q=s=>[...document.querySelectorAll(s)].filter(vis); const G=window.__G,C=window.__C,W=G.world.set; let e;
 const mk=(k,e)=>e?({k,...at(e)}):null;
 const go=q('.go'); const se=q('.sealed')[0]; if(se&&!go.length) return mk('hold',se);
 const ta=q('textarea')[0]; if(ta&&(ta.value.trim().length<24||document.querySelector('.go[disabled]'))){ const c=q('.reason .chip')[0]; if(c&&!ta.value) return mk('chip',c); return mk('type',ta);}
 const lh=q('.linehit'); if(lh.length) return mk('line',lh[C.pathLine({leds:W.leds,hood:W.hood})-1]);
 const st=q('.strip'); if(st.length||document.querySelector('.strips')){ if(st.length<4) return null; const T=e=>e.textContent.replace(/^\d/,''); const ob=st.find(e=>/will say/.test(T(e))),rq=st.find(e=>/^So /.test(T(e))),ld=st.find(e=>/!|decide\. That/.test(T(e))),ev=st.find(e=>e!==ob&&e!==rq&&e!==ld); if(P.bad){return mk('badstrip',P.bad===1?rq:ld)} const n=[ob,ev,rq].find(e=>e&&!e.classList.contains('on')); if(n) return mk('strip',n); return null;}
 const pk=q('.pick .seg'); if(pk.length) return mk('hours',pk.find(e=>e.textContent==='11.5 h'));
 const d=q('.decide')[0]||document.querySelector('.decide'); if(d&&vis(d.querySelector('.sg'))){ const R=[...d.querySelectorAll('.o')],w=P.first?[2,2,0]:[P.leds-1,P.lay-1,P.hood]; for(let i=0;i<3;i++){const b=R[i].children[w[i]]; if(!b.classList.contains('on')) return mk('set',b);} return mk('propose',d.querySelector('.sg'));}
 const qc=q('.qcard'); if(qc.length&&!q('.qcard.sel').length) return mk('card',qc[P.card%qc.length]);
 const dk=q('.dock .seg'); if(dk.length){const a=q('.dock .act')[0]; if(a) return mk('act',a); const on=dk.findIndex(e=>e.classList.contains('on')); return mk('seg',dk[(on+dk.length-1)%dk.length]);}
 if(go.length>1&&/glares/.test(go[0].textContent)) return mk('win',go[W.hood>0?1:0]);
 if(go.length) return mk('go',go[0]);
 const c=[...document.querySelectorAll('#overlay .hot')].find(e=>e.style.zIndex==='19'&&e.isConnected); if(c) return {k:'tap',x:innerWidth/2,y:innerHeight*.45,hit:true,w:99,h:99,t:''}; return null; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']); touch = E('TOUCH') == '1'
        cx = await b.new_context(viewport={'width': int(E('W', '1280')), 'height': int(E('H', '720'))}, has_touch=touch, is_mobile=touch); pg = await cx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: errs.append(m.text[:500]) if m.type == 'error' else None)
        await pg.goto(D+'?tier='+E('TIER', 'low')+'#'+E('FROM', 's1')); await pg.wait_for_selector('.go', timeout=180000); await pg.wait_for_timeout(1200)
        await pg.evaluate('()=>__gsap.ticker.lagSmoothing(0)')
        P = dict(card=0, bad=2 if E('BAD', '1') == '1' else 0, first=E('FIRST', '1') == '1', leds=int(E('LEDS', '2')), lay=int(E('LAY', '3')), hood=int(E('HOOD', '2'))); t0 = time.time(); n = 0; last = None; idle = time.time(); lastshot = 0; small = {}
        while time.time()-t0 < int(E('MAX', '900')):
            if len(errs) > 5: break
            a = await pg.evaluate(FIND, P); now = time.time(); key = (a['k'], a['t']) if a else None
            if now-lastshot > float(E('EVERY', '6')) or (a and key != last and a['k'] != 'tap'):
                await pg.screenshot(path=str(OUT/f'{n:03d}.jpg'), type='jpeg', quality=72); n += 1; lastshot = now
            if not a:
                if now-idle > 60: print('STUCK 60s at', await pg.evaluate('()=>__G.at')); break
                if await pg.evaluate("()=>{const t=document.querySelector('.title .h');return !!t&&/lane is lit/i.test(t.textContent.replace(/\\u00a0/g,' '))}"): print('REACHED END'); await pg.wait_for_timeout(2500); await pg.screenshot(path=str(OUT/f'{n:03d}.jpg'), type='jpeg'); break
                await pg.wait_for_timeout(250); continue
            idle = now
            if not a['hit']: print('BLOCKED', a, await pg.evaluate('()=>__G.at')); await pg.wait_for_timeout(500); last = key; continue
            if a.get('off'): print('OFFSCREEN', a)
            if min(a['w'], a['h']) < 30: small[a['k']] = round(min(a['w'], a['h']))
            if key != last: print(f"{n:03d} {int(now-t0):4d}s {await pg.evaluate('()=>__G.at')} {a['k']:9s} {a['t']}", flush=True)
            last = key; k = a['k']
            if k == 'hold': await pg.mouse.move(a['x'], a['y']); await pg.mouse.down(); await pg.wait_for_timeout(1500); await pg.screenshot(path=str(OUT/f'{n:03d}.jpg'), type='jpeg', quality=72); n += 1; await pg.wait_for_timeout(900); await pg.mouse.up(); await pg.wait_for_timeout(500); continue
            if k == 'type': await pg.mouse.click(a['x'], a['y']); await pg.keyboard.press('End'); await pg.keyboard.type(' it read line 3 on 50 Wh, and it lasts to dawn.' if True else ''); await pg.wait_for_timeout(300); continue
            (await pg.touchscreen.tap(a['x'], a['y'])) if touch else (await pg.mouse.click(a['x'], a['y']))
            if k == 'badstrip': P['bad'] -= 1; await pg.wait_for_timeout(1500)
            if k == 'propose': P['first'] = False
            if k == 'card': P['card'] += 1
            await pg.wait_for_timeout(380 if k != 'tap' else 700)
        print('at', await pg.evaluate('()=>__G.at'), 'secs', int(time.time()-t0), 'errors', errs[:6], 'small', small); await b.close()
asyncio.run(main())
