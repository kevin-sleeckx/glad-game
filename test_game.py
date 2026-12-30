"""Run python build.py, then python test_game.py with Playwright and Chromium."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

bundle = Path(__file__).resolve().parent.parent/'Ludus.html'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport=dict(width=375,height=800))
    errors = []
    p.on('pageerror', lambda e: errors.append(e))
    p.route('http://localhost:3000/**',lambda r:r.fulfill(path=bundle))
    p.goto('http://localhost:3000/?v=2')
    evaluate = p.evaluate

    def click(name):
        p.get_by_role('button',name=name,exact=True).first.click()

    click('Fight')
    click('Scout')
    click('Guarded')
    click('Begin fight · 30 energy')
    p.wait_for_selector('.exchange')
    click('Pause')
    start = evaluate('s.battle')
    p.reload()
    assert evaluate('s.battle') == start
    click('Skip')
    assert evaluate('s.records[0].events') == start['events']
    assert evaluate('s.gold===159 && s.team[0].en===70')
    click('Records')
    click('Log')
    assert evaluate('s.gold===159')
    for w in [320,375,430,651,800,1024,1440]:
        p.set_viewport_size(dict(width=w,height=810))
        for page in ['Ludus','Market','Gladiators','Upgrades','Arena','Chronicle','Records','Result']:
            assert evaluate("p=>{go(p);return document.body.scrollWidth}",page)==w,(page,w)

    # Natural completion uses the same event sequence and does not pay twice.
    evaluate('go("Arena")')
    click('Scout')
    click('Begin fight · 30 energy')
    p.get_by_label('Playback speed').select_option('4')
    events = evaluate('s.battle.events')
    p.wait_for_function('!s.battle',timeout=15000)
    assert evaluate('s.gold===179 && s.records.length===2')
    assert evaluate('s.records[0].events') == events

    # Legacy, pre-automatic combat save.
    evaluate('s=fresh();s.team[0].hp=1;s.gold=0;s.battle={i:1,id:0,h:70,wave:0,turn:2,cd:1};save()')
    p.reload()
    assert evaluate('s.battle.start===70 && s.battle.events[0].round===3')
    click('Skip')
    assert evaluate('s.team.length===0 && s.gold>=75')
    p.locator('nav').get_by_text('Arena').click()
    click('Recruit a fighter')
    click('75 gold')
    assert evaluate('s.team.length===1 && s.gold===0')
    evaluate('s=fresh();s.records=[];s.team[0].hp=1;begin(0);skip()')
    assert evaluate('s.team[0].hp===1 && !s.records[0].win')

    # Every class should be able to trigger its unique ability.
    assert evaluate('''classes.every((c,i)=>{
        const f=fighterStats(recruit(i))
        return simulate(f,bouts[1],0,()=>.5).events.some(e=>e.title===c[4])
    })''')

    # Use the normal economy and stat limits, with no free stats or money.
    print(evaluate('''()=>{
      s=fresh();s.records=[];s.speed=1;idx=0;chosenStyle=0;go('Ludus')
      const f=s.team[0]
      buy(2,1)
      for(let j=0;j<3;j++){
        for(let n=0;n<40 && gain(f,drills[j]);n++){
          if(f.en<30) night()
          practice(0,j)
          modal.close()
        }
      }
      for(const i of [0,1,2,2,3,7,4,5,6]){
        if(bouts[i].req>s.fame) throw Error('Locked venue')
        while(f.hp<f.max||f.en<30) night()
        if(!f.g&&s.gold>=210) buy(1,5)
        if(!f.w&&s.gold>=190) buy(1,2)
        if(i===6){
          while(s.gold<360) night()
          buy(2,4);buy(2,7)
        }
        begin(i)
        skip()
        const b=s.records[0]
        if(!b.win||b.i!==i) throw Error('Failed at '+i)
        if(i===5 && b.events.filter(e=>e.side==='gate').length!==2) throw Error('Waves')
      }
      return {day:s.day,fame:s.fame,champ:s.champ}
    }'''))
    assert evaluate('s.champ')
    assert not errors,errors
    browser.close()
    print('All checks passed')
