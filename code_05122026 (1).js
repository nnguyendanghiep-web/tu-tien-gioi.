'use strict';
(() => {
    const $ = id => document.getElementById(id);
    const canvas = $('world');
    const ctx = canvas.getContext('2d');
    const SAVE = 'tienlo_pixel_save_v2'; // ĐỔI TÊN LƯU ĐỂ TRÁNH XUNG ĐỘT DỮ LIỆU CŨ

    const skillList = [
        { id: 0, name: "Pháp Thuật Cơ Bản", cost: 0, desc: "Pháp thuật căn bản của tu sĩ", unlockRealm: 0 },
        { id: 1, name: "Hồi Khí", cost: 20, desc: "Hấp thu linh khí hồi sinh lực", unlockRealm: 1 },
        { id: 2, name: "Lôi Kích", cost: 30, desc: "Tia lôi linh lực gây sát thương lớn", unlockRealm: 2 },
        { id: 3, name: "Kim Đan Bảo Thân", cost: 35, desc: "Lá chắn bảo vệ giảm sát thương", unlockRealm: 3 },
        { id: 4, name: "Nguyên Anh Trảm", cost: 45, desc: "Đòn công kích uy lực cực đại", unlockRealm: 4 }
    ];

    const realms = ['Phàm Nhân', 'Luyện Khí', 'Trúc Cơ', 'Kim Đan', 'Nguyên Anh'];
    const areas = [
        { name: 'Thanh Vân Sơn', short: 'Thanh Vân', weather: '☀ Trời quang', desc: 'Khu vực an toàn' },
        { name: 'Linh Thảo Cốc', short: 'Linh Thảo', weather: '☁ Sương mỏng', desc: 'Thung lũng linh khí' },
        { name: 'Tĩnh Tâm Hồ', short: 'Tĩnh Tâm', weather: '✧ Linh quang', desc: 'Hồ nước tĩnh lặng' }
    ];

    const defaults = {
        name: 'Vô Danh',
        level: 1,
        realm: 0,
        xp: 0,
        hp: 100,
        maxHp: 100,
        gold: 30,
        power: 10,
        defense: 5,
        energy: 50,
        maxEnergy: 50,
        x: 360,
        y: 250,
        area: 0,
        herbs: 0,
        stones: 0,
        steps: 0,
        casts: 0,
        questHerbAccepted: false,
        questHerbCompleted: false,
        skillsUnlocked: [0],
        shieldActive: false,
        items: [
            { name: 'Linh thảo', desc: 'Nguyên liệu hồi phục', qty: 2 },
            { name: 'Linh thạch', desc: 'Tiền tệ tu tiên', qty: 30 }
        ],
        logs: []
    };

    let s;
    try {
        const saved = JSON.parse(localStorage.getItem(SAVE) || '{}');
        s = { ...defaults, ...saved };
    } catch (e) {
        s = { ...defaults };
    }

    if (s.questHerbAccepted === undefined) s.questHerbAccepted = false;
    if (s.questHerbCompleted === undefined) s.questHerbCompleted = false;
    if (s.skillsUnlocked === undefined) s.skillsUnlocked = [0];
    if (s.shieldActive === undefined) s.shieldActive = false;

    s.level = Math.max(1, Number(s.level) || 1);
    s.realm = Math.max(0, Math.min(4, Number(s.realm) || 0));
    s.xp = Math.max(0, Math.min(99, Number(s.xp) || 0));
    s.hp = Math.max(0, Math.min(s.maxHp, Number(s.hp) || s.maxHp));
    s.gold = Math.max(0, Number(s.gold) || 0);
    s.area = Math.max(0, Math.min(2, Number(s.area) || 0));
    s.x = Math.max(22, Math.min(698, Number(s.x) || 360));
    s.y = Math.max(35, Math.min(398, Number(s.y) || 250));
    s.items = Array.isArray(s.items) ? s.items.filter(i => i && typeof i.name === 'string').map(i => ({
        name: i.name,
        desc: String(i.desc || ''),
        qty: Math.max(0, Number(i.qty) || 0)
    })) : defaults.items.map(i => ({ ...i }));
    s.logs = Array.isArray(s.logs) ? s.logs.filter(v => typeof v === 'string').slice(0, 12) : [];

    let enemy = null;
    let toastTimer = 0;

    function save() {
        try {
            localStorage.setItem(SAVE, JSON.stringify(s));
        } catch (e) {
            console.warn('Không thể lưu tiến trình', e);
        }
    }

    function toast(t) {
        $('toast').textContent = t;
        $('toast').classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => $('toast').classList.remove('show'), 1800);
    }

    function log(t) {
        s.logs.unshift(t);
        s.logs = s.logs.slice(0, 12);
        $('log').innerHTML = s.logs.map(v => `<div>✧ ${v}</div>`).join('');
        save();
    }

    function addXP(n) {
        s.xp += n;
        while (s.xp >= 100) {
            s.xp -= 100;
            s.level++;
            s.maxHp = 100 + (s.level - 1) * 15;
            s.maxEnergy = 50 + (s.level - 1) * 8;
            s.power = 10 + (s.level - 1) * 3;
            s.defense = 5 + (s.level - 1) * 2;
            s.hp = s.maxHp;
            s.energy = s.maxEnergy;

            if (s.level >= 5 && s.realm < 1) {
                s.realm = 1;
                log('Đột phá cảnh giới: Luyện Khí!');
            }
            if (s.level >= 10 && s.realm < 2) {
                s.realm = 2;
                log('Đột phá cảnh giới: Trúc Cơ!');
            }
            if (s.level >= 15 && s.realm < 3) {
                s.realm = 3;
                log('Đột phá cảnh giới: Kim Đan!');
            }
            if (s.level >= 20 && s.realm < 4) {
                s.realm = 4;
                log('Đột phá cảnh giới: Nguyên Anh!');
            }

            skillList.forEach(sk => {
                if (sk.unlockRealm <= s.realm && !s.skillsUnlocked.includes(sk.id)) {
                    s.skillsUnlocked.push(sk.id);
                    toast(`🔓 Mở khóa kỹ năng mới: ${sk.name}`);
                    log(`🔓 Mở khóa kỹ năng mới: ${sk.name}`);
                }
            })
            log('✨ Đạt cấp ' + s.level + '. Tu vi tiến thêm một bước!');
        }
        render();
        save();
    }

    function render() {
        $('playerName').textContent = s.name;
        $('realm').textContent = realms[Math.min(s.realm, 4)] + ' · Tầng ' + s.level;
        $('hpText').textContent = s.hp + '/' + s.maxHp;
        $('xpText').textContent = s.xp + '/100';
        $('energyText').textContent = s.energy + '/' + s.maxEnergy;
        $('gold').textContent = s.gold;
        $('hpBar').style.width = (s.hp / s.maxHp * 100) + '%';
        $('xpBar').style.width = (s.xp / 100 * 100) + '%';
        $('energyBar').style.width = (s.energy / s.maxEnergy * 100) + '%';
        $('areaName').textContent = areas[s.area].name;
        $('weather').textContent = areas[s.area].weather;
        $('coords').textContent = areas[s.area].desc;
        $('enemyStatus').textContent = enemy ? `Linh thú · ${enemy.hp}/${enemy.maxHp} HP` : 'Không có thử thách gần đây';

        $('characterInfo').innerHTML = [
            ['Đạo hiệu', s.name],
            ['Cảnh giới', realms[Math.min(s.realm, 4)]],
            ['Cấp độ', s.level],
            ['Tu vi', s.xp + '/100'],
            ['Sinh lực', s.hp + '/' + s.maxHp],
            ['Năng lượng', s.energy + '/' + s.maxEnergy],
            ['Sát thương', s.power],
            ['Phòng ngự', s.defense],
            ['Linh thạch', s.gold]
        ].map(a => `<div class="info"><small>${a[0]}</small><b>${a[1]}</b></div>`).join('');

        $('inventoryList').innerHTML = s.items.map(it =>
            `<div class="item"><b>${it.name} ×${it.qty}</b><small>${it.desc}</small></div>`
        ).join('');

        $('skillList').innerHTML = skillList.map(sk => {
            const unlocked = s.skillsUnlocked.includes(sk.id);
            return `<div class="item">
                <div>
                    <b>${sk.name} ${unlocked ? '✅' : '🔒'}</b>
                    <small>Năng lượng: ${sk.cost} | ${sk.desc}</small>
                </div>
            </div>`
        }).join('');

        $('questList').innerHTML = `
            <div class="quest">
                <b>① Khám phá Thanh Vân</b>
                <p>Di chuyển 20 bước (${Math.min(s.steps,20)}/20)</p>
                <span>${s.steps>=20?'✓ Hoàn thành':'🔄 Đang thực hiện'}</span>
            </div>
            <div class="quest">
                <b>② Tích lũy tu vi</b>
                <p>Đạt 100 điểm tu vi tổng cộng (cấp ${s.level})</p>
                <span>${s.level>1?'✓ Hoàn thành':'🔄 Đang thực hiện'}</span>
            </div>
            <div class="quest">
                <b>③ Ghé thăm Linh Thảo Cốc</b>
                <p>Đến thung lũng linh thảo</p>
                <span>${s.area===1?'✓ Hoàn thành':'🔄 Đang thực hiện'}</span>
            </div>
            <div class="quest">
                <b>④ Lời nhắn của Đạo trưởng</b>
                <p>Thu thập 3 linh thảo và quay về nộp cho Đạo trưởng (${s.herbs}/3)</p>
                <span>${s.questHerbCompleted ? '✓ Hoàn thành' : (!s.questHerbAccepted ? '📩 Chưa nhận nhiệm vụ' : '🔄 Đang thực hiện')}</span>
            </div>
        `;

        // Vẽ nhân vật đơn giản trên canvas
        ctx.clearRect(0,0,canvas.width,canvas.height);
        ctx.fillStyle="#346b4e";
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.fillStyle="#e8c77d";
        ctx.fillRect(s.x - 12, s.y -12, 24, 24);
    }

    // SỰ KIỆN NÚT TU LUYỆN
    $('cultivateBtn').addEventListener('click', ()=>{
        s.xp +=12;
        s.hp = Math.min(s.maxHp, s.hp + 3);
        s.energy = Math.min(s.maxEnergy, s.energy +5);
        toast("☯ Tu luyện thành công! +12 Tu vi, +3 HP, +5 Năng lượng");
        log("☯ Thực hành tu luyện");
        addXP(0);
    })

    // SỰ KIỆN NÚT TƯƠNG TÁC (NHIỆM VỤ ĐẠO TRƯỞNG)
    $('interactBtn').addEventListener('click',()=>{
        const distanceToMaster = Math.hypot(s.x - 289, s.y - 174);
        const nearMaster = (s.area === 0 && distanceToMaster < 105);
        if(nearMaster){
            if(!s.questHerbAccepted){
                s.questHerbAccepted = true;
                toast("🧓 Đạo Trưởng: Hãy đến Linh Thảo Cốc thu thập 3 Linh Thảo rồi quay về nộp cho ta!");
                log("✅ Nhận nhiệm vụ từ Đạo Trưởng: Thu thập 3 Linh Thảo");
            }else if(s.questHerbAccepted && s.herbs >= 3 && !s.questHerbCompleted){
                s.questHerbCompleted = true;
                s.gold += 20;
                s.xp += 25;
                toast("🎉 Nộp nhiệm vụ thành công! Nhận +20 Linh Thạch + 25 Tu Vi");
                log("🎊 Hoàn thành nhiệm vụ Đạo Trưởng! Nhận phần thưởng");
                addXP(0);
            }else if(s.questHerbAccepted && s.herbs < 3 && !s.questHerbCompleted){
                toast(`🧓 Đạo Trưởng: Bạn mới thu được ${s.herbs}/3 Linh Thảo, cố gắng thêm nhé!`);
                log(`💬 Trò chuyện với Đạo Trưởng: ${s.herbs}/3 Linh Thảo`);
            }else{
                toast("🧓 Đạo Trưởng: Tu luyện cần kiên trì hỡi đệ tử!");
                log("💬 Trò chuyện với Đạo Trưởng sau khi hoàn thành nhiệm vụ");
            }
        }else if(s.area === 1){
            if(!s.questHerbAccepted){
                toast("⚠️ Bạn chưa nhận nhiệm vụ từ Đạo Trưởng, hãy ghé thăm Đạo Trưởng trước đã!");
                log("⚠️ Chưa nhận nhiệm vụ nên chưa cần thu thập linh thảo");
            }else{
                s.herbs++;
                toast(`🌿 Nhặt được 1 Linh Thảo! Hiện tại: ${s.herbs}/3`);
                log(`🌿 Thu thập được Linh Thảo ${s.herbs}/3`);
            }
        }else{
            toast('👀 Không có vật thể cần tương tác gần đây');
            log('👀 Bạn quan sát cảnh vật xung quanh.');
        }
        render();
        save();
    })

    // Tab chuyển đổi
    document.querySelectorAll('.tab').forEach(tab=>{
        tab.addEventListener('click',()=>{
            document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
            tab.classList.add('active');
            document.querySelectorAll('.content').forEach(c=>c.classList.add('hidden'));
            $(tab.dataset.tab).classList.remove('hidden');
        })
    })

    render();
    save();
    log("✨ Chào mừng đến với Tiên Lộ Pixel Realm!");
})();
