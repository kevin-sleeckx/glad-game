"""Bundle all scripts, styles and graphics into one offline file."""
from pathlib import Path
from base64 import b64encode
from sys import argv

root = Path(__file__).parent
html = (root/'index.html').read_text()
for name in ['engine.js','units.js','release.js','ui.js','periods.js','arena.js']:
    html = html.replace(f'<script src="{name}"></script>', '<script>\n'+(root/name).read_text()+'</script>')
html = html.replace('<link rel="stylesheet" href="style.css">','<style>\n'+(root/'style.css').read_text()+'</style>')
for name in ['art.webp','arena.webp','estate.webp','classes.webp']:
    html = html.replace(name, 'data:image/webp;base64,'+b64encode((root/name).read_bytes()).decode())
Path(argv[1] if len(argv)>1 else root.parent/'Ludus.html').write_text(html)
