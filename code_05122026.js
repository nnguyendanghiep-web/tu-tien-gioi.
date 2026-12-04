'use strict';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const SAVE_KEY = "tienlo_realm_v3";

// Danh sách 3 kỹ năng
const skillList = [
    {
        id:0,
        name:"Quang Kích",
        cost:5,
        baseDamage:12,
        color:"#ffffff",
        unlockRealm:0,
        desc:"Chiêu quang sáng cơ bản của tu sĩ"
    },
    {
        id:1,
        name:"Lôi Phục",
        cost:15,
        baseDamage:25,
        color:"#73e0ff",
        unlockRealm:1,
        desc:"Sét bộc phát đánh vào kẻ địch"
    },
    {
        id:2,
        name:"Hỏa Vực",
        cost:30,
        baseDamage:45,
        color:"#ff6644",
        unlockRealm:2,
        desc:"Ngọn lửa hủy diệt bùng nổ"
    }
];

const realmNames = ["Phàm Nhân", "Luyện Khí", "Trúc Cơ", "Kim Đan", "Nguyên Anh"];

// Dữ liệu mặc định
const defaultData = {
    hp: 100,
    maxHp:100,
    energy:50,
    maxEnergy:50,
    level:1,
    xp:0,
    realm:0,
    power:10,
    defense:5,
    unlockedSkills: [0]
};

// Load dữ liệu
let saveData;
try{
    const raw = localStorage.getItem(SAVE_KEY);
    saveData = raw ? JSON.parse(raw) : {...defaultData};
}catch(e){
    saveData = {...defaultData};
}

// Biến trạng thái chiến đấu
let monster = null;
let flashScreen = {active:false, color:"#fff", alpha:0};
let monsterHurt = false;

