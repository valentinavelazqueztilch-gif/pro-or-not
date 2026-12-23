"""Automated playthrough: runs a full solo game + saves initials + opens the QR card,
on a phone (touch) and a booth screen (mouse), collecting screenshots and JS errors."""
import sys, time, random, json
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8765/'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'shots'
import os; os.makedirs(OUT, exist_ok=True)

def run(p, name, vp, touch):
    # WebGL off: tests game logic fast and also covers the no-3D fallback
    b = p.chromium.launch(args=['--disable-gpu', '--disable-software-rasterizer', '--disable-webgl'])
    ctx = b.new_context(viewport=vp, has_touch=touch, is_mobile=touch, device_scale_factor=2 if touch else 1)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(URL); time.sleep(0.8)
    pg.screenshot(path=f'{OUT}/{name}_1_attract.png')
    def tap(sel):
        pg.locator(sel).first.scroll_into_view_if_needed(); bb = pg.locator(sel).first.bounding_box()
        x, y = bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2
        (pg.touchscreen.tap(x, y) if touch else pg.mouse.click(x, y))
    tap('#btn-play'); time.sleep(0.7)
    pg.screenshot(path=f'{OUT}/{name}_2_intro.png')
    tap('#btn-ready'); time.sleep(0.4); pg.screenshot(path=f'{OUT}/{name}_2b_count.png')
    pg.wait_for_function("window.__pon.current==='s-play'", timeout=8000)
    shot = False
    for _ in range(5):
        pg.wait_for_selector('#reflex-pad.go', timeout=6000)
        if not shot: pg.screenshot(path=f'{OUT}/{name}_3_reflex.png'); shot = True
        time.sleep(random.uniform(0.15, 0.3))
        st = pg.evaluate('window.__ponStar && window.__ponStar()')
        if st:
            # a tap far from the star must NOT count
            pad_box = pg.locator('#reflex-pad').bounding_box()
            fx = pad_box['x'] + (pad_box['width'] * 0.1 if st['x'] > pad_box['x'] + pad_box['width'] / 2 else pad_box['width'] * 0.9)
            n0 = pg.evaluate('window.__pon.res.reflex.times.length')
            (pg.touchscreen.tap(fx, st['y']) if touch else pg.mouse.click(fx, st['y'])); time.sleep(0.1)
            assert pg.evaluate('window.__pon.res.reflex.times.length') == n0, 'tap outside the star was counted'
            st = pg.evaluate('window.__ponStar && window.__ponStar()') or st
            (pg.touchscreen.tap(st['x'], st['y']) if touch else pg.mouse.click(st['x'], st['y']))
        time.sleep(0.2)
    pg.wait_for_function("window.__pon.current==='s-intro'", timeout=5000)
    time.sleep(0.6); pg.screenshot(path=f'{OUT}/{name}_3b_intro2.png'); tap('#btn-ready')
    pg.wait_for_function("document.querySelector('#aimwrap').classList.contains('on') && window.__pon.current==='s-play'", timeout=8000)
    box = pg.locator('#aim').bounding_box(); t0 = time.time(); shot = False
    while time.time() - t0 < 19:
        x = box['x'] + random.random() * box['width']; y = box['y'] + random.random() * box['height']
        (pg.touchscreen.tap(x, y) if touch else pg.mouse.click(x, y)); time.sleep(0.12)
        if not shot and time.time() - t0 > 3: pg.screenshot(path=f'{OUT}/{name}_4_aim.png'); shot = True
    pg.wait_for_function("window.__pon.current==='s-intro'", timeout=8000); time.sleep(0.6)
    pg.screenshot(path=f'{OUT}/{name}_4b_intro3.png'); tap('#btn-ready')
    pg.wait_for_function("document.querySelector('#memory').classList.contains('on')", timeout=12000)
    time.sleep(1.5); pg.screenshot(path=f'{OUT}/{name}_5_memory.png')
    t0 = time.time()
    while pg.evaluate("window.__pon.current") == 's-play' and time.time() - t0 < 40:
        d = random.choice(['up', 'down', 'left', 'right'])
        try: tap(f'.key.{d}')
        except Exception: pass
        time.sleep(0.25)
    pg.wait_for_function("window.__pon.current==='s-results'", timeout=8000); time.sleep(1.2)
    pg.screenshot(path=f'{OUT}/{name}_6_results.png', full_page=True)
    tap('#btn-save'); time.sleep(0.5)
    pg.screenshot(path=f'{OUT}/{name}_7_saved.png', full_page=True)
    r = pg.evaluate("JSON.stringify(window.__pon.res)")
    svg = pg.locator('#qr svg').count()
    # open card URL as a phone would after scanning
    href = pg.evaluate("location.href.split('#')[0]")
    url = pg.evaluate("(() => { const s=document.querySelector('#qr svg'); return s ? 'ok' : 'none' })()")
    tap('#btn-again'); time.sleep(0.6); pg.screenshot(path=f'{OUT}/{name}_8_board.png')
    b.close()
    return {'name': name, 'errors': errs, 'result': json.loads(r), 'qr_svg': svg}

with sync_playwright() as p:
    for args in [('phone', {'width': 390, 'height': 844}, True), ('booth', {'width': 1920, 'height': 1080}, False)]:
        print(json.dumps(run(p, *args)))
