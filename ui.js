const paths={
helmet:'M3 11Q2 1 13 1Q21 1 23 10L20 9Q14 1 6 10ZM5 13Q10 1 19 10L21 15L15 14L16 23L13 21L12 14L8 16L11 17L11 23L4 19Z',
Ludus:'M1 8L12 2L23 8ZM3 11H21M5 11V19M10 11V19M15 11V19M20 11V19M2 21H22',
Gladiators:'M8 13A5 5 0 1 1 8.1 13M1 22Q1 14 8 14T15 22M16 4Q24 8 16 13M17 15Q22 15 23 22',
Arena:'M2 2L7 3L19 16L16 19L3 7ZM14 21L21 14M18 18L22 22M2 22L10 14M3 14L10 21M14 9L19 3L22 2L21 7L17 11',
Market:'M3 10V21H21V10M1 10L4 3H20L23 10Q20 15 16 10Q12 15 8 10Q4 15 1 10M9 21V15H15V21',
Upgrades:'M2 20L13 9L16 12L5 23ZM9 6L14 1L23 10L18 15Z',
sun:'M18 12A6 6 0 1 1 6 12A6 6 0 1 1 18 12M12 1V4M12 20V23M1 12H4M20 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4',
gold:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M19 12A7 7 0 1 1 5 12A7 7 0 1 1 19 12M12 8L15 12L12 16L9 12Z',
fame:'M11 22Q0 16 5 4M13 22Q24 16 19 4M5 10L9 6M5 14L1 10M7 17L8 12M9 20L3 19M19 10L15 6M19 14L23 10M17 17L16 12M15 20L21 19',
scroll:'M3 6Q3 2 6 2H21V16H9V19Q9 22 6 22T3 19H6V6Z M10 7H17M10 11H16M6 22H18Q21 22 21 16',
moon:'M20 16A10 10 0 0 1 8 3A10 10 0 1 0 20 16Z',shield:'M12 2L21 6Q21 18 12 22Q3 18 3 6Z'}
paths.Council=paths.scroll
const icon=k=>'<svg '+(V>=41?'data-tip="'+iconNames[k]+'" ':'')+'viewBox="0 0 24 24" fill="'+(k=='helmet'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
function buttonAction(action) {
  if(V<34)return action
  const paid=/^(hire|auctionBid|treat|mend|assess|manumit|feast|cheer|support)\(([0-9,]*)\)$/.exec(action)
  if(!paid)return action
  return "service('"+paid[1]+"'"+(paid[2]?','+paid[2]:'')+")"
}
const btn=(label,action,c='',off=false)=>`<button class="${c}" onclick="${buttonAction(action)}" ${off?'disabled':''}>${label}</button>`
const buildings=[['Barracks',80,'House two additional fighters'],['Practice yard',55,'Double practice gains'],['Infirmary',70,'Recover 25 more health each night'],['Kitchen',65,'Recover 25 more energy each night'],['Forge',120,'All weapons deal 4 more damage'],['Shrine',130,'Gain 5 extra fame per victory'],['Merchant stalls',150,'Earn 15 extra gold each night'],['Stone villa',240,'All fighters gain 3 armor']]
const shops=[['Iron gladius','w',3,35],['Steel blade','w',7,95],['Masterwork spear','w',12,190],['Leather vest','g',2,40],['Bronze cuirass','g',5,115],['Imperial armor','g',9,210]]
const key=(V===2?'ludus-ash-v1':'house-ash-'+V)+(practiceMode?'-practice':''),fresh=()=>({day:1,gold:120,fame:0,team:[recruit(0)],built:[],log:[[1,'Gladiators','Marcus, your oldest friend, joins you as your first gladiator.'],[1,'Ludus','You establish your ludus with a small tent on the outskirts of Capua.']]})
Object.assign(paths,{
  pause:'M8 5V19M16 5V19', play:'M6 4L19 12L6 20Z', skip:'M3 5L13 12L3 19ZM19 5V19',
  arrow:'M4 12H20M14 6L20 12L14 18', close:'M5 5L19 19M5 19L19 5', plus:'M4 12H20M12 4V20',
  lock:'M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 14V17',
  check:'M3 12L9 18L21 5', bolt:'M14 2L4 13H11L10 22L20 10H13Z'
})
const app=document.getElementById('app'),modal=document.getElementById('modal')
const $=id=>document.getElementById(id)
function art(i=-1,arena=false) {
  if(!arena&&i>=4)return '<svg class="art" viewBox="'+(i%4*443.5+4)+' '+(i<8?4:448)+' 435 435" preserveAspectRatio="xMidYMid slice"><use href="#extraArt"/></svg>'
  const box=arena?(i<0?'0 0 1536 339':(i%4*384+4)+' '+(i<4?345:687)+' 376 333')
                 :(i<0?'0 0 1536 590':(i*384+3)+' 599 378 425')
  return `<svg class="art" aria-hidden="true" viewBox="${box}" preserveAspectRatio="xMidYMid slice"><use href="#${arena?'arena':'camp'}"/></svg>`
}
const portrait=(i,arena=false)=>'<div class="portrait">'+art(i,arena)+'</div>'
let page='Ludus',idx=0,toastTimer,storageOK=true,s
try { s=JSON.parse(localStorage.getItem(key)) || fresh() }
catch { storageOK=false; s=fresh() }
s.records ??= []
s.speed ??= 1
function save() {
  try { localStorage.setItem(key,JSON.stringify(s)) }
  catch { storageOK=false }
}
const has=i=>s.built.includes(i),cap=()=>has(0)?4:2
const atk=f=>f.a+bonuses("power",f)+f.w+(has(4)?4:0),def=f=>f.d+bonuses("defense",f)+f.g+(has(7)?3:0)
const fighterStats=f=>({...f,attack:atk(f),armor:def(f)})
const statline=f=>V>=38?metric("Arena",atk(f))+metric("shield",def(f))+metric("critical",critical(f)+"%"):`${atk(f)} attack · ${def(f)} armor · ${critical(f)}% critical`
function log(k,t) {
  s.log.unshift([s.day,k,t])
  s.log.length=Math.min(40,s.log.length)
}
function notify(text) {
  clearTimeout(toastTimer)
  $('toast').textContent=text
  $('toast').className='shown'
  toastTimer=setTimeout(()=>$('toast').className='',2300)
}
function go(p,i=idx) {
  if(s.battle||s.running) return
  $('toast').className=''
  page=p
  idx=i
  modal.close()
  render(true)
  window.scrollTo(0,0)
}
function meter(t,n,m,color) {
  return `<div class="row spread label">${t}<span>${n} / ${m}</span></div><div class="meter"><div style="width:${100*n/m}%;background:${color}"></div></div>`
}
function card(f,i) {
  const ready=f.en<30?'Tired':f.hp<f.max/2?'Wounded':'Ready'
  if(V>=38)return compactFighter(f,i,ready)
  return `<div class="fighter"><div class="face">${art(f.i)}</div><div class="info">
    <div class="row spread"><h3>${f.name}</h3><span class="tag ${ready==='Ready'?'':'warn'}">${ready}</span></div>
    <small class="gold">${profession(f)} · Level ${level(f)}</small>
    ${meter('Health',f.hp,f.max,'#c35542')+meter('Energy',f.en,100,'#d7aa58')}
    <div class="label stats">${statline(f)}${snippets("card",f,i)}</div>
    <div class="row wrap">${btn('Train','train('+i+')')+btn('Equip','equip('+i+')')+btn(icon('Arena')+' Fight',"go('Arena',"+i+")",'primary')}</div>
    </div></div>`
}
function roster() {
  return `<section class="panel"><div class="row spread"><h2>${icon('Gladiators')} Gladiators</h2><span class="sub">${s.team.length} / ${cap()} slots</span></div>
    ${s.team.map(card).join('')}
    <div class="recruit">${btn(icon('plus')+' Recruit gladiator',"go('Market')",'plain',s.team.length>=cap())}</div></section>`
}
function chronicle(full=false) {
  return `<section class="panel"><div class="row spread"><h2>${icon('scroll')} Chronicle</h2>${full?'':btn('View all',"go('Chronicle')",'plain')}</div>
    ${s.log.slice(0,full?40:4).map(([d,k,t])=>`<div class="row entry">${icon(k)}<div><small>Day ${d}</small>${t}</div></div>`).join('')}</section>`
}
function home() {
  const n=s.built.length
  return `<section class="hero">${estate()}<div>
    <small class="gold">◆ &nbsp; Capua, Italia</small><h1>House of Ash</h1>
    <p>${['Small Tent','Training Camp','Gladiator School','Grand Ludus','Imperial Ludus'][Math.floor(n/2)]} &nbsp; • &nbsp; Ludus Level ${1+n}</p>
    ${btn(icon('Upgrades')+' Upgrade Ludus',"go('Upgrades')")}</div></section>
    ${V>=39?timeStrip():''}<div class="grid">${roster()}<aside>${V>=38?'':newVersion()}${snippets("home")}${contractCard()}${chronicle()}</aside></div>`
}
function item(title,desc,action='',pic='') {
  return `<div class="panel row item">${pic}<div class="grow"><h3>${title}</h3><div class="description">${desc}</div></div>${action}</div>`
}
function select() {
  return '<select aria-label="Active fighter" onchange="idx=+this.value;render()">'+s.team.map((f,i)=>`<option value="${i}" ${i===idx?'selected':''}>${f.name} · ${f.hp} HP · ${f.en} energy</option>`).join('')+'</select>'
}
function heading(title,detail,action='') {
  return `<div class="row spread wrap"><div><h2>${title}</h2><p>${detail}</p></div>${action}</div>`
}
function gladiators() {
  return (V>=46?ranks():'')+`<div class="grid flush">${roster()}<aside><section class="panel"><h2>${icon('shield')} Fighter skills</h2>
  <p>Every three wins add a level and 1 attack. Critical chance rises by 2 points per level up to 35%.</p>
  ${s.team.map(f=>`<div class="entry"><small>${f.name} · ${profession(f)}</small><h3>${f.novice?"Untrained":classes[f.i][4]}</h3>
    <p>${f.novice?"Class unlocks at level 2":classes[f.i][5]}</p>
    <div class="label stats">${f.x} wins · ${3-f.x%3} to level ${level(f)+1}</div></div>`).join('')}</section>
    ${btn(icon('scroll')+' Fight records',"go('Records')")}</aside></div>`
}
function market(){return V>=45?prospects():oldMarket()}
function oldMarket() {
  const f=s.team[idx]
  return `<div class="stack">${snippets('market')}${heading('Slave market','Purchase a fighter’s freedom and recruit them to your house.',s.team.length+' / '+cap()+' slots')}
  ${classes.map(([c,h,a,d,skill,desc],i)=>s.team.some(t=>t.i===i)?'':item(recruit(i).name+' · '+c,
    V>=38?'<div class="metrics">'+metric('heart',h)+metric('Arena',a)+metric('shield',d)+'</div><details><summary>'+skill+'</summary>'+desc+'</details>':h+' HP · '+a+' attack · '+d+' armor<br><b>'+skill+'</b> · '+desc,
    btn(charge(price(75)),'buy(0,'+i+')','',s.gold<price(75)||s.team.length>=cap()),portrait(i))).join('')}
  ${s.team.length>=cap()?'<p>Barracks full.</p>':''}
  ${f?`<div id="armory">${heading('Armory',statline(f),select())}</div>
    ${shops.map(([name,k,v,c],i)=>item(name,'+'+v+(k==='w'?' attack':' armor')+' · '+(f[k]===v?'Equipped':'Current bonus +'+f[k]),
      V>=34&&f[k]===v?btn(salePrice(f,c)?'Sell '+charge(salePrice(f,c)):'Repair first','offerSale('+i+')','',!salePrice(f,c)):
      btn(f[k]===v?icon('check')+' Equipped':charge(price(c)),'buy(1,'+i+')','',s.gold<price(c)||f[k]>=v),icon(k==='w'?'Arena':'shield'))).join('')}`:''}</div>`
}
function equip(i) {
  if(V>=47)return go('Armory')
  go('Market',i)
  $('armory').scrollIntoView()
}
function buy(type,i,confirmed=false) {
  if(s.battle)return
  if(V>=34&&!confirmed){
    const f=s.team[idx]
    const [verb,title,desc,cost]=type===0?
      ['Recruit',recruit(i).name,classes[i][0]+' · 5 gold of food nightly.',price(75)]:
      type===1?['Buy',shops[i][0],f.name+' · +'+shops[i][2]+(shops[i][1]==='w'?' attack':' armor')+(f[shops[i][1]]?' · Replaces existing gear without a refund.':''),price(shops[i][3])]:
      ['Build',buildings[i][0],buildings[i][2]+' · 2 gold upkeep nightly.',buildings[i][1]]
    return trade('Confirm purchase',title,desc,-cost,()=>buy(type,i,true),verb)
  }
  const f=s.team[idx]
  let cost=price(75),message
  if(type===0) {
    if(s.team.length>=cap()||s.team.some(t=>t.i===i)||s.gold<cost) return
    s.team.push(recruit(i))
    message=recruit(i).name+' joined your house.'
  } else if(type===1) {
    const [name,k,v,c]=shops[i]
    if(f[k]>=v||s.gold<price(c)) return
    cost=price(c)
    f[k]=v
    message=f.name+' equipped '+name+'.'
  } else {
    cost=buildings[i][1]
    if(has(i)||s.gold<cost) return
    s.built.push(i)
    message=buildings[i][0]+' completed.'
  }
  emit("purchase",type,i,f)
  s.gold-=cost
  log(['Gladiators','Market','Upgrades'][type],message)
  render()
  notify(message)
}
function upgrades() {
  return '<div class="stack">'+heading('Ludus upgrades','Level '+(1+s.built.length)+' · '+s.built.length+' of 8 built')+
    buildings.map(([n,c,d],i)=>item(n,d,btn(has(i)?icon('check')+' Built':charge(c),'buy(2,'+i+')','',has(i)||s.gold<c),icon('Upgrades'))).join('')+'</div>'
}
function popup(title,body) {
  if(!body.includes('confirmTrade()'))pendingTrade=null
  modal.innerHTML='<div class="row spread"><h2>'+title+'</h2>'+btn('Close','modal.close()','plain')+'</div><div class="stack">'+body+'</div>'
  if(!modal.open) modal.showModal()
  modal.scrollTop=0
}
const drills=[['Strength','a',30,1,'Attack'],['Defense','d',14,1,'Armor'],['Endurance','max',180,6,'Health']]
const gain=(f,[,k,max,n])=>Math.max(0,Math.min(max-f[k],(has(1)?2:1)*n))
function train(i) {
  if(V>=39)return exercise(i)
  const f=s.team[i]
  popup('Train '+f.name,meter('Energy · 30 per drill',f.en,100,'#d7aa58')+drills.map((d,j)=>{
    const amount=gain(f,d)
    return item(d[0],d[4]+' '+[atk(f),def(f),f.max][j],btn(amount?'+'+amount:'Max','practice('+i+','+j+')','',f.en<30||!amount))
  }).join('')+'<p>End the day to recover. Training limits are 30 base attack, 14 base armor and 180 health.</p>')
}
function practice(i,j) {
  if(V>=39)return setTask(i,drillsByPlan[j])
  const f=s.team[i],d=drills[j],n=gain(f,d)
  if(!n||f.en<30) return
  f[d[1]]+=n
  if(j===2) f.hp+=n
  emit("drill",f,j)
  f.en-=30
  log('shield',f.name+' gained '+n+' '+d[4].toLowerCase()+' in practice.')
  render()
  train(i)
}
function night() {
  if(V>=39)return openPlan()
  if(enabled.some(u=>u.stop?.()))return
  if(s.battle) return
  const n=settleDay()
  render()
  notify('Day '+s.day+' · Fighters rested · +'+n+' gold')
}
function settleDay() {
  s.day++
  contract()
  const n=5+(has(6)?15:0)
  s.gold+=n
  s.team.forEach(f=>{
    f.hp=Math.min(f.max,f.hp+(V>=39?6:20)+(has(2)?(V>=39?12:25):0))
    f.en=Math.min(100,f.en+(V>=39?10:40)+(has(3)?(V>=39?15:25):0))
  })
  emit('daily')
  log('moon','Your house rests and collects '+n+' gold.')
  return n
}
function header() {
  const battle=!!s.battle,active=battle||['Records','Result'].includes(page)?'Arena':page==='Chronicle'?'Ludus':page
  if(V>=38)return compactHeader(battle||s.running,active)
  return '<header><div class="brand">'+icon('helmet')+'LUDUS</div>'+btn('V'+V+(practiceMode?' · Practice':' · Versions'),'versions()','version',battle)+
    [['sun','Day',s.day],['gold','Gold',s.gold],['fame','Fame',s.fame]].map(([k,t,n])=>'<div class="row">'+icon(k)+'<div><small>'+t+'</small>'+n+'</div></div>').join('')+
    btn(icon('moon')+' End day','night()','primary',battle)+'</header><div class="bar"><nav>'+
    ['Ludus','Gladiators','Arena','Market','Upgrades',...(V>2?['Council']:[])].map(p=>btn(icon(p)+(V>=48?({Gladiators:'Roster',Upgrades:'Build'}[p]||p):p),"go('"+p+"')",p===active?'active':'',battle)).join('')+'</nav></div>'
}
function render(animate=false) {
  emit("refresh")
  save()
  const views={Armory:armory,Plan:planner,Council:council,Ludus:home,Gladiators:gladiators,Arena:arenaPage,Market:market,Upgrades:upgrades,
    Chronicle:()=>chronicle(true),Records:records,Result:()=>fightView(s.records[recordIndex])}
  app.className=V>=38?'compact':''
  app.innerHTML=header()+'<main class="'+(animate?'fade':'')+'">'+
    (storageOK?'':'<p class="danger">Browser storage unavailable. Progress lasts until you close this page.</p>')+
    (s.champ&&!s.battle?'<small class="gold">♛ Champions of Rome</small>':'')+
    (s.battle?fightView(s.battle):s.running&&s.records.length?fightView(s.records[0]):views[page]())+
    (s.battle||V>=38?'':'<footer>'+btn('New campaign','resetGame()','plain')+'</footer>')+'</main>'
  if($('events')) $('events').scrollTop=$('events').scrollHeight
}
function resetGame() {
  if(!s.battle && confirm('Erase your saved house and begin again?')) {s=fresh();initUnits();go('Ludus',0)}
}

// A quote only commits from the confirm button. Closing the dialog discards it.
let pendingTrade=null
function trade(title,what,detail,change,commit,verb='Confirm') {
  if(s.battle||s.gold+change<0)return
  const balance=s.gold
  pendingTrade=()=>{
    if(s.gold!==balance||s.battle)return
    commit()
  }
  popup(title,`<div class="quote"><h3>${what}</h3><p>${detail}</p>
    <div class="row spread"><span>${change>0?'Receive':'Cost'}</span><b>${icon('gold')} ${Math.abs(change)}</b></div>
    <div class="row spread"><span>Balance after</span><span>${icon('gold')} ${balance+change}</span></div></div>
    <div class="row spread">${btn('Cancel','cancelTrade()')}${btn(verb,'confirmTrade()','primary')}</div>`)
}
function cancelTrade(){pendingTrade=null;modal.close()}
function confirmTrade(){
  if(!modal.open)return
  const action=pendingTrade
  cancelTrade()
  action?.()
}
function salePrice(f,cost){return Math.floor(price(cost)*.5*f.condition/100)}
function offerSale(i){
  const f=s.team[idx],[name,k,v,c]=shops[i]
  if(!f||f[k]!==v)return
  const cash=salePrice(f,c)
  if(!cash)return
  trade('Confirm sale',name,f.name+' will unequip this item. Condition '+f.condition+'%.',cash,()=>{
    if(f[k]!==v)return
    f[k]=0
    s.gold+=cash
    report(f.name+' sold '+name+' for '+cash+' gold.')
  },'Sell')
}
function service(kind,n,cost) {
  const f=s.team[n]
  const offers={
    hire:()=>[employed(n)?'Dismiss':'Hire',posts[n][0],employed(n)?'Remove this perk and salary.':'Salary · 4 gold each night.',employed(n)?0:55,()=>hire(n)],
    auctionBid:()=>['Bid',recruit(n).name,'Only a winning bid costs gold. One offer today.',cost,()=>auctionBid(n,cost)],
    treat:()=>['Treat',f.name,'Clear the injury.',20,()=>treat(n)],
    assess:()=>['Assess',f.name,'Reveal potential.',15,()=>assess(n)],
    mend:()=>['Repair',f.name,'Restore all gear to 100%.',12,()=>mend(n)],
    cheer:()=>['Buy gift',f.name,'Restore up to 25 morale.',10,()=>cheer(n)],
    feast:()=>['Buy feast','Barracks','Reduce unrest by up to 35.',20,()=>feast()],
    manumit:()=>['Grant freedom',f.name,'Award a wooden sword and gain 12 fame.',25,()=>manumit(n)],
    support:()=>['Sponsor',parties[n][0],'Other factions lose one favor.',25,()=>support(n)]
  }
  const [verb,title,detail,amount,commit]=offers[kind]()
  trade(verb+'?',title,detail,-amount,commit,verb)
}
Object.assign(paths,{
  heart:'M12 21L3 12C-3 3 8 0 12 7C16 0 27 3 21 12Z',
  xp:'M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z',
  dealt:'M4 20L19 5M8 13L11 16M5 16L8 19M12 4L20 4L20 12',
  taken:'M20 4L5 19M4 11V20H13M15 5L19 9',
  dice:'M3 3H21V21H3ZM7 7h2v2H7ZM11 11h2v2h-2ZM15 15h2v2h-2Z',
  rounds:'M4 10A8 8 0 1 1 5 17M4 4V10H10M12 7V12L16 14'
})

Object.assign(paths,{
  options:'M3 6H7M11 6H21M3 12H14M18 12H21M3 18H6M10 18H21M11 6a2 2 0 1 1-4 0a2 2 0 1 1 4 0M18 12a2 2 0 1 1-4 0a2 2 0 1 1 4 0M10 18a2 2 0 1 1-4 0a2 2 0 1 1 4 0',
  help:'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1M12 16v2',
  morale:'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M8 8v3M16 8v3M7 14Q12 21 17 14',
  critical:'M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0M12 1V8M12 16V23M1 12H8M16 12H23M11 12H13',
  injury:'M9 3H15V9H21V15H15V21H9V15H3V9H9Z',
  crowd:'M2 3L6 10L11 7L12 3L13 7L18 10L22 3L19 17H5ZM5 20H19',
  Council:'M5 22V2M5 3Q10 1 14 4L21 3V15L14 16Q10 13 5 15'
})
const glossary={
  Resources:{gold:'Gold · spending money',fame:'Fame · arena access',sun:'Day · campaign time',moon:'End day or night',xp:'Experience · skill points'},
  Fighters:{heart:'Health',bolt:'Energy',Arena:'Attack and arena',shield:'Armor and defense',critical:'Critical hit chance',injury:'Injury and treatment',morale:'Morale'},
  Combat:{crowd:'Crowd favor',rounds:'Rounds or time',dice:'Wager',dealt:'Damage dealt',taken:'Damage taken',pause:'Pause',play:'Resume',skip:'Skip to result'},
  House:{helmet:'Ludus emblem',Ludus:'Ludus home',Gladiators:'Gladiators and roster',Market:'Market',Upgrades:'Upgrades and repairs',Council:'House council',scroll:'Chronicle and records'},
  Controls:{options:'Options',help:'Icon guide',lock:'Locked',check:'Complete or equipped',plus:'Add or recruit',close:'Close',arrow:'Continue'}
}
if(V>=47){paths.Armory='M5 3L12 6L19 3L22 9L18 11V21H6V11L2 9Z';glossary.House.Armory='Armory · buy and assign gear'}
const iconNames=Object.assign({},...Object.values(glossary))
function metric(k,value){
  return `<span class="metric ${k}" title="${iconNames[k]}" aria-label="${iconNames[k]} ${value}">${icon(k)}${value}</span>`
}
function charge(n){return V>=38?metric('gold',n):n+' gold'}
let shortcut=true
try{shortcut=localStorage.getItem('ludus-icons')!=='off'}catch{}
function switchGuide(on){
  shortcut=on
  try{localStorage.setItem('ludus-icons',on?'on':'off')}catch{}
  $('quickHelp').hidden=!on
}
function pauseForHelp(){if(s.battle&&!s.battle.paused)togglePause()}
function settings(){
  pauseForHelp()
  popup('Options',`<div class="row">${btn(icon('help')+' Help · all icons','guide(true)')}</div>
    <label class="row spread option">Show corner help<input type="checkbox" ${shortcut?'checked':''} onchange="switchGuide(this.checked)"></label>
    ${V>=39&&!s.battle&&!s.running&&previousSave()?btn('Copy V'+sourceSlot()+' save','offerCopy()'):''}
    ${V>=49&&!s.running&&!s.battle?btn('Cheats','cheats()'):''}
    ${s.running&&!s.battle?'':s.battle?'<p>Fight paused. Close and tap Resume to continue.</p>':'<div class="row spread">'+btn('Versions','versions()')+btn('New campaign','resetGame()','plain')+'</div>'}`)
}
function guide(back=false){
  pauseForHelp()
  popup('Icon guide',(back?btn('Options','settings()','plain'):'')+Object.entries(glossary).map(([group,items])=>
    '<section><small>'+group+'</small><div class="guideGrid">'+Object.entries(items).map(([k,label])=>'<div>'+icon(k)+label+'</div>').join('')+'</div></section>').join(''))
}
function compactHeader(battle,active){
  return `<header class="compactHead ${V>=48?'modern':''}">
    <div class="brand">${icon('helmet')}LUDUS</div>
    <button class="version" aria-label="Versions" onclick="versions()" ${battle?'disabled':''}>V${V}${practiceMode?' · P':''}</button>
    ${V>=48?btn('Update','updateGame()','plain',battle):''}
    <div class="wallet">${metric('sun',s.day)+(V>=39?'<span class="phaseCaption">'+phaseName()+'</span>':'')+metric('gold',s.gold)+metric('fame',s.fame)}</div>
    <button aria-label="Options" title="Options" onclick="settings()" class="plain">${icon('options')}</button>
    ${btn(V>=39?icon('rounds')+' Plan':icon('moon')+' End day','night()','primary',battle)}
    </header><div class="bar"><nav>${['Ludus','Gladiators','Arena','Market',...(V>=47?['Armory']:[]),'Upgrades','Council'].map(p=>btn(icon(p)+(V>=48?({Gladiators:'Roster',Upgrades:'Build'}[p]||p):p),"go('"+p+"')",p===active?'active':'',battle)).join('')}</nav></div>
    <button id="quickHelp" aria-label="Icon guide" title="Icon guide" onclick="guide()" ${shortcut?'':'hidden'}>${icon('help')}</button>`
}
function gauges(f){
  return [['heart',f.hp,f.max],['bolt',f.en,100]].map(([k,v,max])=>`<div class="gauge ${k}">
    ${metric(k,'')}<div class="meter"><div style="width:${100*v/max}%"></div></div><span>${v}/${max}</span></div>`).join('')
}
function compactFighter(f,i,ready){
  if(V>=39)ready=restriction(f)|| (f.order?'Scheduled':acted(f)?f.action.label:ready==='Ready'?f.feeling:ready)
  return `<section class="fighter slim"><div class="face">${art(f.i)}</div><div class="info">
    <div class="row spread"><h3>${f.name}</h3><span class="tag ${ready==='Ready'?'':'warn'}">${ready}</span></div>
    <small>${profession(f)} · Lvl ${level(f)}</small>
    ${V>=41?bars(f,true):gauges(f)}
    <div class="metrics">${V>=41?'':statline(f)+metric('morale',f.morale)+metric('xp',f.xp)}</div>
    <div class="row wrap">${btn(V>=39?'Plan':'Train',V>=39?'openPlan('+i+')':'train('+i+')')+btn('Equip','equip('+i+')')+btn('Fight',"go('Arena',"+i+")",'primary',blocked(f)||acted(f)||f.en<30)}</div>
    ${school(f,i)}</div><details><summary>Profile · ${traits[f.i%4][0]}${f.hurt?' · Injured':''}</summary>
    <p>${epithet(f)} · ${f.x} wins · ${f.free?'Free':'Under contract'} · ${f.condition}% gear${f.hurt?' · Injured for '+f.hurt+' days':''}</p>
    <p>${f.novice?"Untrained":classes[f.i][4]} · ${f.novice?"Class unlocks at level 2":classes[f.i][5]}</p></details></section>`
}
