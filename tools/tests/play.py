"""Plays the game with real, hit-tested clicks on this machine's own graphics chip.
env: FROM=s1 UNTIL= (stop on reaching this scene) W=1280 H=720 TOUCH=0 TIER=high LEDS/LAY/HOOD = setting to sign, HINT=1 open the hint on every screen when checking for overlaps, FIRST=1 propose three LEDs first,
     SHOTS=1, REP=file (frame and word report), GPU=metal|swiftshader, MAX=300, OUT=folder, CHROME=path to a browser (optional)"""
import asyncio, json, os, pathlib, sys, time
from playwright.async_api import async_playwright
E = os.environ.get; D = E('URL') or (pathlib.Path(__file__).resolve().parents[2]/'dist'/'index.html').as_uri(); OUT = pathlib.Path(E('OUT', '/tmp/play')); OUT.mkdir(parents=True, exist_ok=True); [f.unlink() for f in OUT.glob('*.jpg')]
GPU = {'metal': ['--use-angle=metal'], 'swiftshader': ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']}[E('GPU', 'metal' if sys.platform == 'darwin' else 'swiftshader')]
# Anything of the game's that sits under the shell (exit, logo, keys, timer, rail, bulb, open hint), in stage pixels.
OVER = r"""()=>{const hud=document.querySelector('#hud'); if(!hud||+getComputedStyle(hud).opacity<.9||document.querySelector('.modal')) return []; const s=document.querySelector('#app').getBoundingClientRect().width/1280, R=(e)=>e.getBoundingClientRect();
 const H=[...hud.querySelectorAll('#exit,.tl img,.key,.timer,.rail,#bulb,.hint:not([hidden]) img')].map(e=>[e.id||e.className||(e.closest('.hint')?'hint':'logo'),R(e)]).filter(([,r])=>r.width), out=[];
 for(const e of document.querySelectorAll('#overlay *,.stamp *,.title *')){ let o=1,x=e; while(x&&x.id!=='app'){o*=+getComputedStyle(x).opacity;x=x.parentElement} if(o<.5) continue; const box=e.matches('button,.qcard,.strip,.radio,.dock,.final,.decide,.ledger,.field'), own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()); if(!box&&!own) continue; let r; if(box) r=R(e); else {const g=document.createRange();g.selectNodeContents(e);r=g.getBoundingClientRect()}
  for(const [n,h] of H){const w=Math.min(r.right,h.right)-Math.max(r.left,h.left),v=Math.min(r.bottom,h.bottom)-Math.max(r.top,h.top); if(w>4*s&&v>4*s) out.push(n+' / '+(e.className||e.tagName)+': '+e.textContent.slice(0,30)+' '+Math.round(w/s)+'x'+Math.round(v/s))}} return out}"""
FIND = r"""(P)=>{
 const vis=e=>{if(!e||!e.isConnected||e.disabled)return 0;let o=1,x=e;while(x&&x.id!=='overlay'&&x!==document.body){o*=+getComputedStyle(x).opacity;x=x.parentElement}return o>.6&&getComputedStyle(e).pointerEvents!=='none'};
 const at=e=>{const r=e.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;const t=document.elementFromPoint(x,y);return {x,y,hit:!!t&&(t===e||e.contains(t)),w:r.width,h:r.height,off:r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1,t:(e.textContent||'').slice(0,40)}};
 const q=s=>[...document.querySelectorAll(s)].filter(vis); const G=window.__G,C=window.__C,W=G.world.set; const mk=(k,e)=>e?({k,...at(e)}):null; const go=q('.go');
 const se=q('.sealed')[0]; if(se&&!go.length) return mk('hold',se);
 const ta=q('textarea')[0]; if(ta){ if(P.junk&&!ta.value) return mk('junk',ta); const c=q('.reason .chip')[0]; if(c&&!ta.value) return mk('chip',c); if(document.querySelector('.go[disabled]')) return mk('type',ta); }
 const lh=q('.linehit'); if(lh.length) return mk('line',lh[C.pathLine({leds:W.leds,hood:W.hood})-1]);
 const st=q('.strip'); if(st.length||document.querySelector('.strips')){ if(st.length<4) return null; const T=e=>e.textContent.replace(/^\d/,''); const ob=st.find(e=>/will say/.test(T(e))),rq=st.find(e=>/^So /.test(T(e))),ld=st.find(e=>/!|decide\. That|^What kind/.test(T(e))),ev=st.find(e=>e!==ob&&e!==rq&&e!==ld); if(P.bad){return mk('badstrip',P.bad===1?rq:ld)} const n=[ob,ev,rq].find(e=>e&&!e.classList.contains('on')); return n?mk('strip',n):null;}
 const pk=q('.pick .seg'); if(pk.length) return mk('hours',pk.find(e=>/^(5|6\.5) hours/.test(e.textContent)));
 const pad=document.querySelector('.pad'); if(pad&&!pad.dataset.l){ if(+getComputedStyle(pad).opacity<.6) return null; const eq=document.querySelector('.calc span').textContent.match(/[\d.]+/g).map(Number),ans=String(eq.reduce((a,b)=>a*b)),bl=document.querySelector('.blank'),now=bl.classList.contains('bad')?'':bl.textContent.replace('?',''); if(P.miss&&!now) return mk('misskey',[...pad.children][0]); if(now===ans||P.miss) return mk('check',pad.querySelector('.act')); if(!ans.startsWith(now)) return mk('del',[...pad.children].find(b=>b.textContent==='⌫')); return mk('key',[...pad.children].find(b=>b.textContent===ans[now.length])); }
 const d=document.querySelector('.decide'); if(d){ if(d._gone=+getComputedStyle(d).opacity<.6) return null; const w=P.first?[3,3,0]:[P.leds,P.lay,P.hood],off=[1,1,0],o=d.querySelector('.o'); if(o&&o.children.length){ const i=/LEDs/.test(o.parentElement.textContent)?0:/come on/.test(o.parentElement.textContent)?1:2; return mk('set',o.children[w[i]-off[i]]); } const v=[...d.querySelectorAll('.rv')],lab=[String(w[0]),['4:45','5:30','6:00','6:30','7:00'][w[1]-1]+' pm',['None','Card','Foil'][w[2]]]; const bad=v.findIndex((b,i)=>b.querySelector('b').textContent!==lab[i]); return bad>=0?mk('change',v[bad]):mk('propose',d.querySelector('.sg')); }
 const qc=q('.qcard'); if(qc.length&&!q('.qcard.sel').length) return mk('card',qc[P.card%qc.length]);
 const dk=q('.dock .seg'); if(dk.length){const a=q('.dock .act')[0]; if(a) return mk('act',a); const on=dk.findIndex(e=>e.classList.contains('on')); return mk('seg',dk[(on+dk.length-1)%dk.length]);}
 if(go.length>1&&/glares/.test(go[0].textContent)) return mk('win',go[W.hood>0?1:0]);
 if(go.length>1&&/It lasts/.test(go[0].textContent)) return mk('lasts',go[C.lasts(P.first?{leds:3,layers:3}:{leds:P.leds,layers:P.lay})?0:1]);
 if(go.length>1&&/It holds/.test(go[0].textContent)) { const s={leds:P.leds,layers:P.lay,hood:P.hood},id=Object.keys(C.PEOPLE).find(k=>C.PEOPLE[k].name===document.querySelector('.ask .k').textContent); return mk('holds',go[C.verdicts(s)[id][0]==='no'?1:0]); }
 return go.length?mk('go',go[0]):null; }"""
REC = r"""window.__J=[];window.__W={};window.__TX=[];(()=>{let l=0,pp=0,pt=0;const lab=()=>[...document.querySelectorAll('.ask .q,.verdict .t,.radio .line,.ledger h3,.title .h,.decide h3,.stamp')].map(x=>x.textContent.slice(0,40)).join(' | ');const f=n=>{const G=window.__G;if(G&&G.at){const p=G.stage.renderer.info.programs.length,t=G.stage.renderer.info.memory.textures;if(p>pp||t>pt){__TX.push([G.at,p,t,lab()]);pp=Math.max(p,pp);pt=Math.max(t,pt)}if(l&&n-l>25&&n-l<3000)__J.push([G.at,Math.round(n),Math.round(n-l),lab()])}l=n;requestAnimationFrame(f)};requestAnimationFrame(f);
setInterval(()=>{const o=document.querySelector('#overlay');if(!window.__G||!__G.at||!o)return;const t=[...o.children].filter(e=>+getComputedStyle(e).opacity>.6&&!e.classList.contains('sealed')).map(e=>e.innerText||'').join(' ').replace(/\s+/g,' ').trim(),w=t?t.split(' ').length:0;if(w>=18){const k=__G.at+' '+t.slice(0,50);if(!__W[k]||__W[k][0]<w)__W[k]=[w,t.slice(0,300)]}},400)})()"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=E('CHROME'), args=GPU+['--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']); touch = E('TOUCH') == '1'
        cx = await b.new_context(viewport={'width': int(E('W', '1280')), 'height': int(E('H', '720'))}, has_touch=touch, is_mobile=touch); pg = await cx.new_page(); await pg.add_init_script(REC); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: errs.append(m.text[:500]) if m.type == 'error' and '404' not in m.text else None)
        try: await pg.goto(D+'?tier='+E('TIER', 'high')+'#'+E('FROM', 's1')); await pg.wait_for_selector('#enter:not([disabled])', timeout=20000)
        except Exception as e: print('DID NOT LOAD', str(e)[:200], errs[:3]); await b.close(); return
        await pg.click('#enter'); await pg.wait_for_function('()=>__G.at')
        P = dict(card=int(E('CARD', '0')), bad=2 if E('BAD', '1') == '1' else 0, junk=E('JUNK', '1') == '1', miss=E('MISS', '1') == '1', first=E('FIRST', '1') == '1', leds=int(E('LEDS', '2')), lay=int(E('LAY', '3')), hood=int(E('HOOD', '2'))); shots = E('SHOTS', '1') == '1'; over = set(); t0 = time.time(); n = 0; last = None; idle = time.time(); lastshot = 0; small = {}
        async def shot():
            nonlocal n
            if shots: await pg.screenshot(path=str(OUT/f'{n:03d}.jpg'), type='jpeg', quality=72); n += 1
        while time.time()-t0 < int(E('MAX', '300')):
            if len(errs) > 5: break
            if E('UNTIL') and await pg.evaluate('()=>__G.at') == E('UNTIL'): print('PART DONE, reached', E('UNTIL')); break
            a = await pg.evaluate(FIND, P); now = time.time(); key = (a['k'], a['t']) if a else None
            for o in await pg.evaluate(('()=>{const s=__G.ui.shell,was=s.card.hidden;s.openHint();const r=('+OVER+')();if(was)s.closeHint();return r}') if E('HINT', '0') == '1' else OVER):
                if o.rsplit(' ',1)[0] not in over: over.add(o.rsplit(' ',1)[0]); print('OVERLAP', await pg.evaluate('()=>__G.at'), o, flush=True)
            if now-lastshot > float(E('EVERY', '4')) or (a and key != last and a['k'] != 'key'): await shot(); lastshot = now
            if not a:
                if now-idle > 120: print('STUCK 120s at', await pg.evaluate('()=>__G.at')); break
                if await pg.evaluate("()=>{const t=document.querySelector('.title .h');return !!t&&/lane is lit/i.test(t.textContent.replace(/\\u00a0/g,' '))}"): print('REACHED END'); await pg.wait_for_timeout(2500); await shot(); break
                await pg.wait_for_timeout(200); continue
            idle = now
            if not a['hit']: print('BLOCKED', a, await pg.evaluate('()=>__G.at')) if key == last else None; await pg.wait_for_timeout(500); last = key; continue
            if a.get('off'): print('OFFSCREEN', a)
            if min(a['w'], a['h']) < 30: small[a['k']] = round(min(a['w'], a['h']))
            if key != last: print(f"{n:03d} {int(now-t0):4d}s {await pg.evaluate('()=>__G.at')} {a['k']:9s} {a['t']}", flush=True)
            last = key; k = a['k']
            if k == 'hold': await pg.mouse.move(a['x'], a['y']); await pg.mouse.down(); await pg.wait_for_timeout(3000); await shot(); await pg.wait_for_timeout(1000); await pg.mouse.up(); await pg.wait_for_timeout(900); continue
            if k in ('type', 'junk'):
                await pg.mouse.click(a['x'], a['y']); await pg.keyboard.press('End'); await pg.keyboard.type('aaaaaaaaaaaaaaaaaaaa' if k == 'junk' else ' it read line 3 on 50 Wh, and it lasts to dawn'); await pg.wait_for_timeout(300)
                if k == 'junk': P['junk'] = False; print('junk refused:', await pg.evaluate("()=>!!document.querySelector('.go[disabled]')")); await pg.evaluate("()=>{const t=document.querySelector('textarea');t.value='';t.dispatchEvent(new Event('input'))}")
                continue
            (await pg.touchscreen.tap(a['x'], a['y'])) if touch else (await pg.mouse.click(a['x'], a['y']))
            if k == 'badstrip': P['bad'] -= 1; await pg.wait_for_timeout(1500)
            if k == 'check' and P['miss']: P['miss'] = False
            if k == 'lasts': P['first'] = False
            if k == 'card': P['card'] += 1
            await pg.wait_for_timeout(120 if k in ('key', 'misskey') else 380)
        if E('REP'): json.dump(await pg.evaluate('()=>({J:__J,W:__W,TX:__TX})'), open(E('REP'), 'w'))
        print('at', await pg.evaluate('()=>__G.at'), 'secs', int(time.time()-t0), 'errors', errs[:6], 'small', small); await b.close()
asyncio.run(main())
