(() => {
'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d'),$=id=>document.getElementById(id);
const ui={overlay:$('overlay'),result:$('result'),resultTitle:$('result-title'),resultCopy:$('result-copy'),start:$('start'),rematch:$('rematch'),player:$('player-health'),enemy:$('enemy-health'),status:$('status')};
const keys=new Set();let W=960,H=600,last=0,raf=0,active=false,player,enemy,particles=[],shake=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rand=(a,b)=>a+Math.random()*(b-a);
function resize(){const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);ctx.setTransform(d,0,0,d,0,0)}
window.addEventListener('resize',resize);resize();
function node(x,y,m=1){return{x,y,ox:x,oy:y,fx:0,fy:0,m}}
function link(a,b,len,stiff=.86){return{a,b,len,stiff}}
function makeFighter(x,color,side){const p={side,color,hp:100,stun:0,attack:0,attackType:'',attackHit:false,attackHand:0,guard:0,grounded:false,cool:0,ko:false,n:[],links:[],facing:side==='left'?1:-1,ai:side==='right'};const n=p.n;
n[0]=node(x,285,.8);n[1]=node(x,325,1.3);n[2]=node(x,365,1.2);
n[3]=node(x-18,405);n[4]=node(x+18,405);n[5]=node(x-22,455);n[6]=node(x+22,455);
n[7]=node(x-27,333,.8);n[8]=node(x-55,365,.7);n[9]=node(x+27,333,.8);n[10]=node(x+55,365,.7);
const pairs=[[0,1,39],[1,2,40],[2,3,44],[3,5,52],[2,4,44],[4,6,52],[1,7,30],[7,8,39],[1,9,30],[9,10,39],[0,2,79],[3,4,36],[5,6,44],[8,10,110]];
p.links=pairs.map(([a,b,l])=>link(n[a],n[b],l));return p}
function reset(){player=makeFighter(W*.32,'#55ddd5','left');enemy=makeFighter(W*.68,'#ff754c','right');particles=[];shake=0;ui.player.style.width=ui.enemy.style.width='100%';ui.status.textContent='FIGHT!';ui.result.classList.add('hidden');ui.result.classList.remove('lost');active=true;last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}
function impulse(n,ix,iy){n.ox-=ix;n.oy-=iy}
function move(f,dir,power){if(f.stun>0)return;f.facing=dir||f.facing;for(const i of [1,2,3,4,5,6])f.n[i].fx+=dir*power*(i===1||i===2?1:.58)}
function jump(f){if(f.grounded&&f.stun<=0){for(const i of [1,2,3,4,5,6])impulse(f.n[i],0,rand(8,10));f.grounded=false;burst(f.n[2].x,f.n[2].y+15,'#d7e5ef',5)}}
function strike(f,type){if(f.stun>0||f.cool>0||f.ko||f.guard>0||f.attack>0)return;f.attack=type==='punch'?16:20;f.attackType=type;f.attackHit=false;f.attackHand=type==='punch'?(f.facing>0?10:8):(f.facing>0?6:5);f.cool=type==='punch'?29:39}
function burst(x,y,color,count){for(let i=0;i<count;i++)particles.push({x,y,vx:rand(-4,4),vy:rand(-5,2),life:rand(12,27),max:27,color,r:rand(2,5)})}
function finish(won){if(!active)return;active=false;ui.status.textContent=won?'WIN':'KO';ui.resultTitle.textContent=won?'VICTORY':'KNOCKED OUT';ui.resultCopy.textContent=won?'The challenger is down. Ready for another fight?':'The arena got the better of you. Try another fight.';ui.result.classList.remove('hidden');ui.result.classList.toggle('lost',!won)}
function solve(f){for(let k=0;k<8;k++){for(const l of f.links){let dx=l.b.x-l.a.x,dy=l.b.y-l.a.y,d=Math.hypot(dx,dy)||.001,diff=(d-l.len)/d*l.stiff,wa=1/l.a.m,wb=1/l.b.m,sum=wa+wb;l.a.x+=dx*diff*wa/sum;l.a.y+=dy*diff*wa/sum;l.b.x-=dx*diff*wb/sum;l.b.y-=dy*diff*wb/sum}}}
function physics(f,dt){const floor=H-86;f.grounded=false;
if(f.attack>0&&f.stun<=0){const limb=f.n[f.attackHand],torso=f.n[1],reach=f.attackType==='punch'?1.9:2.5;limb.fx+=f.facing*reach;limb.fy+=f.attackType==='kick'?-0.9:0.1}
for(let i=0;i<f.n.length;i++){const n=f.n[i],vx=(n.x-n.ox)*.986,vy=(n.y-n.oy)*.986;n.ox=n.x;n.oy=n.y;n.x+=vx+n.fx*dt;n.y+=vy+n.fy*dt+.46*dt*dt;n.fx=0;n.fy=0;
if(n.y>floor){n.y=floor;n.oy=n.y+Math.max(0,vy)*.18;if((i===5||i===6)&&vy>7)burst(n.x,floor,'#8290a4',2);if(i===5||i===6)f.grounded=true}
if(n.y<18){n.y=18;n.oy=n.y+1}
if(n.x<20){n.x=20;n.ox=n.x+2}if(n.x>W-20){n.x=W-20;n.ox=n.x-2}}
solve(f);
// Re-apply arena boundaries after constraints so the skeleton cannot drift through walls or floor.
for(let i=0;i<f.n.length;i++){const n=f.n[i];if(n.y>floor){n.y=floor;n.oy=Math.min(n.oy,floor+2)}if(n.x<18){n.x=18;n.ox=n.x+2}if(n.x>W-18){n.x=W-18;n.ox=n.x-2}}
f.stun=Math.max(0,f.stun-dt);f.cool=Math.max(0,f.cool-dt);f.attack=Math.max(0,f.attack-dt);if(f.attack===0)f.attackType='';f.guard=Math.max(0,f.guard-dt);
if(f.grounded&&f.stun<=0){const lean=f.n[2].x-f.n[1].x;if(Math.abs(lean)>38){f.n[1].fx+=lean*-.018;f.n[0].fx+=lean*-.012}}
}
function resolveAttack(f,target){if(f.attack<=0||f.attackHit||f.stun>0)return;const limb=f.n[f.attackHand],t=target.n;const dHead=Math.hypot(limb.x-t[0].x,limb.y-t[0].y),dBody=Math.hypot(limb.x-t[1].x,limb.y-t[1].y);if(Math.min(dHead,dBody)<29){f.attackHit=true;const kick=f.attackType==='kick',base=kick?12:8,blocked=target.guard>0;const damage=blocked?Math.ceil(base*.22):base;target.hp=Math.max(0,target.hp-damage);const power=blocked?2.5:(kick?12:8);impulse(target.n[1],f.facing*power,-power*.52);impulse(target.n[2],f.facing*power*.55,-power*.2);target.stun=blocked?3:(kick?19:13);shake=blocked?3:7;burst(limb.x,limb.y,blocked?'#8bd9e6':(kick?'#ff9b61':'#f7d58a'),blocked?5:12);if(target.hp<=0)finish(f===player)}}
function ai(dt){if(enemy.stun>0||!active)return;const dx=player.n[1].x-enemy.n[1].x,dist=Math.abs(dx),dir=Math.sign(dx);if(dist>112){move(enemy,dir,.2);enemy.guard=0}else if(enemy.cool<=0&&enemy.attack<=0){if(Math.random()<.025)strike(enemy,Math.random()<.6?'punch':'kick');else if(Math.random()<.02)enemy.guard=10}if(Math.random()<.003&&enemy.grounded)jump(enemy);if(player.attack>0&&dist<120&&Math.random()<.025)enemy.guard=9}
function controls(){if(!active)return;if(keys.has('a')||keys.has('arrowleft'))move(player,-1,.3);if(keys.has('d')||keys.has('arrowright'))move(player,1,.3);player.guard=keys.has('g')?2:0}
function update(dt){controls();ai(dt);physics(player,dt);physics(enemy,dt);resolveAttack(player,enemy);resolveAttack(enemy,player);for(const p of particles){p.x+=p.vx;p.y+=p.vy;p.vy+=.18;p.life--}particles=particles.filter(p=>p.life>0);shake*=.82;if(player.n[1].y>H+30)finish(false);if(enemy.n[1].y>H+30)finish(true);ui.player.style.width=player.hp+'%';ui.enemy.style.width=enemy.hp+'%';}
function drawFighter(f){const n=f.n;ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=f.color;ctx.shadowColor=f.color;ctx.shadowBlur=10;ctx.lineWidth=13;const limbs=[[1,7,8],[1,9,10],[2,3,5],[2,4,6],[0,1],[1,2]];for(const c of limbs){ctx.beginPath();ctx.moveTo(n[c[0]].x,n[c[0]].y);for(let i=1;i<c.length;i++)ctx.lineTo(n[c[i]].x,n[c[i]].y);ctx.stroke()}ctx.shadowBlur=0;ctx.fillStyle=f.color;ctx.beginPath();ctx.arc(n[0].x,n[0].y,16,0,Math.PI*2);ctx.fill();ctx.fillStyle='#182234';ctx.beginPath();ctx.arc(n[0].x+(f.facing>0?5:-5),n[0].y-2,2.7,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f8fbff';ctx.font='bold 10px DM Mono';ctx.textAlign='center';ctx.fillText(f.guard>0?'GUARD':(f.stun>0?'STUN':(f.side==='left'?'01':'02')),n[1].x,n[1].y+4);if(f.attack>0){const hand=n[f.attackHand];ctx.strokeStyle='#fff0c8';ctx.lineWidth=4;ctx.beginPath();ctx.arc(hand.x,hand.y,18,0,Math.PI*2);ctx.stroke()}ctx.restore()}
function draw(){ctx.save();if(shake>.5)ctx.translate(rand(-shake,shake),rand(-shake,shake));const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1a2639');g.addColorStop(1,'#111a29');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.strokeStyle='#26344a';ctx.lineWidth=1;for(let x=0;x<W;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H-80);ctx.stroke()}for(let y=90;y<H-80;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}ctx.fillStyle='#202c3e';ctx.fillRect(0,H-86,W,86);ctx.fillStyle='#34445a';ctx.fillRect(0,H-86,W,3);ctx.fillStyle='#ff7147';ctx.fillRect(0,H-83,W,2);for(let i=0;i<8;i++){ctx.fillStyle='#34445a';ctx.fillRect(i*W/7,H-86,2,86)}ctx.globalAlpha=.08;ctx.fillStyle='#d5e5f6';ctx.font='900 110px Barlow Condensed';ctx.textAlign='center';ctx.fillText('RUMBLE',W/2,H*.58);ctx.globalAlpha=1;drawFighter(player);drawFighter(enemy);for(const p of particles){ctx.globalAlpha=clamp(p.life/p.max,0,1);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;ctx.restore()}
function loop(now){if(!active)return;const dt=Math.min(1.5,(now-last)/16.67);last=now;update(dt);draw();raf=requestAnimationFrame(loop)}
function keydown(e){const k=e.key.toLowerCase();if([' ','arrowleft','arrowright','arrowup'].includes(k))e.preventDefault();keys.add(k);if(!active)return;if(k==='w'||k==='arrowup'||k===' ')jump(player);if(k==='j')strike(player,'punch');if(k==='k')strike(player,'kick')}
function keyup(e){keys.delete(e.key.toLowerCase())}
window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',()=>keys.clear());
document.querySelectorAll('[data-key]').forEach(btn=>{const k=btn.dataset.key;const down=e=>{e.preventDefault();keys.add(k);if(k==='w')jump(player);if(k==='j')strike(player,'punch');if(k==='k')strike(player,'kick')};const up=e=>{e.preventDefault();keys.delete(k)};btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);btn.addEventListener('pointercancel',up);btn.addEventListener('pointerleave',up)});
ui.start.addEventListener('click',()=>{ui.overlay.classList.add('hidden');reset()});ui.rematch.addEventListener('click',reset);draw();
})();