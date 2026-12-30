// Activities resolve at the period boundary. Live sports reserve the fighter immediately.
const periods=['Morning','Afternoon','Evening','Night']
const activities={
  rest:'Rest',recover:'Recover',fun:'Have fun',
  strength:'Train strength',defense:'Train defense',endurance:'Train endurance',fight:'Fight'
}
const drillsByPlan=['strength','defense','endurance']
if(V>=39){
  buildings[2][2]='Heal 17 more HP with Recovery and 12 more at dawn'
  buildings[3][2]='Recover 15 more energy at dawn'
}
function sourceSlot(){
 try{if(V>=40&&localStorage.getItem('house-ash-39'+(practiceMode?'-practice':'')))return 39}catch{}
 return 33
}
function previousSave(){
  try{
    const old=JSON.parse(localStorage.getItem('house-ash-'+sourceSlot()+(practiceMode?'-practice':'')))
    if(Array.isArray(old?.team)&&Number.isInteger(old.day))return old
  }catch{}
}
function offerCopy(){
  const old=previousSave()
  if(!old||s.battle)return
  if(old.battle)return popup('Fight in progress','<p>Finish your previous fight before copying this save.</p>'+btn('Versions','versions()'))
  const slot=practiceMode?'practice':'campaign'
  popup('Copy V'+sourceSlot()+' '+slot+'?',`<p>Day ${old.day} · ${old.team.length} fighters · ${metric('gold',old.gold)}</p>
    <p>Replace your V${V} ${slot} with this house on day ${old.day}. Your original save stays intact.</p>
    <div class="row spread">${btn('Cancel','settings()')+btn('Replace V'+V,'copySave()','primary')}</div>`)
}
function copySave(){
  const old=previousSave()
  if(!old||old.battle||s.battle||V<39)return
  s=old
  initUnits()
  contract()
  go('Ludus',0)
  notify('Save copied · Day '+s.day+' · '+phaseName())
}
function acted(f){return V>=39&&!!(f?.action||f?.order)}
function phaseName(){return periods[s.phase]}
function snapshot(f){
  return {hp:f.hp,en:f.en,morale:f.morale,xp:f.xp,hurt:f.hurt||0,a:f.a,d:f.d,max:f.max}
}
function startAction(f,label,feeling){
  if(V<39)return
  f.action={label,before:snapshot(f)}
  f.feeling=feeling
  delete f.plan
}
function readyFor(f,choice){
  if(!f||blocked(f,choice)||acted(f)||!Object.hasOwn(activities,choice))return false
  const drill=drillsByPlan.indexOf(choice)
  return drill>=0?f.en>=30&&gain(f,drills[drill])>0:choice!=='fight'||f.en>=30
}
function planFor(f){return readyFor(f,f.plan)?f.plan:'rest'}
function activity(f,choice,preview=false){
  const j=drillsByPlan.indexOf(choice)
  if(j>=0){
    const d=drills[j],amount=gain(f,d)
    f[d[1]]+=amount
    if(j===2)f.hp+=amount
    if(preview){
      f.xp+=5;mood(f,-9)
      if(employed(1))f.en+=10
    }else emit('drill',f,j)
    f.en-=30
    f.feeling=f.en<30?'Exhausted':'Focused'
  }else if(choice==='rest'){
    f.hp+=6
    f.en+=s.phase===3?52:32
    mood(f,4)
    f.feeling='Rested'
  }else if(choice==='recover'){
    f.hp+=has(2)?42:25
    f.en+=12
    if(f.hurt)f.hurt--
    mood(f,3)
    f.feeling='Relieved'
  }else if(choice==='fun'){
    f.en+=8
    mood(f,20)
    if(!preview)s.unrest=Math.max(0,s.unrest-8)
    f.feeling='Cheerful'
  }
  f.hp=Math.min(f.max,f.hp)
  f.en=Math.min(f.en,100)
}
function changeIcons(before,f){
  const after=snapshot(f)
  return [['heart','hp'],['bolt','en'],['morale','morale'],['xp','xp'],['Arena','a'],['shield','d'],['injury','hurt']].map(([k,field])=>{
    const change=after[field]-before[field]
    return change?metric(k,signed(change)):''
  }).join('')+(after.max!==before.max?' Max HP '+signed(after.max-before.max):'')
}
function timeStrip(){
  return '<div class="timeStrip">'+periods.map((t,i)=>'<span '+(s.phase===i?'aria-current="step"':'')+'>'+t+'</span>').join('')+'</div>'
}
function openPlan(i){
  if(s.battle)return
  if(i!=null)idx=i
  go('Plan')
  if(i!=null)$('task'+i)?.scrollIntoView?.({block:'center'})
}
function setTask(i,value){
  const f=s.team[i]
  if(!readyFor(f,value))return
  f.plan=value
  if(value==='fight'){go('Arena',i);return}
  render()
}
function exercise(i){
  const f=s.team[i]
  if(!acted(f))f.plan=drillsByPlan.find(choice=>readyFor(f,choice))||'rest'
  openPlan(i)
}
function taskCard(f,i){
  if(f.order)return item(f.name,orderName(f.order)+bars(f),btn('Cancel','cancelOrder('+i+')'),portrait(f.i))
  const done=acted(f),choice=planFor(f),card=done?f.action.label:activities[choice]
  const future={...f}
  if(!done&&choice!=='fight')activity(future,choice,true)
  const controls=done?'<span class="tag">'+icon('check')+' '+card+'</span>':
    '<select aria-label="Activity for '+f.name+'" onchange="setTask('+i+',this.value)">'+
    Object.entries(activities).map(([k,t])=>'<option value="'+k+'" '+(choice===k?'selected':'')+' '+(!readyFor(f,k)?'disabled':'')+'>'+t+'</option>').join('')+'</select>'
  const delta=done?changeIcons(f.action.before,f):changeIcons(snapshot(f),future)
  const unrest=choice==='fun'?'−8':!f.free&&drillsByPlan.includes(choice)?'+18':''
  const forecast=!done&&choice==='fight'?btn('Choose bout',"go('Arena',"+i+")",'primary'):
    '<div class="metrics">'+(delta||'No stat change')+(unrest?' · '+unrest+' unrest':'')+'</div>'
  return `<article id="task${i}" class="panel task">
    <div class="row">${portrait(f.i)}<div class="grow">
      <h3>${f.name}</h3><span class="label">${restriction(f)||f.feeling}${f.hurt?' · Injured '+f.hurt+'d':''}</span></div>${controls}</div>
    <div class="metrics">${V>=41?bars(f):metric('heart',f.hp+'/'+f.max)+metric('bolt',f.en)+metric('morale',f.morale)}</div>
    <div class="outlook row spread wrap" ${V>=41&&choice!=='fight'?'hidden':''}><span>${done?'Completed':choice==='fight'?'Awaiting bout':future.feeling}</span>${forecast}</div>
    </article>`
}
function planner(){
  const pending=s.team.some(f=>!acted(f)&&planFor(f)==='fight')
  const last=s.phase===3
  const gate=last&&(s.insolvent?'Resolve debt':s.incident!=null?'Decide event':'')
  return `<div class="stack">
    ${heading('Day '+s.day+' · '+phaseName(),'One activity each · Unrest '+s.unrest+'/100',btn('Ludus',"go('Ludus')"))}
    ${timeStrip()}
    <div class="planGrid">${forTeam(taskCard)}</div>
    <div class="row wrap spread planFoot">
      <span class="label">${pending?'Choose a bout or change the assignment.':gate?'Your plan is saved. Resolve this first.':last?'At dawn · '+metric('gold',expenses())+' due, plus daily recovery.':'Next · '+periods[s.phase+1]}</span>
      ${btn(gate||(last?'Finish night':'Finish '+phaseName()),'endPeriod()','primary',pending)}
    </div>
    <details class="panel"><summary>Activity effects</summary>
      <p>Rest restores 32 energy, or 52 at night. Recovery heals wounds and cuts one injury day. Fun improves morale and lowers unrest. Drills build stats and XP at the cost of energy and morale.</p>
      <p>Fights, team support, paired drills and chariot races use one period. Nightly income, bills, staff perks and recovery apply once at dawn.</p>
    </details>${s.lastPeriod?btn('Last period','reviewPeriod()','plain'):''}</div>`
}
function endPeriod(){
  if(s.battle||page!=='Plan'||s.team.some(f=>!acted(f)&&planFor(f)==='fight'))return
  const last=s.phase===3
  if(last&&enabled.some(u=>u.stop?.()))return
  if(V>=40&&!s.running&&s.team.some(f=>f.order)){
    if(s.gold<s.team.reduce((n,f)=>n+(f.order?.cost||0),0))return notify('Insufficient gold for orders')
    s.running=true
    return runOrders()
  }
  delete s.running
  const entry={day:s.day,period:phaseName(),gold:s.gold,rows:[]}
  for(const f of s.team){
    if(acted(f))continue
    const choice=planFor(f)
    startAction(f,activities[choice],f.feeling)
    activity(f,choice)
  }
  s.phase=(s.phase+1)%4
  if(last)settleDay()
  entry.gold=s.gold-entry.gold
  for(const f of s.team){
    entry.rows.push({name:f.name,label:f.action.label,feeling:f.feeling,before:f.action.before,after:snapshot(f)})
    delete f.action
    delete f.plan
  }
  if(s.fallen?.length){entry.rows.push(...s.fallen);s.fallen=[]}
  s.lastPeriod=entry
  log('sun',entry.period+' · '+(entry.rows.map(r=>r.name+' — '+r.label).join(', ')||'No fighters'))
  render()
  window.scrollTo(0,0)
  reviewPeriod()
}
function reviewPeriod(){
  const r=s.lastPeriod
  popup('Day '+r.day+' · '+r.period,r.rows.map(row=>`<div class="periodRow">
    <div class="row spread"><h3>${row.name}</h3><span class="label">${row.label} · ${row.feeling}</span></div>
    <div class="metrics">${changeIcons(row.before,row.after)||'No stat change'}</div></div>`).join('')+
    (r.period==='Night'?'<div class="row spread">Dawn balance change '+metric('gold',signed(r.gold))+'</div>':'')+
    '<div class="row spread"><span>Day '+s.day+' · '+phaseName()+'</span>'+btn('Continue','modal.close()','primary')+'</div>')
}


