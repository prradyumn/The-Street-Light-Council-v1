"""Fixed views. python3 tools/tests/look.py out.jpg "js;expr" ...  (each expr sets a view; await allowed)"""
import asyncio, pathlib, sys, io
from PIL import Image
from playwright.async_api import async_playwright
import os; D = os.environ.get('URL') or (pathlib.Path(__file__).resolve().parents[2]/'dist'/'index.html').as_uri()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-angle='+os.environ.get('GPU', 'metal'), '--ignore-gpu-blocklist']); pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        pg.on('pageerror', lambda e: print('ERR', str(e)[:400])); pg.on('console', lambda m: print('CON', m.text[:600]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None)
        await pg.goto(D+'?tier='+os.environ.get('TIER', 'high')); await pg.wait_for_selector('#enter:not([disabled])', timeout=60000); await pg.evaluate("()=>{const G=__G;document.querySelector('#front').remove();G.stage.cover(false);__gsap.globalTimeline.getChildren(true,true,false).forEach(t=>{if(t.repeat()===-1)t.kill()});window.V=(shot,hr,set,on)=>{G.world.setup(set);G.world.setTime(hr);G.world.lamp(on,true);G.stage.cut(typeof shot==='string'?__S[shot]:shot)}; G.ui.blackEl.style.display='none'}")
        im = []
        for e in sys.argv[2:]:
            await pg.evaluate('async()=>{const G=__G;'+e+'}'); await pg.wait_for_timeout(700); im.append(Image.open(io.BytesIO(await pg.screenshot(type='jpeg', quality=90))))
        n = len(im); c = 2 if n > 1 else 1; w, hh = (800, 450) if n > 1 else (1280, 720); S = Image.new('RGB', (w*c, hh*((n+c-1)//c)))
        for i, x in enumerate(im): S.paste(x.resize((w, hh)), ((i % c)*w, (i//c)*hh))
        S.save(sys.argv[1], quality=88); await b.close()
asyncio.run(main())
