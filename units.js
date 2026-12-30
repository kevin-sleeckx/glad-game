// Each release adds one set of hooks. Earlier releases never run later hooks.
const releases=[,,{title:'Automatic combat',hint:'Choose an exhibition in Arena and watch or skip it.'}]
function unit(n,title,hint,hooks) { releases[n]={title,hint,...hooks} }
function emit(event,...args) {
  for(const u of enabled) u[event]?.(...args)
}
function snippets(event,...args) {
  return enabled.map(u=>u[event]?.(...args)||'').join('')
}
function bonuses(event,f) {
  return enabled.reduce((v,u)=>v+(u[event]?.(f)||0),0)
}
function initUnits() {
  s.records??=[]
  s.speed??=1
  if(practiceMode&&!s.prepared) {
    s.prepared=true
    s.gold=1800;s.fame=155
    s.team=[0,1,2].map(i=>({...recruit(i),hp:140,max:140,a:23,d:10,x:6,w:7,g:5}))
    s.built=[0]
    log('Arena','Practice save · Three veteran fighters, 1,800 gold and access to Rome.')
  }
  emit('init')
}
function versions() {
  popup('Play a version','<p>Each update includes earlier features. Campaign and practice saves are separate for every version. Practice starts with three veterans and extra gold.</p>'+
    releases.map((r,n)=>`<section class="choice ${V===n?'current':''}"><h3>V${n} · ${r.title}</h3><p>${r.hint}</p>
    <div class="row"><a href="?v=${n}">Campaign</a><a href="?v=${n}&practice=1">Practice</a></div></section>`).join(''))
  const current=modal.querySelector('.current')
  if(current)modal.scrollTop=Math.max(0,current.offsetTop-modal.clientHeight/2)
}
function openUnit(n) {
  modal.close()
  focusUnit=n
  if(releases[n].panel) go('Council')
  else go(releases[n].page||'Arena')
}
function council() {
  const tabs=enabled.filter(r=>r.panel)
  const u=releases[focusUnit]?.panel?releases[focusUnit]:tabs[0]
  const groups=[['People',4,5,10,13,14,15,16,17],['Rome',3,8,9,18,20,22],['Estate',6,12,23,24,25,27,28,29],['History',30,32,33]]
  const active=groups.find(g=>g.includes(releases.indexOf(u)))
  if(V>=48){
    const id=releases.indexOf(u)
    const choices=groups.map(([title,...ids])=>'<optgroup label="'+title+'">'+ids.map(n=>'<option value="'+n+'" '+(n===id?'selected':'')+'>'+releases[n].title+'</option>').join('')+'</optgroup>').join('')
    return '<div class="stack"><div class="row spread wrap"><h2>House council</h2><select aria-label="Council business" onchange="openUnit(+this.value)">'+choices+'</select></div>'+
    ([3,9,14,18,20,22].includes(id)&&s.team.length?select():'')+
    '<details><summary>Rules</summary><p>'+(id===9?'Win three rounds. Crowd favor determines mercy.':u.hint)+'</p></details>'+u.panel()+'</div>'
  }
  const sections=groups.map(([name,...ids])=>{
    const first=ids.find(i=>i<=V)
    return first?btn(name,'openUnit('+first+')',name===active[0]?'picked':'plain'):''
  }).join('')
  return '<div class="stack">'+heading('House council','Manage the estate and its dealings in Rome.',btn('Versions','versions()'))+
    '<div class="tabs sections">'+sections+'</div><div class="tabs">'+tabs.filter(r=>active.includes(releases.indexOf(r))).map(r=>btn(r.short||r.title,'openUnit('+releases.indexOf(r)+')',r===u?'picked':'plain')).join('')+'</div>'+
    heading(u.title,V>=44&&u===releases[9]?'Win three rounds. The crowd judges each loser.':u.hint,s.team.length?select():'')+u.panel()+'</div>'
}
function report(message) {
  log('scroll',message)
  modal.close()
  if(s.running)return
  render()
  notify(message)
}
function forTeam(cb) {
  return s.team.map((f,i)=>cb(f,i)).join('')||btn('Recruit',"go('Market')")
}
function addBout(b) {
  return bouts.push({...b,req:0,safe:true})-1
}
function scoutButton(i,label='Scout',disabled=false) {
  const f=s.team[idx]
  return btn(!f?'Recruit first':blocked(f)?'Injured':acted(f)?'Busy':f.en<30?'Rest first':label,'enter('+i+')','',!f||blocked(f)||acted(f)||f.en<30||disabled)
}
function newVersion() {
  const next=V<releases.length-1?'<a href="?v='+(V+1)+(practiceMode?'&practice=1':'')+'">Next · V'+(V+1)+'</a>':''
  return '<section class="release"><div><small>V'+V+' · '+(practiceMode?'Practice':'Campaign')+'</small><h3>'+releases[V].title+'</h3><p>'+releases[V].hint+'</p><div class="row">'+
    btn('Explore','openUnit('+V+')')+next+'</div></div></section>'
}

// Release selection is initialized at the end of this file.

const houses='Vesta Corvus Nerva Lupa Felix Rufus Varro Drusus Magnus Aelius Scipio Valens Aquila Nero Caesar'.split(' ')
const rivals=[]
unit(3,'Rival houses','Challenge a champion in a nonlethal duel. Rivals train and earn fame each night.',{
  short:'Rivals',
  setup(){
    houses.forEach((name,i)=>rivals.push(addBout({city:'House '+name,type:'Rival duel',name:['Silvanus','Gaius','Brutus','Cato','Aulus'][i%5]+' of '+name,pic:i%4,hp:65+i*10,attack:12+i*2,gold:25+i*4,fame:7+i})))
  },
  init(){s.houses??=houses.map((name,i)=>({name,fame:5+i*10,w:0,l:0,rank:0}))},
  daily(){
    s.houses.forEach(h=>{
      h.fame+=Math.floor(Math.random()*4)
      if(Math.random()<.25) h.rank=Math.min(h.rank+1,8)
    })
  },
  refresh(){
    s.houses.forEach((h,i)=>Object.assign(bouts[rivals[i]],{hp:65+i*10+4*h.rank,attack:12+i*2+h.rank}))
  },
  finish(b){
    const h=s.houses[rivals.indexOf(b.i)]
    if(!h)return
    if(b.win) h.l++
    else {h.w++;h.fame+=10}
    b.extra=' House '+h.name+' has '+h.w+' wins and '+h.l+' losses against you.'
  },
  panel(){
    const table=[...s.houses,{name:'Ash',fame:s.fame}].sort((a,b)=>b.fame-a.fame)
    return '<p>House of Ash ranks '+(table.findIndex(h=>h.name==='Ash')+1)+' of 16 by fame.</p>'+table.map((h,k)=>{
      const i=s.houses.indexOf(h),id=rivals[i],b=bouts[id]
      return item((k+1)+'. House '+h.name+' · '+h.fame+' fame',i<0?'Your house':b.name+' · '+b.hp+' HP · '+b.attack+' attack · Rival record '+h.w+'W / '+h.l+'L',i<0?'':scoutButton(id,'Duel'),i<0?icon('fame'):portrait(b.pic,true))
    }).join('')
  }
})

