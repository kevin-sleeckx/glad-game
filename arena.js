let timer,recordIndex=0,chosenStyle=0
const prize=bout=>bout.fame+(has(5)?5:0)
function contract() {
  // Lock the sponsor's choice for the day, even if a win opens a new venue.
  if(s.sponsor?.day!==s.day) {
    const options=route.filter(i=>bouts[i].req<=s.fame)
    const i=s.day===1?0:options[(s.day-1)%options.length]
    s.sponsor={day:s.day,i,bonus:15+Math.floor(bouts[i].gold/5),complete:false}
  }
  return s.sponsor
}
function contractCard() {
  const {i,bonus,complete}=contract(),b=bouts[i]
  return `<section class="panel sponsor"><div class="row spread"><small class="gold">Daily sponsor</small>
    <span class="tag">${complete?'Paid · ':''}+${bonus} gold</span></div>
    <h3>${b.city} · ${b.type}</h3>
    <div class="row spread"><p>${complete?'New offer tomorrow.':b.waves?'Survive all three waves today.':'Defeat '+foeName(b.name,b.pic)+' today.'}</p>
    ${complete?icon('check'):btn('Arena',"go('Arena')",'plain')}</div></section>`
}
function payout(i) {
  const b=bouts[i],c=contract()
  return `<span class="prize">${icon('gold')} ${b.gold}${i===c.i&&!c.complete?' <em>+'+c.bonus+'</em>':''} ${icon('fame')} ${prize(b)}</span>`
}
function arenaPage() {
  const f=s.team[idx],c=contract()
  return `<div class="stack">
    ${heading('Road to the Colosseum',s.fame>=150?'Rome awaits your champion.':s.fame+' / 150 fame to reach the final.',btn(icon('scroll')+' Fight records',"go('Records')"))}
    <section class="panel row wrap scout">${f?portrait(f.i)+'<div class="grow">'+select()+
      '<div class="label stats">'+profession(f)+' · Level '+level(f)+' · '+statline(f)+'</div></div>':btn('Recruit a fighter',"go('Market')")}
      <p>Automatic bouts · 30 energy<br>On this card, only exhibitions guarantee survival.</p></section>
    <section class="panel schedule">${route.map(i=>{
      const b=bouts[i],locked=b.req>s.fame
      return `<div class="lineup ${locked?'locked':''}">${portrait(b.pic,true)}
        <div><small>${b.city} · ${b.type}${i===c.i&&!c.complete?' <strong>◆ Sponsor</strong>':''}</small>
        <h3>${b.waves?b.waves.map(w=>w[0]).join(' · '):b.name}</h3></div>
        <div class="label">${b.waves?'3 × ':''}${V>=38?metric('heart',b.hp)+metric('Arena',b.attack):b.hp+' HP · '+b.attack+' attack'}</div>
        ${payout(i)}<div class="right">${locked?'<span class="label">'+icon('lock')+' '+b.req+' fame</span>':
          btn(!f?'No fighter':blocked(f)?'Injured':acted(f)?'Busy':f.en<30?'Rest first':'Scout','enter('+i+')','',!f||blocked(f)||acted(f)||f.en<30)}</div></div>`
    }).join('')}</section>
    <p>Win the sponsored bout to claim extra gold once a day.</p></div>`
}
function enter(i) {
  const f=s.team[idx],b=bouts[i]
  chosenStyle=f.style??0
  emit("scout",i)
  popup(b.city+' · '+b.type,`<div class="row preview">${portrait(f.i)}<div class="grow">
    <small>${profession(f)} · Level ${level(f)}</small><h3>${f.name}</h3>
    <p>${V>=38?metric('heart',f.hp):f.hp+' HP · '}${statline(f)}</p></div></div>
    <div class="row preview">${portrait(b.pic,true)}<div class="grow"><small>Opponent</small><h3>${b.waves?b.waves.map(w=>w[0]).join(' · '):b.name}</h3>
    <p>${b.waves?b.waves.length+' waves without rest · ':''}${V>=38?metric('heart',b.hp)+metric('Arena',b.attack):b.hp+' HP · '+b.attack+' attack'}</p></div>${payout(i)}</div>
    <details><summary>${f.novice?"Untrained":classes[f.i][4]}</summary><p>${f.novice?"Choose a skill at level 2":classes[f.i][5]} Skills recharge after two rounds.</p></details>
    <div><small>Fighting style</small><div class="row styles">${styles.map((st,j)=>btn(st.name,'chooseStyle('+i+','+j+')')).join('')}</div></div>
    <div id="forecast"></div>${snippets("options",i)}
    <div class="row spread wrap"><p class="${b.safe?'':'danger'}">${V>=44&&judged(i)?'The loser’s crowd share is their chance of mercy.':b.safe?'Defeat leaves you at 1 HP.':'Permanent death on defeat.'}</p>${btn(V>=40?'Schedule fight '+metric('bolt',30):V>=38?'Begin fight '+metric('bolt',30):'Begin fight · 30 energy','begin('+i+')','primary')}</div>`)
  chooseStyle(i,chosenStyle)
}
function chooseStyle(i,j) {
  chosenStyle=j
  modal.querySelectorAll('.styles button').forEach((el,k)=>el.setAttribute('aria-pressed',j===k))
  if(V>=35){
    $('forecast').textContent=styles[j].desc
    drawBook(i)
    return
  }
  const wins=estimate(squad(s.team[idx],i),bouts[i],j)
  $('forecast').innerHTML=`<p>${styles[j].desc}</p><div class="forecast"><small>Scouting estimate</small>
    <span class="${wins<50?'danger':'gold'}">${wins} wins in 100 simulations</span></div>`
}
function makeBattle(i,id,style,previous) {
  const f=squad(s.team[id],i)
  return {i,id,style,f,snapshot:{...bouts[i]},day:s.day,start:previous?.h??bouts[i].hp,initialWave:previous?.wave||0,
    cursor:0,paused:false,...simulate(f,bouts[i],style,Math.random,previous)}
}
function begin(i) {
  const f=s.team[idx]
  if(s.battle||!f||blocked(f)||acted(f)||f.en<30||s.fame<bouts[i].req) return
  if(bouts[i].size&&squad(f,i).allies.length<bouts[i].size-1)return
  if(V>=40&&!s.running){
    if(s.team.some(g=>g.order?.bout===i))return notify('Already scheduled')
    const allies=squad(f,i).allies||[]
    if(allies.some(a=>a.order))return notify('An ally is busy')
    f.order={bout:i,style:chosenStyle,stake,offer:offers[ticket],cost:ticket>=0?stake:0}
    for(const a of allies)s.team.find(g=>identity(g)===identity(a)).order={support:identity(f)}
    return openPlan(idx)
  }
  startAction(f,'Fight','Alert')
  $('toast').className=''
  f.en-=30
  f.style=chosenStyle
  s.battle=makeBattle(i,idx,chosenStyle)
  if(V>=37)s.battle.before={gold:s.gold,fame:s.fame,cups:s.cup.wins,badges:s.badges.length,relics:s.relics.length}
  emit("begin",s.battle)
  modal.close()
  render(true)
  window.scrollTo(0,0)
  schedule()
}
function schedule() {
  clearTimeout(timer)
  const b=s.battle
  if(b&&!b.paused) timer=setTimeout(()=>advance(b),1550/s.speed)
}
function playback() {
  const pause=s.battle.paused
  return `<div class="row controls">${btn(pause?icon('play')+' Resume':icon('pause')+' Pause','togglePause()','plain')}
    <select aria-label="Playback speed" onchange="speed(+this.value)">
      ${[.5,1,2,4].map(n=>`<option value="${n}" ${n===s.speed?'selected':''}>${n}×</option>`).join('')}
    </select>${btn(icon('skip')+' Skip','skip()')}</div>`
}
function togglePause() {
  const b=s.battle
  if(!b) return
  b.paused=!b.paused
  $('playback').innerHTML=playback()
  $('live').textContent=b.paused?'Paused':'Live'
  save()
  schedule()
}
function speed(n) {
  s.speed=n
  save()
  schedule()
}
function skip() {
  if(s.battle) settle(s.battle,true)
}
function logRow(e) {
  return `<div class="exchange ${e.side}"><span class="round">R${e.round}</span>
    <div>${V>=38?'<details><summary><strong>'+e.title+'</strong></summary>'+e.text+'</details>':'<strong>'+e.title+'</strong><span>'+e.text+'</span>'}</div>
    <div class="numbers">${e.heal?'<em>+'+e.heal+'</em> ':''}${e.damage?'−'+e.damage:''}</div></div>`
}
function advance(b) {
  if(b!==s.battle||b.paused) return
  if(b.cursor>=b.events.length) return settle(b)
  const prev=b.events[b.cursor-1],e=b.events[b.cursor++]
  emit("step",b)
  const logBox=$('events')
  const follow=logBox.scrollHeight-logBox.scrollTop-logBox.clientHeight<45
  logBox.insertAdjacentHTML('beforeend',logRow(e))
  if(follow) logBox.scrollTo({top:logBox.scrollHeight,behavior:reduceMotion()?'instant':'smooth'})
  if(e.side==='gate') {
    const rival=opponent(bouts[b.i],e.wave)
    $('rivalFace').innerHTML=art(rival.pic,true)
    $('rivalName').textContent=rival.name
  }
  for(const [side,v,max,old] of [['ally',e.hp,b.f.max,prev?.hp??b.f.hp],['rival',e.enemy,bouts[b.i].hp,prev?.enemy??b.start]]) {
    $(side+'HP').textContent=v+' / '+max
    $(side+'Bar').style.width=100*v/max+'%'
    if(v!==old) {
      const tag=$(side+'Delta')
      tag.textContent=(v>old?'+':'−')+Math.abs(v-old)
      tag.className=v>old?'heal':''
      if(!reduceMotion()) tag.animate([{opacity:1,transform:'translateY(6px)'},{opacity:1,offset:.55},{opacity:0,transform:'translateY(-16px)'}],{duration:900/Math.max(1,s.speed/2)})
    }
  }
  $('round').textContent='Round '+e.round
  $('call').textContent=e.title
  $('call').className=e.side
  save()
  schedule()
}
function reduceMotion() { return matchMedia('(prefers-reduced-motion: reduce)').matches }
function settle(b,skipped=false) {
  if(!b||s.battle!==b) return
  clearTimeout(timer)
  const f=s.team[b.id],bout=bouts[b.i],sponsor=contract()
  b.cursor=b.events.length
  f.hp=b.hp
  b.title=b.win?'Victory':'Defeat'
  let msg=f.name
  if(V>=44&&judged(b.i)){
    const loser=b.win?100-applause(b):applause(b)
    b.mercy=Math.random()*100<loser
    b.verdict=(b.win?b.snapshot.name:f.name)+(b.mercy?' spared':' killed')+' · '+loser+'% support'
  }
  if(b.win) {
    b.bonus=sponsor.i===b.i&&!sponsor.complete?sponsor.bonus:0
    if(b.bonus) sponsor.complete=true
    b.gold=bout.gold+b.bonus
    b.fame=prize(bout)
    s.gold+=b.gold
    s.fame+=b.fame
    f.x++
    msg+=' earned '+b.gold+' gold and '+b.fame+' fame in '+bout.city+'.'
    if(b.bonus) msg+=' Includes '+b.bonus+' sponsor gold.'
    if(f.x%3===0) {
      f.a++
      msg+=' Level '+level(f)+' reached. +1 attack.'
    }
    if(bout.final) {
      s.champ=true
      b.title='Champions of Rome'
      msg+=' House of Ash reigns over Rome!'
    }
  } else if(!(b.mercy??bout.safe)) {
    s.team.splice(b.id,1)
    idx=0
    msg+=' fell in '+bout.city+' and is lost forever.'
    if(!s.team.length) {
      s.gold=Math.max(s.gold,price(75))
      msg+=' A patron guarantees enough gold to recruit again.'
    }
  } else {
    f.hp=1
    msg+=' survived the bout with 1 HP.'
  }
  emit("finish",b,f)
  msg+=b.extra||""
  b.msg=msg
  log('Arena',msg)
  s.records.unshift(b)
  s.records.length=Math.min(12,s.records.length)
  s.battle=null
  if(V>=37){
    emit('refresh')
    makeReport(b,f)
  }
  page='Result'
  recordIndex=0
  const scroll=$('events').scrollTop,atEnd=$('events').scrollHeight-$('events').clientHeight-scroll<45
  render()
  if(!skipped&&!atEnd) $('events').scrollTop=scroll
}
function duelist(side,pic,name,subtitle,hp,max) {
  return `<div class="duelist ${side}">
    <div class="combatFace"><div id="${side}Face">${art(pic,side==='rival')}</div><span id="${side}Delta"></span></div>
    <div class="combatInfo"><small>${subtitle}</small><h3 id="${side}Name">${name}</h3>
    <div class="meter"><div id="${side}Bar" style="width:${100*hp/max}%"></div></div>
    <span class="health" id="${side}HP">${hp} / ${max}</span></div></div>`
}
function fightView(b) {
  const bout=b.snapshot||bouts[b.i],f=b.f,done=!!b.title,e=b.events[b.cursor-1]
  const rival=opponent(bout,e?.wave??b.initialWave)
  return `<div class="fight">
    <div class="row spread wrap topFight"><div><small class="gold">Day ${b.day} · ${bout.city} · ${bout.type}</small>
    <h2>${done?b.title:'Arena'}</h2></div>
    <div id="playback">${done&&s.running?btn('Continue','runOrders()','primary'):done?'<div class="row">'+btn('Records',"go('Records')")+btn('Arena',"go('Arena')")+btn('Ludus',"go('Ludus')",'primary')+'</div>':playback()}</div></div>
    <section class="stage">${art(-1,true)}
      ${duelist('ally',f.i,f.name,profession(f)+' · Lvl '+level(f),e?.hp??f.hp,f.max)}
      <div class="versus">${icon('Arena')}<small id="round">Round ${e?.round||1}</small>
      <span id="call" class="${e?.side||''}">${done?b.title:e?.title||'Opening'}</span></div>
      ${duelist('rival',rival.pic,rival.name,bout.type,e?.enemy??b.start,bout.hp)}
    </section>
    ${V>=36?crowdBand(b):''}
    ${done&&b.report?resultPanel(b):done?`<div class="summary row spread wrap"><p>${b.msg}</p><div class="label">${b.dealt} dealt · ${b.taken} taken${b.healed?' · '+b.healed+' healed':''} · ${b.rounds} rounds</div></div>`:''}
    <section class="panel log">
      <div class="row spread wrap logHead"><h2>${icon('scroll')} Combat log</h2>
      <div class="label">${styles[b.style].name} · ${f.novice?"Untrained":classes[f.i][4]}${snippets("live",b)} ${done?'':'<span id="live">'+(b.paused?'Paused':'Live')+'</span>'}</div></div>
      <div id="events" tabindex="0" role="log" aria-label="Combat log">
        <div class="opening">${f.name} · ${V>=38?metric('Arena',f.attack)+metric('shield',f.armor)+metric('critical',critical(f)+'%'):f.attack+' attack · '+f.armor+' armor · '+critical(f)+'% critical'}</div>
        ${b.events.slice(0,b.cursor).map(logRow).join('')}
      </div>
    </section></div>`
}
function records() {
  return '<div class="stack">'+heading('Fight records','Your last 12 bouts, including skipped fights.',btn('Back to arena',"go('Arena')"))+
    (s.records.map((b,i)=>{
      const bout=b.snapshot||bouts[b.i]
      return item(b.f.name+' · '+(bout.waves?bout.type:bout.name),
        `<span class="${b.win?'gold':'danger'}">${b.title}</span> · Day ${b.day} · ${bout.city} · ${b.rounds} rounds`,
        btn('Log','recordIndex='+i+";go('Result')"),portrait(b.f.i))
    }).join('')||'<p>Your first bout will appear here.</p>')+'</div>'
}
initUnits()
// Older saves stored just the current turn. Keep remaining HP, wave and cooldown.

