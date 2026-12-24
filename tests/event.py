"""Event-layer checks: signing screen, booth showcase (ranking, record replay, pro challenge),
live race vs pro in the HUD, the social clip recorder and the QR card with a highlight.
Usage: python3 tests/event.py <url> <outdir>"""
import sys, time, json, random, os
from playwright.sync_api import sync_playwright
URL, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
EV = [{'t': 600 + i * 640, 'x': 0.15 + (i * 0.137) % 0.7, 'y': 0.2 + (i * 0.29) % 0.6, 'k': 'tbgsxtbt'[i % 8], 'p': [30, 50, 80, 40, 60, 30, 50, 30][i % 8] * (1 + (i > 3))} for i in range(14)]
with sync_playwright() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    pg = b.new_page(viewport={'width': 1440, 'height': 860}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(URL); time.sleep(0.8); pg.mouse.click(5, 400)
    pg.screenshot(path=f'{OUT}/e1_attract.png')
    # beat the pro with a fake result that has a highlight, then save initials -> signing screen
    pg.evaluate(f"""() => {{ const P = window.__pon; P.debugResults(8200); P.res.hl = {{ ar: 1.7, ev: {json.dumps(EV)} }}; P.res.win = P.bestWindow(P.res); }}""")
    time.sleep(1.2); pg.screenshot(path=f'{OUT}/e2_results.png')
    pg.click('#btn-save'); time.sleep(0.6); pg.screenshot(path=f'{OUT}/e3_signed_in.png')
    time.sleep(1.4); pg.screenshot(path=f'{OUT}/e4_signed_stamp.png')
    print('signed screen:', pg.evaluate('window.__pon.current'))
    time.sleep(1.5); pg.click('#btn-signed'); time.sleep(0.6); pg.screenshot(path=f'{OUT}/e5_results_qr.png')
    # QR card URL with highlight
    win = pg.evaluate('window.__pon.encodeWin(window.__pon.res.win)'); print('win code', len(win), win[:40])
    # booth showcase
    pg.click('#btn-again'); time.sleep(0.5)
    for n, s in [('MAX', 5400), ('ANA', 7100), ('JOE', 3900), ('LIA', 6200)]:
        pg.evaluate(f"""() => {{ const k = 'pon_board_' + new Date().toISOString().slice(0,10); const b = JSON.parse(localStorage.getItem(k) || '[]'); b.push({{n:'{n}', s:{s}, r:250, h:20, m:6, f:12, t:Date.now()}}); b.sort((a,c)=>c.s-a.s); localStorage.setItem(k, JSON.stringify(b)); }}""")
    pg.evaluate("window.__pon.showcase()"); time.sleep(1.2); print('slide', pg.evaluate('window.__pon.sc')); pg.screenshot(path=f'{OUT}/e6_rank.png')
    time.sleep(9); print('slide', pg.evaluate('window.__pon.sc')); time.sleep(2.5); pg.screenshot(path=f'{OUT}/e7_replay.png')
    time.sleep(16); print('slide', pg.evaluate('window.__pon.sc')); pg.screenshot(path=f'{OUT}/e8_dare.png')
    pg.mouse.click(700, 400); time.sleep(0.5); print('after tap:', pg.evaluate('window.__pon.current'), pg.evaluate('window.__pon.sc'))
    pg.screenshot(path=f'{OUT}/e9_attract_dare.png')
    # HUD race vs pro during the reflex round
    pg.click('#btn-play'); time.sleep(0.5); pg.click('#btn-ready'); time.sleep(3.2)
    pg.wait_for_selector('#reflex-pad.go', timeout=8000); time.sleep(0.2); pg.click('#reflex-pad'); time.sleep(0.4)
    pg.screenshot(path=f'{OUT}/e10_hud.png'); print('pace:', pg.inner_text('#hud-pace'))
    # clip recorder on the card page (phone)
    ph = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    ph.on('pageerror', lambda e: errs.append('card: ' + str(e)))
    payload = '|'.join(map(str, ['VAL', 8200, 205, 2400, 23, 2400, 7, 1600, 'GDC 2027', '2027-03-18', 'es', 15, 1800, 6640, win, 'Zellsis']))
    import urllib.parse
    ph.goto(URL + '#c=' + urllib.parse.quote(payload)); time.sleep(1.2); ph.screenshot(path=f'{OUT}/e11_card.png', full_page=True)
    ph.tap('#btn-card-clip'); time.sleep(3); print('clip btn:', ph.inner_text('#btn-card-clip'))
    ph.wait_for_function("document.querySelector('#btn-card-clip').classList.contains('ready') || /no puede/.test(document.querySelector('#btn-card-clip').innerText)", timeout=40000)
    print('clip btn:', ph.inner_text('#btn-card-clip'))
    info = ph.evaluate("""async () => { const P = window.__pon; const r = { total: 8200, reflex:{avg:205,pts:2400}, aim:{hits:23,pts:2400}, mem:{best:7,pts:1600}, fin:{hits:15,pts:1800} };
      const blob = await P.makeClip({ r, name: 'VAL', win: P.decodeWin('""" + win + """') });
      const u = URL.createObjectURL(blob); const v = document.createElement('video'); v.muted = true; v.src = u;
      await new Promise((ok) => { v.onloadedmetadata = ok; setTimeout(ok, 4000); });
      if (v.duration === Infinity) { v.currentTime = 1e6; await new Promise((ok) => { v.ontimeupdate = ok; setTimeout(ok, 3000); }); }
      const b64 = await new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(blob); });
      return { type: blob.type, size: blob.size, dur: v.duration, b64 }; }""")
    import base64
    ext = 'mp4' if 'mp4' in info['type'] else 'webm'
    open(f'{OUT}/clip.{ext}', 'wb').write(base64.b64decode(info['b64'].split(',')[1]))
    print('clip', info['type'], info['size'], 'bytes', round(info['dur'], 2), 's')
    print('ERRORS:', errs or 'none')
    b.close()