unit(4,'Injuries','Taking 20 damage risks a strain. At 45 damage a fracture is certain. Treat injuries or rest.',{
  finish(b,f){
    if(!s.team.includes(f)||b.taken<20||b.taken<45&&Math.random()>.5)return
    f.hurt=Math.max(f.hurt||0,b.taken>=45?4:2)
    b.extra=(b.extra||'')+' Injured for '+f.hurt+' days.'
  },
  power:f=>f.hurt?-4:0,
  daily(){for(const f of s.team) if(f.hurt) f.hurt--},
  card:f=>f.hurt?' · Injured '+f.hurt+'d':'',
  panel:()=>forTeam((f,i)=>item(f.name,f.hurt?f.hurt+' days left · −4 attack':'Fit',btn('Treat · 20','treat('+i+')','',!f.hurt||s.gold<20),portrait(f.i)))
})
function treat(i){s.gold-=20;s.team[i].hurt=0;report(s.team[i].name+' is fit to fight.')}

const traits=[['Brave',2,0],['Reckless',4,-2],['Cautious',-1,3],['Stoic',0,2]]
unit(5,'Personalities','Each temperament changes attack and armor. Compare recruits before buying.',{
  power:f=>traits[f.i%4][1],defense:f=>traits[f.i%4][2],
  card:f=>' · '+traits[f.i%4][0],
  panel:()=>classes.map((c,i)=>{
    const [name,a,d]=traits[i%4]
    return item(recruit(i).name+' · '+name,c[0]+' · Attack '+(a>=0?'+':'')+a+' · Armor '+(d>=0?'+':'')+d,'',portrait(i))
  }).join('')
})

const posts=[['Physician','Heal an extra 12 HP and reduce injury duration by another day each night.'],['Doctore','Refund 10 energy per drill.'],['Smith','Add 2 attack to fighters carrying purchased weapons.'],['Steward','Gather 8 gold per day.'],['Guard','Adds 1 armor through defensive drills.']]
function employed(i){return s.staff?.includes(i)}
function hire(i){
  if(employed(i)) s.staff.splice(s.staff.indexOf(i),1)
  else {s.staff.push(i);s.gold-=55}
  report(posts[i][0]+(employed(i)?' hired.':' dismissed.'))
}
unit(6,'Staff','Hire specialists for 55 gold each. Dismissal is free.',{
  init(){s.staff??=[]},
  daily(){
    if(employed(0)) for(const f of s.team){f.hp=Math.min(f.max,f.hp+12);if(f.hurt)f.hurt--}
    if(employed(3))s.gold+=8
  },
  drill(f){if(employed(1))f.en+=10},
  power:f=>employed(2)&&f.w?2:0,
  defense:()=>employed(4)?1:0,
  panel:()=>posts.map(([name,perk],i)=>item(name,perk,btn(employed(i)?'Dismiss':'Hire · 55','hire('+i+')','',!employed(i)&&s.gold<55))).join('')
})

let stake=0
unit(7,'Betting','Scout a fight and optionally stake house gold. A win returns double your stake.',{
  page:'Arena',
  scout(){stake=0},
  options:()=>V>=35?'<div id="book"></div>':'<label class="row spread">Bet on your fighter <select aria-label="Stake" onchange="stake=+this.value">'+[0,5,15,30].filter(n=>n<=s.gold).map(n=>'<option value="'+n+'">'+(n?n+' gold':'No bet')+'</option>').join('')+'</select></label><p>In-game gold only. Win to receive twice the stake.</p>',
  begin(b){if(V>=35)return bookTicket(b);b.stake=Math.min(s.gold,stake);s.gold-=b.stake;stake=0},
  finish(b){
    if(!b.stake)return
    if(b.bet)return settleTicket(b)
    if(b.win)s.gold+=2*b.stake
    b.extra=(b.extra||'')+' Bet '+(b.win?'won':'lost')+' · '+b.stake+' gold.'
  }
})

const parties=[['Senate','A well-connected senator grants +4 fame per win.'],['Merchants','Trade concessions bring 12 gold per day.'],['Legion','Veteran instructors grant +3 armor.']]
function support(i){
  if(s.lobbyDay===s.day||s.gold<25)return
  s.gold-=25;s.lobbyDay=s.day
  s.favor=s.favor.map((v,j)=>j===i?v+1:Math.max(0,v-1))
  report('You sponsored the '+parties[i][0]+'.')
}
unit(8,'Politics','Sponsor one faction per day. Two favor activates its perk. Opponents lose one favor.',{
  init(){s.favor??=[0,0,0]},
  daily(){if(s.favor[1]>=2)s.gold+=12},
  defense:()=>s.favor[2]>=2?3:0,
  finish(b){if(b.win&&s.favor[0]>=2){s.fame+=4;b.extra=(b.extra||'')+' Senate bonus +4 fame.'}},
  panel:()=>parties.map(([n,d],i)=>item(n+' · '+s.favor[i]+' favor',d,btn('Sponsor · 25','support('+i+')','',s.lobbyDay===s.day||s.gold<25))).join('')
})