function identity(f){return f.uid??f.i}
function orderName(o){
 return o.bout!=null?'Fight · '+bouts[o.bout].name:o.race!=null?'Chariot race':o.pair!=null?'Paired drills':'Supporting'
}
function cancelOrder(i){
 const f=s.team[i],id=f.order.support??identity(f)
 for(const g of s.team)if(identity(g)===id||g.order?.support===id){delete g.order;delete g.plan}
 render()
}
function runOrders(){
 if(!s.running||s.battle)return
 const fighter=s.team.find(f=>f.order?.bout!=null)
 if(fighter){
   idx=s.team.indexOf(fighter)
   const o=fighter.order
   delete fighter.order
   for(const g of s.team)if(g.order?.support===identity(fighter))delete g.order
   chosenStyle=o.style;offers=o.offer?[o.offer]:[];ticket=offers.length-1;stake=o.stake
   begin(o.bout)
   if(s.battle)return
   delete fighter.plan
   return runOrders()
 }
 for(const f of s.team){
   const o=f.order
   if(!o||o.support!=null)continue
   idx=s.team.indexOf(f);delete f.order
   if(o.pair!=null){
     const j=s.team.findIndex(g=>identity(g)===o.pair)
     delete s.team[j].order;bond(j)
   }else race(o.race)
 }
 idx=0;page='Plan';endPeriod()
}



