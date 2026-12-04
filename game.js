'use strict';
(() => {
const $=id=>document.getElementById(id), canvas=$('world'),ctx=canvas.getContext('2d');
const SAVE='tienlo_pixel_save_v1';
const defaults={name:'Vô Danh',level:1,realm:0,xp:0,hp:100,gold:30,x:360,y:250,area:0,herbs:0,stones:0,steps:0,casts:0,items:[{name:'Linh thảo',desc:'Nguyên liệu hồi phục',qty:2},{name:'Linh thạch',desc:'Tiền tệ tu tiên',qty:30}],logs:[]};
let s;
try { const saved=JSON.parse(localStorage.getItem(SAVE)||'{}'); s={...defaults,...saved}; } catch { s={...defaults}; }
s.level=Math.max(1,Number(s.level)||1); s.realm=Math.max(0,Math.min(4,Number(s.realm)||0));
s.xp=Math.max(0,Math.min(99,Number(s.xp)||0)); s.hp=Math.max(0,Math.min(100,Number(s.hp)||100));
s.gold=Math.max(0,Number(s.gold)||0); s.area=Math.max(0,Math.min(2,Number(s.area)||0));
s.x=Math.max(22,Math.min(698,Number(s.x)||360)); s.y=Math.max(35,Math.min(398,Number(s.y)||250));
s.items=Array.isArray(s.items)?s.items.filter(i=>i&&typeof i.name==='string').map(i=>({name:i.name,desc:String(i.desc||''),qty:Math.max(0,Number(i.qty)||0)})):defaults.items.map(i=>({...i}));
s.logs=Array.isArray(s.logs)?s.logs.filter(v=>typeof v==='string').slice(0,12):[];
const realms=['Phàm Nhân','Luyện Khí','Trúc Cơ','Kim Đan','Nguyên Anh'];const areas=[{name:'Thanh Vân Sơn',short:'Thanh Vân',weather:'☀ Trời quang',desc:'Khu vực an toàn'},{name:'Linh Thảo Cốc',short:'Linh Thảo',weather:'☁ Sương mỏng',desc:'Thung lũng linh khí'},{name:'Tĩnh Tâm Hồ',short:'Tĩnh Tâm',weather:'✧ Linh quang',desc:'Hồ nước tĩnh lặng'}];
let keys={x:0,y:0},last=0,toastTimer=0,enemy=null,attackCooldown=0,walkFrame=0,facing=1,npcTalked=!!s.npcTalked,moveSaveTicks=0,stepDistance=0;
function save(){try{localStorage.setItem(SAVE,JSON.stringify(s));}catch(e){console.warn('Không thể lưu tiến trình',e);}}
function addItem(name,desc,qty=1){const found=s.items.find(it=>it.name===name);if(found)found.qty+=qty;else s.items.push({name,desc,qty});}
function log(t){s.logs.unshift(t);s.logs=s.logs.slice(0,12);$('log').innerHTML=s.logs.map(v=>`<div>✧ ${v}</div>`).join('');save();}
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),1800);}
function addXP(n){s.xp+=n;while(s.xp>=100){s.xp-=100;s.level++;s.hp=100;if(s.level>=5&&s.realm<1){s.realm=1;log('Đột phá cảnh giới: Luyện Khí!');}if(s.level>=10&&s.realm<2){s.realm=2;log('Đột phá cảnh giới: Trúc Cơ!');}if(s.level>=15&&s.realm<3){s.realm=3;log('Đột phá cảnh giới: Kim Đan!');}if(s.level>=20&&s.realm<4){s.realm=4;log('Đột phá cảnh giới: Nguyên Anh!');}log('Đạt cấp '+s.level+'. Tu vi tiến thêm một bước!');}render();}
function render(){ $('playerName').textContent=s.name;$('realm').textContent=realms[Math.min(s.realm,4)]+' · Tầng '+Math.max(1,s.level);$('hpText').textContent=s.hp+'/100';$('xpText').textContent=s.xp+'/100';$('gold').textContent=s.gold;$('hpBar').style.width=s.hp+'%';$('xpBar').style.width=s.xp+'%';$('areaName').textContent=areas[s.area].name;$('weather').textContent=areas[s.area].weather;$('coords').textContent=areas[s.area].desc;$('enemyStatus').textContent=enemy?`Linh thú · ${enemy.hp}/${enemy.maxHp} HP`:'Không có thử thách gần đây';$('homeLevel').textContent='Cấp '+s.level;$('homeGold').textContent=s.gold;$('homePlace').textContent=areas[s.area].short;$('characterInfo').innerHTML=[['Đạo hiệu',s.name],['Cảnh giới',realms[Math.min(s.realm,4)]],['Cấp độ',s.level],['Tu vi',s.xp+'/100'],['Sinh lực',s.hp+'/100'],['Linh thạch',s.gold],['Số bước khám phá',s.steps],['Lần vận pháp',s.casts]].map(a=>`<div class="info"><small>${a[0]}</small><b>${a[1]}</b></div>`).join('');$('inventoryList').innerHTML=s.items.map((it,i)=>`<div class="item"><div><b>${it.name} ×${it.qty}</b><small>${it.desc}</small></div>${it.name==='Linh thảo'?`<button data-use="${i}">Dùng</button>`:''}</div>`).join('');$('questList').innerHTML=`<div class="quest"><b>① Khám phá Thanh Vân</b><p>Di chuyển 20 bước (${Math.min(s.steps,20)}/20)</p><span>${s.steps>=20?'✓ Hoàn thành':'Đang thực hiện'}</span></div><div class="quest"><b>② Tích lũy tu vi</b><p>Đạt 100 điểm tu vi tổng cộng (cấp ${s.level})</p><span>${s.level>1?'✓ Hoàn thành':'Đang thực hiện'}</span></div><div class="quest"><b>③ Ghé thăm Linh Thảo Cốc</b><p>Đến thung lũng linh thảo</p><span>${s.area===1?'✓ Hoàn thành':'Chưa hoàn thành'}</span></div><div class="quest"><b>④ Lời nhắn của Đạo trưởng</b><p>Nói chuyện với Đạo trưởng, thu thập 3 linh thảo (${Math.min(s.herbs,3)}/3)</p><span>${s.herbQuestRewarded?'✓ Hoàn thành':(npcTalked?'Đang thực hiện':'Chưa nhận nhiệm vụ')}</span></div>`;$('locations').innerHTML=areas.map((a,i)=>`<div class="location"><div><b>${a.name}</b><small style="display:block;color:#91a8b5;margin-top:3px">${a.desc}</small></div><button data-area="${i}" ${s.area===i?'disabled':''}>${s.area===i?'Đang ở đây':'Di chuyển đến'}</button></div>`).join('');}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);}function drawTree(x,y,scale=1){rect(x+8*scale,y+23*scale,7*scale,20*scale,'#62452f');rect(x,y+5*scale,24*scale,24*scale,'#245b49');rect(x+5*scale,y,17*scale,23*scale,'#34775a');rect(x+8*scale,y+5*scale,5*scale,5*scale,'#55936b');}
function draw(){const w=canvas.width,h=canvas.height;rect(0,0,w,h,'#6c9870');for(let y=0;y<h;y+=32){for(let x=0;x<w;x+=32){let n=(x*13+y*7)%11;rect(x,y,32,32,n<3?'#6b966c':n<7?'#729e72':'#67916a');if(n===2)rect(x+7,y+9,3,3,'#9ab27b');}}
// winding path
ctx.fillStyle='#b5a27a';ctx.beginPath();ctx.moveTo(285,420);ctx.bezierCurveTo(250,330,440,300,365,220);ctx.bezierCurveTo(310,145,470,120,445,0);ctx.lineTo(510,0);ctx.bezierCurveTo(530,130,380,160,425,230);ctx.bezierCurveTo(500,315,315,350,355,420);ctx.fill();
for(let i=0;i<9;i++){drawTree((i*91+25)%690,(i*57+12)%300,1+(i%2)*.25);} // rocks and flowers
for(let i=0;i<22;i++){let x=(i*83+31)%700,y=(i*47+26)%400;rect(x,y,5,3,'#d2c78a');rect(x+2,y-2,2,2,'#e6dba4');}
// pond or valley details by region
if(s.area===1){rect(510,260,150,92,'#4b9b9c');rect(520,275,130,65,'#64b8b0');for(let i=0;i<8;i++)rect(530+i*14,290+(i%3)*12,5,3,'#b0ded0');}
if(s.area===2){rect(25,255,210,120,'#3e8eaa');rect(40,270,180,90,'#65b7c4');rect(55,284,40,4,'#a2d6d2');rect(140,315,55,4,'#a2d6d2');}
// pavilion
rect(65,95,112,10,'#65472e');rect(76,68,90,10,'#8b5637');rect(88,50,66,18,'#b77a46');rect(98,40,46,10,'#d5a15a');rect(78,104,8,72,'#704b32');rect(155,104,8,72,'#704b32');rect(91,115,8,48,'#b17a4c');rect(143,115,8,48,'#b17a4c');
// Đạo trưởng NPC ở Thanh Vân Sơn; các khu vực khác có cảnh vật riêng.
if(s.area===0){
  // Bia đá và đèn lồng gần đình
  rect(218,158,34,8,'#756c5a');rect(224,166,22,28,'#9a8b70');rect(228,171,14,3,'#d9c48a');
  rect(252,145,4,24,'#704b32');rect(248,140,12,7,'#d6a45a');
  // Đạo trưởng
  rect(280,184,18,5,'#35513f');rect(282,164,14,23,'#6c4d8c');
  rect(280,169,18,8,'#9270b2');rect(284,153,12,12,'#efc69e');
  rect(282,150,16,5,'#333044');rect(279,147,20,4,'#c8aa70');
  rect(300,157,3,3,'#f3dfaa');rect(307,151,2,2,'#f3dfaa');
}
if(s.area===1){
  // Ruộng linh thảo
  for(let i=0;i<7;i++){let x=70+i*22;rect(x,320,3,13,'#386b43');rect(x-4,318,5,4,'#8ac16b');rect(x+2,315,5,5,'#a2d27b');}
}
if(s.area===2){
  // Cầu đá bên hồ
  for(let i=0;i<6;i++)rect(260+i*13,300+(i%2)*2,12,5,'#b7aa91');
}
// player shadow + robe
let px=s.x,py=s.y;rect(px-9,py+15,20,5,'#35513f');
let walking=(Math.abs(keys.x)+Math.abs(keys.y))>0.08,step=walking?Math.sin(walkFrame)*3:0;
rect(px-7,py-13,16,25,'#294c79');rect(px-9,py-7,20,8,'#3d6ea0');
rect(px-6,py-24,14,13,'#f0c49a');rect(px-7,py-27,16,6,'#272b38');rect(px-9,py-31,19,5,'#b78d53');
rect(px+(facing<0?-8:4),py-5,5,18,'#d6b46f');
rect(px-6+step,py+11,5,8,'#302e39');rect(px+3-step,py+11,5,8,'#302e39');
rect(px-10-step,py-3,4,11,'#294c79');rect(px+6+step,py-3,4,11,'#294c79');
// light specks
for(let i=0;i<12;i++){let x=(i*67+22)%720,y=(i*53+20)%420;rect(x,y,2,2,'#f5e7a4');}
if(enemy){rect(570,300,22,18,'#776c54');rect(575,286,12,15,'#8d8061');rect(574,291,3,3,'#f2cf77');rect(585,291,3,3,'#f2cf77');rect(555,278,54,5,'#26343a');rect(556,279,Math.max(0,52*enemy.hp/enemy.maxHp),3,'#d86d68');}
}
function move(dx,dy){
  if(Math.abs(dx)>0.05)facing=dx<0?-1:1;
  const oldX=s.x,oldY=s.y;
  s.x=Math.max(22,Math.min(698,s.x+dx));s.y=Math.max(35,Math.min(398,s.y+dy));
  const travelled=Math.hypot(s.x-oldX,s.y-oldY);
  if(travelled>0){
    walkFrame+=0.45;stepDistance+=travelled;
    const gained=Math.floor(stepDistance/18);
    if(gained>0){const before=s.steps;s.steps+=gained;stepDistance%=18;if(before<20&&s.steps>=20){log('Bạn đã hoàn thành mục tiêu khám phá đầu tiên.');render();}}
    if(++moveSaveTicks>=18){moveSaveTicks=0;save();}
  }
  draw();
}
function loop(t){if(t-last>55){if(keys.x||keys.y){const len=Math.hypot(keys.x,keys.y)||1;move(keys.x/len*3,keys.y/len*3);}last=t;}requestAnimationFrame(loop);}requestAnimationFrame(loop);
// Joystick cảm ứng ổn định cho Android bằng Pointer Events + pointer capture.
const base=$('joyBase'),knob=$('joyKnob');let joyId=null;
function joyMove(e){if(joyId!==e.pointerId)return;const r=base.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const max=Math.max(12,(r.width-42)/2),len=Math.hypot(dx,dy)||1;if(len>max){dx=dx/len*max;dy=dy/len*max;}knob.style.transform=`translate(${dx}px,${dy}px)`;keys.x=Math.abs(dx)<4?0:dx/max;keys.y=Math.abs(dy)<4?0:dy/max;}
function joyEnd(e){if(joyId===null||e.pointerId!==joyId)return;joyId=null;keys={x:0,y:0};knob.style.transform='translate(0,0)';}
base.addEventListener('pointerdown',e=>{if(joyId!==null)return;joyId=e.pointerId;try{base.setPointerCapture(joyId);}catch{}joyMove(e);});
base.addEventListener('pointermove',joyMove);base.addEventListener('pointerup',joyEnd);base.addEventListener('pointercancel',joyEnd);base.addEventListener('lostpointercapture',joyEnd);
// Tắt kéo trực tiếp trên canvas: movementX/Y không đáng tin cậy trên màn hình cảm ứng.
$('cultivateBtn').addEventListener('click',()=>{addXP(12);s.hp=Math.min(100,s.hp+3);$('activity').textContent='Bạn tĩnh tâm hấp thu linh khí. Tu vi tăng 12 điểm.';log('Vận công tu luyện: +12 tu vi.');render();});
$('attackBtn').addEventListener('click',()=>{if(!enemy){enemy={hp:45,maxHp:45};toast('Một linh thú nhỏ xuất hiện!');$('activity').textContent='Linh thú đã xuất hiện. Dùng pháp thuật nhiều lần để hoàn thành thử thách.';log('Bạn phát hiện một linh thú nhỏ.');render();draw();return;}if(attackCooldown>0)return;attackCooldown=1;setTimeout(()=>{attackCooldown=0;},450);s.casts++;enemy.hp=Math.max(0,enemy.hp-18);s.hp=Math.max(0,s.hp-4);if(enemy.hp<=0){enemy=null;s.gold+=8;addXP(18);addItem('Linh thảo','Nguyên liệu hồi phục',1);toast('Thử thách hoàn thành · +8 linh thạch');$('activity').textContent='Bạn đã vượt qua linh thú và nhận được phần thưởng.';log('Bạn vượt qua thử thách linh thú: +18 tu vi, +8 linh thạch.');}else{toast(`Pháp thuật trúng đích · Linh thú còn ${enemy.hp} HP`);$('activity').textContent=`Bạn thi triển pháp thuật. Linh thú còn ${enemy.hp}/${enemy.maxHp} HP.`;log(`Bạn dùng pháp thuật. Linh thú còn ${enemy.hp} HP.`);}if(s.hp<=0){s.hp=30;toast('Bạn kiệt sức và được đưa về điểm an toàn.');log('Bạn nghỉ ngơi tại điểm an toàn, sinh lực hồi lại 30.');}render();draw();});
$('interactBtn').addEventListener('click',()=>{
  if(s.area===0 && Math.hypot(s.x-289,s.y-174)<105){
    if(!npcTalked){npcTalked=true;s.npcTalked=true;toast('Đạo trưởng: Hãy ghé Linh Thảo Cốc tìm linh thảo.');log('Đạo trưởng Thanh Vân giao nhiệm vụ tìm 3 linh thảo.');}
    else{toast('Đạo trưởng: Tu luyện cần kiên trì.');log('Bạn trò chuyện với Đạo trưởng Thanh Vân.');}
  }else if(s.area===1){
    s.herbs++;addItem('Linh thảo','Nguyên liệu hồi phục',1);toast('Nhặt được 1 linh thảo');log('Bạn thu thập được một linh thảo.');
    if(s.herbs>=3 && npcTalked && !s.herbQuestRewarded){s.herbQuestRewarded=true;s.gold+=20;addXP(25);toast('Hoàn thành nhiệm vụ · +20 linh thạch');log('Hoàn thành nhiệm vụ linh thảo: +20 linh thạch, +25 tu vi.');}
  }else{toast('Không có vật thể cần tương tác gần đây');log('Bạn quan sát cảnh vật xung quanh.');}
  render();draw();
});
$('soundBtn').disabled=true;
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.content:not(.journal)').forEach(p=>p.classList.toggle('hidden',p.id!==b.dataset.tab));}));
document.addEventListener('click',e=>{let a=e.target.closest('[data-area]');if(a){s.area=Number(a.dataset.area);s.x=360;s.y=250;enemy=false;log('Bạn đã đến '+areas[s.area].name+'.');render();draw();}let u=e.target.closest('[data-use]');if(u){let it=s.items[Number(u.dataset.use)];if(it&&it.qty>0){it.qty--;s.hp=Math.min(100,s.hp+30);log('Dùng linh thảo: sinh lực hồi phục.');render();}}});
$('renameBtn').addEventListener('click',()=>{let n=prompt('Nhập đạo hiệu mới:',s.name);if(n&&n.trim()){s.name=n.trim().slice(0,18);render();log('Đạo hiệu đã đổi thành '+s.name+'.');}});
render();draw();save();if(!s.logs.length)log('Bắt đầu hành trình tại Thanh Vân Sơn.');window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')save();});
})();