const cup=[]
unit(9,'Tournaments','Win three consecutive nonlethal rounds with one fighter. Losing resets your bracket. Rest between bouts.',{
  setup(){
    ;['Quintus','Marcellus','Agrippa'].forEach((name,i)=>cup.push(addBout({city:'Capua Cup',name,pic:i+1,type:['Quarterfinal','Semifinal','Final'][i],hp:65+i*32,attack:14+i*6,gold:20+i*10,fame:5+i*4})))
  },
  init(){s.cup??={round:0,wins:0}},
  refresh(){if(!s.team.some(f=>f.cupEntry))s.cup.round=0},
  finish(b,f){
    if(!cup.includes(b.i))return
    f.cupEntry=b.win
    s.cup.round=b.win?s.cup.round+1:0
    if(s.cup.round===3){
      s.cup.wins++;s.cup.round=0;f.cupEntry=false;s.gold+=120
      b.extra=(b.extra||'')+' Capua Cup champion! +120 gold.'
    }
  },
  panel(){
    const entry=s.team.find(f=>f.cupEntry)
    return '<p>Titles won · '+s.cup.wins+(entry?' · Entrant '+entry.name:' · Winner earns 120 extra gold')+'</p>'+
      cup.map((id,j)=>item(bouts[id].type,bouts[id].name+' · '+bouts[id].hp+' HP',j===s.cup.round?scoutButton(id,entry&&entry!==s.team[idx]?'Select '+entry.name:'Compete',!!entry&&entry!==s.team[idx]):j<s.cup.round?'Won':'Locked',portrait(bouts[id].pic,true))).join('')
  }
})

function manumit(i){
  const f=s.team[i]
  if(f.free||f.x<3||s.gold<25)return
  f.free=true;s.gold-=25;s.fame+=12
  report(f.name+' earned a wooden sword and chose to stay as a free fighter. +12 fame.')
}
unit(10,'Freedom','After three wins, pay 25 gold for a wooden sword. Free fighters stay voluntarily and gain 2 attack.',{
  power:f=>f.free?2:0,
  card:f=>f.free?' · Free':'',
  panel:()=>forTeam((f,i)=>item(f.name,f.x+' wins · '+(f.free?'Free fighter':'Earn 12 fame by granting freedom.'),btn(f.free?'Free':'Grant freedom','manumit('+i+')','',f.free||f.x<3||s.gold<25),portrait(f.i)))
})

function estate(){
  const tier=Math.floor(s.built.length/2)
  if(!tier||V<11)return art()
  const y=[0,3,317,631,944][tier]
  return '<svg class="art" viewBox="0 '+y+' 1254 307" preserveAspectRatio="xMidYMid slice"><use href="#estateArt"/></svg>'
}
unit(11,'Evolving ludus','Build two upgrades per stage. Return to Ludus to see your new estate.',{
  page:'Upgrades',
  home:()=>s.built.length===8?'<p>Imperial estate complete.</p>':'<p>Next estate appearance in '+(2-s.built.length%2)+' upgrades.</p>'
})

function feast(){
  if(s.gold<20)return
  s.gold-=20;s.unrest=Math.max(0,s.unrest-35)
  report('A feast calms the barracks.')
}
unit(12,'Rebellions','Repeated drills raise unrest. At 100, a revolt costs up to 60 gold and drains energy. Guards and rest reduce it.',{
  init(){s.unrest??=0},
  drill(f){if(!f.free)s.unrest=Math.min(100,s.unrest+18)},
  daily(){
    if(s.unrest>=100){
      const lost=Math.min(s.gold,60)
      s.gold-=lost
      for(const f of s.team)if(!f.free) f.en=0
      s.unrest=35
      log('Arena','Barracks revolt! Lost '+lost+' gold. Unfree fighters refuse to work today.')
    }else s.unrest=Math.max(0,s.unrest-(employed(4)?22:8))
  },
  home:()=>s.unrest>=50?item('Unrest · '+s.unrest+' / 100','Risk of revolt',btn('Council','openUnit(12)')):'',
  panel:()=>item('Barracks',meter('Unrest',s.unrest,100,'#cb6243')+'Free fighters train without unrest.',btn('Feast · 20','feast()','',s.gold<20||!s.unrest))
})

function assess(i){
  const f=s.team[i]
  if(f.scouted||s.gold<15)return
  s.gold-=15;f.scouted=true
  report(f.name+' has '+f.talent+' potential.')
}
unit(13,'Hidden potential','Assess a fighter for 15 gold. Identifying potential unlocks an extra attack bonus per level gained.',{
  short:'Potential',
  refresh(){for(const f of s.team)f.talent??=1+Math.floor(Math.random()*3)},
  power:f=>f.scouted?(f.talent||1)*(level(f)-1):0,
  panel:()=>forTeam((f,i)=>item(f.name,f.scouted?['','Steady','Gifted','Exceptional'][f.talent]+' · +'+f.talent+' attack per level after the first':'Undiscovered',btn(f.scouted?'Assessed':'Assess · 15','assess('+i+')','',f.scouted||s.gold<15),portrait(f.i)))
})

function connection(f,g){return [identity(f),identity(g)].sort().join('-')}
function bond(j){
  const f=s.team[idx],g=s.team[j],k=connection(f,g)
  if(blocked(f,'train')||blocked(g,'train')||acted(f)||acted(g)||f===g||f.en<15||g.en<15)return
  if(V>=40&&!s.running){
    f.order={pair:identity(g)};g.order={support:identity(f)}
    return openPlan()
  }
  startAction(f,'Paired drills','Connected')
  startAction(g,'Paired drills','Connected')
  s.bonds[k]=Math.min(3,(s.bonds[k]||0)+1)
  f.en-=15;g.en-=15
  report(f.name+' and '+g.name+' trained together.')
}
unit(14,'Relationships','Pair fighters for 15 energy each. Friendships add armor. A defeat can sour a friendship.',{
  init(){s.bonds??={}},
  defense(f){return Math.max(0,...s.team.map(g=>s.bonds[connection(f,g)]||0))},
  finish(b,f){
    for(const g of s.team){
      const k=connection(f,g)
      if(!s.team.includes(f))delete s.bonds[k]
      else if(!b.win&&f!==g)s.bonds[k]=Math.max(-1,(s.bonds[k]||0)-1)
    }
  },
  panel(){
    const f=s.team[idx]
    if(s.team.length<2)return btn('Recruit a partner',"go('Market')")
    return forTeam((g,j)=>{
      if(f===g)return ''
      const n=s.bonds[connection(f,g)]||0
      return item(f.name+' & '+g.name,['Rivals','Strangers','Allies','Friends','Sworn companions'][n+1]+' · Best bond applies up to 3 armor.',btn('Pair','bond('+j+')','',blocked(f,'train')||blocked(g,'train')||acted(f)||acted(g)||f.en<15||g.en<15||n===3),portrait(g.i))
    })
  }
})