function bars(f,full=false){
 const list=[['heart',f.hp,f.max],['bolt',f.en,100],['morale',f.morale,100]]
 if(full)list.push(['Arena',atk(f),60],['shield',def(f),35],['critical',critical(f),35],['xp',f.xp,30])
 return '<div class="vitals">'+list.map(([k,n,m])=>'<div class="'+k+'">'+metric(k,n)+'<progress value="'+Math.max(0,n)+'" max="'+Math.max(m,n)+'"></progress></div>').join('')+'</div>'
}
if(V>=41&&document.addEventListener)document.addEventListener('click',e=>{
 const svg=e.target.closest('svg[data-tip]')
 if(!svg)return
 if(!svg.closest('button')){e.preventDefault();e.stopPropagation()}
 const el=document.createElement('span')
 el.className='explain';el.textContent=svg.dataset.tip
 ;(modal.open?modal:document.body).append(el)
 setTimeout(()=>el.remove(),2200)
},true)



function restriction(f){
 return V<42||!f?.hurt?'':f.hurt>=3?'Fracture · Rest or recover':f.hurt===2?'Strain · No sports or drills':'Bruise · No combat'
}
function blocked(f,choice='fight'){
 return !!restriction(f)&&!['rest','recover'].includes(choice)&&(f.hurt>=3||choice!=='fun'&&(f.hurt>=2||choice==='fight'))
}



