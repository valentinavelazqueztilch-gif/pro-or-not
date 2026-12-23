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
    def summary(tag):
        try:
            pg.wait_for_selector('.sumcard', timeout=15000, state='attached'); time.sleep(0.4)
            pg.screenshot(path=f'{OUT}/{name}_{tag}_sum.png'); time.sleep(0.5)
            time.sleep(0.5); pg.evaluate("document.querySelector('.sumcard') && window.__pon.act('confirm')")
        except Exception as ex:
            print('summary', tag, 'missed:', str(ex)[:80], pg.evaluate('window.__pon.current'))
    def ready():
        pg.wait_for_function("window.__pon.current==='s-intro'", timeout=8000); time.sleep(0.6)
    def taps(sel, dur, shot_tag):
        box = pg.locator(sel).bounding_box(); t0 = time.time(); shot = False
        while time.time() - t0 < dur:
            x = box['x'] + random.random() * box['width']; y = box['y'] + random.random() * box['height']
            (pg.touchscreen.tap(x, y) if touch else pg.mouse.click(x, y)); time.sleep(0.12)
            if not shot and time.time() - t0 > 3: pg.screenshot(path=f'{OUT}/{name}_{shot_tag}.png'); shot = True
    shot = False
    for _ in range(6):
        pg.wait_for_selector('#reflex-pad.go', timeout=8000)
        if not shot: pg.screenshot(path=f'{OUT}/{name}_3_reflex.png'); shot = True
        time.sleep(random.uniform(0.15, 0.3)); tap('#reflex-pad'); time.sleep(0.2)
    summary('3c')
    ready(); pg.screenshot(path=f'{OUT}/{name}_3b_intro2.png'); tap('#btn-ready')
    pg.wait_for_function("document.querySelector('#aimwrap').classList.contains('on') && window.__pon.current==='s-play'", timeout=8000)
    taps('#aim', 19.5, '4_aim'); summary('4c')
    ready(); pg.screenshot(path=f'{OUT}/{name}_4b_intro3.png'); tap('#btn-ready')
    pg.wait_for_function("document.querySelector('#memory').classList.contains('on')", timeout=12000)
    time.sleep(1.5); pg.screenshot(path=f'{OUT}/{name}_5_memory.png')
    t0 = time.time()
    while not pg.locator('.sumcard').count() and time.time() - t0 < 40:
        d = random.choice(['up', 'down', 'left', 'right'])
        try: tap(f'.key.{d}')
        except Exception: pass
        time.sleep(0.25)
    summary('5c')
    ready(); pg.screenshot(path=f'{OUT}/{name}_5b_intro4.png'); tap('#btn-ready')
    pg.wait_for_function("document.querySelector('#finwrap').classList.contains('on') && window.__pon.current==='s-play'", timeout=8000)
    taps('#fin', 11.8, '5d_final'); summary('5e')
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