function cheer(i){
  if(s.gold<10)return
  s.gold-=10
  mood(s.team[i],25)
  report('A small gift lifts '+s.team[i].name+'’s spirits.')
}
function mood(f,n){f.morale=Math.min(100,Math.max(0,(f.morale??60)+n))}
unit(15,'Morale','Training and defeat lower spirits. Rest and victories help. At 80 morale gain 3 attack. Below 30 lose 3.',{
  refresh(){for(const f of s.team)f.morale??=60},
  daily(){for(const f of s.team){mood(f,f.free?8:4);if(f.morale<30)s.unrest=Math.min(100,s.unrest+12)}},
  drill:f=>mood(f,-9),
  finish:(b,f)=>mood(f,b.win?12:-18),
  power:f=>f.morale>=80?3:f.morale<30?-3:0,
  card:f=>' · Morale '+f.morale,
  panel:()=>forTeam((f,i)=>item(f.name,meter('Morale',f.morale,100,'#92bf81'),btn('Gift · 10','cheer('+i+')','',s.gold<10||f.morale>=100),portrait(f.i)))
})

function specialize(i,k){
  const f=s.team[i]
  if(f.xp<30||f[k]>=5)return
  f.xp-=30;f[k]++
  report(f.name+' developed '+k+'.')
}
unit(16,'Experience','Earn 20 XP per win, 10 per survived loss and 5 per drill. Spend 30 XP on each rank, up to 5.',{
  refresh(){for(const f of s.team){f.xp??=20*f.x;f.precision??=0;f.guard??=0}},
  drill(f){f.xp+=5},
  finish(b,f){f.xp+=b.win?20:10},
  power:f=>f.precision||0,defense:f=>f.guard||0,
  panel:()=>forTeam((f,i)=>item(f.name+' · '+f.xp+' XP','Precision adds attack. Guard adds armor.',
    '<div class="row wrap">'+['precision','guard'].map(k=>btn(k+' '+f[k]+'/5','specialize('+i+",'"+k+"')",'',f.xp<30||f[k]>=5)).join('')+'</div>'))
})

function epithet(f){return f.renown>=100?'the Immortal':f.renown>=50?'the Lion':f.renown>=20?'the Bold':'the Unknown'}
unit(17,'Reputation','Earn a name in the arena. Individual renown earns one extra gold per 10 points on every win.',{
  refresh(){for(const f of s.team)f.renown??=5*f.x},
  finish(b,f){
    f.renown=Math.max(0,f.renown+(b.win?b.fame:-5))
    const n=Math.floor(f.renown/10)
    if(b.win&&n){s.gold+=n;b.extra=(b.extra||'')+' Renown +'+n+' gold.'}
  },
  card:f=>f.renown>=20?' · '+epithet(f):'',
  panel:()=>forTeam(f=>item(f.name+' '+epithet(f),f.renown+' renown · '+Math.floor(f.renown/10)+' bonus gold per win','',portrait(f.i)))
})

const formations=[]
function squad(f,id) {
  const b=bouts[id],p=fighterStats(f)
  if(b?.size)p.allies=s.team.filter(a=>a!==f&&!blocked(a)&&!acted(a)&&a.en>=30&&a.hp>=15).slice(0,b.size-1).map(fighterStats)
  return p
}
unit(18,'Expanded combat','Enter team relays or the five-beast gauntlet. Allies strike every other round. Each spends 30 energy and takes 10 fatigue damage. All bouts here are nonlethal.',{
  short:'Teams',
  setup(){
    for(const n of [2,3])formations.push(addBout({city:'Tarentum',type:n+'v'+n+' relay',size:n,name:'Red cohort',pic:1,waves:[['Decimus',1],['Marius',2],['Sabinus',3]].slice(0,n),hp:85,attack:18,gold:40*n,fame:12*n}))
    formations.push(addBout({city:'Carthage',type:'Gauntlet',name:'Beasts',pic:4,waves:[['Wolf',4],['Boar',5],['Lion',6],['Tiger',7],['Black lion',6]],hp:90,attack:23,gold:240,fame:60}))
  },
  begin(b){
    for(const a of b.f.allies||[]){
      const g=s.team.find(f=>identity(f)===identity(a))
      startAction(g,'Team bout','Alert')
      g.en-=30;g.hp-=10
    }
  },
  finish(b){
    for(const a of b.f.allies||[]){
      const g=s.team.find(f=>identity(f)===identity(a))
      g.xp+=b.win?20:10
      mood(g,b.win?10:-10)
    }
  },
  panel:()=>formations.map(i=>{
    const f=s.team[idx],b=bouts[i],allies=f?squad(f,i).allies||[]:[]
    const missing=b.size&&allies.length<b.size-1
    return item(b.type,b.size?'Lead with your selected fighter. Support requires 15 HP and 30 energy. '+allies.map(a=>a.name).join(' · '):'Survive five beasts without healing.',scoutButton(i,missing?'Need allies':'Scout',missing))
  }).join('')
})

function applause(b){
  if(V>=36)return crowdShare(b)
  const specials=b.events.slice(0,b.cursor).filter(e=>e.side==='ally'&&!['Strike','Support'].includes(e.title)).length
  return Math.min(100,30+specials*12+(b.style===1?10:0)+(b.cursor===b.events.length&&b.win?20:0))
}
unit(19,'Crowd approval','Special attacks excite the crowd. Aggression starts 10 points higher. Win at 75 approval for 10 extra fame.',{
  page:'Arena',
  finish(b){
    if(b.win&&applause(b)>=75){s.fame+=10;b.extra=(b.extra||'')+' The crowd roars! +10 fame.'}
  },
  live:b=>V>=36?'':'<span id="crowd"> · Crowd '+applause(b)+'%</span>',
  step(b){if(V>=36)return moveCrowd(b);$('crowd').textContent=' · Crowd '+applause(b)+'%'}
})