function judged(i){return cup.includes(i)||bouts[i].type==='Death match'||bouts[i].final}
const originals=new Map()
function rivalsToday(){
 s.foes??={}
 bouts.forEach((b,i)=>{
   if(b.pic>=4||b.waves)return
   if(!originals.has(i))originals.set(i,{name:b.name,attack:b.attack,pic:b.pic})
   const base=originals.get(i),r=s.foes[i]||{}
   b.pic=r.pic??base.pic
   b.name=r.name||base.name
   b.attack=(rivals.includes(i)?12+rivals.indexOf(i)*2+s.houses[rivals.indexOf(i)].rank:base.attack)+(r.grudge||0)
 })
}
function enemyResult(b){
 const t=b.snapshot
 if(t.pic>=4||t.waves)return
 const r=s.foes[b.i]??={}
 if(!b.win){r.grudge=0;return}
 if(b.mercy??t.safe){
   r.grudge=Math.min(9,(r.grudge||0)+3)
   b.fate=t.name+' seeks revenge · +'+r.grudge+' attack'
 }else{
   const n=s.replacements=(s.replacements||0)+1
   s.foes[b.i]={name:['Varus','Decimus','Severus','Flavius','Gaius','Brutus'][n%6]+' '+n,pic:(t.pic+1)%4}
   b.fate=t.name+' fell · Replaced by '+s.foes[b.i].name
 }
}



function randomInt(n){return Math.floor(Math.random()*n)}
function recruits(){
 s.candidates=Array.from({length:3},(_,j)=>{
   const i=(s.day*3+j)%11
   const f=recruit(i)
   const hp=82+randomInt(36)
   return {...f,name:['Aulus','Remus','Maximus','Cassia','Tiber','Julian','Silva','Cato','Nero','Aquila','Rhea'][i],uid:'r'+s.day+'-'+j,novice:true,a:11+randomInt(7),d:1+randomInt(6),hp,max:hp,talent:1+randomInt(3)}
 })
}
function prospects(){
 return '<div class="stack">'+heading('Slave market','New recruits at dawn · Skills hidden until level 2',s.team.length+' / '+cap())+
 s.candidates.map((f,i)=>f?item(f.name,'Recruit · '+metric('heart',f.hp)+metric('Arena',f.a)+metric('shield',f.d),btn(charge(price(75)),'sign('+i+')','',s.team.length>=cap()||s.gold<price(75)),portrait(f.i)):'').join('')+
 (s.candidates.every(x=>!x)?'<p>Sold out until dawn.</p>':'')+(V<47?oldMarket().split('<div id="armory">').slice(1).map(t=>'<div id="armory">'+t).join(''):'')+'</div>'
}
function sign(i){
 const f=s.candidates[i],cost=price(75)
 if(!f||s.team.length>=cap())return
 trade('Recruit?',f.name,'Level 1 · Choose a class after three wins.',-cost,()=>{
   s.team.push(f);s.candidates[i]=null;s.gold-=cost;report(f.name+' joined the school.')
 },'Recruit')
}
function pathsFor(f){
 const skills=[[f.a+f.precision,[1,4,7,9,10]],[f.d*3+f.guard,[0,3,5,6]],[f.max/7,[2,8]]]
 return skills.sort((a,b)=>b[0]-a[0]).slice(0,2).map(([,pool])=>pool[f.talent%pool.length])
}
function promote(i,j){
 const f=s.team[i]
 if(!f.novice||level(f)<2||!pathsFor(f).includes(j))return
 f.i=j;delete f.novice;report(f.name+' became a '+classes[j][0])
}
function school(f,i){
 if(!f.novice)return ''
 if(level(f)<2)return '<p>Recruit · '+f.x+'/3 wins to specialize</p>'
 return '<div class="stack"><small>Choose a class · Permanent</small>'+pathsFor(f).map(j=>btn(classes[j][0],'promote('+i+','+j+')')+'<p>'+classes[j][5]+'</p>').join('')+'</div>'
}
function profession(f){return f.novice?'Recruit':classes[f.i][0]}



function ranks(){
 const score=f=>f.x*10+f.renown+atk(f)+def(f)
 return '<details class="panel" open><summary>House rankings · '+s.team.length+'</summary>'+[...s.team].sort((a,b)=>score(b)-score(a)).map((f,i)=>'<div class="row spread entry"><b>#'+(i+1)+' '+f.name+'</b>'+profession(f)+'<span>'+score(f)+' pts</span></div>').join('')+'<small>Wins × 10 + renown + attack + armor</small></details>'
}



