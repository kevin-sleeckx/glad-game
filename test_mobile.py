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
    p.goto('http://localhost:3000/?v=39&practice=1')
    def snap(name):
        if os.getenv('SNAPS'):
            p.screenshot(path=str(root.parent/(name+'.png')))
    def click(name):
        p.get_by_role('button',name=name,exact=True).first.click()
    q=p.evaluate
    snap('start39')
    click('Plan')
    p.get_by_label('Activity for Freya').select_option('fun')
    p.get_by_label('Activity for Kato').select_option('strength')
    snap('tasks39')
    p.get_by_label('Activity for Marcus').select_option('fight')
    click('Scout')
    assert not p.get_by_text('Scouting estimate').count()
    snap('scout39')
    p.locator('dialog .primary').click()
    click('Pause')
    p.reload()
    assert q('s.battle.paused')
    assert q("document.querySelector('#crowdTrack').getAttribute('aria-valuenow')==='50'")
    click('Skip')
    snap('fight39')
    click('Plan')
    click('Finish Morning')
    assert q("s.phase===1&&s.team[2].a===24&&s.team[1].feeling==='Cheerful'")
    click('Continue')
    click('Options')
    p.get_by_label('Show corner help').uncheck()
    click('Help · all icons')
    snap('guide39')
    click('Close')
    p.reload()
    assert p.locator('#quickHelp').is_hidden()
    click('Market')
    snap('market39')
    p.locator('main .item button:enabled').first.click()
    snap('trade39')
    before=q('s.gold')
    click('Cancel')
    assert q('s.gold')==before
    p.locator('main .item button:enabled').first.click()
    click('Recruit')
    assert q('s.gold')<before
    click('Plan')
    for period in ['Afternoon','Evening']:
        click('Finish '+period)
        click('Continue')
    click('Decide event')
    click('Choose')
    click('Plan')
    cash=q('s.gold')
    bills=q('expenses()')
    click('Finish night')
    assert q('s.phase===0&&s.day===2')
    assert q('s.gold')==cash+5-bills
    click('Continue')
    p.reload()
    assert q('s.gold')==cash+5-bills
    for w in [320,375,390,575,720,820,1280]:
        p.set_viewport_size(dict(width=w,height=810))
        for page in ['Ludus','Market','Gladiators','Upgrades','Arena','Chronicle','Records','Result','Plan','Council']:
            dims=q("p=>{go(p);return [document.body.scrollWidth,...[...document.querySelectorAll('main *,nav,header')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+4).map(el=>el.className)]}",page)
            if dims[0]!=w or len(dims)>1:print(page,w,dims)
            assert dims[0]==w
    p.set_viewport_size(dict(width=360,height=780))
    p.goto('http://localhost:3000/?v=33')
    q('s.gold=111;save()')
    original=q("localStorage.getItem('house-ash-33')")
    p.goto('http://localhost:3000/')
    assert q('V===39 && s.gold===120')
    click('Options')
    click('Copy V33 save')
    click('Cancel')
    assert q('s.gold===120')
    click('Copy V33 save')
    click('Replace V39')
    p.reload()
    assert q("s.gold===111 && phaseName()==='Morning'")
    assert q("localStorage.getItem('house-ash-33')")==original
    click('Fight')
    click('Scout')
    p.get_by_label('Prediction').select_option(index=1)
    p.get_by_label('Stake').select_option('15')
    assert 'Risk 15' in p.locator('#slip').inner_text()
    p.locator('dialog .primary').click()
    assert q('s.gold===96')
    p.wait_for_selector('.exchange')
    click('Pause')
    assert q("Number(document.querySelector('#crowdTrack').getAttribute('aria-valuenow'))===crowdShare(s.battle)")
    click('Skip')
    assert q('s.records[0].report.gold===s.gold-111')
    assert not errors,errors
    browser.close()
    print('Mobile checks passed')