const raceTeams=['Reds','Blues','Greens']
function race(mode) {
  const f=s.team[idx]
  if(!f||blocked(f)||acted(f)||s.gold<10||f.en<25||s.race?.day===s.day)return
  if(V>=40&&!s.running){
    if(s.team.some(g=>g.order?.race!=null))return notify('Race already scheduled')
    f.order={race:mode,cost:10};return openPlan()
  }
  startAction(f,'Chariot race','Excited')
  f.en-=25;s.gold-=10
  const runners=['Ash',...raceTeams],lengths=[0,0,0,0],laps=[]
  for(let n=1;n<=4;n++){
    runners.forEach((name,j)=>{
      const base=j?25:20+Math.min(7,level(f))+[0,4,8][mode]
      const slip=!j&&Math.random()<[0,.13,.32][mode]
      lengths[j]+=slip?6:base+Math.floor(Math.random()*9)
    })
    laps.push('Lap '+n+' · '+runners.map((name,j)=>name+' '+lengths[j]).join(' / '))
  }
  const pos=1+lengths.slice(1).filter(d=>d>lengths[0]).length
  const prize=[0,70,30,10,0][pos]
  s.gold+=prize
  if(pos===1)s.fame+=12
  const msg=f.name+' finished '+['','first','second','third','fourth'][pos]+' and earned '+prize+' gold.'
  if(V>=39){mood(f,pos===1?10:pos===4?-5:3);f.feeling=pos===1?'Triumphant':pos===4?'Frustrated':'Excited'}
  s.race={day:s.day,msg,laps,lengths}
  report(msg)
}
unit(20,'Chariot racing','Four laps once a day. Choose a pace. Faster driving risks a skid. Entry costs 10 gold and 25 energy. First place earns 70 gold and 12 fame.',{
  short:'Chariots',
  panel(){
    const f=s.team[idx],r=s.race
    return '<div class="row wrap">'+['Steady · 0% skid','Fast · 13%','Reckless · 32%'].map((t,j)=>btn(t,'race('+j+')','',!f||blocked(f)||acted(f)||f.en<25||s.gold<10||r?.day===s.day)).join('')+
      (r?'<section class="panel"><h3>Day '+r.day+' · '+r.msg+'</h3>'+['Ash',...raceTeams].map((n,j)=>meter(n,r.lengths[j],Math.max(...r.lengths),['#d9aa65','#b44b40','#547d9c','#71946a'][j])).join('')+r.laps.map(t=>'<p>'+t+'</p>').join('')+'</section>':'<p>Higher fighter levels improve speed, up to level 7.</p>')
  }
})

unit(21,'Status effects','Cut opponents to cause bleeding for two rounds. Heavy hits break your guard for the next round.',{
  page:'Arena'
})

const legends=[]
unit(22,'Legendary opponents','Three lethal challenges open at 50, 100 and 150 fame. Defeat each legend once to claim their permanent house relic.',{
  short:'Legends',
  init(){s.relics??=[]},
  setup(){
    ;['Asterion','The Raven','Sol Invictus'].forEach((name,j)=>legends.push(bouts.push({city:'Palatine',type:'Legend',name,pic:j+1,hp:165+j*85,attack:31+j*9,gold:150+j*100,fame:35,req:50+j*50})-1))
  },
  finish(b){
    const j=legends.indexOf(b.i)
    if(b.win&&j>=0&&!s.relics.includes(j)){s.relics.push(j);b.extra=(b.extra||'')+' Relic claimed.'}
  },
  power:()=>s.relics.includes(0)?3:0,
  defense:()=>s.relics.includes(1)?3:0,
  daily(){if(s.relics.includes(2))s.gold+=25},
  panel:()=>legends.map((id,j)=>{
    const b=bouts[id]
    return item(b.name,['Bronze horn · +3 attack','Raven seal · +3 armor','Sun crown · +25 gold per day'][j],s.relics.includes(j)?'Claimed':scoutButton(id,s.fame<b.req?b.req+' fame':'Scout',s.fame<b.req),portrait(b.pic,true))
  }).join('')
})

function expenses(){return s.team.length*5+s.built.length*2+bonuses('wage')}
function due(total){
  const gap=Math.max(0,total-s.gold)
  s.gold=Math.max(0,s.gold-total)
  s.arrears+=gap
  if(gap){
    for(const f of s.team){mood(f,-12);f.en=Math.max(0,f.en-10)}
    log('gold','Short by '+gap+' gold. Fighters lose morale and energy.')
  }
}
function settleBills(){
  const n=Math.min(s.arrears,s.gold)
  s.arrears-=n;s.gold-=n
  report('Paid '+n+' gold in arrears.')
}
unit(23,'Food and upkeep','Each fighter eats 5 gold of food per night. Each upgrade costs 2. Unpaid bills hurt morale and recovery.',{
  short:'Expenses',
  init(){s.arrears??=0},
  daily(){due(expenses());log('gold','Nightly expenses · '+expenses()+' gold.')},
  home:()=>item('Treasury',expenses()+' due tonight · '+s.arrears+' overdue',btn('Ledger','openUnit(23)')),
  panel:()=>item('Nightly expenses · '+expenses(),'Food '+s.team.length*5+' · Maintenance '+s.built.length*2+' · Wages '+bonuses('wage')+'<br>Overdue · '+s.arrears,btn('Pay arrears','settleBills()','',!s.arrears||!s.gold))
})

unit(24,'Staff salaries','Each staff member earns 4 gold nightly. Dismiss specialists before dusk to reduce expenses.',{
  short:'Payroll',
  wage:()=>4*s.staff.length,
  panel:()=>item('Payroll · '+4*s.staff.length+' gold',s.staff.map(i=>posts[i][0]).join(' · ')||'No employees',btn('Manage staff','openUnit(6)'))
})

function credit(){
  if(!s.debt){
    s.gold+=100;s.debt=100
    report('Borrowed 100 gold.')
  }else{
    const n=Math.min(s.debt,s.gold)
    s.debt-=n;s.gold-=n
    report('Repaid '+n+' gold.')
  }
}
unit(25,'Loans and debt','Borrow 100 gold at 3% nightly interest, rounded up. Repay from available funds before borrowing again.',{
  short:'Loans',
  init(){s.debt??=0},
  daily(){if(s.debt)s.debt=Math.min(99999,s.debt+Math.ceil(s.debt*.03))},
  panel:()=>item('Loan balance · '+s.debt,'Interest tonight · '+Math.ceil(s.debt*.03),btn(s.debt?'Repay':'Borrow 100','credit()','',!!s.debt&&!s.gold))
})

