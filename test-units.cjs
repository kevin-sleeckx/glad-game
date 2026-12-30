const vm=require('node:vm')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const code=['engine','units','release','ui','arena'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')
const games=new Map()
function load(v,practice=false){
  const div={style:{},querySelector(){},querySelectorAll(){return []},close(){this.open=false},showModal(){this.open=true},scrollIntoView(){},animate(){}}
  const scope={document:{getElementById:()=>div},window:{scrollTo(){}},
    location:{search:'?v='+v+(practice?'&practice=1':'')},
    localStorage:{getItem:k=>games.get(k)??null,setItem:(k,val)=>games.set(k,val)},
    URLSearchParams,console,clearTimeout(){},setTimeout(){},confirm(){return true}}
  const context=vm.createContext(scope)
  const run=source=>vm.runInContext(source,context)
  run('Math.random=()=>0.5')
  run(code)
  assert.equal(run('V'),v)
  return run
}
const max=Number(process.argv[2]||38)
for(let n=2;n<=max;n++){
  for(const practice of [false,true]){
    const run=load(n,practice)
    assert.equal(run('s.gold'),practice?1800:120)
    run(`
      for (let i=2;i<=V;i++)openUnit(i)
      for(const p of ['Arena','Ludus','Gladiators','Market','Upgrades'])go(p)
      for(let i=0;i<5;i++){if(s.incident!=null)decide(0);night()}
      enter(0);begin(0);skip()
      if(s.records.length!==1)throw Error('Missing fight record')
      versions()`)
    assert.equal(load(n,practice)('s.records.length'),1)
  }
}
assert.equal(games.size,(max-1)*2)
console.log('Campaign and practice versions through',max,'OK')
if(max<33)process.exit(0)
games.clear()
const run=load(33,true)
const check=(src)=>assert.ok(run(src),src)
check('openUnit(3);begin(rivals[0]);skip();s.houses[0].l===1')
check('s.team[0].hurt=3;treat(0);s.team[0].hurt===0')
check('traits[0][1]===2')
check('hire(1);practice(0,0);s.team[0].en===50')
check('s.team[0].en=100;enter(0);stake=15;begin(0);skip();s.records[0].stake===15')
check('support(0);decide(0);night();support(0);s.favor[0]===2')
check('for(const i of cup){s.team[0].hp=140;s.team[0].en=100;begin(i);skip()};s.cup.wins===1')
check('manumit(0);s.team[0].free')
check('buy(2,1);estate().includes("estateArt")')
check('s.unrest=100;night();s.unrest===35')
check('assess(0);s.team[0].talent>0')
check('s.team.forEach(f=>f.en=100);bond(1);s.bonds["0-1"]===1')
check('mood(s.team[0],100);s.team[0].morale===100')
check('specialize(0,"precision");s.team[0].precision===1')
check('s.team[0].renown>0')
check('s.team[0].a=11;begin(formations[1]);skip();s.team[0].a=23;s.records[0].events.some(e=>e.title==="Support")')
check('applause(s.records[0])>30')
check('race(0);s.race.laps.length===4')
check('s.records[0].events.some(e=>e.title==="Bleeding")')
check('s.team[0].en=100;s.team[0].hp=140;begin(legends[0]);skip();s.relics.includes(0)')
check('expenses()===23')
check('credit();s.debt===100')
check('s.rate>=80&&s.rate<=120')
check('auctionBid(3,95);s.team.length===4')
check('mend(0);s.team[0].condition===100')
check('s.arrears=90;render();s.insolvent')
check('rescue(0);s.arrears===0&&s.gold===75')
check('s.incident=2;decide(1);s.gold===135')
check('classes.length===11 && classes.every((c,i)=>simulate(fighterStats(recruit(i)),bouts[6],0,()=>.5).events.some(e=>e.title===c[4]))')
check('s.legacy.wins>0 && s.badges.length>0')
check('s.champ=true;succession();s.legacy.generation===2&&s.badges.includes(9)')
console.log('Mechanics checks passed')
if(max>=34){
  const tradeTest=load(34)
  assert.ok(tradeTest(`
    s.gold=500
    buy(1,0);cancelTrade();confirmTrade()
    s.gold===500&&!s.team[0].w`))
  assert.ok(tradeTest('buy(1,0);confirmTrade();confirmTrade();s.team[0].w===3&&s.gold===500-price(35)'))
  assert.ok(tradeTest('offerSale(0);cancelTrade();s.team[0].w===3'))
  assert.ok(tradeTest('offerSale(0);confirmTrade();!s.team[0].w&&s.gold===500-price(35)+Math.floor(price(35)/2)'))
  assert.ok(tradeTest("service('hire',1);confirmTrade();employed(1)"))
  assert.ok(tradeTest('buy(2,1);confirmTrade();has(1)'))
}
if(max>=35){
  const bet=load(35)
  assert.ok(bet("enter(0);offers.length>0&&offers.every(q=>q.field!=='win')"))
  assert.ok(bet("ticket=0;stake=15;chooseStyle(0,1);ticket===-1&&!stake"))
  assert.ok(bet("ticket=0;stake=15;begin(0);s.gold===105&&s.battle.bet.returnGold>15"))
  assert.ok(bet("skip();const paid=s.gold;skip();s.gold===paid&&Number.isInteger(s.records[0].betNet)"))
  assert.ok(bet(`const trial={stake:5,bet:{field:'rounds',limit:4,side:false,returnGold:12},rounds:5}
    settleTicket(trial);trial.betNet===7`))
}
if(max>=36) {
  const meter=load(36)
  assert.ok(meter(`const bout={cursor:0,i:0,f:{max:100},events:[{side:'ally',title:'Strike',damage:10,hp:100,enemy:45},{side:'rival',title:'Heavy blow',damage:36,hp:64,enemy:45}]}
    const shares=[0,1,2].map(n=>{bout.cursor=n;return crowdShare(bout)})
    shares[0]===50&&shares[1]>50&&shares[2]<50`))
}
if(max>=37){
  const result=load(37)
  assert.ok(result(`enter(0);ticket=0;stake=15;begin(0);skip()
    const rr=s.records[0].report
    rr.gold===s.gold-120&&rr.fame===s.fame&&rr.xp===20&&['gold','fame'].every(k=>rr.lines.filter(l=>l.k===k).reduce((v,l)=>v+l.n,0)===rr[k])`))
}
if(max>=38){
  const help=load(38)
  assert.ok(help("Object.keys(paths).every(k=>iconNames[k])"))
  assert.ok(help("switchGuide(false);!shortcut"))
  assert.ok(load(38)("!shortcut"))
  assert.ok(help("settings();guide(true);modal.innerHTML.includes('Crowd favor')"))
}
