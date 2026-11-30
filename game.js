(()=>{'use strict';
let platformData=null;
const localStorage=new Proxy(window.localStorage,{
get(target,key){
if(key==='getItem')return name=>{try{return platformData?platformData.getItem(name):target.getItem(name)}catch(error){console.warn('CrazyGames save read failed',error);return null}};
if(key==='setItem')return (name,value)=>{if(platformData){try{platformData.setItem(name,String(value))}catch(error){console.warn('CrazyGames save write failed',error)}return}target.setItem(name,String(value))};
if(key==='removeItem')return name=>{if(platformData){try{platformData.removeItem(name)}catch(error){console.warn('CrazyGames save removal failed',error)}return}target.removeItem(name)};
if(typeof key==='string'&&!['length','key','clear'].includes(key)){if(platformData){try{return platformData.getItem(key)}catch(error){console.warn('CrazyGames save read failed',error);return null}}if(Reflect.has(target,key))return Reflect.get(target,key,target);return target.getItem(key)}
return Reflect.get(target,key,target);
},
set(target,key,value){
if(typeof key==='string'){if(platformData){try{platformData.setItem(key,String(value))}catch(error){console.warn('CrazyGames save write failed',error)}return true}target.setItem(key,String(value));return true}
return Reflect.set(target,key,value,target);
}
});
const $=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d',{alpha:false});
const screens=['homeScreen','howScreen','challengeScreen','shopScreen','pilotScreen','dailyScreen','hudScreen','pauseScreen','overScreen'];
const storedNumber=(key,fallback=0)=>{const value=Number(localStorage[key]??fallback);return Number.isFinite(value)&&value>=0?value:fallback};
const challenges=[
{name:'FIRST CONTACT',duration:22,shards:1,hazard:.82,speed:.82,pattern:'mixed'},
{name:'SHARD RUNNER',duration:28,shards:2,hazard:.88,speed:.88,pattern:'mixed'},
{name:'MINEFIELD',duration:30,shards:2,hazard:1,speed:.96,pattern:'mines'},
{name:'LASER THREAD',duration:34,shards:2,hazard:1.05,speed:1,pattern:'gates'},
{name:'DUAL RING',duration:36,shards:3,hazard:1.1,speed:1.04,pattern:'mixed'},
{name:'REDLINE',duration:40,shards:3,hazard:1.18,speed:1.1,pattern:'gates'},
{name:'PRESSURE WAVE',duration:42,shards:3,hazard:1.25,speed:1.14,pattern:'mixed'},
{name:'SHATTERPOINT',duration:45,shards:3,hazard:1.3,speed:1.2,pattern:'mines'},
{name:'CROSSFIRE',duration:48,shards:4,hazard:1.36,speed:1.24,pattern:'mixed'},
{name:'OVERDRIVE',duration:52,shards:4,hazard:1.44,speed:1.3,pattern:'gates'},
{name:'VOID STORM',duration:56,shards:4,hazard:1.52,speed:1.36,pattern:'mines'},
{name:'REACTOR ZERO',duration:60,shards:5,hazard:1.62,speed:1.44,pattern:'mixed'}
];
const sectorThemes=[
{name:'FIRST CONTACT',inner:'#5df5ee',outer:'#9b83ff',accent:'#c9a7ff',star:'#d6ffff',haze:'#102d43'},
{name:'SHARD RUNNER',inner:'#78c9ff',outer:'#8e9cff',accent:'#9ddfff',star:'#dcedff',haze:'#142747'},
{name:'MINEFIELD',inner:'#ff718b',outer:'#c18aff',accent:'#ff9fbe',star:'#ffe0ed',haze:'#351b33'},
{name:'LASER THREAD',inner:'#ffad70',outer:'#e6c46f',accent:'#ffd18b',star:'#fff0d5',haze:'#382819'},
{name:'DUAL RING',inner:'#5de3bf',outer:'#82aaff',accent:'#89ffe1',star:'#dcfff5',haze:'#103239'},
{name:'REDLINE',inner:'#ff5d70',outer:'#ffb16d',accent:'#ff8798',star:'#ffe0e4',haze:'#3a1928'},
{name:'PRESSURE WAVE',inner:'#7d8cff',outer:'#b18cff',accent:'#a8a2ff',star:'#e5e2ff',haze:'#20234a'},
{name:'SHATTERPOINT',inner:'#b2daff',outer:'#7ef1ee',accent:'#a9eaff',star:'#e5fbff',haze:'#153348'},
{name:'CROSSFIRE',inner:'#ff9b69',outer:'#e48aff',accent:'#ffb1d6',star:'#ffe4d8',haze:'#351d35'},
{name:'OVERDRIVE',inner:'#e1ce6b',outer:'#ff8b67',accent:'#f2db91',star:'#fff2c7',haze:'#382b1b'},
{name:'VOID STORM',inner:'#bd8aff',outer:'#ff6f94',accent:'#d2a3ff',star:'#f2e1ff',haze:'#2a183f'},
{name:'REACTOR ZERO',inner:'#ffbd69',outer:'#a68aff',accent:'#ffd79a',star:'#fff0ca',haze:'#34203d'}
];
const state={sdkReady:false,adPending:false,ownedSkins:(()=>{try{return JSON.parse(localStorage.obOwnedSkins||'[\"cyan\"]')}catch{return ['cyan']}})(),shipSkin:localStorage.obShipSkin||'cyan',ownedTrails:(()=>{try{return JSON.parse(localStorage.obOwnedTrails||'[\"ion\"]')}catch{return ['ion']}})(),trailSkin:localStorage.obTrailSkin||'ion',ownedReactors:(()=>{try{return JSON.parse(localStorage.obOwnedReactors||'[\"violet\"]')}catch{return ['violet']}})(),reactorSkin:localStorage.obReactorSkin||'violet',collectionClaims:(()=>{try{const v=JSON.parse(localStorage.obCollectionClaims||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch{return {}}})(),seasonClaims:(()=>{try{const v=JSON.parse(localStorage.obSeasonClaims||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch{return {}}})(),activeProtocol:localStorage.obProtocol||'magnet',phaseCooldown:0,mode:'home',time:0,last:0,angle:-Math.PI/2,lane:0,speed:1.55,score:0,shards:0,runShards:0,combo:0,comboTimer:0,comboBonus:0,pulseCharge:0,shieldActive:false,shieldTime:0,eventActive:false,eventTimer:0,eventCooldown:22,bossPhase:0,bossCoreHits:0,bossNextAttack:9,best:storedNumber('obBest'),bossRushBest:storedNumber('obBossRushBest'),runs:Math.floor(storedNumber('obRuns')),credits:Math.floor(storedNumber('obCredits')),pilotXP:storedNumber('obPilotXP'),totalShards:Math.floor(storedNumber('obTotalShards')),bestCombo:Math.floor(storedNumber('obBestCombo')),pulseUses:Math.floor(storedNumber('obPulseUses')),clearedSectors:(()=>{try{const saved=JSON.parse(localStorage.obClearedSectors||'[]');return Array.isArray(saved)?saved.filter(Number.isInteger):[]}catch{return []}})(),earnedAchievements:(()=>{try{const saved=JSON.parse(localStorage.obAchievements||'[]');return Array.isArray(saved)?saved.filter(id=>typeof id==='string'):[]}catch{return []}})(),dailyStreak:Math.floor(storedNumber('obDailyStreak')),dailyProgress:{shards:0,survival:0,score:0},dailyClaimed:[],dailyDate:'',tutorialStep:0,tutorialTimer:0,runBestCombo:1,obstacles:[],pickups:[],particles:[],stars:[],shake:0,spawn:0,pickupSpawn:0,elapsed:0,sessionSeconds:0,level:1,challengeIndex:null,challenge:null,challengeWon:false,bossRushMode:false,muted:false,sdkMuted:false,adMuted:false,visibilityPaused:false,raf:0,invuln:0};
const achievementDefs=[
{id:'first_flight',name:'FIRST FLIGHT',detail:'Complete your first run',reward:25,unlock:()=>state.runs>=1},
{id:'shard_hunter',name:'SHARD HUNTER',detail:'Collect 50 energy shards in total',reward:50,unlock:()=>state.totalShards>=50},
{id:'chain_reaction',name:'CHAIN REACTION',detail:'Build a x5 shard combo',reward:60,unlock:()=>state.bestCombo>=5},
{id:'pulse_pilot',name:'PULSE PILOT',detail:'Activate the pulse shield five times',reward:45,unlock:()=>state.pulseUses>=5},
{id:'sector_ace',name:'SECTOR ACE',detail:'Clear six different sectors',reward:100,unlock:()=>state.clearedSectors.length>=6},
{id:'reactor_breaker',name:'REACTOR BREAKER',detail:'Stabilize Reactor Zero',reward:150,unlock:()=>state.clearedSectors.includes(11)},
{id:'boss_rush_clear',name:'RIFT CONQUEROR',detail:'Collect all nine cores in Boss Rush',reward:180,unlock:()=>state.bossRushMode&&state.challengeWon&&state.bossCoreHits>=9}
];
state.earnedAchievements=state.earnedAchievements.filter(id=>achievementDefs.some(item=>item.id===id));
const dailyTaskSets=[
[{id:'shards',name:'SHARD SWEEPER',detail:'Collect 12 energy shards today',goal:12,unit:'SHARDS',reward:45},{id:'survival',name:'TIME RUNNER',detail:'Survive for 75 seconds today',goal:75,unit:'SECONDS',reward:45},{id:'score',name:'SCORE BREAKER',detail:'Earn 1800 score today',goal:1800,unit:'POINTS',reward:55}],
[{id:'shards',name:'CRYSTAL ROUTE',detail:'Collect 16 energy shards today',goal:16,unit:'SHARDS',reward:55},{id:'survival',name:'LONG ORBIT',detail:'Survive for 90 seconds today',goal:90,unit:'SECONDS',reward:55},{id:'score',name:'HIGH VOLTAGE',detail:'Earn 2200 score today',goal:2200,unit:'POINTS',reward:65}],
[{id:'shards',name:'ENERGY HARVEST',detail:'Collect 10 energy shards today',goal:10,unit:'SHARDS',reward:40},{id:'survival',name:'VOID ENDURANCE',detail:'Survive for 60 seconds today',goal:60,unit:'SECONDS',reward:40},{id:'score',name:'REACTOR CHARGE',detail:'Earn 1500 score today',goal:1500,unit:'POINTS',reward:50}]
];
function localDayKey(date){return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0')}
function dayNumber(date){return Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000)}
function activeDailyTasks(date=new Date()){return dailyTaskSets[((dayNumber(date)%dailyTaskSets.length)+dailyTaskSets.length)%dailyTaskSets.length]}
function ensureDailyDate(date=new Date()){
const key=localDayKey(date);
if(state.dailyDate===key)return;
state.dailyDate=key;state.dailyProgress={shards:0,survival:0,score:0};state.dailyClaimed=[];
try{const saved=JSON.parse(localStorage.obDailyProgress||'{}');if(saved.date===key){state.dailyProgress={shards:Math.max(0,Number(saved.shards)||0),survival:Math.max(0,Number(saved.survival)||0),score:Math.max(0,Number(saved.score)||0)};state.dailyClaimed=Array.isArray(saved.claimed)?saved.claimed.filter(id=>['shards','survival','score'].includes(id)):[]}}catch{}
}
function saveDaily(){localStorage.obDailyProgress=JSON.stringify({date:state.dailyDate,...state.dailyProgress,claimed:state.dailyClaimed});localStorage.obDailyStreak=state.dailyStreak}
function recordDailyVisit(date=new Date()){
const today=localDayKey(date),last=localStorage.obDailyLastVisit||'';
if(last!==today){const yesterday=new Date(date);yesterday.setDate(yesterday.getDate()-1);const yesterdayKey=localDayKey(yesterday);state.dailyStreak=last===yesterdayKey?state.dailyStreak+1:1;
const reward=20+Math.min(6,state.dailyStreak-1)*5;state.credits+=reward;localStorage.obCredits=state.credits;localStorage.obDailyLastVisit=today;localStorage.obDailyStreak=state.dailyStreak;state.dailyVisitReward=reward}
ensureDailyDate(date);saveDaily();return state.dailyVisitReward||0
}
function updateDailyProgress(){
ensureDailyDate();state.dailyProgress.shards+=state.shards;state.dailyProgress.survival+=Math.floor(state.elapsed);state.dailyProgress.score+=state.score;
const earned=[];
for(const task of activeDailyTasks()){if(!state.dailyClaimed.includes(task.id)&&state.dailyProgress[task.id]>=task.goal){state.dailyClaimed.push(task.id);state.credits+=task.reward;earned.push(task.name)}}
localStorage.obCredits=state.credits;saveDaily();return earned
}
function renderDaily(){
ensureDailyDate();$('dailyDate').textContent=state.dailyDate;$('dailyStreak').textContent=state.dailyStreak+' DAY STREAK';$('dailyVisitReward').textContent='TODAY LOGIN BONUS · +'+(state.dailyVisitReward||0)+' CREDITS';
const grid=$('dailyGrid');grid.innerHTML='';
for(const task of activeDailyTasks()){const value=state.dailyProgress[task.id],done=state.dailyClaimed.includes(task.id),card=document.createElement('article');card.className='daily-card'+(done?' complete':'');
const status=document.createElement('span');status.className='daily-status';status.textContent=done?'REWARD CLAIMED':'DAILY CONTRACT';
const title=document.createElement('h3');title.textContent=task.name;
const detail=document.createElement('p');detail.textContent=task.detail;
const track=document.createElement('div');track.className='daily-track';const fill=document.createElement('div');fill.style.width=Math.min(100,value/task.goal*100)+'%';track.append(fill);
const progress=document.createElement('small');progress.textContent=Math.min(value,task.goal)+' / '+task.goal+' '+task.unit;
const reward=document.createElement('b');reward.textContent=done?'COMPLETED':'REWARD · '+task.reward+' CREDITS';
card.append(status,title,detail,track,progress,reward);grid.append(card)}
}

const protocols=[{id:'magnet',name:'MAGNETIC LENS',level:1,detail:'Wider shard pickup range and +3 seconds of shard lifetime',effect:'PICKUP WINDOW +38% · LIFETIME +3s'},{id:'phase',name:'PHASE COIL',level:3,detail:'Longer opening protection and a brief phase window after switching orbits',effect:'START SHIELD +0.7s · SWITCH PHASE 0.12s'},{id:'capacitor',name:'CAPACITOR ARRAY',level:5,detail:'Energy shards charge the defensive pulse faster',effect:'PULSE CHARGE +34 INSTEAD OF +25'},{id:'combo',name:'COMBO AMPLIFIER',level:7,detail:'Keep shard chains alive longer and earn more chain bonus',effect:'CHAIN WINDOW +1s · BONUS +10'},{id:'ion',name:'ION CONDENSER',level:9,detail:'Extend Ion Surge and increase its shard bonus',effect:'ION SURGE +2s · BONUS +15'}];
function activeProtocol(){return protocols.find(item=>item.id===state.activeProtocol&&item.level<=pilotProgress().level)||protocols[0]}
function renderProtocols(){const grid=$('protocolGrid');if(!grid)return;const level=pilotProgress().level;grid.innerHTML='';for(const item of protocols){const unlocked=level>=item.level,selected=state.activeProtocol===item.id&&unlocked,card=document.createElement('article');card.className='protocol-card'+(selected?' equipped':'')+(!unlocked?' locked':'');const status=document.createElement('span');status.className='protocol-status';status.textContent=selected?'EQUIPPED':unlocked?'AVAILABLE':'UNLOCKS AT LEVEL '+item.level;const title=document.createElement('h3');title.textContent=item.name;const detail=document.createElement('p');detail.textContent=item.detail;const effect=document.createElement('small');effect.textContent=item.effect;const button=document.createElement('button');button.className='secondary-btn';button.textContent=selected?'ACTIVE':unlocked?'EQUIP':'LOCKED';button.disabled=!unlocked||selected;button.onclick=()=>{state.activeProtocol=item.id;localStorage.obProtocol=item.id;renderProtocols()};card.append(status,title,detail,effect,button);grid.append(card)}}
function pilotProgress(){let level=1,remaining=state.pilotXP,next=100;while(remaining>=next){remaining-=next;level++;next=100+(level-1)*50}return {level,current:remaining,next}}
function awardPilotProgress(won,bossClear){
state.totalShards+=state.shards;state.bestCombo=Math.max(state.bestCombo,state.runBestCombo);
if(state.challenge&&state.challengeIndex!==null&&won&&!state.clearedSectors.includes(state.challengeIndex))state.clearedSectors.push(state.challengeIndex);
const runXP=10+Math.floor(state.elapsed/5)+state.shards*2+(won?25:0);state.pilotXP+=runXP;
const newlyUnlocked=[];let achievementXP=0;
for(const item of achievementDefs){if(!state.earnedAchievements.includes(item.id)&&item.unlock()){state.earnedAchievements.push(item.id);newlyUnlocked.push(item.name);achievementXP+=item.reward}}
state.pilotXP+=achievementXP;
localStorage.obPilotXP=state.pilotXP;localStorage.obTotalShards=state.totalShards;localStorage.obBestCombo=state.bestCombo;localStorage.obPulseUses=state.pulseUses;localStorage.obClearedSectors=JSON.stringify(state.clearedSectors);localStorage.obAchievements=JSON.stringify(state.earnedAchievements);
return {runXP,achievementXP,newlyUnlocked};
}
let W=innerWidth,H=innerHeight,DPR=1,cx=0,cy=0,base=0,innerR=0,outerR=0,bgCanvas=null,bgCtx=null,coreGradient=null;
const TAU=Math.PI*2,MAX_PARTICLES=180,rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function resize(){W=innerWidth;H=innerHeight;DPR=Math.min(devicePixelRatio||1,2,Math.sqrt(5000000/Math.max(1,W*H)));canvas.width=Math.floor(W*DPR);canvas.height=Math.floor(H*DPR);canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0);cx=W/2;cy=H/2;const s=Math.min(W,H);base=s*.205;innerR=base*.79;outerR=base*1.27;const coreBase=base*.53;coreGradient=ctx.createRadialGradient(cx-coreBase*.2,cy-coreBase*.2,1,cx,cy,coreBase);coreGradient.addColorStop(0,'#e5e2ff');coreGradient.addColorStop(.15,'#a69bff');coreGradient.addColorStop(.48,'#654cbd');coreGradient.addColorStop(.8,'#251e58');coreGradient.addColorStop(1,'#12162f');bgCanvas=document.createElement('canvas');bgCanvas.width=Math.max(1,Math.floor(W));bgCanvas.height=Math.max(1,Math.floor(H));bgCtx=bgCanvas.getContext('2d');const bg=bgCtx.createRadialGradient(cx,cy,0,cx,cy,Math.max(W,H)*.7);bg.addColorStop(0,'#151c3c');bg.addColorStop(.52,'#0b1126');bg.addColorStop(1,'#060914');bgCtx.fillStyle=bg;bgCtx.fillRect(0,0,W,H);makeStars()}
function makeStars(){state.stars=Array.from({length:Math.min(260,Math.floor(W*H/8500))},()=>({x:Math.random()*W,y:Math.random()*H,r:rand(.35,1.5),a:rand(.15,.7),p:rand(0,TAU)}))}
function activeTheme(){const index=state.challengeIndex===null?Math.floor(state.elapsed/18)%sectorThemes.length:state.challengeIndex;return sectorThemes[index]||sectorThemes[0]}
function show(name){screens.forEach(id=>$(id).classList.toggle('active',id===name));$('pauseBtn').hidden=name!=='hudScreen';}
function renderCollectionHome(){
const ownedCount=state.ownedSkins.length+state.ownedTrails.length+state.ownedReactors.length;
const totalCount=skins.length+trails.length+reactors.length;
const count=$('collectionHomeCount'),fill=$('collectionHomeFill'),next=$('collectionHomeNext');
if(count)count.textContent=Math.min(ownedCount,totalCount)+' / '+totalCount;
if(fill)fill.style.width=(Math.min(ownedCount,totalCount)/totalCount*100)+'%';
const completed=collections.filter(set=>collectionOwned(set)===set.items.length).length;
const nearest=collections.filter(set=>collectionOwned(set)<set.items.length).sort((a,b)=>collectionOwned(b)/b.items.length-collectionOwned(a)/a.items.length)[0];
if(next)next.textContent=nearest?'SETS COMPLETE · '+completed+'/'+collections.length+'  |  NEXT · '+nearest.name+' ('+collectionOwned(nearest)+'/'+nearest.items.length+')':'ALL SETS COMPLETE · '+completed+'/'+collections.length;
}
function updateStats(){$('bestTop').textContent=state.best;$('bestHome').textContent=state.best;$('runsHome').textContent=state.runs;$('shardsHome').textContent=state.credits;renderChallenges();renderShop();renderPilot();renderCollectionHome()}
const skins=[{id:'cyan',name:'NOVA',color:'#5df5ee',cost:0,desc:'BALANCED INTERCEPTOR',body:'M32 6 39 27 54 46 39 42 32 52 25 42 10 46 25 27Z',wing:'M25 27 10 46 25 42 29 34Z M39 27 54 46 39 42 35 34Z'},{id:'violet',name:'PHANTOM',color:'#a68aff',cost:60,desc:'SLEEK STEALTH NEEDLE',body:'M32 3 37 29 43 48 32 43 21 48 27 29Z',wing:'M27 27 7 43 23 39 29 34Z M37 27 57 43 41 39 35 34Z'},{id:'amber',name:'SOLAR',color:'#ffbd69',cost:120,desc:'HEAVY SUNFORGE STRIKER',body:'M32 5 41 24 48 47 32 42 16 47 23 24Z',wing:'M23 24 4 39 18 42 28 35Z M41 24 60 39 46 42 36 35Z'},{id:'crimson',name:'AFTERBURN',color:'#ff647f',cost:180,desc:'AGGRESSIVE TWIN-FIN RAIDER',body:'M32 2 38 25 35 43 32 51 29 43 26 25Z',wing:'M26 23 3 48 23 41 30 34Z M38 23 61 48 41 41 34 34Z'},{id:'bastion',name:'BASTION',color:'#8ce2b0',cost:40,desc:'ARMORED BULWARK',body:'M32 5 42 17 45 40 32 53 19 40 22 17Z',wing:'M22 22 3 31 12 48 27 40Z M42 22 61 31 52 48 37 40Z'},{id:'comet',name:'COMET',color:'#ff946b',cost:50,desc:'LONG-RANGE LANCER',body:'M32 2 37 25 34 52 32 58 30 52 27 25Z',wing:'M28 25 4 47 20 43 31 34Z M36 25 60 47 44 43 33 34Z'},{id:'oracle',name:'ORACLE',color:'#69bfff',cost:60,desc:'TWIN-CORE SEEKER',body:'M32 7 37 22 37 43 32 51 27 43 27 22Z',wing:'M27 21 9 25 14 46 27 38Z M37 21 55 25 50 46 37 38Z'},{id:'vortex',name:'VORTEX',color:'#e48cff',cost:70,desc:'SPIRAL WING HUNTER',body:'M32 4 40 23 43 40 32 50 21 40 24 23Z',wing:'M25 25 Q10 13 4 36 Q13 32 24 44 L30 36Z M39 25 Q54 13 60 36 Q51 32 40 44 L34 36Z'},{id:'titan',name:'TITAN',color:'#d2d6e5',cost:80,desc:'HEAVY ORBITAL GUARD',body:'M32 4 44 18 47 42 32 55 17 42 20 18Z',wing:'M20 20 1 32 11 51 29 42Z M44 20 63 32 53 51 35 42Z'},{id:'aurora',name:'AURORA',color:'#89edcf',cost:90,desc:'FLOW-WING SCOUT',body:'M32 2 38 18 42 43 32 52 22 43 26 18Z',wing:'M26 22 Q12 29 5 45 L21 43 30 35Z M38 22 Q52 29 59 45 L43 43 34 35Z'},{id:'eclipse',name:'ECLIPSE',color:'#b59aff',cost:100,desc:'CRESCENT DUSK RAIDER',body:'M32 6 39 22 46 39 32 52 18 39 25 22Z',wing:'M25 24 3 29 15 48 28 40Z M39 24 61 29 49 48 36 40Z'},{id:'spectre',name:'SPECTRE',color:'#ffe07d',cost:110,desc:'TRIPLE-FIN PHANTOM',body:'M32 2 38 21 35 45 32 53 29 45 26 21Z',wing:'M27 23 2 44 18 42 30 33Z M37 23 62 44 46 42 34 33Z'}];
state.ownedSkins=Array.isArray(state.ownedSkins)?[...new Set(state.ownedSkins.filter(id=>skins.some(s=>s.id===id)))]:['cyan'];if(!state.ownedSkins.includes('cyan'))state.ownedSkins.unshift('cyan');state.shipSkin=skins.some(s=>s.id===state.shipSkin)&&state.ownedSkins.includes(state.shipSkin)?state.shipSkin:'cyan';
function unlockedSector(){return clamp(Math.floor(storedNumber('obUnlocked')),0,challenges.length-1)}
const trails=[
{id:'ion',name:'ION STREAM',color:'#5df5ee',cost:0,desc:'Clean cyan exhaust trail'},
{id:'plasma',name:'PLASMA WAKE',color:'#a68aff',cost:70,desc:'Violet plasma flame'},
{id:'solar',name:'SOLAR FLARE',color:'#ffbd69',cost:100,desc:'Golden solar sparks'},
{id:'blood',name:'CRIMSON WAKE',color:'#ff647f',cost:130,desc:'Redline engine plume'},
{id:'glacier',name:'GLACIER DUST',color:'#9bdcff',cost:160,desc:'Cold blue particle wake'},
{id:'toxic',name:'VOID SPORES',color:'#9bf27c',cost:190,desc:'Radioactive green exhaust'},
{id:'prism',name:'PRISMATIC',color:'#ed9cff',cost:230,desc:'Shifting spectral trail'},
{id:'nova',name:'NOVA BURST',color:'#fff0a8',cost:280,desc:'Bright starfire exhaust'}
];
const reactors=[
{id:'violet',name:'DUSK CORE',color:'#a68aff',cost:0,desc:'Original reactor signature'},
{id:'cyan',name:'AZURE CORE',color:'#5df5ee',cost:90,desc:'Cold high-energy reactor'},
{id:'ember',name:'EMBER CORE',color:'#ff946b',cost:120,desc:'Molten orange reactor'},
{id:'rose',name:'ROSE CORE',color:'#ff6f9c',cost:150,desc:'Crimson-pink reactor'},
{id:'verdant',name:'VERDANT CORE',color:'#9bf27c',cost:180,desc:'Living green reactor'},
{id:'glacier',name:'GLACIER CORE',color:'#9bdcff',cost:210,desc:'Frozen blue reactor'},
{id:'gold',name:'SOLAR CORE',color:'#ffe07d',cost:250,desc:'Radiant gold reactor'},
{id:'prism',name:'PRISM CORE',color:'#ed9cff',cost:320,desc:'Rare spectrum reactor'}
];
function activeTrail(){return trails.find(item=>item.id===state.trailSkin)||trails[0]}
function activeReactor(){return reactors.find(item=>item.id===state.reactorSkin)||reactors[0]}
const collections=[
{id:'nova-squadron',name:'NOVA SQUADRON',category:'ships',items:['cyan','violet','amber','crimson'],reward:100,detail:'The original four flight signatures'},
{id:'frontier-fleet',name:'FRONTIER FLEET',category:'ships',items:['bastion','comet','oracle','vortex'],reward:130,detail:'Ships built for the outer frontier'},
{id:'eclipse-wing',name:'ECLIPSE WING',category:'ships',items:['titan','aurora','eclipse','spectre'],reward:160,detail:'Rare silhouettes from the deep void'},
{id:'engine-spectrum',name:'ENGINE SPECTRUM',category:'trails',items:['ion','plasma','solar','blood'],reward:100,detail:'Four signatures of raw engine power'},
{id:'deep-space-trails',name:'DEEP SPACE TRAILS',category:'trails',items:['glacier','toxic','prism','nova'],reward:140,detail:'Exhaust trails from beyond the frontier'},
{id:'reactor-elements',name:'REACTOR ELEMENTS',category:'reactors',items:['violet','cyan','ember','rose'],reward:110,detail:'Four elemental reactor cores'},
{id:'stellar-cores',name:'STELLAR CORES',category:'reactors',items:['verdant','glacier','gold','prism'],reward:150,detail:'The rarest reactor spectrum'}
];
const seasonalCycles=[
{name:'SOLAR ECLIPSE',ship:'eclipse',trail:'solar',reactor:'gold',accent:'#ffbd69'},
{name:'FROST FRONTIER',ship:'aurora',trail:'glacier',reactor:'glacier',accent:'#9bdcff'},
{name:'VOID BLOOM',ship:'vortex',trail:'toxic',reactor:'verdant',accent:'#9bf27c'},
{name:'PRISM ASCENSION',ship:'spectre',trail:'prism',reactor:'prism',accent:'#ed9cff'}
];
function seasonalRotation(date=new Date()){
const cycle=Math.floor(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate())/(28*86400000));
const season=seasonalCycles[((cycle%seasonalCycles.length)+seasonalCycles.length)%seasonalCycles.length];
return {id:'cycle-'+cycle,number:cycle+1,...season};
}
function catalogFor(category){return category==='ships'?skins:category==='trails'?trails:reactors}
function rarityFor(item){
if(item.cost>=250)return 'LEGENDARY';
if(item.cost>=150)return 'EPIC';
if(item.cost>=80)return 'RARE';
if(item.cost>=40)return 'UNCOMMON';
return 'COMMON';
}
function collectionOwned(collection){
const catalog=catalogFor(collection.category);
const owned=collection.category==='ships'?state.ownedSkins:collection.category==='trails'?state.ownedTrails:state.ownedReactors;
return collection.items.filter(id=>catalog.some(item=>item.id===id)&&owned.includes(id)).length;
}
function claimCollectionRewards(){
let earned=0;
for(const collection of collections){
if(collectionOwned(collection)===collection.items.length&&!state.collectionClaims[collection.id]){
state.collectionClaims[collection.id]=true;state.credits+=collection.reward;earned+=collection.reward;
}
}
if(earned){localStorage.obCollectionClaims=JSON.stringify(state.collectionClaims);localStorage.obCredits=state.credits}
return earned;
}
function seasonalOwned(season){
return [state.ownedSkins.includes(season.ship),state.ownedTrails.includes(season.trail),state.ownedReactors.includes(season.reactor)].filter(Boolean).length
}
function claimSeasonalReward(season){
if(seasonalOwned(season)===3&&!state.seasonClaims[season.id]){
state.seasonClaims[season.id]=true;state.credits+=120;
localStorage.obSeasonClaims=JSON.stringify(state.seasonClaims);localStorage.obCredits=state.credits;
return true;
}
return false;
}
function renderShop(){
const grid=$('shopGrid');if(!grid)return;grid.innerHTML='';
claimCollectionRewards();const season=seasonalRotation();claimSeasonalReward(season);
const balance=document.createElement('div');balance.className='credits-balance';balance.textContent='AVAILABLE CREDITS: '+state.credits;grid.appendChild(balance);
const tabs=document.createElement('div');tabs.className='shop-tabs';
[['ships','STARSHIPS'],['trails','ENGINE TRAILS'],['reactors','REACTOR CORES']].forEach(([id,label])=>{const b=document.createElement('button');b.className='shop-tab'+((state.shopCategory||'ships')===id?' active':'');b.textContent=label;b.onclick=()=>{state.shopCategory=id;renderShop()};tabs.appendChild(b)});grid.appendChild(tabs);
const list=document.createElement('div');list.className='shop-items';
const category=state.shopCategory||'ships',catalog=catalogFor(category);
const owned=category==='trails'?state.ownedTrails:category==='reactors'?state.ownedReactors:state.ownedSkins;
const equipped=category==='trails'?state.trailSkin:category==='reactors'?state.reactorSkin:state.shipSkin;
const key=category==='trails'?'Trail':category==='reactors'?'Reactor':'Ship';
const seasonItem=category==='ships'?season.ship:category==='trails'?season.trail:season.reactor;
const seasonal=document.createElement('section');seasonal.className='seasonal-market';
const seasonHeading=document.createElement('div');seasonHeading.className='seasonal-heading';
const seasonTitle=document.createElement('b');seasonTitle.textContent='SEASONAL DROP · '+season.name;
const seasonClock=document.createElement('span');seasonClock.textContent='ROTATES EVERY 28 DAYS';seasonHeading.append(seasonTitle,seasonClock);
const seasonCatalog=[{category:'ships',id:season.ship},{category:'trails',id:season.trail},{category:'reactors',id:season.reactor}];
const seasonProgress=document.createElement('p');seasonProgress.className='seasonal-progress';seasonProgress.textContent='COLLECTION '+seasonalOwned(season)+'/3 · COMPLETE ALL THREE FOR +120 CREDITS';seasonal.append(seasonHeading,seasonProgress);
const featured=document.createElement('div');featured.className='seasonal-items';
for(const entry of seasonCatalog){
const item=catalogFor(entry.category).find(value=>value.id===entry.id);if(!item)continue;
const have=(entry.category==='ships'?state.ownedSkins:entry.category==='trails'?state.ownedTrails:state.ownedReactors).includes(item.id);
const equippedNow=(entry.category==='ships'?state.shipSkin:entry.category==='trails'?state.trailSkin:state.reactorSkin)===item.id;
const card=document.createElement('article');card.className='seasonal-card';
const name=document.createElement('b');name.textContent=item.name;
const type=document.createElement('span');type.textContent=entry.category.toUpperCase()+' · '+(have?'OWNED':'-20% SEASON PRICE');
const button=document.createElement('button');const price=Math.floor(item.cost*.8);
button.textContent=equippedNow?'EQUIPPED':have?'OWNED':price+' CREDITS';button.disabled=have||state.credits<price;
button.onclick=()=>{state.credits-=price;const listOwned=entry.category==='ships'?state.ownedSkins:entry.category==='trails'?state.ownedTrails:state.ownedReactors;listOwned.push(item.id);if(entry.category==='ships')state.shipSkin=item.id;else if(entry.category==='trails')state.trailSkin=item.id;else state.reactorSkin=item.id;localStorage.obCredits=state.credits;localStorage[entry.category==='ships'?'obOwnedSkins':entry.category==='trails'?'obOwnedTrails':'obOwnedReactors']=JSON.stringify(listOwned);localStorage['ob'+(entry.category==='ships'?'Ship':entry.category==='trails'?'Trail':'Reactor')+'Skin']=item.id;claimCollectionRewards();claimSeasonalReward(season);renderShop();updateStats()};
card.append(name,type,button);featured.append(card);
}
seasonal.append(featured);grid.append(seasonal);
catalog.forEach(item=>{
const isOwned=owned.includes(item.id),selected=equipped===item.id,card=document.createElement('article');card.className='shop-card';
const preview=document.createElement('div');preview.className='shop-preview';preview.style.color=item.color;
if(category==='ships')preview.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><path d="'+item.wing+'"/><path d="'+item.body+'"/><path d="M32 14 36 31 32 38 28 31Z" style="fill:#eaffff;stroke:none"/></svg>';
else if(category==='trails')preview.innerHTML='<svg viewBox="0 0 120 64" aria-hidden="true"><path d="M12 32 C34 5 54 59 82 32 S105 16 112 32" fill="none" stroke="'+item.color+'" stroke-width="5" stroke-linecap="round"/><circle cx="18" cy="32" r="4" fill="#fff"/><circle cx="61" cy="30" r="3" fill="'+item.color+'"/></svg>';
else preview.innerHTML='<svg viewBox="0 0 100 70" aria-hidden="true"><circle cx="50" cy="35" r="20" fill="'+item.color+'" opacity=".2"/><circle cx="50" cy="35" r="14" fill="none" stroke="'+item.color+'" stroke-width="4"/><circle cx="50" cy="35" r="6" fill="'+item.color+'"/><path d="M50 4V17M50 53V66M19 35H6M81 35H94" stroke="'+item.color+'" stroke-width="2"/></svg>';
const title=document.createElement('h3');title.textContent=item.name;const desc=document.createElement('p');desc.textContent=item.desc;
const rarity=document.createElement('small');rarity.className='item-rarity rarity-'+rarityFor(item).toLowerCase();rarity.textContent=rarityFor(item);
const button=document.createElement('button');const isSeasonal=item.id===seasonItem;const price=isSeasonal?Math.floor(item.cost*.8):item.cost;
button.textContent=selected?'EQUIPPED':isOwned?'EQUIP':price+' CREDITS';button.className=selected?'selected':'';button.disabled=selected||(!isOwned&&state.credits<price);
button.onclick=()=>{if(!isOwned){state.credits-=price;owned.push(item.id)}if(key==='Ship')state.shipSkin=item.id;else if(key==='Trail')state.trailSkin=item.id;else state.reactorSkin=item.id;
localStorage.obCredits=state.credits;localStorage[key==='Ship'?'obOwnedSkins':key==='Trail'?'obOwnedTrails':'obOwnedReactors']=JSON.stringify(owned);localStorage['ob'+key+'Skin']=item.id;
claimCollectionRewards();claimSeasonalReward(season);renderShop();updateStats()};
const rarityLine=document.createElement('span');rarityLine.className='shop-rarity-line';rarityLine.textContent=rarityFor(item)+(isSeasonal?' · SEASON -20%':'');
card.append(preview,rarity,title,desc,rarityLine,button);list.appendChild(card)});
grid.appendChild(list);
const collectionPanel=document.createElement('section');collectionPanel.className='collection-panel';
const collectionTitle=document.createElement('div');collectionTitle.className='collection-title';collectionTitle.textContent='COLLECTION ARCHIVE · SET REWARDS';collectionPanel.append(collectionTitle);
const collectionGrid=document.createElement('div');collectionGrid.className='collection-grid';
for(const collection of collections){
const count=collectionOwned(collection),complete=count===collection.items.length,claimed=!!state.collectionClaims[collection.id];
const card=document.createElement('article');card.className='collection-card'+(complete?' complete':'');
const name=document.createElement('b');name.textContent=collection.name;
const detail=document.createElement('p');detail.textContent=collection.detail;
const progress=document.createElement('div');progress.className='collection-progress';const fill=document.createElement('i');fill.style.width=(count/collection.items.length*100)+'%';progress.append(fill);
const status=document.createElement('small');status.textContent=count+'/'+collection.items.length+' ITEMS · '+(claimed?'REWARD CLAIMED':complete?'COMPLETE':'REWARD +'+collection.reward+' CREDITS');
card.append(name,detail,progress,status);collectionGrid.append(card);
}
collectionPanel.append(collectionGrid);grid.append(collectionPanel);
}

function renderPilot(){
const profile=pilotProgress();renderProtocols();const homeFill=$('pilotProgressHome'),detailFill=$('pilotProgress');
$('pilotLevelHome').textContent=profile.level;$('pilotXPHome').textContent=profile.current+' / '+profile.next+' XP';homeFill.style.width=(profile.current/profile.next*100)+'%';
$('pilotLevelText').textContent='PILOT LEVEL '+profile.level;$('pilotXPText').textContent=profile.current+' / '+profile.next+' XP';detailFill.style.width=(profile.current/profile.next*100)+'%';$('achievementCount').textContent=state.earnedAchievements.length+' / '+achievementDefs.length+' UNLOCKED';
const grid=$('achievementGrid');grid.innerHTML='';
for(const item of achievementDefs){const earned=state.earnedAchievements.includes(item.id),card=document.createElement('article');card.className='achievement-card'+(earned?' unlocked':'');
const status=document.createElement('span');status.className='achievement-status';status.textContent=earned?'UNLOCKED':'LOCKED';
const title=document.createElement('h3');title.textContent=item.name;
const detail=document.createElement('p');detail.textContent=item.detail;
const reward=document.createElement('small');reward.textContent='REWARD · '+item.reward+' XP';
card.append(status,title,detail,reward);grid.appendChild(card)}
}
function renderChallenges(){const grid=$('challengeGrid');if(!grid)return;$('bossRushBest').textContent=state.bossRushBest;const unlocked=unlockedSector();grid.innerHTML='';challenges.forEach((stage,i)=>{const button=document.createElement('button');button.className='challenge-card';button.disabled=i>unlocked;button.innerHTML='<b>0'+(i+1)+' / '+stage.name+'</b><span>'+stage.duration+' SEC  ·  '+stage.shards+' SHARDS</span><span class="stage-state">'+(i<=unlocked?'AVAILABLE':'LOCKED')+'</span>';button.addEventListener('click',()=>start(i));grid.appendChild(button)})}
function sound(){if(state.muted||state.sdkMuted||state.adMuted||state.adPending)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!state.audio)state.audio=new AC();if(state.audio.state==='suspended')state.audio.resume();const o=state.audio.createOscillator(),g=state.audio.createGain();o.type='sine';o.frequency.value=620;g.gain.setValueAtTime(.035,state.audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,state.audio.currentTime+.11);o.connect(g);g.connect(state.audio.destination);o.start();o.stop(state.audio.currentTime+.12)}catch{}}
function setTutorialHint(step){state.tutorialStep=step;const hint=$('tutorialHint');if(!hint)return;hint.hidden=step===0;hint.textContent=step===1?'TAP / CLICK / SPACE TO SWITCH ORBITS':'DODGE HAZARDS · COLLECT CYAN SHARDS'}
function completeTutorial(){if(!state.tutorialStep)return;state.tutorialTimer=0;setTutorialHint(0);localStorage.obTutorialSeen='1'}
function start(challengeIndex=null){state.bossRushMode=false;state.tutorialStep=localStorage.obTutorialSeen?0:1;state.tutorialTimer=state.tutorialStep?12:0;setTutorialHint(state.tutorialStep);state.challengeIndex=Number.isInteger(challengeIndex)?challengeIndex:null;state.challenge=state.challengeIndex===null?null:challenges[state.challengeIndex];state.challengeWon=false;state.mode='playing';state.time=0;state.elapsed=0;state.angle=-Math.PI/2;state.lane=0;state.speed=state.challenge?1.35+state.challenge.speed*.18:1.55;state.score=0;state.shards=0;state.runShards=0;state.runBestCombo=1;state.combo=0;state.comboTimer=0;state.comboBonus=0;state.pulseCharge=0;state.shieldActive=false;state.shieldTime=0;state.eventActive=false;state.eventTimer=0;state.eventCooldown=22;state.bossPhase=0;state.bossCoreHits=0;state.bossNextAttack=9;state.obstacles=[];state.pickups=[];state.particles=[];state.spawn=1.05;state.pickupSpawn=1.2;state.invuln=activeProtocol().id==='phase'?2.2:1.5;state.phaseCooldown=0;state.level=1;state.shake=0;show('hudScreen');document.activeElement?.blur?.();$('scoreNow').textContent='0';$('runShards').textContent='0';$('comboStatus').textContent='CHAIN ×1';$('comboStatus').classList.remove('active');$('pulseBtn').disabled=true;$('pulseBtn').textContent='PULSE 0%';$('runShards').parentElement.childNodes[0].textContent=state.challenge?'SHARDS / '+state.challenge.shards+' ':'SHARDS ';$('progressFill').style.width='0%';sdkCall('gameplayStart');}
function startBossRush(){
start();state.tutorialTimer=0;setTutorialHint(0);state.bossRushMode=true;state.challenge={name:'BOSS RUSH',duration:84,shards:0,hazard:.92,speed:1.1,pattern:'mixed'};state.bossPhase=0;state.bossCoreHits=0;state.bossNextAttack=5.5;$('runShards').textContent='0';$('runShards').parentElement.childNodes[0].textContent='CORES / 9 ';$('eventStatus').textContent='BOSS RUSH · CORE 0/9';$('progressFill').style.width='0%';
}
function pause(){if(state.mode!=='playing')return;state.mode='paused';show('pauseScreen');sdkCall('gameplayStop');}
function resume(){if(state.mode!=='paused')return;state.mode='playing';state.last=performance.now();show('hudScreen');sdkCall('gameplayStart');}
function finish(won=false){
if(state.mode!=='playing')return;
state.mode='over';state.challengeWon=!!won;state.runs++;
const bossClear=state.challengeIndex===11&&won,bossRushClear=state.bossRushMode&&won,rewardBonus=bossClear?75:bossRushClear?150:0;
if(bossClear)state.score+=1000;else if(bossRushClear)state.score+=2500;
const pilotReward=awardPilotProgress(!!won,bossClear),pilot=pilotProgress(),dailyUnlocked=updateDailyProgress();
state.best=Math.max(state.best,state.score);const shardCredits=state.shards;state.credits+=shardCredits+rewardBonus;
if(state.bossRushMode){state.bossRushBest=Math.max(state.bossRushBest,state.score);localStorage.obBossRushBest=state.bossRushBest}
localStorage.obBest=state.best;localStorage.obRuns=state.runs;localStorage.obCredits=state.credits;
if(state.challenge&&state.challengeIndex!==null&&won){const unlocked=Math.max(unlockedSector(),Math.min(challenges.length-1,state.challengeIndex+1));localStorage.obUnlocked=unlocked}
sdkCall('gameplayStop');$('finalScore').textContent=state.score;$('finalShards').textContent=state.shards;$('bestResult').textContent=state.best;$('creditsResult').textContent=shardCredits+rewardBonus;
$('pilotReward').textContent='+'+(pilotReward.runXP+pilotReward.achievementXP)+' PILOT XP  ·  LEVEL '+pilot.level;
$('achievementReward').textContent=pilotReward.newlyUnlocked.length?'UNLOCKED: '+pilotReward.newlyUnlocked.join(' · '):'NO NEW ACHIEVEMENTS THIS RUN';$('dailyReward').textContent=dailyUnlocked.length?'DAILY CONTRACTS: '+dailyUnlocked.join(' · '):'DAILY CONTRACTS: NO NEW COMPLETIONS';
if(state.bossRushMode){$('overEyebrow').textContent=won?'BOSS RUSH COMPLETE / ALL CORES SECURED':'BOSS RUSH FAILED / SIGNAL LOST';$('overTitle').innerHTML=won?'RIFT<br><em>CONQUERED.</em>':'RIFT<br><em>COLLAPSED.</em>';$('againBtn').textContent='RETRY BOSS RUSH'}
else if(state.challenge){$('overEyebrow').textContent=won?'SECTOR COMPLETE / REACTOR STABLE':'TRIAL FAILED / SIGNAL LOST';$('overTitle').innerHTML=won?'SECTOR<br><em>CLEARED.</em>':'SECTOR<br><em>FAILED.</em>';$('againBtn').textContent=won&&state.challengeIndex<challenges.length-1?'NEXT SECTOR':'RETRY SECTOR'}
else{$('overEyebrow').textContent='SIGNAL LOST / RUN COMPLETE';$('overTitle').innerHTML='RUN<br><em>ENDED.</em>';$('againBtn').textContent='RUN IT BACK'}
updateStats();show('overScreen');if(state.challengeIndex===null&&!state.bossRushMode)void submitPlatformScore(state.score);else setLeaderboardStatus('ENDLESS MODE RUNS ONLY · LOCAL RECORD SAVED');if(state.sessionSeconds>=180)requestMidgameAd()
}
async function encryptLeaderboardScore(score,key){
const iv=window.crypto.getRandomValues(new Uint8Array(12));
const algorithm={name:'AES-GCM',iv};
const keyBytes=new Uint8Array(atob(key).split('').map(char=>char.charCodeAt(0)));
if(keyBytes.length!==32)throw new Error('Leaderboard encryption key must decode to 32 bytes');
const cryptoKey=await window.crypto.subtle.importKey('raw',keyBytes,algorithm,false,['encrypt']);
const dataBuffer=new TextEncoder().encode(String(score));
const encryptedBuffer=await window.crypto.subtle.encrypt(algorithm,cryptoKey,dataBuffer);
const combined=new Uint8Array(iv.length+encryptedBuffer.byteLength);
combined.set(iv);combined.set(new Uint8Array(encryptedBuffer),iv.length);
return btoa(String.fromCharCode(...combined));
}
function setLeaderboardStatus(message){const element=$('leaderboardStatus');if(element)element.textContent=message}
async function submitPlatformScore(score){
const sdk=window.CrazyGames?.SDK,key=window.ORBIT_LEADERBOARD_ENCRYPTION_KEY;
if(!state.sdkReady||!sdk?.user?.submitScore){setLeaderboardStatus('CRAZYGAMES LEADERBOARD: PREVIEW / INVITATION REQUIRED');return false}
if(typeof key!=='string'||!key.trim()){setLeaderboardStatus('CRAZYGAMES LEADERBOARD: ENCRYPTION KEY NOT CONFIGURED');return false}
if(!Number.isSafeInteger(score)||score<0){setLeaderboardStatus('CRAZYGAMES LEADERBOARD: INVALID SCORE');return false}
try{const encryptedScore=await encryptLeaderboardScore(score,key.trim());await sdk.user.submitScore({encryptedScore,score});setLeaderboardStatus('SCORE SENT TO CRAZYGAMES LEADERBOARD');return true}
catch(error){console.warn('CrazyGames leaderboard submission failed',error);setLeaderboardStatus('LEADERBOARD SUBMISSION FAILED · LOCAL RECORD SAVED');return false}
}
function sdkCall(method){if(!state.sdkReady)return;try{const sdk=window.CrazyGames?.SDK;if(sdk?.environment==='disabled')return;sdk?.game?.[method]?.()}catch(e){console.warn('CrazyGames SDK '+method,e)}}
const SAVE_KEYS=['obBest','obBossRushBest','obRuns','obCredits','obPilotXP','obTotalShards','obBestCombo','obPulseUses','obClearedSectors','obAchievements','obDailyStreak','obDailyProgress','obDailyLastVisit','obTutorialSeen','obOwnedSkins','obShipSkin','obOwnedTrails','obTrailSkin','obOwnedReactors','obReactorSkin','obCollectionClaims','obSeasonClaims','obProtocol','obUnlocked'];
function hydrateSavedProgress(){
const savedProtocol=protocols.find(item=>item.id===localStorage.obProtocol);state.activeProtocol=savedProtocol&&savedProtocol.level<=pilotProgress().level?savedProtocol.id:'magnet';
state.best=storedNumber('obBest');state.bossRushBest=storedNumber('obBossRushBest');state.runs=Math.floor(storedNumber('obRuns'));state.credits=Math.floor(storedNumber('obCredits'));state.pilotXP=storedNumber('obPilotXP');state.totalShards=Math.floor(storedNumber('obTotalShards'));state.bestCombo=Math.floor(storedNumber('obBestCombo'));state.pulseUses=Math.floor(storedNumber('obPulseUses'));state.dailyStreak=Math.floor(storedNumber('obDailyStreak'));
try{const saved=JSON.parse(localStorage.obOwnedSkins||'["cyan"]');state.ownedSkins=Array.isArray(saved)?[...new Set(saved.filter(id=>skins.some(skin=>skin.id===id)))]:['cyan']}catch{state.ownedSkins=['cyan']}
if(!state.ownedSkins.includes('cyan'))state.ownedSkins.unshift('cyan');
state.shipSkin=skins.some(skin=>skin.id===localStorage.obShipSkin)&&state.ownedSkins.includes(localStorage.obShipSkin)?localStorage.obShipSkin:'cyan';
try{const saved=JSON.parse(localStorage.obOwnedTrails||'[\"ion\"]');state.ownedTrails=Array.isArray(saved)?[...new Set(saved.filter(id=>trails.some(item=>item.id===id)))]:['ion']}catch{state.ownedTrails=['ion']}if(!state.ownedTrails.includes('ion'))state.ownedTrails.unshift('ion');state.trailSkin=trails.some(item=>item.id===localStorage.obTrailSkin)&&state.ownedTrails.includes(localStorage.obTrailSkin)?localStorage.obTrailSkin:'ion';
try{const saved=JSON.parse(localStorage.obOwnedReactors||'[\"violet\"]');state.ownedReactors=Array.isArray(saved)?[...new Set(saved.filter(id=>reactors.some(item=>item.id===id)))]:['violet']}catch{state.ownedReactors=['violet']}if(!state.ownedReactors.includes('violet'))state.ownedReactors.unshift('violet');state.reactorSkin=reactors.some(item=>item.id===localStorage.obReactorSkin)&&state.ownedReactors.includes(localStorage.obReactorSkin)?localStorage.obReactorSkin:'violet';
try{const claims=JSON.parse(localStorage.obCollectionClaims||'{}');state.collectionClaims=claims&&typeof claims==='object'&&!Array.isArray(claims)?claims:{}}catch{state.collectionClaims={}}
try{const claims=JSON.parse(localStorage.obSeasonClaims||'{}');state.seasonClaims=claims&&typeof claims==='object'&&!Array.isArray(claims)?claims:{}}catch{state.seasonClaims={}}
try{const saved=JSON.parse(localStorage.obClearedSectors||'[]');state.clearedSectors=Array.isArray(saved)?[...new Set(saved.filter(index=>Number.isInteger(index)&&index>=0&&index<challenges.length))]:[]}catch{state.clearedSectors=[]}
try{const saved=JSON.parse(localStorage.obAchievements||'[]');state.earnedAchievements=Array.isArray(saved)?[...new Set(saved.filter(id=>achievementDefs.some(item=>item.id===id)))]:[]}catch{state.earnedAchievements=[]}
state.dailyDate='';state.dailyProgress={shards:0,survival:0,score:0};state.dailyClaimed=[];
}
function migrateLegacySaves(data){
const legacy=window.localStorage;
try{
for(const key of SAVE_KEYS){const cloudValue=data.getItem(key);if(cloudValue===null){const localValue=legacy.getItem(key);if(localValue!==null)data.setItem(key,localValue)}}
platformData=data;
hydrateSavedProgress();
return true;
}catch(error){console.warn('CrazyGames Data Module unavailable; retaining browser-local saves',error);return false}
}
async function initializeSDK(){try{if(!window.CrazyGames?.SDK)return;await window.CrazyGames.SDK.init();state.sdkReady=window.CrazyGames.SDK.environment!=='disabled';if(state.sdkReady){const sdk=window.CrazyGames.SDK,game=sdk.game,data=sdk.data;if(data&&typeof data.getItem==='function'&&typeof data.setItem==='function')migrateLegacySaves(data);else console.info('CrazyGames Data Module unavailable; using local saves');state.sdkMuted=!!game?.settings?.muteAudio;game?.addSettingsChangeListener?.(settings=>{state.sdkMuted=!!settings?.muteAudio});sdkCall('loadingStart');sdkCall('loadingStop')}if(state.sdkReady&&state.mode==='playing')sdkCall('gameplayStart');console.info('CrazyGames SDK ready:',window.CrazyGames.SDK.environment)}catch(e){console.info('CrazyGames SDK unavailable; local mode',e)}}
function requestMidgameAd(){if(!state.sdkReady||state.adPending||!window.CrazyGames?.SDK?.ad)return;const previousAdMuted=state.adMuted;state.sessionSeconds=0;state.adPending=true;document.body.classList.add('ad-pending');const unlock=()=>{state.adPending=false;state.adMuted=previousAdMuted;document.body.classList.remove('ad-pending')};try{window.CrazyGames.SDK.ad.requestAd('midgame',{adStarted:()=>{state.adMuted=true},adFinished:()=>unlock(),adError:(error)=>{console.info('Midgame ad unavailable',error);unlock()}})}catch(e){console.warn('Midgame ad request failed',e);unlock()}}
function addParticle(p){if(state.particles.length>=MAX_PARTICLES)state.particles.shift();state.particles.push(p)}
function switchLane(){if(state.mode!=='playing'||state.visibilityPaused)return;state.lane=1-state.lane;if(activeProtocol().id==='phase'&&state.phaseCooldown<=0){state.invuln=Math.max(state.invuln,.12);state.phaseCooldown=1.5;}if(state.tutorialStep===1){state.tutorialTimer=10;setTutorialHint(2)}sound();for(let i=0;i<7;i++)addParticle({x:cx+Math.cos(state.angle)*(state.lane?outerR:innerR),y:cy+Math.sin(state.angle)*(state.lane?outerR:innerR),vx:rand(-55,55),vy:rand(-55,55),life:rand(.2,.48),max:.48,color:state.lane?'#a68aff':'#5df5ee',r:rand(1,3)})}
function spawnObstacle(){const pattern=state.challenge?.pattern||'mixed';const type=pattern==='mines'?'mine':pattern==='gates'?'gate':(state.challengeIndex===null||state.challengeIndex>=5)&&Math.random()<.14?'drone':Math.random()<.24?'mine':Math.random()<.18?'gate':'block';const r=type==='gate'?rand(18,25):type==='mine'?rand(10,15):type==='drone'?rand(13,16):rand(12,18);let selected=null,bestConflicts=Infinity;for(let attempt=0;attempt<12;attempt++){const angle=(state.angle+rand(.65,2.2))%TAU;const counts=[0,0];for(let lane=0;lane<2;lane++){const candidate={lane,angle,type,r};const hit=obstacleHitAngle(candidate);counts[lane]=state.obstacles.reduce((count,o)=>count+(o.lane!==lane&&Math.abs(angleDiff(angle,o.angle))<hit+obstacleHitAngle(o)+.08?1:0),0)}const conflicts=Math.min(counts[0],counts[1]);const lane=counts[0]===counts[1]?(Math.random()<.48?0:1):counts[0]<counts[1]?0:1;if(conflicts<bestConflicts){bestConflicts=conflicts;selected={lane,angle}}if(conflicts===0)break}if(!selected||bestConflicts>0)return;state.obstacles.push({...selected,type,r,spin:type==='drone'?rand(-.12,.12):rand(-.05,.05),passed:false,phase:rand(0,TAU)})}
function spawnPickup(){const lane=Math.random()<.5?0:1;state.pickups.push({lane,angle:rand(0,TAU),r:8,phase:rand(0,TAU),life:activeProtocol().id==='magnet'?13:10})}
function activatePulse(){if(state.mode!=='playing'||state.pulseCharge<100||state.shieldActive)return false;state.pulseCharge=0;state.shieldActive=true;state.shieldTime=4.5;state.pulseUses++;const r=state.lane?outerR:innerR,x=cx+Math.cos(state.angle)*r,y=cy+Math.sin(state.angle)*r;burst(x,y,'#5df5ee',22);sound();return true}
function burst(x,y,color,n=12){for(let i=0;i<n;i++){const a=rand(0,TAU),v=rand(35,180);addParticle({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rand(.25,.65),max:.65,color,r:rand(1,3)})}}
function angleDiff(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b))}
function obstacleHitAngle(o){const halfWidth=o.type==='gate'?o.r*1.5:o.type==='mine'?o.r:o.type==='boss'?o.r*1.25:o.type==='drone'?o.r*1.18:o.r*.75;const playerR=o.lane?outerR:innerR;return Math.min(.38,Math.asin(Math.min(.85,(halfWidth+8)/Math.max(1,playerR))))}
function runSpeedAt(elapsed,initialSpeed,isChallenge=false){const acceleration=isChallenge?0.0075:0.009;return Math.min(2.85,initialSpeed+Math.max(0,elapsed)*acceleration)}
function obstacleSpawnInterval(elapsed,hazard=1,variation=1){const seconds=Math.max(0,Number(elapsed)||0),hazardScale=Math.sqrt(Math.max(.5,Number(hazard)||1));return Math.max(.72,((1.32-seconds*.0055)/hazardScale)*variation)}
function update(dt){state.elapsed+=dt;state.sessionSeconds+=dt;if(state.tutorialStep){state.tutorialTimer-=dt;if(state.tutorialTimer<=0)completeTutorial()}state.phaseCooldown=Math.max(0,state.phaseCooldown-dt);state.comboTimer=Math.max(0,state.comboTimer-dt);if(state.comboTimer===0)state.combo=0;if(!state.challenge){if(state.eventActive){state.eventTimer=Math.max(0,state.eventTimer-dt);if(state.eventTimer===0)state.eventActive=false}else{state.eventCooldown-=dt;if(state.eventCooldown<=0){state.eventActive=true;state.eventTimer=activeProtocol().id==='ion'?8:6;state.eventCooldown=activeProtocol().id==='ion'?34:38;burst(cx,cy,'#a68aff',18)}}}if(state.shieldActive){state.shieldTime-=dt;if(state.shieldTime<=0)state.shieldActive=false}const bossFight=state.challengeIndex===11||state.bossRushMode,bossLimit=state.bossRushMode?9:3;if(bossFight&&state.bossPhase<bossLimit&&state.elapsed>=state.bossNextAttack){const phase=state.bossPhase,bossWave=state.bossRushMode?Math.floor(phase/3):0,lanes=[[0,1,0],[1,0,1],[0,1,1]],bossLane=state.bossRushMode?lanes[bossWave][phase%3]:phase%2;let bossAngle=(state.angle+2.7)%TAU;for(let attempt=0;attempt<12;attempt++){const probe={lane:bossLane,angle:bossAngle,type:'boss',r:18};const conflict=state.obstacles.some(o=>o.lane!==bossLane&&Math.abs(angleDiff(bossAngle,o.angle))<obstacleHitAngle(probe)+obstacleHitAngle(o)+.08);if(!conflict)break;bossAngle=(bossAngle+.38)%TAU}state.obstacles.push({lane:bossLane,angle:bossAngle,type:'boss',r:18,spin:0,passed:false,phase:state.time,bossWave,warning:state.bossRushMode?1:1.4,armed:false,coreDropped:false});state.bossPhase++;state.bossNextAttack=state.elapsed+(state.bossRushMode?8.5:16)}state.angle=(state.angle+state.speed*dt)%TAU;state.score=Math.floor(state.elapsed*12)+state.shards*35+state.comboBonus+state.bossCoreHits*250;const initialSpeed=state.challenge?1.35+state.challenge.speed*.18:1.55;state.speed=runSpeedAt(state.elapsed,initialSpeed,!!state.challenge);const lvl=1+Math.floor(state.elapsed/18);if(lvl!==state.level)state.level=lvl;state.spawn-=dt;if(state.spawn<=0){spawnObstacle();state.spawn=obstacleSpawnInterval(state.elapsed,state.challenge?.hazard||1,rand(.9,1.12))}state.pickupSpawn-=dt;if(state.pickupSpawn<=0){spawnPickup();state.pickupSpawn=state.eventActive?rand(1.05,1.35):rand(state.challenge?1.9:2.4,state.challenge?2.8:3.8)}
const playerR=state.lane?outerR:innerR;
for(let i=state.obstacles.length-1;i>=0;i--){const o=state.obstacles[i];o.angle=(o.angle+o.spin*dt+TAU)%TAU;const diff=angleDiff(state.angle,o.angle);const hitAngle=obstacleHitAngle(o);if(o.type==='boss'&&!o.armed){o.warning=Math.max(0,o.warning-dt);if(o.warning===0){o.armed=true;burst(cx+Math.cos(o.angle)*(o.lane?outerR:innerR),cy+Math.sin(o.angle)*(o.lane?outerR:innerR),'#ffbd69',16);if(!o.coreDropped){const coreOffset=o.bossWave===1?-1.05:o.bossWave===2?2.1:1.05;state.pickups.push({lane:1-o.lane,angle:(o.angle+coreOffset+TAU)%TAU,r:10,phase:0,life:8,kind:'core',bossWave:o.bossWave||0});o.coreDropped=true}}}if(!o.passed&&o.armed!==false&&Math.abs(diff)<hitAngle&&o.lane===state.lane){const px=cx+Math.cos(state.angle)*playerR,py=cy+Math.sin(state.angle)*playerR;if(state.invuln<=0){if(state.shieldActive){state.shieldActive=false;state.shieldTime=0;state.invuln=.72;state.shake=5;burst(px,py,'#5df5ee',20);sound()}else{state.shake=10;burst(px,py,'#ff647f',24);finish();return}}}if(diff>.24){o.passed=true;state.obstacles.splice(i,1)}}
for(let i=state.pickups.length-1;i>=0;i--){const p=state.pickups[i];p.phase+=dt*3;p.life-=dt;if(p.life<=0){state.pickups.splice(i,1);continue}if(p.lane===state.lane&&Math.abs(angleDiff(state.angle,p.angle))<(activeProtocol().id==='magnet'?.18:.13)){const x=cx+Math.cos(p.angle)*playerR,y=cy+Math.sin(p.angle)*playerR;if(p.kind==='core'){burst(x,y,'#ffbd69',22);state.bossCoreHits=Math.min(state.bossRushMode?9:3,state.bossCoreHits+1);state.score+=250;if(state.bossRushMode)$('runShards').textContent=state.bossCoreHits}else{burst(x,y,'#5df5ee',10);state.combo=state.comboTimer>0?Math.min(5,state.combo+1):1;state.comboTimer=activeProtocol().id==='combo'?5.25:4.25;state.comboBonus+=(activeProtocol().id==='combo'?45:35)*(state.combo-1);state.pulseCharge=Math.min(100,state.pulseCharge+(activeProtocol().id==='capacitor'?34:25));state.shards++;if(state.tutorialStep===2)completeTutorial();state.runBestCombo=Math.max(state.runBestCombo,state.combo);state.score+=35*state.combo+(state.eventActive?(activeProtocol().id==='ion'?30:15):0);$('runShards').textContent=state.shards}state.pickups.splice(i,1);sound()}}
state.invuln=Math.max(0,state.invuln-dt);for(let i=state.particles.length-1;i>=0;i--){const p=state.particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.985;p.vy*=.985;p.life-=dt;if(p.life<=0)state.particles.splice(i,1)}
$('scoreNow').textContent=state.score;$('comboStatus').textContent='CHAIN ×'+Math.max(1,state.combo);$('comboStatus').classList.toggle('active',state.combo>=2&&state.comboTimer>0);$('eventStatus').textContent=state.bossRushMode?'BOSS RUSH · CORE '+state.bossCoreHits+'/9':state.challengeIndex===11?'REACTOR ZERO · CORE '+state.bossCoreHits+'/3':state.eventActive?'ION SURGE · BONUS SHARDS':state.challenge?'SECTOR TRIAL':'NEXT SURGE '+Math.ceil(state.eventCooldown)+'s';$('eventStatus').classList.toggle('active',state.eventActive);$('pulseBtn').disabled=state.pulseCharge<100;$('pulseBtn').textContent=state.shieldActive?'SHIELD '+Math.ceil(state.shieldTime)+'s':state.pulseCharge>=100?'PULSE READY':'PULSE '+state.pulseCharge+'%';$('progressFill').style.width=(state.challenge?Math.min(100,state.elapsed/state.challenge.duration*100):state.elapsed%18/18*100)+'%';$('orbitStatus').textContent=state.lane?'OUTER ORBIT':'INNER ORBIT';$('orbitStatus').style.color=state.lane?'#a68aff':'#5df5ee';if(state.challenge&&state.elapsed>=state.challenge.duration){const cleared=state.bossRushMode?state.bossCoreHits>=9:state.shards>=state.challenge.shards&&(state.challengeIndex!==11||state.bossCoreHits>=3);finish(cleared);return}
}
function bossWaveColor(wave=0){return wave===1?'#a68aff':wave===2?'#ff647f':'#ffbd69'}
function drawBossHazard(o){const wave=o.bossWave||0,color=bossWaveColor(wave);ctx.globalAlpha=o.armed?1:.45+.45*Math.sin(state.time*12);ctx.rotate(state.time*(.72+wave*.16));ctx.fillStyle=color;ctx.strokeStyle='#fff0c9';ctx.lineWidth=1.3;ctx.beginPath();const spikes=wave===1?8:wave===2?10:12;for(let k=0;k<spikes*2;k++){const a=k*Math.PI/spikes,rad=k%2?(wave===1?o.r*.72:o.r*.56):o.r;ctx.lineTo(Math.cos(a)*rad,Math.sin(a)*rad)}ctx.closePath();ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle='#fff5df';ctx.lineWidth=wave===1?2:1.2;ctx.beginPath();ctx.arc(0,0,o.r*(wave===2?.62:.48),0,TAU);ctx.stroke();if(wave===1){ctx.beginPath();ctx.arc(0,0,o.r*.82,0,TAU);ctx.stroke();ctx.beginPath();ctx.moveTo(-o.r*.95,0);ctx.lineTo(o.r*.95,0);ctx.moveTo(0,-o.r*.95);ctx.lineTo(0,o.r*.95);ctx.stroke()}else if(wave===2){ctx.beginPath();ctx.moveTo(-o.r*.65,-o.r*.65);ctx.lineTo(o.r*.65,o.r*.65);ctx.moveTo(o.r*.65,-o.r*.65);ctx.lineTo(-o.r*.65,o.r*.65);ctx.stroke()}ctx.fillStyle='#fff7e2';ctx.beginPath();ctx.arc(0,0,o.r*.2,0,TAU);ctx.fill();ctx.globalAlpha=1}
function glowCircle(x,y,r,color,width=1,alpha=1){ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.shadowColor=color;ctx.shadowBlur=15;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.stroke();ctx.restore()}
function draw(dt){ctx.clearRect(0,0,W,H);if(bgCanvas)ctx.drawImage(bgCanvas,0,0,W,H);const theme=activeTheme();ctx.save();ctx.globalAlpha=.15;ctx.fillStyle=theme.haze;ctx.fillRect(0,0,W,H);ctx.restore();
for(const s of state.stars){ctx.globalAlpha=s.a*(.7+.3*Math.sin(state.time*1.1+s.p));ctx.fillStyle=theme.star;ctx.fillRect(s.x,s.y,s.r,s.r)}ctx.globalAlpha=1;
const shake=state.shake?rand(-state.shake,state.shake):0;state.shake=Math.max(0,state.shake-35*dt);ctx.save();ctx.translate(shake,shake*.5);
const pulse=1+Math.sin(state.time*2)*.018;const core=base*.53*pulse;if(state.eventActive){ctx.save();ctx.globalAlpha=.45+.2*Math.sin(state.time*10);ctx.strokeStyle='#a68aff';ctx.lineWidth=2;ctx.shadowColor='#a68aff';ctx.shadowBlur=22;ctx.beginPath();ctx.arc(cx,cy,base*.69+Math.sin(state.time*8)*5,0,TAU);ctx.stroke();ctx.restore()}
glowCircle(cx,cy,outerR,theme.outer,1,.18);glowCircle(cx,cy,innerR,theme.inner,1,.23);ctx.setLineDash([2,10]);glowCircle(cx,cy,outerR+15,theme.accent,1,.14);glowCircle(cx,cy,innerR-14,theme.inner,1,.12);ctx.setLineDash([]);
if(state.challengeIndex===11||state.bossRushMode){const crownColor=state.bossRushMode?bossWaveColor(Math.min(2,Math.floor(state.bossPhase/3))):'#ffbd69';ctx.save();ctx.translate(cx,cy);ctx.rotate(state.time*.42);ctx.strokeStyle=crownColor;ctx.globalAlpha=.72;ctx.lineWidth=2;ctx.shadowColor='#ffbd69';ctx.shadowBlur=18;for(let k=0;k<8;k++){ctx.rotate(TAU/8);ctx.beginPath();ctx.moveTo(base*.42,0);ctx.lineTo(base*.62,0);ctx.stroke();ctx.beginPath();ctx.arc(base*.64,0,3.2,0,TAU);ctx.fillStyle='#ffe2a8';ctx.fill()}ctx.restore();ctx.globalAlpha=1}const reactor=activeReactor();ctx.fillStyle=coreGradient;ctx.shadowColor=reactor.color;ctx.shadowBlur=42;ctx.beginPath();ctx.arc(cx,cy,core,0,TAU);ctx.fill();ctx.shadowBlur=0;glowCircle(cx,cy,core+5,reactor.color,1,.6);ctx.save();ctx.translate(cx,cy);ctx.rotate(state.time*.23);ctx.strokeStyle=reactor.color+'88';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,0,core*.72,core*.23,.5,0,TAU);ctx.stroke();ctx.restore();
for(let i=0;i<3;i++){const a=state.time*(.28+i*.1)+i*TAU/3;ctx.fillStyle=i===1?theme.inner:theme.accent;ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=12;ctx.beginPath();ctx.arc(cx+Math.cos(a)*(core+12),cy+Math.sin(a)*(core+12),2.3,0,TAU);ctx.fill()}ctx.shadowBlur=0;
for(const o of state.obstacles){const rr=o.lane?outerR:innerR,x=cx+Math.cos(o.angle)*rr,y=cy+Math.sin(o.angle)*rr;ctx.save();ctx.translate(x,y);ctx.rotate(o.angle+Math.PI/2);const col=o.type==='mine'?'#ff647f':o.type==='gate'?'#ff9b69':o.type==='boss'?bossWaveColor(o.bossWave||0):o.type==='drone'?'#ffbf69':'#ff5479';ctx.fillStyle=col;ctx.strokeStyle='#ffd2d9';ctx.lineWidth=1;ctx.shadowColor=col;ctx.shadowBlur=17;if(o.type==='boss'){drawBossHazard(o)}else if(o.type==='drone'){ctx.save();ctx.rotate(state.time*4+(o.phase||0));ctx.strokeStyle='#ffe9bd';ctx.lineWidth=2;ctx.shadowBlur=0;ctx.lineCap='round';for(let arm=0;arm<4;arm++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-o.r*1.18);ctx.stroke();ctx.beginPath();ctx.arc(0,-o.r*1.15,2.4,0,TAU);ctx.fillStyle='#fff0c8';ctx.fill()}ctx.restore();ctx.fillStyle='#613a26';ctx.beginPath();ctx.moveTo(0,-o.r*.95);ctx.lineTo(o.r*.72,0);ctx.lineTo(0,o.r*.95);ctx.lineTo(-o.r*.72,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle='#fff2d6';ctx.beginPath();ctx.arc(0,0,3.2,0,TAU);ctx.fill();ctx.fillStyle='#ff8a45';ctx.beginPath();ctx.arc(0,0,1.35,0,TAU);ctx.fill()}else if(o.type==='mine'){ctx.beginPath();for(let k=0;k<8;k++){const a=k*Math.PI/4,rad=k%2?o.r*.65:o.r;ctx.lineTo(Math.cos(a)*rad,Math.sin(a)*rad)}ctx.closePath();ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle='#ffbdc9';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,o.r*.42,0,TAU);ctx.stroke();ctx.fillStyle='#fff0f3';ctx.beginPath();ctx.arc(0,0,o.r*.16,0,TAU);ctx.fill();ctx.fillStyle='#fff0f3';for(let k=0;k<4;k++){const a=k*Math.PI/2;ctx.beginPath();ctx.arc(Math.cos(a)*o.r*.82,Math.sin(a)*o.r*.82,1.25,0,TAU);ctx.fill()}}else if(o.type==='gate'){ctx.lineCap='round';ctx.fillRect(-o.r*1.5,-4,o.r*3,8);ctx.fillStyle='#ffe2d4';ctx.fillRect(-o.r*1.1,-1,o.r*2.2,2);ctx.shadowBlur=0;ctx.strokeStyle='#ffd2aa';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-o.r*1.35,-7);ctx.lineTo(-o.r*1.35,7);ctx.moveTo(o.r*1.35,-7);ctx.lineTo(o.r*1.35,7);ctx.stroke();ctx.fillStyle='#fff7e8';ctx.beginPath();ctx.arc(0,0,2,0,TAU);ctx.fill()}else{ctx.beginPath();ctx.roundRect(-o.r*.75,-o.r,o.r*1.5,o.r*2,3);ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle='#ffb2c4';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(-o.r*.75+3,-o.r+3,o.r*1.5-6,o.r*2-6,2);ctx.stroke();ctx.strokeStyle='#ffe3e8';ctx.beginPath();ctx.moveTo(-o.r*.38,-o.r*.48);ctx.lineTo(0,-o.r*.12);ctx.lineTo(o.r*.35,-o.r*.43);ctx.stroke();ctx.fillStyle='#fff2f5';ctx.fillRect(-2,o.r*.48,4,2)}ctx.restore()}
for(const p of state.pickups){const rr=p.lane?outerR:innerR,x=cx+Math.cos(p.angle)*rr,y=cy+Math.sin(p.angle)*rr,sz=(p.kind==='core'?10:7)+Math.sin(p.phase)*1.5,col=p.kind==='core'?bossWaveColor(p.bossWave||0):'#5df5ee';ctx.save();ctx.translate(x,y);ctx.rotate(p.phase*.3);ctx.strokeStyle=col;ctx.lineWidth=p.kind==='core'?1.8:1;ctx.globalAlpha=.72;ctx.beginPath();ctx.arc(0,0,sz+3+Math.sin(p.phase)*.8,0,TAU);ctx.stroke();ctx.globalAlpha=1;ctx.fillStyle=col;ctx.shadowColor=col;ctx.shadowBlur=p.kind==='core'?22:14;ctx.beginPath();ctx.moveTo(0,-sz);ctx.lineTo(sz*.65,0);ctx.lineTo(0,sz);ctx.lineTo(-sz*.65,0);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle=p.kind==='core'?'#fff0c9':'#d5fffb';ctx.lineWidth=1;ctx.stroke();ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(0,0,p.kind==='core'?2:1.25,0,TAU);ctx.fill();ctx.restore()}
const pr=state.lane?outerR:innerR,px=cx+Math.cos(state.angle)*pr,py=cy+Math.sin(state.angle)*pr,ship=skins.find(s=>s.id===state.shipSkin)||skins[0],shipColor=ship.color,trail=activeTrail(),enginePulse=.82+.18*Math.sin(state.time*24);ctx.save();ctx.translate(px,py);ctx.rotate(state.angle+Math.PI/2);ctx.save();ctx.globalAlpha=.72;ctx.strokeStyle=trail.color;ctx.shadowColor=trail.color;ctx.shadowBlur=14;ctx.lineWidth=trail.id==='nova'?5:trail.id==='glacier'?3.5:2.5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,8);ctx.lineTo(0,trail.id==='nova'?34:trail.id==='plasma'?28:22);ctx.stroke();if(trail.id==='prism'){ctx.strokeStyle='#5df5ee';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-3,10);ctx.lineTo(-5,25);ctx.moveTo(3,10);ctx.lineTo(5,25);ctx.stroke()}ctx.restore();
if(state.shieldActive){ctx.save();ctx.strokeStyle='#5df5ee';ctx.lineWidth=1.8;ctx.globalAlpha=.72+.2*Math.sin(state.time*12);ctx.shadowColor='#5df5ee';ctx.shadowBlur=18;ctx.beginPath();ctx.arc(0,0,18+Math.sin(state.time*9)*1.5,0,TAU);ctx.stroke();ctx.restore()}
ctx.shadowColor=shipColor;ctx.shadowBlur=state.invuln>0?30:18;ctx.fillStyle=shipColor;
ctx.globalAlpha=.9;ctx.beginPath();ctx.moveTo(-2.8,5);ctx.lineTo(0,18+enginePulse*4);ctx.lineTo(2.8,5);ctx.closePath();ctx.fill();
ctx.globalAlpha=.72;ctx.beginPath();ctx.moveTo(-1.25,7);ctx.lineTo(0,13+enginePulse*3);ctx.lineTo(1.25,7);ctx.closePath();ctx.fill();
ctx.globalAlpha=1;ctx.shadowBlur=7;ctx.fillStyle='#182a45';ctx.strokeStyle=shipColor;ctx.lineWidth=1.2;
if(ship.id==='cyan'){ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(5,-4);ctx.lineTo(11,7);ctx.lineTo(4.5,5);ctx.lineTo(0,10);ctx.lineTo(-4.5,5);ctx.lineTo(-11,7);ctx.lineTo(-5,-4);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle=shipColor;ctx.beginPath();ctx.moveTo(-4,-3);ctx.lineTo(-13,8);ctx.lineTo(-7,7);ctx.lineTo(-3,4);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(4,-3);ctx.lineTo(13,8);ctx.lineTo(7,7);ctx.lineTo(3,4);ctx.closePath();ctx.fill()}
else if(ship.id==='violet'){ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(4,-1);ctx.lineTo(2,12);ctx.lineTo(0,8);ctx.lineTo(-2,12);ctx.lineTo(-4,-1);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle=shipColor;ctx.beginPath();ctx.moveTo(-3,-1);ctx.lineTo(-15,8);ctx.lineTo(-7,7);ctx.lineTo(-2,4);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(3,-1);ctx.lineTo(15,8);ctx.lineTo(7,7);ctx.lineTo(2,4);ctx.closePath();ctx.fill();ctx.fillRect(-6,7,3,4);ctx.fillRect(3,7,3,4)}
else if(ship.id==='amber'){ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(7,-3);ctx.lineTo(9,8);ctx.lineTo(0,5);ctx.lineTo(-9,8);ctx.lineTo(-7,-3);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle=shipColor;ctx.beginPath();ctx.moveTo(-6,-2);ctx.lineTo(-17,7);ctx.lineTo(-10,10);ctx.lineTo(-4,5);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(6,-2);ctx.lineTo(17,7);ctx.lineTo(10,10);ctx.lineTo(4,5);ctx.closePath();ctx.fill();ctx.fillRect(-11,7,4,4);ctx.fillRect(7,7,4,4)}
else if(ship.id==='bastion'){ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(9,-9);ctx.lineTo(11,7);ctx.lineTo(0,14);ctx.lineTo(-11,7);ctx.lineTo(-9,-9);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle=shipColor;ctx.beginPath();ctx.moveTo(-8,-5);ctx.lineTo(-18,2);ctx.lineTo(-15,14);ctx.lineTo(-6,10);ctx.lineTo(-3,4);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(8,-5);ctx.lineTo(18,2);ctx.lineTo(15,14);ctx.lineTo(6,10);ctx.lineTo(3,4);ctx.closePath();ctx.fill();ctx.fillRect(-3,8,6,5)}
else if(ship.id==='comet'){ctx.beginPath();ctx.moveTo(0,-23);ctx.lineTo(4,-6);ctx.lineTo(2,14);ctx.lineTo(0,17);ctx.lineTo(-2,14);ctx.lineTo(-4,-6);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle=shipColor;ctx.beginPath();ctx.moveTo(-4,-2);ctx.lineTo(-17,11);ctx.lineTo(-7,9);ctx.lineTo(-2,4);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(4,-2);ctx.lineTo(17,11);ctx.lineTo(7,9);ctx.lineTo(2,4);ctx.closePath();ctx.fill();ctx.fillRect(-7,10,3,5);ctx.fillRect(4,10,3,5)}
else if(ship.id==='oracle'){ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(6,-2);ctx.lineTo(3,13);ctx.lineTo(0,8);ctx.lineTo(-3,13);ctx.lineTo(-6,-2);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle=shipColor;ctx.beginPath();ctx.moveTo(-5,-1);ctx.lineTo(-16,-7);ctx.lineTo(-19,4);ctx.lineTo(-10,11);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(5,-1);ctx.lineTo(16,-7);ctx.lineTo(19,4);ctx.lineTo(10,11);ctx.closePath();ctx.fill();ctx.fillRect(-16,0,4,7);ctx.fillRect(12,0,4,7)}
else if(ship.id==='vortex'){ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(5,-2);ctx.lineTo(2,12);ctx.lineTo(0,8);ctx.lineTo(-2,12);ctx.lineTo(-5,-2);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle=shipColor;ctx.beginPath();ctx.moveTo(-4,-2);ctx.quadraticCurveTo(-17,-18,-19,7);ctx.quadraticCurveTo(-12,10,-3,5);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(4,-2);ctx.quadraticCurveTo(17,-18,19,7);ctx.quadraticCurveTo(12,10,3,5);ctx.closePath();ctx.fill()}
else if(ship.id==='titan'){ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(11,-9);ctx.lineTo(13,8);ctx.lineTo(0,15);ctx.lineTo(-13,8);ctx.lineTo(-11,-9);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle=shipColor;ctx.beginPath();ctx.moveTo(-10,-5);ctx.lineTo(-20,-2);ctx.lineTo(-18,12);ctx.lineTo(-8,10);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(10,-5);ctx.lineTo(20,-2);ctx.lineTo(18,12);ctx.lineTo(8,10);ctx.closePath();ctx.fill();ctx.fillRect(-7,7,4,5);ctx.fillRect(3,7,4,5)}
else if(ship.id==='aurora'){ctx.beginPath();ctx.moveTo(0,-21);ctx.lineTo(5,-2);ctx.lineTo(3,13);ctx.lineTo(0,9);ctx.lineTo(-3,13);ctx.lineTo(-5,-2);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle=shipColor;ctx.beginPath();ctx.moveTo(-4,-2);ctx.quadraticCurveTo(-13,1,-18,14);ctx.quadraticCurveTo(-9,12,-2,5);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(4,-2);ctx.quadraticCurveTo(13,1,18,14);ctx.quadraticCurveTo(9,12,2,5);ctx.closePath();ctx.fill()}
else if(ship.id==='eclipse'){ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(8,-1);ctx.lineTo(13,8);ctx.lineTo(0,15);ctx.lineTo(-13,8);ctx.lineTo(-8,-1);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle=shipColor;ctx.beginPath();ctx.moveTo(-7,-3);ctx.lineTo(-19,-8);ctx.lineTo(-15,12);ctx.lineTo(-5,8);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(7,-3);ctx.lineTo(19,-8);ctx.lineTo(15,12);ctx.lineTo(5,8);ctx.closePath();ctx.fill()}
else if(ship.id==='spectre'){ctx.beginPath();ctx.moveTo(0,-23);ctx.lineTo(4,-5);ctx.lineTo(3,13);ctx.lineTo(0,17);ctx.lineTo(-3,13);ctx.lineTo(-4,-5);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle=shipColor;ctx.beginPath();ctx.moveTo(-4,-2);ctx.lineTo(-18,11);ctx.lineTo(-7,9);ctx.lineTo(-2,4);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(4,-2);ctx.lineTo(18,11);ctx.lineTo(7,9);ctx.lineTo(2,4);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(-2,8);ctx.lineTo(-6,17);ctx.lineTo(0,13);ctx.lineTo(6,17);ctx.lineTo(2,8);ctx.closePath();ctx.fill()}else{ctx.beginPath();ctx.moveTo(0,-21);ctx.lineTo(5,-3);ctx.lineTo(3,11);ctx.lineTo(0,7);ctx.lineTo(-3,11);ctx.lineTo(-5,-3);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle=shipColor;ctx.beginPath();ctx.moveTo(-4,-2);ctx.lineTo(-18,10);ctx.lineTo(-8,8);ctx.lineTo(-2,3);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(4,-2);ctx.lineTo(18,10);ctx.lineTo(8,8);ctx.lineTo(2,3);ctx.closePath();ctx.fill();ctx.fillRect(-7,8,4,5);ctx.fillRect(3,8,4,5)}
ctx.globalAlpha=1;ctx.shadowBlur=4;ctx.fillStyle='#8feaff';ctx.strokeStyle='#f0ffff';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(3.2,-2);ctx.lineTo(0,2);ctx.lineTo(-3.2,-2);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(0,-7,1.15,0,TAU);ctx.fill();ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.fillStyle='#d9faff';ctx.fillRect(-1.3,5,2.6,2);ctx.restore();
for(const p of state.particles){ctx.globalAlpha=clamp(p.life/p.max,0,1);ctx.fillStyle=p.color;ctx.shadowColor=p.color;ctx.shadowBlur=5;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,TAU);ctx.fill()}ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.restore();
if(state.mode==='home'||state.mode==='how'){const a=state.time*.25;ctx.globalAlpha=.5;ctx.strokeStyle='#5df5ee';ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,outerR+34,0,TAU);ctx.stroke();ctx.globalAlpha=1}}
function frame(now){const dt=Math.min(.033,(now-state.last)/1000||0);state.last=now;if(!state.visibilityPaused){state.time+=dt;if(state.mode==='playing')update(dt)}draw(dt);requestAnimationFrame(frame)}
function input(){if(state.mode==='playing'&&!state.visibilityPaused)switchLane()}
canvas.addEventListener('pointerdown',input);window.addEventListener('keydown',e=>{const target=e.target;const interactive=target?.closest?.('button,a,input,textarea,select,[contenteditable="true"]');const textEntry=target?.closest?.('input,textarea,select,[contenteditable="true"]');if((e.code==='Space'||e.code==='ArrowUp')&&state.mode==='playing'&&!interactive&&!e.repeat){e.preventDefault();switchLane()}if(e.code==='KeyE'&&state.mode==='playing'&&!interactive&&!e.repeat){e.preventDefault();activatePulse()}if((e.code==='Escape'||e.code==='KeyP')&&!textEntry){if(state.mode==='playing')pause();else if(state.mode==='paused')resume()}});
$('playBtn').onclick=()=>start();$('challengesBtn').onclick=()=>{renderChallenges();show('challengeScreen')};$('bossRushBtn').onclick=startBossRush;$('shopBtn').onclick=()=>{renderShop();show('shopScreen')};$('collectionHomeBtn').onclick=()=>{renderShop();show('shopScreen')};$('shopBack').onclick=()=>show('homeScreen');$('pilotBtn').onclick=()=>{renderPilot();show('pilotScreen')};$('pilotBack').onclick=()=>show('homeScreen');$('dailyBtn').onclick=()=>{renderDaily();show('dailyScreen')};$('dailyBack').onclick=()=>show('homeScreen');$('challengeBack').onclick=()=>show('homeScreen');$('againBtn').onclick=()=>{if(state.bossRushMode)startBossRush();else if(state.challengeIndex!==null){const next=state.challengeIndex+1;if(state.challengeWon&&next<challenges.length&&next<=unlockedSector())start(next);else start(state.challengeIndex)}else start()};$('restartPause').onclick=()=>{if(state.bossRushMode)startBossRush();else start(state.challengeIndex)};$('pauseBtn').onclick=pause;$('pulseBtn').onclick=activatePulse;$('resumeBtn').onclick=resume;$('howBtn').onclick=()=>show('howScreen');$('howBack').onclick=()=>show('homeScreen');$('homePause').onclick=()=>{state.mode='home';show('homeScreen')};$('homeOver').onclick=()=>{state.mode='home';state.challengeIndex=null;state.challenge=null;show('homeScreen')};$('soundBtn').onclick=()=>{state.muted=!state.muted;$('soundBtn').textContent=state.muted?'♪':'♫';$('soundBtn').style.opacity=state.muted?'.45':'1'};document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.mode==='playing'){state.visibilityPaused=true}else if(!document.hidden&&state.visibilityPaused){state.visibilityPaused=false;state.last=performance.now()}});window.addEventListener('resize',resize);resize();show('homeScreen');const sdkBootPending=!!window.CrazyGames?.SDK;if(sdkBootPending)['playBtn','challengesBtn','shopBtn','pilotBtn','dailyBtn'].forEach(id=>$(id).disabled=true);const sdkBoot=initializeSDK();if(sdkBootPending)sdkBoot.finally(()=>{recordDailyVisit();updateStats();['playBtn','challengesBtn','shopBtn','pilotBtn','dailyBtn'].forEach(id=>$(id).disabled=false)});else{recordDailyVisit();updateStats()}state.last=performance.now();requestAnimationFrame(frame);
})();