function price(n){
  return Math.round(n*(s.rate||100)/100)
}
unit(26,'Market prices','Weapon, gear and recruit prices change at dawn. Look for discounts before buying.',{
  page:'Market',
  init(){s.rate??=90},
  daily(){s.rate=80+Math.floor(Math.random()*9)*5},
  market:()=>'<p class="gold">Market index · '+s.rate+'% of usual prices</p>'
})

function auctionBid(j,n){
  if(s.gold<n||s.team.length>=cap()||s.bidDay===s.day||s.team.some(f=>f.i===j))return
  s.bidDay=s.day
  const other=40+Math.floor(Math.random()*55)
  if(n<=other)return report('Rival bid '+other+' gold. You keep your money.')
  const f=recruit(j)
  f.x=3;f.a+=2
  s.team.push(f);s.gold-=n
  report('Won '+f.name+' for '+n+' gold. Rival offered '+other+'.')
}
unit(27,'Gladiator auctions','Once a day, bid against another house for a level 2 fighter. Only winning bids are charged.',{
  short:'Auctions',
  panel(){
    const available=classes.map((_,i)=>i).filter(i=>!s.team.some(f=>f.i===i))
    if(s.bidDay===s.day||!available.length)return '<p>No offers today. Check back tomorrow.</p>'
    const i=available[s.day%available.length]
    return item(recruit(i).name+' · '+classes[i][0],'Rival bids 40–94 gold. '+(s.team.length>=cap()?'Barracks full.':''),'<div class="row wrap">'+[50,70,95].map(n=>btn('Bid '+n,'auctionBid('+i+','+n+')','',s.team.length>=cap()||s.gold<n)).join('')+'</div>',portrait(i))
  }
})

function mend(i){
  if(s.gold<12)return
  s.gold-=12;s.team[i].condition=100;if(V>=47)for(const g of s.inventory)if(g.owner===identity(s.team[i]))g.condition=100
  report('All equipment restored.')
}
unit(28,'Durability and repairs','A lead fighter loses 20 condition per fight. At zero, gear loses its bonuses until repaired.',{
  short:'Repairs',
  refresh(){for(const f of s.team)f.condition??=100},
  purchase(type,i,f){if(type===1)f.condition=100},
  finish(b,f){if(f.w||f.g)f.condition=Math.max(0,f.condition-20)},
  power:f=>f.condition===0?-f.w:0,
  defense:f=>f.condition===0?-f.g:0,
  card:f=>f.condition===0?' · Gear broken':'',
  panel:()=>forTeam((f,i)=>item(f.name,f.w||f.g?meter('Condition',f.condition,100,'#d7aa58'):'No purchased gear',btn('Repair · 12','mend('+i+')','',f.condition===100||s.gold<12)))
})

function rescue(j){
  if(j===0){
    s.arrears=0;s.debt=0;s.gold=75;s.fame=Math.floor(s.fame/2)
    s.staff=[];s.built=s.built.filter(i=>i===0)
  }else{
    s.debt=Math.max(0,s.debt-70);s.arrears=Math.max(0,s.arrears-70)
    s.gold+=30;s.fame=Math.max(0,s.fame-20)
  }
  s.insolvent=false
  report(j?'A patron intervened.':'The house was restructured.')
}
unit(29,'Bankruptcy','At 80 overdue gold or 180 loan debt, resolve insolvency before ending another day.',{
  refresh(){s.insolvent=s.arrears>=80||s.debt>=180},
  stop(){if(s.insolvent){openUnit(29);return true}},
  panel:()=>item('Liabilities · '+(s.arrears+s.debt),s.insolvent?'Choose a rescue before dusk.':'Your house is solvent.',btn('Ledger','openUnit(23)'))+(s.insolvent?
    item('Restructure','Clear debts. Keep barracks and fighters. Lose staff, other buildings and half your fame. Restart with 75 gold.',btn('Accept','rescue(0)'))+
    item('Patron rescue','Reduce each debt by 70, receive 30 gold and lose up to 20 fame.',btn('Accept','rescue(1)')):'')
})

const incidents=[
  ['An escaped fighter','A fugitive asks for shelter.','Shelter · +10 fame, +25 unrest','Turn away · −8 morale'],
  ['Fire in the storehouse','Smoke rises from the roof.','Fight the fire · −25 energy','Hire help · 30 gold'],
  ['A senator’s offer','A senator wants your strongest fighter to throw an exhibition.','Refuse · +12 fame','Accept · +60 gold, −20 morale'],
  ['Fever at the gate','A merchant arrives coughing.','Quarantine · −15 energy','Trade · +45 gold, 2 days injured']
]
function decide(j){
  const k=s.incident
  if(k==null||k===1&&j&&s.gold<30)return
  if(k===0&&!j){s.fame+=10;s.unrest=Math.min(100,s.unrest+25)}
  if(k===1&&j)s.gold-=30
  if(k===2){if(j)s.gold+=60;else s.fame+=12}
  if(k===3&&j)s.gold+=45
  for(const f of s.team){
    if(k===0&&j)mood(f,-8)
    if(k===1&&!j||k===3&&!j)f.en=Math.max(0,f.en-(k===1?25:15))
    if(k===2&&j)mood(f,-20)
    if(k===3&&j)f.hurt=Math.max(f.hurt||0,2)
  }
  s.incident=null
  report(incidents[k][0]+' · '+incidents[k][2+j])
}
function drawIncident(){
  s.incident=Math.floor(Math.random()*incidents.length)
}
unit(30,'Random events and decisions','Resolve a dilemma on day one and every three days thereafter. Consequences apply to your entire house.',{
  short:'Events',
  init(){if(s.incident===undefined)drawIncident()},
  daily(){if(s.day%3===1)drawIncident()},
  stop(){if(s.incident!=null){openUnit(30);return true}},
  home:()=>s.incident==null?'':item(incidents[s.incident][0],'A decision awaits.',btn('Decide','openUnit(30)')),
  panel(){
    if(s.incident==null)return '<p>No pending decisions. The next visitor arrives on day '+(s.day+3-(s.day-1)%3)+'.</p>'
    const [n,d,a,b]=incidents[s.incident]
    return item(n,d)+item(a,'',btn('Choose','decide(0)'))+item(b,'',btn('Choose','decide(1)','',s.incident===1&&s.gold<30))
  }
})

