"""Plays the whole game with simulated player profiles to calibrate the pro benchmark.
Usage: python3 tests/calibrate.py <url> [profile] [runs]   profile: pro | perfect | casual"""
import sys, time, random, json
from playwright.sync_api import sync_playwright
URL = sys.argv[1]; PROFILE = sys.argv[2] if len(sys.argv) > 2 else 'pro'; RUNS = int(sys.argv[3]) if len(sys.argv) > 3 else 1
P = {  # reaction ms, aim: gap between shots s / accuracy, memory: press gap s / error chance per call from L=7, final: gap s
  'perfect': dict(react=(0.17, 0.0), shot=0.12, acc=1.0, press=0.12, err=0.0, fin=0.12),
  'pro':     dict(react=(0.21, 0.03), shot=0.42, acc=0.88, press=0.24, err=0.25, fin=0.38),
  'casual':  dict(react=(0.36, 0.06), shot=0.7, acc=0.7, press=0.45, err=0.6, fin=0.7),
}[PROFILE]
WATCH = """() => { window.__seq = []; window.__seqDone = false; const m = new MutationObserver((ms) => { for (const x of ms) { const k = x.target; if (k.classList && k.classList.contains('lit') && !k.__lit) { k.__lit = 1; window.__seq.push(k.dataset.dir); } if (k.classList && !k.classList.contains('lit')) k.__lit = 0; } });
  document.querySelectorAll('.key').forEach((k) => m.observe(k, { attributes: true, attributeFilter: ['class'] })); }"""
def ready(pg):
    pg.wait_for_function("window.__pon.current==='s-intro'", timeout=15000); time.sleep(0.4)
    pg.click('#btn-ready'); pg.wait_for_function("window.__pon.current==='s-play'", timeout=8000)
def skip_summary(pg):
    pg.wait_for_selector('.sumcard', timeout=15000); time.sleep(1.4); pg.evaluate("window.__pon.act('confirm')")
def shoot_round(pg, dur, gap, acc):
    t0 = time.time()
    while time.time() - t0 < dur:
        ts = pg.evaluate("window.__ponTargets ? window.__ponTargets() : []")
        if ts:
            g = [x for x in ts if x.get('gold')] or ts; x = g[0]
            if random.random() < acc: pg.mouse.click(x['x'] + random.uniform(-6, 6), x['y'] + random.uniform(-6, 6))
            else: pg.mouse.click(x['x'] + 140, x['y'] + 90)
            time.sleep(gap)
        else: time.sleep(0.05)
def run_once(p):
    b = p.chromium.launch(args=['--disable-webgl']); pg = b.new_page(viewport={'width': 1280, 'height': 720})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); time.sleep(0.8); pg.click('#btn-play'); time.sleep(0.6)
    ready(pg)
    for _ in range(6):
        pg.wait_for_selector('#reflex-pad.go', timeout=10000)
        time.sleep(max(0.12, random.gauss(*P['react'])) - 0.03); pg.evaluate("window.__pon.act('tap')")
        time.sleep(0.3)
    skip_summary(pg)
    ready(pg); shoot_round(pg, 20.3, P['shot'], P['acc']); skip_summary(pg)
    ready(pg); pg.evaluate(WATCH); t0 = time.time()
    while time.time() - t0 < 25.5 and not pg.locator('.sumcard').count():
        st = pg.evaluate("document.querySelector('#mem-status').textContent")
        if st in ('Ahora repetila', 'Now repeat it'):
            seq = pg.evaluate("window.__seq"); pg.evaluate("window.__seq = []")
            mistake = len(seq) >= 7 and random.random() < P['err']
            for i, d in enumerate(seq):
                if mistake and i == len(seq) - 2: d = 'up' if d != 'up' else 'down'
                pg.evaluate(f"window.__pon.act('dir','{d}')"); time.sleep(P['press'])
                if mistake and i == len(seq) - 2: break
        time.sleep(0.05)
    skip_summary(pg)
    ready(pg); shoot_round(pg, 12.2, P['fin'], P['acc']); skip_summary(pg)
    pg.wait_for_function("window.__pon.current==='s-results'", timeout=10000)
    r = pg.evaluate("window.__pon.res"); b.close()
    return r, errs
with sync_playwright() as p:
    for i in range(RUNS):
        r, errs = run_once(p)
        print(json.dumps({'profile': PROFILE, 'reflex': [r['reflex']['avg'], r['reflex']['pts']], 'aim': [r['aim']['hits'], r['aim']['bulls'], r['aim']['gold'], r['aim']['pts']], 'mem': [r['mem']['best'], r['mem']['pts']], 'fin': [r['fin']['hits'], r['fin']['traps'], r['fin']['pts']], 'total': r['total'], 'errors': errs}))
