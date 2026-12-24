"""Bundle index.html + css + js + vendor into one self-contained HTML file."""
import re, sys, pathlib, subprocess
root = pathlib.Path(__file__).parent
# 3D arena replaced by photo background (kept in src/arena.js)
if False: subprocess.run(['npx', 'esbuild', 'src/arena.js', '--bundle', '--minify', '--format=iife', '--target=es2020', '--legal-comments=none', '--outfile=build/arena.js'], cwd=root, check=True)
html = (root / 'index.html').read_text(encoding='utf-8')
css = (root / 'src/style.css').read_text(encoding='utf-8')
import base64
css = re.sub(r'url\(\.\./img/([^)]+)\)', lambda m: 'url(data:image/jpeg;base64,' + base64.b64encode((root / 'img' / m.group(1)).read_bytes()).decode() + ')', css)
css = re.sub(r'url\(\.\./fonts/([^)]+)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode((root / 'fonts' / m.group(1)).read_bytes()).decode() + ')', css)
html = html.replace('<link rel="stylesheet" href="src/style.css">', '<style>\n' + css + '\n</style>')
for src in ['vendor/qrcode.js', 'voice/voice.js', 'src/fx.js', 'src/game.js']:
    js = (root / src).read_text(encoding='utf-8').replace('</script', '<\\/script')
    html = html.replace(f'<script src="{src}"></script>', '<script>\n' + js + '\n</script>')
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else root / 'dist/pro-or-not.html')
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(html, encoding='utf-8')
print(out, len(html))
