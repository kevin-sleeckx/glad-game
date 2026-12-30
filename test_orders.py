"""Phone-size UI checks using the standalone game bundle, without a network."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
import os

root=Path(__file__).resolve().parent
bundle=root.parent/'Ludus.html'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(viewport=dict(width=390,height=780), reduced_motion='reduce')
    p.set_default_timeout(3400)
    errors=[]
    p.on('pageerror',lambda e: (errors.append(e),print(e)))
    p.route('http://localhost:3000/**',lambda r:r.fulfill(path=bundle))
    p.goto('http://localhost:3000/?v=49&practice=1')
    def snap(name):
        if os.getenv('SNAPS'):
            p.screenshot(path=str(root.parent/(name+'.png')))
    def click(name):
        p.get_by_role('button',name=name,exact=True).first.click()
    q=p.evaluate
    for w in [320,390,800]:
        p.set_viewport_size(dict(width=w,height=810))
        for page in ['Ludus','Gladiators','Market','Arena','Council','Armory','Plan']:
            width=q('x=>{go(x);return document.body.scrollWidth}',page)
            assert width<=w,(page,width)
            if os.getenv('SNAPS') and w==390:p.screenshot(path='/tmp/'+page+'.png')
    p.get_by_label('Activity for Marcus').select_option('fight')
    click('Scout')
    p.locator('dialog .primary').click()
    click('Finish Morning')
    click('Skip')
    click('Continue')
    click('Continue')
    click('Options')
    click('Cheats')
    click('+1,000 gold')
    assert not errors,errors
    print('Passed')
