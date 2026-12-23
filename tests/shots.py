"""Screenshots of each screen with the live arena (WebGL via SwiftShader, slow).
Usage: shots.py file.html outdir [w h] [screens]  screens: comma list of portada,intro,juego,punteria,memoria,resultado"""
import sys, time, pathlib
from playwright.sync_api import sync_playwright
src, out = sys.argv[1], pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
W, H = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (1440, 860)
want = sys.argv[5].split(',') if len(sys.argv) > 5 else ['portada', 'intro', 'juego', 'resultado']
T = 90000
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': W, 'height': H})
    pg.set_default_timeout(T)
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + src); time.sleep(3)
    shot = lambda n: pg.screenshot(path=str(out / f'{n}.png'), timeout=T)
    if 'portada' in want: shot('1_portada')
    if set(want) & {'intro', 'juego', 'punteria', 'memoria', 'resultado'}:
        pg.evaluate("document.querySelector('#btn-play').click()"); time.sleep(2)
        if 'intro' in want: shot('2_intro')
        pg.evaluate("document.querySelector('#btn-ready').click()"); time.sleep(4)
        if 'juego' in want: shot('3_juego')
    if 'resultado' in want:
        # jump straight to a results screen with a fake strong score
        pg.evaluate("""() => { const p = window.__pon; p.debugResults && p.debugResults(2950); }""")
        time.sleep(4); shot('4_resultado')
    print('no3d' if pg.evaluate("document.body.classList.contains('no3d')") else '3d ok', errs[:5])
    b.close()
