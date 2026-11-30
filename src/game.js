(() => {
'use strict';
const $=id=>document.getElementById(id);
const canvas=$('game'),ctx=canvas.getContext('2d');
const ui={overlay:$('overlay'),result:$('result'),resultTitle:$('result-title'),resultCopy:$('result-copy'),start:$('start'),rematch:$('rematch'),player:$('player-health'),enemy:$('enemy-health'),playerStamina:$('player-stamina'),enemyStamina:$('enemy-stamina'),status:$('status'),coins:$('coins'),level:$('level'),xp:$('xp'),xpFill:$('xp-fill'),power:$('power-level'),vitality:$('vitality-level'),mobility:$('mobility-level'),armor:$('armor-level'),skin:$('skin-level'),buySkin:$('buy-skin'),buyPower:$('buy-power'),buyVitality:$('buy-vitality'),buyMobility:$('buy-mobility'),buyArmor:$('buy-armor'),record:$('record'),sound:$('sound-toggle')};
const SAVE='ragdoll-rumble-career-v2',career={coins:0,xp:0,level:1,power:0,vitality:0,mobility:0,armor:0,skin:0,matches:0,wins:0,bossWins:0};
let sdk=null,audio=null,sound=true,sdkMuted=false;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rand=(a,b)=>a+Math.random()*(b-a);
function loadCareer(){try{const raw=localStorage.getItem(SAVE)||localStorage.getItem('ragdoll-rumble-career-v1');if(raw){const d=JSON.parse(raw);for(const k in career)if(Number.isFinite(d[k]))career[k]=Math.max(0,Math.floor(d[k]));career.level=Math.max(1,career.level)}}catch(e){}}
function saveCareer(){const data=JSON.stringify(career);try{if(sdk&&sdk.data)sdk.data.setItem(SAVE,data);else localStorage.setItem(SAVE,data)}catch(e){if(!sdk)try{localStorage.setItem(SAVE,data)}catch(_){}}}
function goal(){return 100+(career.level-1)*35}
function renderCareer(){if(!ui.coins)return;ui.coins.textContent=career.coins;ui.level.textContent=career.level;ui.xp.textContent=career.xp+' / '+goal()+' XP';ui.xpFill.style.width=(career.xp/goal()*100)+'%';ui.power.textContent='LV.'+(career.power+1);ui.vitality.textContent='LV.'+(career.vitality+1);ui.mobility.textContent='LV.'+(career.mobility+1);if(ui.armor)ui.armor.textContent='LV.'+(career.armor+1);if(ui.skin)ui.skin.textContent=['DEFAULT','EMBER','VIOLET','CRIMSON'][career.skin]||'DEFAULT';if(ui.record)ui.record.textContent=career.wins+' W / '+career.matches+' M';[['power',80,65],['vitality',90,70],['mobility',85,65],['armor',110,80]].forEach(([k,b,s])=>{const el=ui['buy'+k[0].toUpperCase()+k.slice(1)];if(el){el.textContent='UPGRADE · '+(b+career[k]*s)+' COINS';el.disabled=career.coins<b+career[k]*s}});if(ui.buySkin){const cost=150+career.skin*110;ui.buySkin.textContent=career.skin>=3?'ALL PAINTS UNLOCKED':'UNLOCK PAINT · '+cost+' COINS';ui.buySkin.disabled=career.skin>=3||career.coins<cost}}
function buy(k){const costs={power:80+career.power*65,vitality:90+career.vitality*70,mobility:85+career.mobility*65,armor:110+career.armor*80};if(career.coins<costs[k])return;career.coins-=costs[k];career[k]++;saveCareer();renderCareer();tone('buy');ui.status.textContent=k.toUpperCase()+' UPGRADED'}
function tone(kind){if(!sound||sdkMuted)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!audio)audio=new AC();if(audio.state==='suspended')audio.resume();const cfg={hit:[115,.12,'sawtooth'],punch:[190,.07,'square'],kick:[95,.13,'triangle'],jump:[330,.09,'sine'],win:[520,.25,'triangle'],ko:[65,.32,'sawtooth'],buy:[680,.08,'sine'],dodge:[270,.06,'triangle']},c=cfg[kind]||cfg.hit,o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type=c[2];o.frequency.setValueAtTime(c[0],t);o.frequency.exponentialRampToValueAtTime(Math.max(35,c[0]*.45),t+c[1]);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.075,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+c[1]);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+c[1]+.01)}catch(e){}}
const ready=(async()=>{try{const s=window.CrazyGames&&window.CrazyGames.SDK;if(!s)return null;await s.init();if(s.environment==='disabled')return null;sdk=s;if(s.data){const raw=s.data.getItem(SAVE);if(raw){const d=JSON.parse(raw);for(const k in career)if(Number.isFinite(d[k]))career[k]=Math.max(0,Math.floor(d[k]));career.level=Math.max(1,career.level)}else s.data.setItem(SAVE,JSON.stringify(career))}if(s.game&&s.game.settings)sdkMuted=!!s.game.settings.muteAudio;if(s.game&&s.game.addSettingsChangeListener)s.game.addSettingsChangeListener(v=>sdkMuted=!!v.muteAudio);renderCareer();return s}catch(e){console.warn('SDK init failed',e);return null}})();
let W=960,H=600,dpr=1,last=0,raf=0,active=false,hitStop=0,shake=0,player,enemy,arena,roundWins=0,roundLosses=0,round=1,particles=[],props=[],hazardClock=0,keys=new Set(),padOld=[];
const arenas=[
{name:'SCRAPYARD',sky:['#253447','#121b2b'],floor:'#394452',hazards:[{x:.47,w:.07,type:'crusher'}],accent:'#ffb45c'},
{name:'FURNACE',sky:['#422b32','#1c1824'],floor:'#49343a',hazards:[{x:.25,w:.09,type:'fire'},{x:.68,w:.09,type:'fire'}],accent:'#ff7147'},
{name:'ROOFTOP',sky:['#26324d','#111a30'],floor:'#39435c',hazards:[{x:.0,w:.045,type:'edge'},{x:.955,w:.045,type:'edge'}],accent:'#73d9d3'},
{name:'ICE WORKS',sky:['#244354','#142536'],floor:'#3c5968',hazards:[{x:.43,w:.14,type:'ice'}],accent:'#9de9ff'}
];
arena=arenas[0];
const palettes=['#55ddd5','#ffbd59','#bb91ff','#ff718b'];
function resize(){const r=canvas.getBoundingClientRect();W=Math.max(320,r.width);H=Math.max(420,r.height);dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
window.addEventListener('resize',resize);resize();
function fighter(x,side,style='aggressor'){const boss=style==='boss',hp=boss?220:100;return{x,y:H-86,vx:0,vy:0,angle:0,av:0,side,style,boss,color:side==='player'?palettes[career.skin%palettes.length]:(boss?'#e4b66b':style==='trickster'?'#7bdbb0':style==='tank'?'#a78bd8':'#ff795b'),hp,maxHp:hp+((side==='player'?career.vitality:0)*10),stun:0,attack:null,cool:0,guard:0,dodge:0,grounded:true,down:0,recover:0,facing:side==='player'?1:-1,ai:side==='enemy',brain:rand(0,1),combo:0,flash:0,weapon:null,stamina:100,staminaDelay:0,hitThisAttack:false,ragdoll:null}};
function reset(){arena=arenas[Math.floor(Math.random()*arenas.length)];player=fighter(W*.29,'player');const styles=['aggressor','trickster','tank'];const boss=career.wins>0&&career.wins%3===0;enemy=fighter(W*.71,'enemy',boss?'boss':styles[Math.floor(Math.random()*styles.length)]);if(boss){enemy.maxHp=enemy.hp=220+career.bossWins*12;enemy.color=['#e4b66b','#7bdbb0','#a78bd8'][career.bossWins%3]}particles=[];props=[{x:W*.17,y:H-112,w:42,h:26,hp:2,maxHp:2,type:'crate',broken:false},{x:W*.83,y:H-112,w:42,h:26,hp:2,maxHp:2,type:'barrel',broken:false}];hazardClock=0;shake=hitStop=0;ui.player.style.width='100%';ui.enemy.style.width='100%';if(ui.playerStamina)ui.playerStamina.style.width='100%';if(ui.enemyStamina)ui.enemyStamina.style.width='100%';ui.status.textContent=boss?'BOSS: '+['IRON MAUL','QUICKFANG','WARDEN'][career.bossWins%3]:arena.name;ui.result.classList.add('hidden');ui.result.classList.remove('lost');active=true;last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}
function burst(x,y,color,n=10,power=5){for(let i=0;i<n;i++){const a=rand(0,Math.PI*2),v=rand(1,power);particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rand(14,28),max:28,color,r:rand(2,5)})}}
function popText(x,y,text,color='#fff0c8'){particles.push({x,y,vx:0,vy:-1.3,life:36,max:36,color,text,r:0})}
function bodyCenter(f){return{x:f.x,y:f.y-64}}
function attack(f,type){if(!active||f.stun>0||f.down>0||f.cool>0||f.attack||f.guard>0||f.dodge>0||f.stamina<12)return;const data=type==='heavy'?{duration:34,active:[13,23],damage:19,range:75,knock:12,cost:25}:type==='kick'?{duration:28,active:[10,19],damage:14,range:80,knock:10,cost:18}:{duration:20,active:[6,13],damage:9,range:62,knock:7,cost:12};f.attack={type,t:0,...data};f.cool=type==='heavy'?42:type==='kick'?32:24;f.stamina-=data.cost;f.staminaDelay=55;f.hitThisAttack=false;tone(type==='kick'?'kick':'punch')}
function jump(f){if(f.grounded&&f.down<=0&&f.stun<=0&&f.stamina>=10){f.vy=-11.5-career.mobility*.25;f.grounded=false;f.stamina-=10;burst(f.x,f.y-5,'#c7e9ef',5,3);tone('jump')}}
function dodge(f,dir){if(f.down>0||f.stun>0||f.dodge>0||f.stamina<22)return;f.dodge=13;f.vx=dir*9;f.vy-=1.5;f.stamina-=22;f.guard=0;tone('dodge');burst(f.x,f.y-38,f.color,5,2)}
function activateRagdoll(f,impulse=1){
const x=f.x,y=f.y-64,face=f.facing||1,spin=f.av||face*.08;
const defs={
head:[0,-42,14],chest:[0,-5,18],pelvis:[0,30,16],
le:[-13,7,8],lh:[-34,22,7],re:[13,7,8],rh:[34,22,7],
lk:[-15,49,9],lf:[-22,76,8],rk:[15,49,9],rf:[22,76,8]};
const points={};
for(const [name,[ox,oy,mass]] of Object.entries(defs)){
const px=x+ox,py=y+oy,rx=ox,ry=oy;
const kick=impulse*(name==='head'?.65:name==='chest'?.25:rand(.25,.8));
const tangentX=-ry*spin,tangentY=rx*spin;
points[name]={x:px,y:py,px:px-(f.vx*.22+face*kick*.16+tangentX*.12),py:py-(f.vy*.12-kick*.12+tangentY*.12),radius:mass};
}
const links=[
['head','chest',38,.9],['chest','pelvis',35,.9],
['chest','le',22,.72],['le','lh',24,.72],['chest','re',22,.72],['re','rh',24,.72],
['pelvis','lk',25,.78],['lk','lf',29,.78],['pelvis','rk',25,.78],['rk','rf',29,.78],
['le','pelvis',44,.18],['re','pelvis',44,.18],
['lh','pelvis',58,.12],['rh','pelvis',58,.12],
['lk','chest',61,.1],['rk','chest',61,.1]];
f.ragdoll={points,links,life:0,spin};
f.angle=0;f.av=0;
}
function stepRagdoll(f,dt){
const r=f.ragdoll;if(!r)return;r.life+=dt;
const drag=Math.pow(.992,dt),gravity=.52*dt*dt,floor=H-88;
for(const [name,p] of Object.entries(r.points)){
const vx=(p.x-p.px)*drag,vy=(p.y-p.py)*drag;
p.px=p.x;p.py=p.y;p.x+=vx+f.vx*.025*dt;p.y+=vy+gravity;
if(p.y+p.radius>floor){p.y=floor-p.radius;p.py=p.y-Math.max(-1,(p.y-p.py)*.18);p.px=p.x-(p.x-p.px)*.72}
if(p.x<p.radius+8){p.x=p.radius+8;p.px=p.x+Math.abs(p.x-p.px)*.35}
if(p.x>W-p.radius-8){p.x=W-p.radius-8;p.px=p.x-Math.abs(p.x-p.px)*.35}
}
for(let n=0;n<9;n++){
for(const [a,b,len,stiffness] of r.links){
const p=r.points[a],q=r.points[b],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)||.001;
const correction=(d-len)/d*stiffness*.5;
p.x+=dx*correction;p.y+=dy*correction;q.x-=dx*correction;q.y-=dy*correction;
}
}
// Re-apply floor contacts after the joint solver so feet, hands and head cannot tunnel below the mat.
for(const p of Object.values(r.points))if(p.y+p.radius>floor){const penetration=p.y+p.radius-floor;p.y-=penetration;p.py-=penetration*.8}
const pelvis=r.points.pelvis,chest=r.points.chest;
f.x=pelvis.x;f.y=pelvis.y+34;
f.vx=(pelvis.x-pelvis.px)*.65;f.vy=(pelvis.y-pelvis.py)*.45;
f.angle=Math.atan2(chest.y-pelvis.y,chest.x-pelvis.x)+Math.PI/2;
}
function drawRagdoll(f){
const p=f.ragdoll&&f.ragdoll.points;if(!p)return;ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
const seg=(a,b,w)=>{ctx.strokeStyle='#101827';ctx.lineWidth=w+5;ctx.beginPath();ctx.moveTo(p[a].x,p[a].y);ctx.lineTo(p[b].x,p[b].y);ctx.stroke();ctx.strokeStyle=f.flash>0?'#fff':f.color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(p[a].x,p[a].y);ctx.lineTo(p[b].x,p[b].y);ctx.stroke()};
seg('chest','pelvis',25);seg('chest','le',12);seg('le','lh',10);seg('chest','re',12);seg('re','rh',10);seg('pelvis','lk',13);seg('lk','lf',11);seg('pelvis','rk',13);seg('rk','rf',11);
ctx.fillStyle=f.flash>0?'#fff':f.color;ctx.strokeStyle='#101827';ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.head.x,p.head.y,14,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();
}
function grab(){if(!active||player.down||player.stun||player.cool>0)return;if(Math.abs(player.x-enemy.x)<82&&Math.abs(player.y-enemy.y)<35&&enemy.stun>0){enemy.down=45;activateRagdoll(enemy,3);enemy.vx=player.facing*11;enemy.vy=-8;enemy.stun=0;enemy.attack=null;burst(enemy.x,enemy.y-50,'#f8d18c',16,7);shake=8}}
function hitProps(attacker){
const a=attacker.attack;if(!a||a.hitProp||a.t<a.active[0]||a.t>a.active[1])return;
const px=attacker.x+attacker.facing*(a.type==='heavy'?50:42),py=attacker.y-52;
for(const p of props){if(p.broken)continue;const dx=p.x-px,dy=(p.y-p.h/2)-py;if(Math.abs(dx)<a.range*.72+p.w*.35&&Math.abs(dy)<48){a.hitProp=true;p.hp--;const power=a.type==='heavy'?8:5;burst(p.x,p.y-p.h/2,p.type==='barrel'?'#ffb45c':'#d6a36b',8,power);popText(p.x,p.y-p.h-8,p.hp>0?'CRACK':'SMASH',p.hp>0?'#ffe0a6':'#fff');shake=Math.max(shake,3);if(p.hp<=0){p.broken=true;burst(p.x,p.y-p.h/2,'#d7ad79',18,8);for(let i=0;i<5;i++)particles.push({x:p.x,y:p.y-p.h/2,vx:rand(-5,5),vy:rand(-7,-1),life:rand(20,35),max:35,color:'#b98554',r:rand(3,7)})}return}}
}
function hit(attacker,target){const a=attacker.attack;if(!a||a.hitThisAttack||a.t<a.active[0]||a.t>a.active[1])return;const ax=attacker.x+attacker.facing*(a.type==='heavy'?43:a.type==='kick'?44:35),ay=attacker.y-(a.type==='kick'?37:72);const tx=target.x,ty=target.y-57;const dx=tx-ax,dy=ty-ay;if(Math.abs(dx)>a.range||Math.abs(dy)>58||dx*attacker.facing< -8)return;a.hitThisAttack=true;if(target.dodge>0)return;const blocked=target.guard>0&&target.facing===-attacker.facing;const armor=target===player?Math.min(.45,career.armor*.06):0;const dmg=blocked?Math.max(1,Math.round(a.damage*.18)):Math.max(1,Math.round(a.damage*(1-armor)));target.hp=Math.max(0,target.hp-dmg);target.flash=7;popText(tx,ty-8,blocked?'BLOCK':('-'+dmg),blocked?'#9de9ff':a.type==='heavy'?'#ffd477':'#fff0c8');if(!blocked)attacker.stamina=Math.min(100,attacker.stamina+5);target.vx+=attacker.facing*(blocked?2.5:a.knock);target.vy-=blocked?1.5:a.type==='heavy'?7:4.2;target.stun=blocked?5:a.type==='heavy'?25:15;target.guard=0;target.attack=null;attacker.combo++;shake=blocked?3:6;hitStop=blocked?2:4;burst(ax,ay,blocked?'#9de9ff':a.type==='heavy'?'#ffd477':'#fff0c8',blocked?5:12,blocked?3:6);tone('hit');if(!blocked&&target.hp<target.maxHp*.25&&Math.random()<.24){target.down=42;activateRagdoll(target,Math.max(1,a.knock/5));target.angle=attacker.facing*.9;target.av=attacker.facing*.09;target.stun=0;burst(target.x,target.y-35,target.color,12,5)}if(target.hp<=0)finish(attacker===player)}
function finish(won){if(!active)return;active=false;tone(won?'win':'ko');if(sdk&&sdk.game)try{sdk.game.gameplayStop()}catch(e){}if(won)roundWins++;else roundLosses++;const over=roundWins>=2||roundLosses>=2;let reward='';if(over){career.matches++;const bossWon=enemy.boss&&roundWins>=2;const coins=(roundWins>=2?65:25)+(bossWon?120:0),xp=(roundWins>=2?45:25)+(bossWon?90:0);career.coins+=coins;career.xp+=xp;if(roundWins>=2)career.wins++;if(bossWon){career.bossWins++;if(sdk&&sdk.game)try{sdk.game.happytime()}catch(e){}}while(career.xp>=goal()){career.xp-=goal();career.level++}saveCareer();renderCareer();reward=' Rewards: +'+coins+' coins, +'+xp+' XP.'}ui.resultTitle.textContent=over?(roundWins>=2?'MATCH WON':'MATCH LOST'):(won?'ROUND WON':'ROUND LOST');ui.resultCopy.textContent=over?'Final score '+roundWins+' - '+roundLosses+'.'+reward:'Score '+roundWins+' - '+roundLosses+'. Next round: '+arena.name+'.';ui.rematch.textContent=over?'NEW MATCH':'NEXT ROUND';ui.result.classList.remove('hidden');ui.result.classList.toggle('lost',over&&roundLosses>roundWins)}
function move(f,dir,dt){if(f.down||f.stun)return;f.facing=dir;const accel=f.grounded?.72:.38;f.vx+=dir*accel*dt;const max=f.dodge?9:4.3;f.vx=clamp(f.vx,-max,max)}
function physics(f,dt){if(f.dodge>0)f.dodge=Math.max(0,f.dodge-dt);if(f.stun>0)f.stun=Math.max(0,f.stun-dt);if(f.cool>0)f.cool=Math.max(0,f.cool-dt);if(f.attack){f.attack.t+=dt;if(f.attack.t>f.attack.duration)f.attack=null}if(f.guard>0)f.guard=Math.max(0,f.guard-dt);if(f.flash>0)f.flash-=dt;if(f.staminaDelay>0)f.staminaDelay-=dt;else f.stamina=Math.min(100,f.stamina+(f.guard>0?0.12:.34)*dt);
if(f.down>0){f.down=Math.max(0,f.down-dt);if(f.ragdoll)stepRagdoll(f,dt);else{f.vy+=.48*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.angle+=f.av*dt;f.vx*=Math.pow(.94,dt);f.av*=.94;if(f.y>H-86){f.y=H-86;f.vy=0;f.vx*=.82}}if(f.down===0){f.recover=24;f.angle=0;f.ragdoll=null}return}
if(f.recover>0){f.recover-=dt;f.vx*=.8;f.y=H-86;f.angle*=.8;return}
f.vy+=.58*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=Math.pow(f.grounded?.82:.985,dt);if(f.y>=H-86){f.y=H-86;f.vy=0;f.grounded=true}else f.grounded=false;
if(f.x<26){f.x=26;f.vx=Math.max(0,f.vx)}if(f.x>W-26){f.x=W-26;f.vx=Math.min(0,f.vx)}
if(f.attack&&f.attack.t>=f.attack.active[0]&&f.attack.t<=f.attack.active[1]){hit(f,f===player?enemy:player);hitProps(f)}
}
function ai(dt){
if(!active||enemy.down||enemy.stun||enemy.recover)return;
const dx=player.x-enemy.x,dist=Math.abs(dx),dir=Math.sign(dx)||-1;
enemy.brain+=dt;enemy.facing=dir;
const playerThreat=player.attack&&player.attack.t>=player.attack.active[0]-5&&player.attack.t<=player.attack.active[1]+3&&dist<125;
const playerCharging=player.attack&&player.attack.t<player.attack.active[0]&&dist<112;
const playerGuarding=player.guard>0&&dist<105;
const nearbyHazard=arena.hazards.find(z=>{
const left=z.x*W,right=(z.x+z.w)*W;
return enemy.x>left-42&&enemy.x<right+42&&(z.type==='fire'||z.type==='edge'||(z.type==='crusher'&&Math.sin(hazardClock*.055)>-.05));
});
if(nearbyHazard){
const center=(nearbyHazard.x+nearbyHazard.w*.5)*W;
const escape=enemy.x<center? -1:1;
if(dist>90||enemy.hp<enemy.maxHp*.45){move(enemy,escape,dt);if(enemy.stamina>28&&enemy.dodge<=0&&Math.abs(enemy.x-center)<25)dodge(enemy,escape);return}
}
const leftDanger=enemy.x<86,rightDanger=enemy.x>W-86;
if((leftDanger&&dir<0)||(rightDanger&&dir>0)){
const inward=leftDanger?1:-1;
move(enemy,inward,dt);
if(dist<105&&enemy.cool<=0&&enemy.stamina>=18)attack(enemy,'kick');
if(playerThreat&&enemy.stamina>=22&&enemy.style!=='aggressor')dodge(enemy,inward);
return;
}
// Read the player's wind-up and choose a defense that matches the opponent archetype.
if(playerCharging&&enemy.stamina>=22&&enemy.dodge<=0){
if(enemy.style==='trickster'||(enemy.style==='boss'&&Math.random()<.42))dodge(enemy,-dir);
else if(enemy.style==='tank'||enemy.style==='boss'){enemy.guard=8;enemy.stamina=Math.max(0,enemy.stamina-3)}
}
if(playerThreat&&enemy.stamina>=20){
if(enemy.style==='trickster'){dodge(enemy,-dir);return}
if(enemy.style==='tank'||enemy.style==='boss'||(enemy.stamina>58&&Math.random()<.3)){enemy.guard=10;enemy.stamina=Math.max(0,enemy.stamina-4);return}
if(enemy.stamina>42&&dist<78&&Math.random()<.32){dodge(enemy,-dir);return}
}
// A guarding player invites a stamina-heavy guard-break attempt; otherwise recover at range.
if(enemy.stamina<19){
if(dist<135)move(enemy,-dir,dt);
return;
}
if(dist>92){
move(enemy,dir,dt);
if(enemy.style==='trickster'&&dist<175&&enemy.stamina>32&&enemy.dodge<=0&&Math.random()<.014*dt)dodge(enemy,-dir);
if(enemy.style==='aggressor'&&dist>150&&enemy.stamina>55&&enemy.grounded&&Math.random()<.003*dt)jump(enemy);
return;
}
if(enemy.cool<=0&&!enemy.attack&&enemy.stamina>=12){
let choice='punch';
if(playerGuarding)choice=enemy.stamina>=30?'heavy':'kick';
else if(enemy.style==='tank')choice=enemy.stamina>=30&&Math.random()<.68?'heavy':'kick';
else if(enemy.style==='trickster')choice=enemy.combo%3===2&&enemy.stamina>=30?'heavy':'kick';
else if(enemy.style==='boss')choice=enemy.stamina>=30&&(player.hp<player.maxHp*.5||enemy.combo%2===0)?'heavy':enemy.combo%2?'kick':'punch';
else choice=enemy.combo%3===2&&enemy.stamina>=30?'heavy':enemy.combo%2?'kick':'punch';
attack(enemy,choice);
}
// Bosses punish predictable retreat and can leap back into range.
if(enemy.style==='boss'&&enemy.stamina>36&&dist>105&&dist<165&&enemy.cool<=0&&!enemy.attack&&enemy.grounded&&Math.random()<.012*dt)jump(enemy);
}
function controls(dt){if(!active)return;let left=keys.has('a')||keys.has('arrowleft'),right=keys.has('d')||keys.has('arrowright'),guard=keys.has('g');const pad=navigator.getGamepads&&navigator.getGamepads()[0];if(pad){const axis=pad.axes[0]||0;left||=axis<-.25;right||=axis>.25;const pressed=i=>!!(pad.buttons[i]&&pad.buttons[i].pressed),edge=i=>pressed(i)&&!padOld[i];if(edge(0))jump(player);if(edge(2))attack(player,'punch');if(edge(3))attack(player,'kick');if(edge(1))grab();if(edge(5))attack(player,'heavy');if(edge(4))dodge(player,player.facing*-1);guard||=pressed(6)||pressed(7);padOld=pad.buttons.map(b=>b.pressed)}if(left)move(player,-1,dt);if(right)move(player,1,dt);if(guard&&player.stamina>0&&!player.attack&&!player.dodge){player.guard=2;player.stamina=Math.max(0,player.stamina-.16*dt)}}
function update(dt){hazardClock+=dt;controls(dt);ai(dt);physics(player,dt);physics(enemy,dt);player.facing=enemy.x>=player.x?1:-1;enemy.facing=player.x>=enemy.x?1:-1;const gap=enemy.x-player.x;if(Math.abs(gap)<40&&Math.abs(player.y-enemy.y)<70){const push=(40-Math.abs(gap))*.5,dir=Math.sign(gap)||1;player.x-=dir*push;enemy.x+=dir*push;player.vx=Math.min(0,player.vx*dir)*dir;enemy.vx=Math.max(0,enemy.vx*dir)*dir;}for(const f of [player,enemy]){for(const p of props){if(p.broken)continue;if(Math.abs(f.x-p.x)<p.w*.5+17&&f.y>p.y-p.h-28){const dir=Math.sign(f.x-p.x)|| (f.side==='player'?-1:1);f.x=p.x+dir*(p.w*.5+18);f.vx=dir*Math.max(1,Math.abs(f.vx)*.35)}}for(const z of arena.hazards){const x=z.x*W,w=z.w*W;if(f.x>x&&f.x<x+w&&f.y>H-100){if(z.type==='fire'||(z.type==='crusher'&&Math.sin(hazardClock*.055)>-.15)){f.hp=Math.max(0,f.hp-(z.type==='fire'?.24:.38)*dt);f.stun=Math.max(f.stun,2);f.vy-=.2*dt;if(Math.random()<.09*dt)burst(f.x,f.y-10,'#ff8154',2,2)}else if(z.type==='ice')f.vx+=f.facing*.035*dt;else if(z.type==='edge'){f.hp=Math.max(0,f.hp-.4*dt)}}}}if(player.hp<=0)finish(false);if(enemy.hp<=0)finish(true);for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=.16*dt;p.vx*=.985;p.life-=dt}particles=particles.filter(p=>p.life>0);shake*=Math.pow(.82,dt);ui.player.style.width=(player.hp/player.maxHp*100)+'%';ui.enemy.style.width=(enemy.hp/enemy.maxHp*100)+'%';if(ui.playerStamina)ui.playerStamina.style.width=player.stamina+'%';if(ui.enemyStamina)ui.enemyStamina.style.width=enemy.stamina+'%'}
function pose(f){const run=Math.min(1,Math.abs(f.vx)/4),phase=performance.now()*.012*f.vx;const bob=f.grounded?Math.abs(Math.sin(phase))*4*run:0,lean=clamp(f.vx*.035,-.2,.2),atk=f.attack?clamp((f.attack.t-f.attack.active[0]+3)/6,0,1):0;return{bob,lean,atk,arm:f.attack?f.attack.type:'',guard:f.guard>0,step:Math.sin(phase)*12*run}}
function limb(x1,y1,x2,y2,width,color){ctx.lineCap='round';ctx.strokeStyle='#101827';ctx.lineWidth=width+5;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
function drawBody(f){const c=f.flash>0?'#fff':f.color;limb(-12,-5,-34,3,11,c);limb(-34,3,-49,14,9,c);limb(12,-5,34,4,11,c);limb(34,4,49,14,9,c);limb(-10,14,-20,38,12,c);limb(-20,38,-27,55,10,c);limb(10,14,20,38,12,c);limb(20,38,27,55,10,c);ctx.fillStyle=c;ctx.strokeStyle='#101827';ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-15,-18,30,39,9);ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(0,-34,14,0,Math.PI*2);ctx.fill();ctx.stroke();}
function drawFighter(f){ctx.save();ctx.globalAlpha=.22;ctx.fillStyle='#050a12';ctx.beginPath();ctx.ellipse(f.x,H-82,24,6,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;if(f.down>0||f.recover>0){if(f.ragdoll)drawRagdoll(f);else{ctx.translate(f.x,f.y-24);ctx.rotate(f.angle);drawBody(f)}ctx.restore();return}const p=pose(f),x=f.x,y=f.y-64+p.bob,face=f.facing;ctx.translate(x,y);ctx.scale(face,1);const c=f.flash>0?'#fff':f.color,step=p.step,guard=p.guard,atk=p.atk;
const shoulderY=-10,hipY=27;let frontArmX=34,frontArmY=guard?-24:-2,frontHandX=guard?23:48+atk*22,frontHandY=guard?-43:-2-atk*8;if(f.attack&&f.attack.type==='heavy'){frontHandX=58+atk*18;frontHandY=-22-atk*10}
limb(-12,hipY,-18+step*.5,58,12,c);limb(-18+step*.5,58,-20+step,76,11,c);limb(12,hipY,18-step*.5,58,12,c);limb(18-step*.5,58,20-step,76,11,c);
limb(-13,shoulderY,-28,guard?-30:8,11,c);limb(-28,guard?-30:8,-36,guard?-47:18,10,c);
limb(13,shoulderY,frontArmX,frontArmY,12,c);limb(frontArmX,frontArmY,frontHandX,frontHandY,10,c);
ctx.fillStyle=c;ctx.strokeStyle='#101827';ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-17,-22,34,54,10);ctx.fill();ctx.stroke();ctx.fillStyle='#f0f3f6';ctx.globalAlpha=.55;ctx.fillRect(-10,-13,20,3);ctx.globalAlpha=1;ctx.fillStyle='#101827';ctx.fillRect(-17,20,34,6);ctx.fillStyle='#f3cb72';ctx.fillRect(-4,20,8,6);ctx.fillStyle='#f4f6fa';ctx.beginPath();ctx.arc(frontHandX,frontHandY,7,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#101827';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#172235';ctx.fillRect(-25,68,15,7);ctx.fillRect(12,68,15,7);
ctx.fillStyle=f.boss?'#f4d28a':c;ctx.beginPath();ctx.arc(0,-43,17,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#101827';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#142033';ctx.beginPath();ctx.arc(7,-46,3,0,Math.PI*2);ctx.arc(-5,-46,2,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#142033';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-5,-37);ctx.lineTo(3,-36);ctx.stroke();if(f.boss){ctx.fillStyle='#f6d58b';ctx.beginPath();ctx.moveTo(-12,-55);ctx.lineTo(-18,-69);ctx.lineTo(-4,-62);ctx.lineTo(0,-73);ctx.lineTo(6,-61);ctx.lineTo(18,-68);ctx.lineTo(12,-54);ctx.fill()}
if(f.guard>0){ctx.strokeStyle='#9de9ff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(20,-25,27,-1.3,1.3);ctx.stroke()}
if(f.attack&&f.attack.t>=f.attack.active[0]-2&&f.attack.t<=f.attack.active[1]+2){ctx.strokeStyle=f.attack.type==='heavy'?'#ffd477':'#fff1c8';ctx.lineWidth=f.attack.type==='heavy'?6:4;ctx.beginPath();ctx.arc(frontHandX,frontHandY,16+atk*6,-1.1,1.1);ctx.stroke()}
ctx.restore();if(f.boss){ctx.fillStyle='#f5d28a';ctx.font='bold 11px DM Mono';ctx.textAlign='center';ctx.fillText(['IRON MAUL','QUICKFANG','WARDEN'][career.bossWins%3],f.x,f.y-130)}}
function draw(){ctx.save();if(shake>0.5)ctx.translate(rand(-shake,shake),rand(-shake,shake));const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,arena.sky[0]);g.addColorStop(1,arena.sky[1]);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.globalAlpha=.16;ctx.strokeStyle='#9cb3c9';for(let x=0;x<W;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H-86);ctx.stroke()}for(let y=80;y<H-86;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}ctx.globalAlpha=1;ctx.fillStyle=arena.floor;ctx.fillRect(0,H-86,W,86);ctx.fillStyle='#526173';ctx.fillRect(0,H-88,W,4);for(const z of arena.hazards){const x=z.x*W,w=z.w*W;ctx.fillStyle=z.type==='ice'?'#7cd9f1':z.type==='edge'?'#a33f4a':'#d94f38';ctx.fillRect(x,H-86,w,5);if(z.type==='fire'){ctx.fillStyle='#ff8b45';for(let q=x;q<x+w;q+=13){ctx.beginPath();ctx.moveTo(q,H-86);ctx.lineTo(q+6,H-103-rand(0,5));ctx.lineTo(q+13,H-86);ctx.fill()}}if(z.type==='crusher'){const phase=(Math.sin(hazardClock*.055)+1)/2,cy=H-170+phase*66;ctx.fillStyle='#b8c2cc';ctx.fillRect(x,cy,w,22);ctx.fillStyle='#657487';for(let q=x+4;q<x+w-4;q+=12)ctx.fillRect(q,cy+22,6,9);ctx.fillStyle='#f0bd72';ctx.fillRect(x,cy-5,w,5)}if(z.type==='ice'){ctx.fillStyle='#d5f7ff';ctx.fillRect(x,H-82,w,3)}}ctx.fillStyle='#fff';ctx.globalAlpha=.05;ctx.font='900 100px sans-serif';ctx.textAlign='center';ctx.fillText(arena.name,W/2,H*.55);ctx.globalAlpha=1;for(const p of props){if(p.broken)continue;ctx.fillStyle=p.type==='barrel'?'#9c603c':'#9a7652';ctx.strokeStyle='#211d22';ctx.lineWidth=3;if(p.type==='barrel'){ctx.beginPath();ctx.roundRect(p.x-p.w/2,p.y-p.h,p.w,p.h,8);ctx.fill();ctx.stroke();ctx.strokeStyle='#e6b16c';ctx.lineWidth=2;ctx.strokeRect(p.x-p.w/2+5,p.y-p.h+6,p.w-10,p.h-12)}else{ctx.fillRect(p.x-p.w/2,p.y-p.h,p.w,p.h);ctx.strokeRect(p.x-p.w/2,p.y-p.h,p.w,p.h);ctx.beginPath();ctx.moveTo(p.x-p.w/2,p.y-p.h);ctx.lineTo(p.x+p.w/2,p.y);ctx.moveTo(p.x+p.w/2,p.y-p.h);ctx.lineTo(p.x-p.w/2,p.y);ctx.stroke()}if(p.hp<p.maxHp){ctx.fillStyle='#1b2633';ctx.fillRect(p.x-18,p.y-p.h-8,36,4);ctx.fillStyle='#f0c16d';ctx.fillRect(p.x-18,p.y-p.h-8,36*p.hp/p.maxHp,4)}}if(player)drawFighter(player);if(enemy)drawFighter(enemy);for(const p of particles){ctx.globalAlpha=clamp(p.life/p.max,0,1);ctx.fillStyle=p.color;if(p.text){ctx.font='900 16px DM Mono';ctx.textAlign='center';ctx.shadowColor=p.color;ctx.shadowBlur=10;ctx.fillText(p.text,p.x,p.y);ctx.shadowBlur=0}else{ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill()}}ctx.globalAlpha=1;ctx.restore()}
function loop(now){if(!active)return;const dt=Math.min(1.8,(now-last)/16.67);last=now;if(hitStop>0)hitStop-=dt;else update(dt);draw();raf=requestAnimationFrame(loop)}
function keydown(e){const k=e.key.toLowerCase();if([' ','arrowleft','arrowright','arrowup'].includes(k))e.preventDefault();if(!keys.has(k)){keys.add(k);if(!active)return;if(k==='w'||k==='arrowup'||k===' ')jump(player);if(k==='j')attack(player,'punch');if(k==='k')attack(player,'kick');if(k==='l')attack(player,'heavy');if(k==='e')grab();if(k==='shift'||k==='q')dodge(player,player.facing*-1)}}
function keyup(e){keys.delete(e.key.toLowerCase())}
window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',()=>keys.clear());
document.querySelectorAll('[data-key]').forEach(btn=>{const k=btn.dataset.key;const down=e=>{e.preventDefault();if(keys.has(k))return;keys.add(k);if(!active)return;if(k==='w')jump(player);if(k==='j')attack(player,'punch');if(k==='k')attack(player,'kick');if(k==='l')attack(player,'heavy');if(k==='e')grab();if(k==='l')attack(player,'heavy');if(k==='q')dodge(player,player.facing*-1);if(k==='g')player.guard=2};const up=e=>{e.preventDefault();keys.delete(k)};btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);btn.addEventListener('pointercancel',up);btn.addEventListener('pointerleave',up)});
ui.buyPower.addEventListener('click',()=>buy('power'));ui.buyVitality.addEventListener('click',()=>buy('vitality'));ui.buyMobility.addEventListener('click',()=>buy('mobility'));if(ui.buyArmor)ui.buyArmor.addEventListener('click',()=>buy('armor'));if(ui.buySkin)ui.buySkin.addEventListener('click',()=>{if(career.skin>=3)return;const cost=150+career.skin*110;if(career.coins<cost)return;career.coins-=cost;career.skin++;saveCareer();renderCareer();tone('buy')});if(ui.sound){try{sound=localStorage.getItem('ragdoll-rumble-sound')!=='off'}catch(e){}ui.sound.textContent=sound?'SOUND ON':'SOUND OFF';ui.sound.addEventListener('click',()=>{sound=!sound;try{localStorage.setItem('ragdoll-rumble-sound',sound?'on':'off')}catch(e){}ui.sound.textContent=sound?'SOUND ON':'SOUND OFF';if(sound)tone('buy')})}
loadCareer();renderCareer();
ui.start.addEventListener('click',async()=>{await ready;ui.overlay.classList.add('hidden');roundWins=roundLosses=0;round=1;reset();if(sdk&&sdk.game)try{sdk.game.gameplayStart()}catch(e){}if(audio&&audio.state==='suspended')audio.resume()});
ui.rematch.addEventListener('click',()=>{if(roundWins>=2||roundLosses>=2){roundWins=roundLosses=0;round=1}else round++;$('round').textContent=String(round).padStart(2,'0');reset();if(sdk&&sdk.game)try{sdk.game.gameplayStart()}catch(e){}});
draw();
})();