const stock=[...shops,['War axe','w',10,145],['Scale armor','g',7,160],['Long knife','w',5,60],['Round shield','g',4,85]]
function restock(){
 const pool=stock.map((_,i)=>i).filter(i=>i!==s.pin)
 const list=s.pin==null?[]:[s.pin]
 while(list.length<4)list.push(pool.splice(randomInt(pool.length),1)[0])
 if(list.join()===s.stock?.join())list[3]=pool[0]
 s.stock=list
}
function pin(i){s.pin=s.pin===i?null:i;render()}
function purchaseGear(i){
 const [name,k,v,c]=stock[i],cost=price(c)
 trade('Buy for armory?',name,'Stored until assigned.',-cost,()=>{
   s.gold-=cost;s.inventory.push({i,condition:100});report(name+' stored.')
 },'Buy')
}
function assignGear(n,j){
 const gear=s.inventory[n],[name,k,v]=stock[gear.i]
 const previous=s.team.find(f=>identity(f)===gear.owner)
 if(previous)previous[k]=0
 delete gear.owner
 if(j>=0){
   const f=s.team[j]
   for(const g of s.inventory)if(g.owner===identity(f)&&stock[g.i][1]===k)delete g.owner
   gear.owner=identity(f);f[k]=v
 }
 render()
}
function sellGear(n){
 const g=s.inventory[n],a=stock[g.i],cash=salePrice(g,a[3])
 trade('Sell equipment?',a[0],'This removes the item from storage.',cash,()=>{
   s.inventory.splice(n,1);s.gold+=cash;report('Sold '+a[0])
 },'Sell')
}
function armory(){
 const bonus=a=>'+'+a[2]+(a[1]==='w'?' attack':' armor')
 return '<div class="stack">'+heading('Armory','Favorite one offer to keep it tomorrow.')+s.stock.map(i=>{
  const a=stock[i],cost=price(a[3])
  return item(a[0],bonus(a),btn(i===s.pin?'★':'☆','pin('+i+')',i===s.pin?'primary':'')+btn(charge(cost),'purchaseGear('+i+')','',s.gold<cost))
 }).join('')+'<h2>Equipment · '+s.inventory.length+'</h2>'+s.inventory.map((g,n)=>{
   const a=stock[g.i]
   return '<section class="panel"><div class="row spread wrap"><h3>'+a[0]+'</h3>'+bonus(a)+' · '+g.condition+'%</div><div class="row spread wrap"><select aria-label="Assign '+a[0]+'" onchange="assignGear('+n+',+this.value)"><option value="-1">In storage</option>'+s.team.map((f,j)=>'<option value="'+j+'" '+(identity(f)===g.owner?'selected':'')+'>'+f.name+'</option>').join('')+'</select>'+ (g.owner==null?btn('Sell '+charge(salePrice(g,a[3])),'sellGear('+n+')','',!g.condition):'')+'</div></section>'
 }).join('')+'</div>'
}
function inventorySync(){
 for(const g of s.inventory)if(!s.team.some(f=>identity(f)===g.owner))delete g.owner
 for(const f of s.team){
   const owned=s.inventory.filter(g=>g.owner===identity(f))
   f.condition=owned.length?Math.min(...owned.map(g=>g.condition)):100
 }
}



async function updateGame(){
 let latest=releases.length-1
 if(location.protocol.startsWith('http')){
   try{latest=(await (await fetch('/health',{cache:'no-store'})).json()).latest||latest}
   catch{return notify('Update check unavailable')}
 }
 if(latest<=V)return notify('V'+V+' is current')
 location.href='?v='+latest+(practiceMode?'&practice=1':'')
}



function cheats(){
 popup('Cheats',btn('Options','settings()','plain')+'<p>Changes save immediately in this slot.</p>'+['+1,000 gold','+200 fame','Restore all fighters','+3 wins and 90 XP','Test fractures','Test strains','Test bruises','Refresh shops','Max morale'].map((t,j)=>btn(t,'cheat('+j+')')).join('')+'<div>'+metric('gold',s.gold)+metric('fame',s.fame)+'</div>')
}
function cheat(j){
 if(s.running||s.battle)return
 if(j===0)s.gold+=1000
 if(j===1)s.fame+=200
 if(j===7){recruits();restock()}
 for(const f of s.team){
   if(j===2){f.hp=f.max;f.en=100;f.hurt=0}
   if(j===3){f.x+=3;f.xp+=90;f.a++}
   if(j>=4&&j<=6){f.hurt=7-j;delete f.order;delete f.plan}
   if(j===8)f.morale=100
 }
 render();cheats()
}