// Hàm sleep cho hoạt ảnh
function sleep(ms){
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Lưu dữ liệu
function saveGame(){
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
}

// Thêm log
function addLog(text){
    const logDiv = document.getElementById("log");
    const p = document.createElement("p");
    p.textContent = text;
    logDiv.prepend(p);
    while(logDiv.children.length > 8) logDiv.lastChild.remove();
}

// Cập nhật giao diện văn bản
function updateUI(){
    document.getElementById("hpText").textContent = saveData.hp;
    document.getElementById("maxHpText").textContent = saveData.maxHp;
    document.getElementById("energyText").textContent = saveData.energy;
    document.getElementById("maxEnergyText").textContent = saveData.maxEnergy;
    document.getElementById("levelText").textContent = saveData.level;
    document.getElementById("xpText").textContent = saveData.xp;
    document.getElementById("enemyStatus").textContent = monster ? `HP: ${monster.hp}/${monster.maxHp}` : "Chưa xuất hiện";

    // Cập nhật tên nút kỹ năng
    skillList.forEach((sk, idx)=>{
        const btn = document.getElementById(`skill${idx}Btn`);
        const isUnlock = saveData.unlockedSkills.includes(sk.id);
        btn.textContent = `${sk.name} ${isUnlock ? "✅ Mở khóa" : "🔒 Khóa"}`;
    })
}

// Vẽ canvas
function draw(){
    ctx.clearRect(0,0,canvas.width, canvas.height);
    // Nền rừng
    ctx.fillStyle = "#205035";
    ctx.fillRect(0,0,canvas.width, canvas.height);

    // Vẽ nhân vật
    ctx.fillStyle = "#ffdd55";
    ctx.fillRect(80, 160, 40,40);

    // Vẽ quái
    if(monster){
        ctx.fillStyle = monsterHurt ? "#ff4444" : "#8844aa";
        ctx.fillRect(580,160,40,40);
    }

    // Hiệu ứng màn hình nhấp nháy tung chiêu
    if(flashScreen.active){
        ctx.fillStyle = flashScreen.color;
        ctx.globalAlpha = flashScreen.alpha;
        ctx.fillRect(0,0,canvas.width, canvas.height);
        ctx.globalAlpha = 1;
    }
}

// Vòng lặp render liên tục
function renderLoop(){
    draw();
    requestAnimationFrame(renderLoop);
}

// Kiểm tra mở khóa kỹ năng khi lên cảnh giới
function checkUnlockSkill(){
    skillList.forEach(sk=>{
        if(sk.unlockRealm <= saveData.realm && !saveData.unlockedSkills.includes(sk.id)){
            saveData.unlockedSkills.push(sk.id);
            addLog(`🔓 Mở khóa kỹ năng mới: ${sk.name}`);
        }
    })
}

// Lên cấp
function gainXP(amount){
    saveData.xp += amount;
    while(saveData.xp >= 100){
        saveData.xp -= 100;
        saveData.level += 1;
        saveData.maxHp = 100 + (saveData.level - 1)*15;
        saveData.maxEnergy = 50 + (saveData.level -1)*8;
        saveData.power = 10 + (saveData.level -1)*3;
        saveData.defense = 5 + (saveData.level -1)*2;
        saveData.hp = saveData.maxHp;
        saveData.energy = saveData.maxEnergy;

        if(saveData.level >=5 && saveData.realm <1) saveData.realm = 1;
        if(saveData.level >=10 && saveData.realm <2) saveData.realm = 2;

        checkUnlockSkill();
        addLog(`⭐ Lên cấp ${saveData.level}, Cảnh giới: ${realmNames[saveData.realm]}`);
    }
    saveGame();
    updateUI();
}

// Gọi quái vật
document.getElementById("spawnMonsterBtn").addEventListener("click", ()=>{
    if(monster){
        addLog("⚠️ Quái đã xuất hiện rồi!");
        return;
    }
    monster = {
        hp:80,
        maxHp:80,
        damage:8
    };
    addLog("👹 Linh thú xuất hiện!");
    updateUI();
})

// Sử dụng kỹ năng
async function castSkill(skillId){
    const skill = skillList.find(s => s.id === skillId);
    if(!saveData.unlockedSkills.includes(skill.id)){
        addLog(`🔒 ${skill.name} chưa được mở khóa!`);
        return;
    }
    if(saveData.energy < skill.cost){
        addLog(`⚡ Năng lượng không đủ cho ${skill.name}`);
        return;
    }
    if(!monster){
        addLog("❌ Không có quái để tấn công!");
        return;
    }

    saveData.energy -= skill.cost;
    addLog(`✨ Bắt đầu tung chiêu ${skill.name}`);

    // Hoạt ảnh tung chiêu
    flashScreen = {active:true, color:skill.color, alpha:0.6};
    updateUI();
    await sleep(200);
    monsterHurt = true;
    updateUI();
    await sleep(200);
    flashScreen.active = false;
    monsterHurt = false;

    // Tính sát thương
    const totalDamage = skill.baseDamage + saveData.power;
    monster.hp -= totalDamage;
    addLog(`💥 ${skill.name} gây ${totalDamage} sát thương cho quái`);

    // Kiểm tra quái chết
    if(monster.hp <=0){
        monster = null;
        addLog("🎉 Đánh bại quái vật! Nhận 30 Tu Vi");
        gainXP(30);
        return;
    }

    // Quái phản công
    await sleep(400);
    const monsterDmg = Math.max(1, monster.damage - Math.floor(saveData.defense / 3));
    saveData.hp -= monsterDmg;
    addLog(`👹 Quái phản công gây ${monsterDmg} sát thương`);

    // Kiểm tra nhân vật chết
    if(saveData.hp <= 0){
        saveData.hp = saveData.maxHp;
        saveData.energy = saveData.maxEnergy;
        monster = null;
        addLog("💀 Bạn đã ngất đi, hồi sinh và quái biến mất!");
    }
    saveGame();
    updateUI();
}

// Gắn sự kiện cho các nút kỹ năng
document.getElementById("skill0Btn").addEventListener("click", ()=> castSkill(0));
document.getElementById("skill1Btn").addEventListener("click", ()=> castSkill(1));
document.getElementById("skill2Btn").addEventListener("click", ()=> castSkill(2));

// Nút test lên cấp
document.getElementById("levelUpTestBtn").addEventListener("click", ()=>{
    gainXP(100);
})

// Khởi động game
renderLoop();
updateUI();
addLog("✅ Game khởi động thành công!");
