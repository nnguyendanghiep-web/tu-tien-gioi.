'use strict';
const $=id=>document.getElementById(id);
const REALMS=['Phàm Nhân','Luyện Khí','Trúc Cơ','Kim Đan','Nguyên Anh','Hóa Thần','Luyện Hư','Đại Thừa','Độ Kiếp'];
const LOCATIONS=[
 {id:'mountain',name:'Thanh Vân Sơn',level:1,desc:'Khu vực an toàn, thích hợp tu luyện.'},
 {id:'forest',name:'Linh Thú Sâm Lâm',level:2,desc:'Rừng sâu có yêu thú và linh thảo.'},
 {id:'cave',name:'Hàn Băng Bí Cảnh',level:4,desc:'Bí cảnh nguy hiểm, phần thưởng tốt.'}
];
const DEFAULT={name:'Vô Danh',level:1,realm:0,xp:0,totalXp:0,gold:30,hp:100,maxHp:100,herbs:3,potions:1,attack:12,defense:2,kills:0,steps:0,area:'mountain',questClaimed:{},inventory:{'Linh thảo':3,'Hồi huyết đan':1},root:'Trung phẩm',method:0,cultivationCount:0,lastSeen:Date.now()};
let data=load(),player={x:320,y:185},enemy=null,logLines=[],sound=false,lastMove=0;
const METHODS=[{name:'Tĩnh Tâm Quyết',bonus:0,desc:'Ổn định, dễ tu luyện'},{name:'Thanh Tâm Công',bonus:6,desc:'Tăng hiệu quả hấp thu linh khí'},{name:'Tụ Linh Chân Kinh',bonus:12,desc:'Hiệu quả cao, cần tập trung'}];
function load(){try{const old=JSON.parse(localStorage.getItem('tutien_save')||'{}');return {...DEFAULT,...old,questClaimed:{...DEFAULT.questClaimed,...(old.questClaimed||{})},inventory:{...DEFAULT.inventory,...(old.inventory||{})},totalXp:old.totalXp??old.xp??0};}catch{return {...DEFAULT};}}
function save(){data.lastSeen=Date.now();localStorage.setItem('tutien_save',JSON.stringify(data));render();}
function log(s){logLines.unshift(s);logLines=logLines.slice(0,14);$('log').innerHTML=logLines.map(x=>'<div>• '+escapeHtml(x)+'</div>').join('');}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function needXp(){return data.level*100;}
function render(){
 $('playerName').textContent=data.name;$('realm').textContent=REALMS[data.realm];$('level').textContent=data.level;$('gold').textContent=data.gold;
 $('hpText').textContent=data.hp+'/'+data.maxHp;$('hpBar').style.width=(100*data.hp/data.maxHp)+'%';
 $('xpText').textContent=data.xp+'/'+needXp();$('xpBar').style.width=(100*data.xp/needXp())+'%';
 $('methodName').textContent=METHODS[data.method||0].name;$('methodDesc').textContent=METHODS[data.method||0].desc;$('cultivateCount').textContent=data.cultivationCount||0;
 $('areaName').textContent=LOCATIONS.find(x=>x.id===data.area).name;$('coords').textContent='Bước chân: '+data.steps;
 $('enemyStatus').textContent=enemy?'Yêu thú xuất hiện!':'Không có địch';
 $('characterInfo').innerHTML=[
 ['Đạo hiệu',data.name],['Cảnh giới',REALMS[data.realm]],['Cấp độ',data.level],['Tu vi hiện tại',data.xp+'/'+needXp()],['Tổng tu vi tích lũy',data.totalXp],['Căn cốt',data.root||'Trung phẩm'],['Tâm pháp',METHODS[data.method||0].name],['Sinh lực',data.hp+'/'+data.maxHp],['Công kích',data.attack],['Phòng ngự',data.defense],['Số lần tu luyện',data.cultivationCount||0],['Yêu thú đã hạ',data.kills]
 ].map(([a,b])=>`<div class="row"><span>${a}</span><b>${b}</b></div>`).join('');
 renderInventory();renderQuests();renderLocations();
}
function gainXp(n){data.xp+=n;data.totalXp=(data.totalXp||0)+n;let leveled=false;while(data.totalXp>=data.level*120){data.totalXp-=data.level*120;data.level++;data.maxHp+=8;data.hp=Math.min(data.maxHp,data.hp+8);data.attack+=1;leveled=true;}log('Nhận '+n+' điểm tu vi.');if(leveled)log('Đột phá cấp độ '+data.level+'! Sinh lực và công kích tăng.');}
function cultivate(){let method=METHODS[data.method||0],rootBonus=data.root==='Thiên phẩm'?8:data.root==='Thượng phẩm'?5:data.root==='Trung phẩm'?2:0;let n=18+Math.floor(Math.random()*13)+method.bonus+rootBonus;data.cultivationCount=(data.cultivationCount||0)+1;gainXp(n);$('cultivationInfo').textContent='Vận hành '+method.name+', hấp thu được '+n+' tu vi. Đã tu luyện '+data.cultivationCount+' lần.';save();}
function changeMethod(){data.method=((data.method||0)+1)%METHODS.length;log('Đổi tâm pháp: '+METHODS[data.method].name+'.');$('cultivationInfo').textContent='Đã chuyển sang '+METHODS[data.method].name+' — '+METHODS[data.method].desc+'.';save();}
function breakthrough(){
 if(data.realm>=REALMS.length-1){log('Bạn đã đạt cảnh giới tối cao.');return;}
 let req=needXp();
 if(data.xp<req){log('Tu vi chưa đủ. Cần '+req+' điểm để đột phá.');return;}
 data.xp-=req;data.realm++;data.maxHp+=25;data.hp=data.maxHp;data.attack+=4;data.defense+=2;
 log('Đột phá thành công: '+REALMS[data.realm]+'!');save();
}
function heal(){
 if(data.hp>=data.maxHp){log('Sinh lực hiện đã đầy.');return;}
 if(data.herbs<=0 && (data.inventory['Hồi huyết đan']||0)<=0){log('Không có linh thảo hoặc hồi huyết đan.');return;}
 if((data.inventory['Hồi huyết đan']||0)>0){data.inventory['Hồi huyết đan']--;data.hp=Math.min(data.maxHp,data.hp+55);log('Dùng Hồi huyết đan, hồi 55 sinh lực.');}
 else{data.herbs--;data.hp=Math.min(data.maxHp,data.hp+25);log('Dùng linh thảo, hồi 25 sinh lực.');}
 save();
}
function renderInventory(){
 const entries=Object.entries(data.inventory);
 $('inventoryList').innerHTML=entries.length?entries.map(([name,count])=>`<div class="item"><div><b>${escapeHtml(name)}</b><small>Số lượng: ${count}</small></div>${name==='Hồi huyết đan'&&count>0?'<button data-use-potion>Dùng</button>':''}</div>`).join(''):'<p class="muted">Túi đồ trống.</p>';
 $('inventoryList').querySelectorAll('[data-use-potion]').forEach(b=>b.onclick=heal);
}
function renderQuests(){
 let q=[['cultivate','Tĩnh tâm tu luyện','Tu luyện 5 lần',Math.min(data.questCult||0,5),5,30],['walk','Khám phá sơn môn','Di chuyển 20 bước',Math.min(data.steps,20),20,25],['hunt','Trừ yêu vệ đạo','Đánh bại 3 yêu thú',Math.min(data.kills,3),3,60]];
 $('questList').innerHTML=q.map(([id,title,desc,progress,total,reward])=>`<div class="quest"><b>${title}</b><p>${desc} · ${progress}/${total}</p><button data-quest="${id}" ${progress<total||data.questClaimed[id]?'disabled':''}>${data.questClaimed[id]?'Đã nhận':`Nhận ${reward} linh thạch`}</button></div>`).join('');
 $('questList').querySelectorAll('[data-quest]').forEach(b=>b.onclick=()=>{let id=b.dataset.quest;if(data.questClaimed[id])return;let qdata={cultivate:[data.questCult||0,5,30],walk:[data.steps,20,25],hunt:[data.kills,3,60]}[id];if(qdata[0]>=qdata[1]){data.questClaimed[id]=true;data.gold+=qdata[2];log('Hoàn thành nhiệm vụ, nhận '+qdata[2]+' linh thạch.');save();}});
}
function renderLocations(){
 $('locations').innerHTML=LOCATIONS.map(l=>`<div class="location"><div><b>${l.name}</b><small style="display:block;color:#b4c2c8">Đề xuất cấp ${l.level} · ${l.desc}</small></div><button data-area="${l.id}" ${data.level<l.level?'disabled':''}>Đến đây</button></div>`).join('');
 $('locations').querySelectorAll('[data-area]').forEach(b=>b.onclick=()=>changeArea(b.dataset.area));
}
function changeArea(id){data.area=id;player={x:320,y:185};enemy=null;log('Bạn đã tiến vào '+LOCATIONS.find(l=>l.id===id).name+'.');save();spawnEnemy();}
function spawnEnemy(){
 if(data.area==='mountain')return;
 let names=data.area==='forest'?['Linh Miêu','Mộc Yêu','Sơn Lang']:['Băng Hồ','Hàn Băng Xà','Băng Ma'];
 enemy={name:names[Math.floor(Math.random()*names.length)],hp:data.area==='forest'?45:100,max:data.area==='forest'?45:100,atk:data.area==='forest'?8:16};
 render();
}
function attack(){
 if(data.area==='mountain'){log('Khu vực an toàn, hãy đến rừng để tìm yêu thú.');return;}
 if(!enemy)spawnEnemy();
 if(!enemy)return;
 let dmg=Math.max(1,data.attack+Math.floor(Math.random()*8));
 enemy.hp-=dmg;log('Bạn tấn công '+enemy.name+', gây '+dmg+' sát thương.');
 if(enemy.hp<=0){let reward=12+Math.floor(Math.random()*15);data.gold+=reward;data.kills++;gainXp(35);data.inventory['Linh thảo']=(data.inventory['Linh thảo']||0)+1;enemy=null;log('Đã đánh bại yêu thú! Nhận '+reward+' linh thạch và 1 linh thảo.');}
 else{let taken=Math.max(1,enemy.atk-data.defense);data.hp=Math.max(0,data.hp-taken);log(enemy.name+' phản kích, bạn mất '+taken+' sinh lực.');if(data.hp===0){data.hp=Math.ceil(data.maxHp*.5);data.gold=Math.max(0,data.gold-5);player={x:320,y:185};log('Bạn được đưa về điểm an toàn, mất 5 linh thạch.');}}
 save();
}
function interact(){if(data.area==='mountain'){data.inventory['Linh thảo']=(data.inventory['Linh thảo']||0)+1;log('Bạn tìm thấy một nhánh linh thảo.');}else if(!enemy){spawnEnemy();log('Bạn nghe thấy tiếng động trong bụi cây...');}else{log('Yêu thú '+enemy.name+' đang chặn đường! Hãy chiến đấu.');}save();}
function move(dir){
 let now=Date.now();if(now-lastMove<110)return;lastMove=now;
 const step=14,dx=dir==='left'?-step:dir==='right'?step:0,dy=dir==='up'?-step:dir==='down'?step:0;
 player.x=Math.max(18,Math.min(622,player.x+dx));player.y=Math.max(22,Math.min(338,player.y+dy));
 data.steps++;if(data.steps%5===0)log('Bạn tiếp tục khám phá vùng đất.');
 if(data.area!=='mountain'&&!enemy&&Math.random()<.13)spawnEnemy();
 save();
}
document.querySelectorAll('[data-move]').forEach(b=>{
 const dir=b.dataset.move;b.addEventListener('pointerdown',e=>{e.preventDefault();move(dir);});
});
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{
 document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));
 document.querySelectorAll('.tabpage').forEach(x=>x.classList.toggle('hidden',x.id!==b.dataset.tab));
});
$('cultivateBtn').onclick=()=>{data.questCult=(data.questCult||0)+1;cultivate();};$('methodBtn').onclick=changeMethod;
$('breakBtn').onclick=breakthrough;$('healBtn').onclick=heal;$('attackBtn').onclick=attack;$('interactBtn').onclick=interact;
$('renameBtn').onclick=()=>{let n=prompt('Nhập đạo hiệu mới:',data.name);if(n&&n.trim()){data.name=n.trim().slice(0,18);save();log('Đạo hiệu đã thay đổi.');}};
$('soundBtn').onclick=()=>{sound=!sound;$('soundBtn').textContent='Âm thanh: '+(sound?'ON':'OFF');log('Âm thanh giao diện '+(sound?'đã bật':'đã tắt')+'.');};
const canvas=$('world'),ctx=canvas.getContext('2d');
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function draw(){
 const forest=data.area!=='mountain';
 rect(0,0,640,360,forest?'#315d3e':'#527d4e');
 for(let y=0;y<360;y+=32)for(let x=0;x<640;x+=32)rect(x,y,32,32,((x+y)/32)%2?'#527d4e':(forest?'#386846':'#5a8653'));
 rect(0,148,640,60,'#b49b70');rect(286,0,65,360,'#b49b70');
 if(data.area==='cave'){rect(0,0,640,360,'#354b5d');rect(0,148,640,60,'#71818a');}
 // trees
 for(let i=0;i<18;i++){let x=(i*83+27)%625,y=(i*59+13)%345;if(Math.abs(y-178)<38||Math.abs(x-320)<42)continue;rect(x+10,y+15,9,19,'#65452d');rect(x,y,29,25,forest?'#173d2d':'#245b36');rect(x+5,y-5,18,18,forest?'#286343':'#397b43');}
 // hut and gate in home
 if(data.area==='mountain'){rect(45,43,78,58,'#98633d');rect(36,32,96,20,'#71432f');rect(77,72,18,29,'#d3b17b');rect(285,125,70,10,'#65452e');rect(291,100,8,95,'#65452e');rect(342,100,8,95,'#65452e');}
 // path stones
 for(let i=0;i<7;i++)rect(25+i*90,175+(i%2)*6,22,8,'#d2c09a');
 // enemy sprite
 if(enemy){rect(430,158,23,22,'#7c2933');rect(435,150,14,12,'#9e4144');rect(434,157,4,4,'#ffe8a1');rect(445,157,4,4,'#ffe8a1');}
 // player
 let x=player.x,y=player.y;
 rect(x-9,y+10,18,17,'#29334c');rect(x-7,y-7,14,17,'#e7bd91');rect(x-9,y-11,18,7,'#24243a');rect(x-3,y-16,6,7,'#e9d9b4');rect(x-8,y+26,7,5,'#e8ddc9');rect(x+2,y+26,7,5,'#e8ddc9');rect(x-4,y-1,3,3,'#171717');rect(x+2,y-1,3,3,'#171717');
 ctx.fillStyle='#fff1c6';ctx.font='12px system-ui';ctx.textAlign='center';ctx.fillText(data.name,x,y-23);
 if(enemy){ctx.fillStyle='#fff';ctx.font='12px system-ui';ctx.fillText(enemy.name,442,135);rect(415,118,55,5,'#202020');rect(415,118,55*enemy.hp/enemy.max,5,'#d84e4e');}
 requestAnimationFrame(draw);
}
render();log('Chào mừng đạo hữu đến với Tu Tiên Giới!');log('Hãy tu luyện, khám phá và trở nên mạnh mẽ.');draw();
setInterval(()=>{if(data.area==='mountain'){data.xp+=2;render();localStorage.setItem('tutien_save',JSON.stringify(data));}},10000);
