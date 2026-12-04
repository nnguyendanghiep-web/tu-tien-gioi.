'use strict';
const $ = id => document.getElementById(id);
const realms = [
  {name:"Luyện Khí",steps:9,need:100},{name:"Trúc Cơ",steps:9,need:250},
  {name:"Kim Đan",steps:9,need:500},{name:"Nguyên Anh",steps:9,need:900},
  {name:"Hóa Thần",steps:9,need:1500},{name:"Luyện Hư",steps:9,need:2400},
  {name:"Hợp Thể",steps:9,need:3600},{name:"Đại Thừa",steps:9,need:5200},
  {name:"Độ Kiếp",steps:1,need:8000}
];
const fresh = {
 name:"Vô Danh",realm:0,stage:1,level:1,hp:100,maxHp:100,qi:0,xp:0,
 stones:10,power:5,place:"Thanh Vân Sơn",potions:2,monsters:0,
 loot:{fang:0,herb:0},enemy:{name:"Linh Lang",emoji:"🐺",rank:"Yêu thú",hp:40,maxHp:40,attack:5,boss:false}
};
let s;
try{s={...fresh,...JSON.parse(localStorage.getItem("tutien_save")||"{}")};s.loot={...fresh.loot,...(s.loot||{})};s.enemy={...fresh.enemy,...(s.enemy||{})}}
catch(e){s={...fresh,loot:{...fresh.loot},enemy:{...fresh.enemy}}}
function save(){localStorage.setItem("tutien_save",JSON.stringify(s));$("saveState").textContent="Đã lưu";setTimeout(()=>$("saveState").textContent="Tự lưu",1200)}
function realmText(){return `${realms[s.realm].name} tầng ${s.stage}`}
let playerPos = {x:45,y:0};
function movePlayer(dir){
 const step=5;
 if(dir==="left")playerPos.x=Math.max(3,playerPos.x-step);
 if(dir==="right")playerPos.x=Math.min(88,playerPos.x+step);
 if(dir==="up")playerPos.y=Math.max(-18,playerPos.y-step);
 if(dir==="down")playerPos.y=Math.min(0,playerPos.y+step);
 const p=document.querySelector(".player");
 if(p){p.style.left=playerPos.x+"%";p.style.bottom=(35+playerPos.y)+"px";}
}
document.querySelectorAll("[data-move]").forEach(b=>{
 const run=()=>movePlayer(b.dataset.move);
 b.addEventListener("click",run);
});
document.addEventListener("keydown",e=>{
 const keys={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"};
 if(keys[e.key]){e.preventDefault();movePlayer(keys[e.key]);}
});
function render(){
 $("playerName").textContent=s.name;$("realmName").textContent=realmText();
 $("hpText").textContent=`${s.hp} / ${s.maxHp}`;$("qiText").textContent=`${s.qi} / 100`;$("xpText").textContent=`${s.xp} / ${realms[s.realm].need}`;
 $("hpBar").style.width=(s.hp/s.maxHp*100)+"%";$("qiBar").style.width=s.qi+"%";$("xpBar").style.width=Math.min(100,s.xp/realms[s.realm].need*100)+"%";
 $("level").textContent=s.level;$("stones").textContent=s.stones;$("power").textContent=s.power;$("locationName").textContent=s.place;
 document.querySelectorAll(".location").forEach(b=>b.classList.toggle("selected",b.dataset.place===s.place));
 $("enemyName").textContent=s.enemy.name;$("enemyAvatar").textContent=s.enemy.emoji;
 $("enemyRank").textContent=(s.enemy.boss?"BOSS · ":"")+s.enemy.rank;
 $("enemyHpText").textContent=`${s.enemy.hp} / ${s.enemy.maxHp}`;
 $("enemyHpBar").style.width=Math.max(0,s.enemy.hp/s.enemy.maxHp*100)+"%";
 $("attackBtn").disabled=s.enemy.hp<=0||s.hp<=0;
 $("skillBtn").disabled=s.enemy.hp<=0||s.hp<=0||s.qi<20;
}
function say(t){$("notice").textContent=t}
function battleSay(t){$("battleLog").textContent=t}
function spawnEnemy(){
 const isBoss=s.place==="Động phủ cổ";
 const list=isBoss
  ? {name:"Thạch Giáp Cự Xà",emoji:"🐉",rank:"Boss bí cảnh",hp:150+Math.floor(s.monsters/5)*15,attack:13+Math.floor(s.monsters/5)*2,boss:true}
  : s.place==="Rừng Linh Thú"
   ? {name:"Hỏa Hồ",emoji:"🦊",rank:"Yêu thú",hp:65+Math.floor(s.monsters/4)*5,attack:8+Math.floor(s.monsters/4),boss:false}
   : {name:"Linh Lang",emoji:"🐺",rank:"Yêu thú",hp:40+Math.floor(s.monsters/5)*5,attack:5+Math.floor(s.monsters/5),boss:false};
 s.enemy={...list,maxHp:list.hp};render();save();
}
function enemyTurn(){
 if(s.enemy.hp<=0)return;
 const damage=Math.max(1,s.enemy.attack-Math.floor(s.power/8));
 s.hp=Math.max(0,s.hp-damage);
 if(s.hp===0)battleSay(`Bạn đã kiệt sức! Hãy dùng hồi phục HP trước khi tiếp tục.`);
 else battleSay(`${s.enemy.name} phản công, gây ${damage} sát thương. Cẩn thận!`);
}
function winBattle(){
 const e=s.enemy;
 s.monsters++;s.xp+=e.boss?80:25;s.level=Math.max(s.level,1+Math.floor(s.xp/100));
 s.stones+=e.boss?12:3;s.loot.fang+=e.boss?3:1;
 if(Math.random()<0.45)s.loot.herb++;
 s.qi=Math.min(100,s.qi+(e.boss?15:7));
 battleSay(`Chiến thắng ${e.name}! +${e.boss?12:3} linh thạch, +${e.boss?80:25} tu vi và nhận yêu thú nha.`);
 if(e.boss)say("Đã đánh bại Boss bí cảnh! Phần thưởng lớn đã được thêm vào túi.");
 else say("Đã đánh bại yêu thú. Hãy tiếp tục hành trình!");
 render();save();setTimeout(()=>{if(s.enemy.hp<=0)spawnEnemy()},700);
}
function playerAttack(multiplier=1,qiCost=0){
 if(s.hp<=0){battleSay("HP đã cạn. Hãy hồi phục trước khi chiến đấu.");return}
 if(s.enemy.hp<=0){battleSay("Đối thủ đã bị đánh bại.");return}
 if(s.qi<qiCost){battleSay("Không đủ linh khí để thi triển kỹ năng.");return}
 s.qi-=qiCost;
 const damage=Math.max(1,Math.floor((s.power+Math.floor(s.level/2))*multiplier));
 s.enemy.hp=Math.max(0,s.enemy.hp-damage);
 if(s.enemy.hp<=0){winBattle();return}
 battleSay(`Bạn gây ${damage} sát thương lên ${s.enemy.name}.`);
 enemyTurn();render();save();
}
$("attackBtn").onclick=()=>playerAttack(1,0);
$("skillBtn").onclick=()=>playerAttack(2.4,20);
$("cultivateBtn").onclick=()=>{
 const gain=s.place==="Thanh Vân Sơn"?12:s.place==="Rừng Linh Thú"?16:20;
 s.qi=Math.min(100,s.qi+gain);s.xp+=gain;s.level=Math.max(s.level,1+Math.floor(s.xp/100));
 say(`Vận công thành công! Nhận ${gain} linh khí và ${gain} tu vi.`);render();save();
};
$("breakBtn").onclick=()=>{
 const need=realms[s.realm].need;
 if(s.qi<100||s.xp<need){say(`Chưa đủ điều kiện. Cần 100 linh khí và ${need} tu vi để đột phá.`);return}
 if(s.realm===realms.length-1&&s.stage===realms[s.realm].steps){say("Đạo hữu đã đạt cảnh giới tối cao trong phiên bản này!");return}
 s.qi-=100;s.xp-=need;
 if(s.stage<realms[s.realm].steps)s.stage++;else{s.realm++;s.stage=1}
 s.maxHp+=20;s.hp=s.maxHp;s.power+=5;
 say(`Đột phá thành công! Đạt ${realmText()}. Sức mạnh tăng lên!`);render();save();
};
$("restBtn").onclick=()=>{
 if(s.stones<2){say("Không đủ 2 linh thạch để hồi phục.");return}
 s.stones-=2;s.hp=Math.min(s.maxHp,s.hp+35);say("Dùng 2 linh thạch hồi phục tối đa 35 HP.");render();save();
};
$("renameBtn").onclick=()=>{const n=prompt("Nhập đạo hiệu mới:",s.name);if(n&&n.trim()){s.name=n.trim().slice(0,18);render();save();say("Đã đổi đạo hiệu.")}};
document.querySelectorAll(".location").forEach(b=>b.onclick=()=>{
 const p=b.dataset.place;
 if(p==="Động phủ cổ"&&s.realm<1){say("Cần đạt Trúc Cơ mới có thể vào Động phủ cổ.");return}
 s.place=p;spawnEnemy();render();save();say(`Đã di chuyển đến ${p}.`);
});
function modal(title,html){$("modalTitle").textContent=title;$("modalBody").innerHTML=html;$("modal").classList.remove("hidden")}
$("closeModal").onclick=()=>$("modal").classList.add("hidden");
$("modal").onclick=e=>{if(e.target===$("modal"))$("modal").classList.add("hidden")};
$("homeNav").onclick=()=>{window.scrollTo({top:0,behavior:"smooth"});document.querySelectorAll(".bottom-nav button").forEach(b=>b.classList.remove("active"));$("homeNav").classList.add("active");};
$("characterBtn").onclick=()=>{document.querySelectorAll(".bottom-nav button").forEach(b=>b.classList.remove("active"));$("characterBtn").classList.add("active");modal("Thông tin nhân vật",`<p>Đạo hiệu: <b>${s.name}</b></p><p>Cảnh giới: <b>${realmText()}</b></p><p>Cấp nhân vật: <b>${s.level}</b></p><p>Sức mạnh: <b>${s.power}</b></p><p>HP: <b>${s.hp} / ${s.maxHp}</b></p><p>Yêu thú đã đánh bại: <b>${s.monsters}</b></p>`);};
$("bagBtn").onclick=()=>{document.querySelectorAll(".bottom-nav button").forEach(b=>b.classList.remove("active"));$("bagBtn").classList.add("active");modal("Túi đồ",`<p>💎 Linh thạch: <b>${s.stones}</b></p><p>🧪 Đan dược hồi phục: <b>${s.potions}</b></p><p>🦴 Yêu thú nha: <b>${s.loot.fang}</b></p><p>🌿 Linh thảo: <b>${s.loot.herb}</b></p><small>Vật phẩm sẽ được dùng trong hệ thống chế tạo ở bản cập nhật sau.</small>`);};
$("questBtn").onclick=()=>{document.querySelectorAll(".bottom-nav button").forEach(b=>b.classList.remove("active"));$("questBtn").classList.add("active");modal("Nhiệm vụ",`<p>📜 <b>Con đường tu tiên</b></p><p>Đánh bại 3 yêu thú.</p><p>Tiến độ: <b>${Math.min(3,s.monsters)} / 3</b></p><p>Phần thưởng: 10 linh thạch.</p>${s.monsters>=3?'<button id="claimReward" class="main-btn">Nhận thưởng</button>':'<small>Hãy tìm yêu thú và chiến đấu.</small>'}`);};
document.addEventListener("click",e=>{if(e.target&&e.target.id==="claimReward"){s.stones+=10;s.monsters-=3;save();render();$("modal").classList.add("hidden");say("Hoàn thành nhiệm vụ! Nhận 10 linh thạch.");}});
render();save();