unit(31,'Seven additional classes','Recruit one of seven specialists in the market. Each has a unique automatic technique.',{
  page:'Market',
  setup(){
    classes.push(
      ['Dimachaerus',85,17,1,'Blade storm','Twin blades deal 65% extra damage and reduce the reply by 20%.'],
      ['Hoplomachus',105,14,4,'Spear wall','Halves the counter and adds 20% damage.'],
      ['Provocator',125,12,6,'Bulwark','Heavy armor cuts the next attack by 80%.'],
      ['Scissor',95,16,3,'Shear','Cuts through defenses for 12 additional damage.'],
      ['Bestiarius',98,14,3,'Beast lore','Double damage against beasts. +25% against humans.'],
      ['Sagittarius',78,19,1,'Volley','Deals 55% extra damage and evades every second volley response.'],
      ['Berserker',120,16,0,'Fury','Deals extra damage equal to half of missing health.']
    )
  }
})

unit(32,'Legacy','Every victory, fallen fighter, title and champion is remembered in the house archives. Pass the school to an heir after conquering Rome.',{
  init(){s.legacy??={generation:1,wins:0,losses:0,deaths:[],honors:[],best:0}},
  finish(b,f){
    const l=s.legacy
    if(b.win){
      l.wins++
      l.best=Math.max(l.best,f.x)
      if(b.snapshot.final)l.honors.push('Day '+s.day+' · '+f.name+' '+epithet(f)+' conquered Rome.')
    }else{
      l.losses++
      if(!(b.mercy??b.snapshot.safe))l.deaths.push('Day '+s.day+' · '+f.name+' · '+f.x+' wins · Fell to '+b.snapshot.name)
    }
  },
  panel(){
    const l=s.legacy
    return item('Generation '+l.generation,l.wins+' wins · '+l.losses+' defeats · Best career '+l.best+' wins · '+s.cup.wins+' cups this generation',btn('Succession','succession()','',!s.champ))+
      item('Hall of fame',l.honors.slice().reverse().join('<br>')||'No champions yet.')+
      item('Memorial',l.deaths.slice().reverse().join('<br>')||'No fighters lost.')
  }
})
function succession(){
  if(!s.champ||!confirm('Start over with a tent, Marcus and 200 gold? Your archives and achievements carry forward.'))return
  const {legacy,badges}=s
  legacy.generation++
  s={...fresh(),legacy,badges,gold:200,prepared:true}
  initUnits();go('Ludus',0)
}

const milestones=[
  ['First blood','Win a bout.',()=>s.legacy.wins>0],
  ['Full house','House four fighters.',()=>s.team.length>=4],
  ['Republic','Gain an active faction perk.',()=>s.favor.some(n=>n>=2)],
  ['Wooden sword','Free a gladiator.',()=>s.team.some(f=>f.free)],
  ['King of Capua','Take the tournament cup.',()=>s.cup.wins>0],
  ['Thunder of hooves','Place first in a chariot race.',()=>s.race?.msg.includes('finished first')],
  ['Master builder','Construct every upgrade.',()=>s.built.length===8],
  ['Collector','Claim every relic.',()=>s.relics.length===3],
  ['Champion of Rome','Win the Colosseum final.',()=>s.champ],
  ['A dynasty','Pass the ludus to an heir.',()=>s.legacy.generation>1]
]
unit(33,'Achievements','Meet ten milestones. Each awards 15 gold once and remains unlocked through succession.',{
  short:'Awards',
  init(){s.badges??=[]},
  refresh(){
    milestones.forEach(([title,,test],i)=>{
      if(!s.badges.includes(i)&&test()){
        s.badges.push(i);s.gold+=15
        log('fame','Achievement · '+title+' · +15 gold')
      }
    })
  },
  panel:()=>'<p>'+s.badges.length+' of '+milestones.length+' unlocked</p>'+
    milestones.map(([title,desc],i)=>item(title,desc,s.badges.includes(i)?'Awarded':'+15 gold',icon(s.badges.includes(i)?'fame':'lock'))).join('')
})

unit(34,'Trade confirmations','Review prices and remaining gold before you commit. Sell equipped items in the armory.',{page:'Market'})

// Quote before rolling the actual fight. Only offer outcomes with two plausible sides.
let offers=[],ticket=-1
function predictions(f,bout,style) {
  let seed=381475
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const sample=Array.from({length:240},()=>simulate(f,bout,style,rng,{},true))
  const board=[]
  function pair(field,limit,a,b) {
    const rate=sample.filter(t=>t[field]<=limit).length/sample.length
    if(rate<.22||rate>.78)return
    for(const [side,label,p] of [[true,a,rate],[false,b,1-rate]]){
      board.push({field,limit,side,label,odds:Math.floor(92/p)})
    }
  }
  const wins=sample.filter(t=>t.win).length/sample.length
  if(wins>=.22&&wins<=.78) board.push({field:'win',limit:0,side:true,label:'Win the bout',odds:Math.floor(92/wins)})
  for(const field of ['rounds','taken']){
    const values=sample.map(t=>t[field]).sort((a,b)=>a-b)
    const limit=values[values.length/2]
    const cut=limit===values.at(-1)?limit-1:limit
    const unit=field==='taken'?'damage taken':'rounds'
    pair(field,cut,cut+' or fewer '+unit,(cut+1)+'+ '+unit)
  }
  return board
}
function drawBook(i) {
  offers=predictions(squad(s.team[idx],i),bouts[i],chosenStyle)
  ticket=-1;stake=0
  $('book').innerHTML=offers.length&&s.gold>=5?`<div class="row spread"><small>Wager · optional</small>
    <select aria-label="Stake" onchange="stake=Number(this.value);showTicket()">
      ${[5,15,30].filter(n=>n<=s.gold).map(n=>'<option value="'+n+'">'+n+' gold</option>').join('')}</select></div>
    <select aria-label="Prediction" onchange="pickTicket(Number(this.value))"><option value="-1">No bet</option>
      ${offers.map((q,k)=>'<option value="'+k+'">'+q.label+' · '+(q.odds/100).toFixed(2)+'×</option>').join('')}</select>
    <div id="slip" class="label"></div>`:'<div class="label">'+(s.gold<5?'Wagers require 5 gold.':'No competitive markets for this matchup.')+'</div>'
}
function pickTicket(n){
  ticket=n
  stake=Number(modal.querySelector('[aria-label="Stake"]').value)
  showTicket()
}
function showTicket(){
  const q=offers[ticket]
  $('slip').textContent=q?'Profit +'+(Math.floor(stake*q.odds/100)-stake)+' gold · Risk '+stake+' gold':''
}
function bookTicket(b){
  const q=offers[ticket]
  if(q&&[5,15,30].includes(stake)&&s.gold>=stake){
    b.bet={...q,returnGold:Math.floor(q.odds*stake/100)}
    b.stake=stake
    s.gold-=stake
  }
  offers=[];ticket=-1;stake=0
}
function settleTicket(b){
  const q=b.bet
  const outcome=q.field==='win'?b.win:b[q.field]<=q.limit
  q.won=outcome===q.side
  if(q.won)s.gold+=q.returnGold
  b.betNet=(q.won?q.returnGold:0)-b.stake
  b.extra=(b.extra||'')+' '+q.label+' · '+(q.won?'+':'')+b.betNet+' gold.'
}
unit(35,'The bookmaker','Predict a result, duration or damage total. Odds include your stake. Changes to style clear the bet.',{page:'Arena'})

