"""Generate one self-contained Worker for ChatGPT Sites."""
import json,shutil,subprocess,sys
from pathlib import Path
base=Path(__file__).resolve().parent
dist=base/'dist'
(dist/'server').mkdir(parents=True,exist_ok=True)
subprocess.run([sys.executable,str(base/'build.py'),str(dist/'index.html')],check=True)
game=(dist/'index.html').read_text()
(dist/'server/index.js').write_text((base/'worker.mjs').read_text().replace('"__LUDUS_HTML__"',json.dumps(game,ensure_ascii=False)))
if (base/'.openai/hosting.json').exists():
    (dist/'.openai').mkdir(exist_ok=True)
    shutil.copyfile(base/'.openai/hosting.json',dist/'.openai/hosting.json')
