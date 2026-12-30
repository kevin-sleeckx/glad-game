// The same simulation drives scouting, playback and skip. No campaign mutations here.
const classes = [
  ['Murmillo',100,13,4,'Shield bash','A shield specialist with modest damage. Halves the next hit.'],
  ['Thraex',80,18,1,'Twin cut','A lightly armored duelist. Delivers two cuts for double damage.'],
  ['Retiarius',85,15,2,'Cast net','A vulnerable trapper. Stops the next enemy attack.'],
  ['Secutor',115,11,5,'Second wind','A sturdy but slow attacker. Heals up to 20 HP while striking.']
]
function recruit(i) {
  const [,max,a,d]=classes[i]
  return {i,name:['Marcus','Freya','Kato','Titus','Damon','Leon','Publius','Zeno','Ursus','Selene','Hakon'][i],hp:max,max,a,d,en:100,w:0,g:0,x:0}
}
const level = f => 1 + Math.floor(f.x/3)
const critical = f => Math.min(35, 7 + 2*level(f))
const styles = [
  {name:'Balanced',power:1,armor:0,risk:1,desc:'Use normal attack and armor.'},
  {name:'Aggressive',power:1.2,armor:0,risk:1.25,desc:'Deal 20% more damage and take 25% more.'},
  {name:'Guarded',power:.85,armor:4,risk:1,desc:'Gain 4 armor and deal 15% less damage.'}
]
const bouts = [
  {city:'Capua',type:'Exhibition',name:'Lucius',pic:0,hp:55,attack:11,gold:20,fame:5,req:0,safe:true},
  {city:'Capua',type:'Death match',name:'Felix',pic:1,hp:85,attack:17,gold:45,fame:15,req:0},
  {city:'Pompeii',type:'Beast hunt',name:'Wild boar',pic:5,hp:105,attack:22,gold:65,fame:20,req:15},
  {city:'Neapolis',type:'Death match',name:'The Gaul',pic:2,hp:150,attack:27,gold:90,fame:25,req:40},
  {city:'Ostia',type:'Beast hunt',name:'Atlas lion',pic:6,hp:185,attack:32,gold:115,fame:30,req:70},
  {city:'Rome',type:'Survival',name:'Wolf',pic:4,hp:100,attack:30,gold:180,fame:45,req:100,
    waves:[['Wolf',4],['Boar',5],['Lion',6]]},
  {city:'Colosseum',type:'Final',name:'Cassius the Unbroken',pic:3,hp:325,attack:47,gold:500,fame:100,req:150,final:true},
  {city:'Tibur',type:'Beast hunt',name:'Royal tiger',pic:7,hp:165,attack:29,gold:100,fame:25,req:55}
]
const route=[0,1,2,3,7,4,5,6]
function opponent(bout,wave) {
  const [name,pic] = bout.waves?.[wave] ?? [bout.name,bout.pic]
  return {name,pic}
}
function foeName(name,pic) {
  if(pic>=4) return 'the '+name.toLowerCase()
  return name==='The Gaul'?'the Gaul':name
}
function simulate(f,bout,style,random=Math.random,previous={},forecast=false) {
  const stance=styles[style], events=[]
  let hp=f.hp, enemy=previous.h ?? bout.hp, wave=previous.wave || 0
  let round=previous.turn || 0, cooldown=previous.cd || 0
  let healed=0, dealt=0, taken=0,bleed=0,broken=false
  function record(side,damage,title,text,heal=0) {
    if (!forecast) events.push({round,side,damage,title,text,heal,hp,enemy,wave})
  }
  while (hp>0 && enemy>0) {
    round++
    const {name,pic}=opponent(bout,wave)
    const target=foeName(name,pic)
    const subject=target[0].toUpperCase()+target.slice(1)
    // Save the Secutor's healing move until injured.
    const skill=!f.novice&&!cooldown && (f.i!==3 || hp<f.max)
    cooldown=skill ? 2 : Math.max(0,cooldown-1)
    const crit=random()*100 < critical(f)
    const power=(f.attack+Math.floor(random()*5))*stance.power
    const factor=skill?[1,2,1,1,1.65,1.2,1,1,pic>=4?2:1.25,1.55,1][f.i]:1
    const extra=skill&&f.i===7?12:skill&&f.i===10?(f.max-hp)/2:0
    const damage=Math.min(enemy,Math.max(1,Math.round(power*(crit?1.55:1)*factor+extra)))
    const heal=skill && f.i===3 ? Math.min(f.max-hp,20) : 0
    hp+=heal
    healed+=heal
    enemy-=damage
    dealt+=damage
    const action=skill?classes[f.i][4]:crit?'Critical hit':'Strike'
    const verb=skill ? ['drives a shield into','lands two cuts on','throws a net over','rallies and strikes','whirls both blades at','thrusts a spear at','braces and hits','shears through the guard of','tracks and strikes','fires a volley at','rages against'][f.i]
      : ['strikes','lunges at','slashes at'][(round-1)%3]
    record('ally',damage,action,(crit&&skill?'Critical! ':'')+f.name+' '+verb+' '+target+'.',heal)
    if (V>=21&&enemy) {
      if(bleed>0){
        const loss=Math.min(4,enemy)
        bleed--;enemy-=loss;dealt+=loss
        record('ally',loss,'Bleeding',subject+' loses blood from an earlier wound.')
      }
      if(enemy&&(crit||round%3===1)){
        bleed=2
        record('ally',0,'Open wound',subject+' will bleed for two rounds.')
      }
    }
    if(enemy && f.allies?.length && round%2===0) {
      for(const ally of f.allies) {
        const aid=Math.min(enemy,Math.round(ally.attack*.8))
        dealt+=aid;enemy-=aid
        record('ally',aid,'Support',ally.name+' strikes from the flank.')
        if(!enemy)break
      }
    }
    if (!enemy) {
      if (!bout.waves?.[wave+1]) break
      wave++;bleed=0
      enemy=bout.hp
      record('gate',0,'Wave '+(wave+1),'A '+opponent(bout,wave).name.toLowerCase()+' enters the arena. No rest between waves.')
      continue
    }
    if(skill&&f.i===9&&round%6===4){record('rival',0,'Out of reach',f.name+' evades the reply.');continue}
    if (skill && f.i===2) {
      record('rival',0,'Trapped',subject+' struggles in the net and loses the attack.')
      continue
    }
    const heavy=round%3===0, bash=skill&&(f.i===0||f.i===5)
    const roll=bout.attack*(.88+random()*.24)*(heavy?1.55:1)
    const hit=Math.min(hp,Math.max(1,Math.round((roll-f.armor-stance.armor+(broken?4:0))*stance.risk*(bash ? .5 : skill&&f.i===6 ? .2 : skill&&f.i===4 ? .8 : 1))))
    if(broken) record('rival',0,'Guard broken',f.name+' loses 4 armor against this attack.')
    broken=V>=21&&heavy
    hp-=hit
    taken+=hit
    const move=pic<4?(heavy?'swings hard at':'counters against'):pic===5?'charges at':'pounces on'
    record('rival',hit,heavy?'Heavy blow':pic<4?'Counter':'Attack',subject+' '+move+' '+f.name+'.'+(bash?' The shield absorbs half the blow.':''))
  }
  return {events,win:hp>0,rounds:round,hp,dealt,taken,healed}
}
// Reproducible sample, independent of the actual fight's random rolls.
function estimate(f,bout,style) {
  let seed=85853,wins=0
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(let n=0;n<100;n++) if(simulate(f,bout,style,rng,{},true).win) wins++
  return wins
}