if(s.battle) {
  idx=s.battle.id
  if(!s.battle.events) s.battle=makeBattle(s.battle.i,idx,0,s.battle)
}
contract()
render()
schedule()

function makeReport(b,f){
  const before=b.before
  if(!before)return
  const lines=[]
  function credit(label,k,n){if(n)lines.push({label,k,n})}
  const bout=b.snapshot,alive=s.team.includes(f)
  if(b.win){
    credit('Purse','gold',bout.gold)
    credit('Daily sponsor','gold',b.bonus)
    credit('Renown','gold',Math.floor(f.renown/10))
    credit('Cup title','gold',(s.cup.wins-before.cups)*120)
    credit('Bout','fame',bout.fame)
    credit('Shrine','fame',b.fame-bout.fame)
    credit('Crowd','fame',applause(b)>=75?10:0)
    credit('Senate','fame',s.favor[0]>=2?4:0)
  }
  credit('Wager','gold',b.betNet)
  for(const id of s.badges.slice(before.badges))credit(milestones[id][0],'gold',15)
  const gold=s.gold-before.gold
  credit('Patron','gold',gold-lines.reduce((v,r)=>v+(r.k==='gold'?r.n:0),0))
  const news=[b.verdict,b.fate].filter(Boolean)
  if(!alive)news.push(f.name+' fell in the arena')
  if(!b.win&&alive)news.push(f.name+' survived with 1 HP')
  if(level(f)>level(b.f))news.push('Level '+level(f)+' · +1 attack')
  if(alive&&f.hurt)news.push('Injured · '+f.hurt+' days')
  if(alive&&f.condition===0)news.push('Broken gear')
  if(before.relics<s.relics.length)news.push('Relic claimed')
  if(before.cups<s.cup.wins)news.push('Capua Cup champion')
  b.report={gold,fame:s.fame-before.fame,xp:alive?f.xp-b.f.xp:0,lines,news}
}
function signed(n){return n>0?'+'+n:String(n)}
function resultPanel(b){
  const r=b.report
  const cell=(key,label,value)=>`<div><small>${label}</small><strong>${icon(key)} ${value}</strong></div>`
  return `<section class="receipt">
    <div class="totals">${cell('gold','Net gold',signed(r.gold))+cell('fame','Fame',signed(r.fame))+cell('xp','Experience',signed(r.xp))}</div>
    ${b.bet?`<div class="row spread betResult"><span>${icon('dice')} ${b.bet.label}</span><b class="${b.bet.won?'':'danger'}">${b.bet.won?'Won':'Lost'} ${signed(b.betNet)} ${icon('gold')}</b></div>`:''}
    ${r.news.length?'<p>'+r.news.join(' · ')+'</p>':''}
    <details><summary>Reward breakdown</summary>
      ${r.lines.map(({label,k,n})=>'<div class="row spread"><span>'+label+'</span><b>'+signed(n)+' '+icon(k)+'</b></div>').join('')||'No rewards'}
    </details>
  </section>
  <div class="totals performance">${cell('dealt','Dealt',b.dealt)+cell('taken','Taken',b.taken)+(b.healed?cell('heart','Healed',b.healed):'')+cell('rounds','Rounds',b.rounds)}</div>`
}