// Both sides can win the crowd. Only events already shown affect the meter.
function crowdShare(b){
  let favor=50
  const bout=b.snapshot||bouts[b.i]
  for(let n=0;n<b.cursor;n++){
    const e=b.events[n]
    if(e.side==='gate'){favor=50+(favor-50)*.6;continue}
    const ally=e.side==='ally'
    if(!e.damage){
      if(['Trapped','Out of reach'].includes(e.title))favor+=5
      continue
    }
    const impact=Math.min(18,42*e.damage/(ally?bout.hp:b.f.max))
    const flourish=['Strike','Counter','Attack','Support','Bleeding'].includes(e.title)?0:5
    const knockout=(!e.hp||!e.enemy)?8:0
    favor=50+(favor-50)*.9+(ally?1:-1)*(2+impact+flourish+knockout)
    favor=Math.max(2,Math.min(98,favor))
  }
  return Math.round(favor)
}
function sides(b){
  const left=applause(b)
  const wave=b.events[b.cursor-1]?.wave??b.initialWave??0
  const name=opponent(b.snapshot||bouts[b.i],wave).name
  return [left,name]
}
function crowdBand(b){
  const [left,name]=sides(b)
  return `<section class="crowdBand">
    <div class="crowdLabels"><strong id="leftFans">${b.f.name} ${left}%</strong>
    <span>${icon(V>=38?'crowd':'Gladiators')} Crowd</span>
    <strong id="rightFans">${100-left}% ${name}</strong></div>
    <div class="crowdTrack" role="meter" aria-label="Crowd favor for ${b.f.name}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${left}" id="crowdTrack">
      <div id="fanFill" style="width:${left}%"></div></div></section>`
}
function moveCrowd(b){
  const [left,name]=sides(b)
  $('leftFans').textContent=b.f.name+' '+left+'%'
  $('rightFans').textContent=(100-left)+'% '+name
  $('fanFill').style.width=left+'%'
  $('crowdTrack').setAttribute('aria-valuenow',left)
}
unit(36,'Crowd favorites','The crowd follows big hits and skillful counters. Finish a victory with at least 75% support for 10 extra fame.',{page:'Arena'})
unit(37,'Fight reports','See net rewards and combat stats at a glance. Expand the breakdown for every bonus.',{page:'Arena'})
unit(38,'Compact interface','Open Options for the icon guide or toggle the corner shortcut.',{page:'Ludus'})
unit(39,'Four-part days','Plan morning, afternoon, evening and night separately.',{
  page:'Plan',
  init(){s.phase??=0},
  refresh(){for(const f of s.team)f.feeling??='Calm'},
  finish(b,f){
    f.feeling=b.win?'Proud':s.team.includes(f)?'Shaken':'Fallen'
    if(!s.team.includes(f)){
      s.fallen??=[]
      s.fallen.push({name:f.name,label:'Fight',feeling:'Fallen',before:f.action.before,after:snapshot(f)})
    }
    for(const a of b.f.allies||[]){
      const g=s.team.find(t=>identity(t)===identity(a))
      g.feeling=b.win?'Proud':'Shaken'
    }
  }
})

unit(40,'Orders','Schedule fights and drills. Advance time to resolve fights first.',{page:'Ludus',})

unit(41,'Vitals','Tap a symbol for help. Training progress fills every 30 XP.',{page:'Ludus',})

unit(42,'Injury limits','Fractures require rest or care. Strains allow recreation. Bruises still prevent fighting.',{page:'Ludus',})

unit(43,'Arena rivals','Practice losers seek revenge. Dead opponents are replaced.',{page:'Ludus',refresh(){rivalsToday()},finish(b){enemyResult(b)}})

unit(44,'Mercy','In tournaments and death matches the loser’s support determines their chance to live.',{page:'Ludus',})

unit(45,'Daily recruits','Three recruits arrive each dawn. Their two strongest skill areas determine class options at level 2.',{page:'Ludus',init(){if(!s.candidates)recruits()},daily(){recruits()}})

unit(46,'House rankings','Gladiators are ranked by victories, reputation and combat stats.',{page:'Ludus',})

unit(47,'Armory','Favorite one daily offer. Buy into storage and assign weapons and armor later.',{page:'Ludus',init(){
 if(!s.stock)restock()
 if(!s.inventory){
 s.inventory=[]
 for(const f of s.team)for(const k of ['w','g'])if(f[k])s.inventory.push({i:stock.findIndex(a=>a[1]===k&&a[2]===f[k]),owner:identity(f),condition:f.condition??100})
 }
},daily(){restock()},refresh(){inventorySync()},finish(b,f){for(const g of s.inventory)if(g.owner===identity(f))g.condition=Math.max(0,g.condition-20)}})

unit(48,'House council','Select a council topic. Only fighter-specific tasks ask for a participant. Check Update in the header.',{page:'Ludus',})

unit(49,'Testing cheats','Open Options and select Cheats. Changes apply only to the current save.',{page:'Ludus',})
