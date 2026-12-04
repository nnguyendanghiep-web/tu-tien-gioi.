'use strict';
(() => {
const $ = id => document.getElementById(id), canvas = $('world'), ctx = canvas.getContext('2d');
const SAVE = 'tienlo_pixel_save_v1';

const skillList = [
    {id:0,name:"Pháp Thuật Cơ Bản",cost:0,desc:"Pháp thuật căn bản của tu sĩ",unlockRealm:0},
    {id:1,name:"Hồi Khí",cost:20,desc:"Hấp thu linh khí hồi sinh lực",unlockRealm:1},
    {id:2,name:"Lôi Kích",cost:30,desc:"Tia lôi linh lực gây sát thương lớn",unlockRealm:2},
    {id:3,name:"Kim Đan Bảo Thân",cost:35,desc:"Lá chắn bảo vệ giảm sát thương",unlockRealm:3},
    {id:4,name:"Nguyên Anh Trảm",cost:45,desc:"Đòn công kích uy lực cực đại",unlockRealm:4}
];

const realms = ['Phàm Nhân','Luyện Khí','Trúc Cơ','Kim Đan','Nguyên Anh'];
const areas = [
    {name:'Thanh Vân Sơn',short:'Thanh Vân',weather:'☀ Trời quang',desc:'Khu vực an toàn'},
    {name:'Linh Thảo Cốc',short:'Linh Thảo',weather:'☁ Sương mỏng',desc:'Thung lũng linh khí'},
    {name:'Tĩnh Tâm Hồ',short:'Tĩnh Tâm',weather:'✧ Linh quang',desc:'Hồ nước tĩnh lặng'}
];

const defaults = {
    name:'Vô Danh',
    level:1,
    realm:0,
    xp:0,
    hp:100,
    maxHp:100,
    gold:30,
    power:10,
    defense:5,
    energy:50,
    maxEnergy:50,
    x:360,
    y:250,
    area:0,
    herbs:0,
    stones:0,
    steps:0,
    casts:0,
    questHerbAccepted: false,
    questHerbCompleted: false,
    skillsUnlocked: [0],
    shieldActive: false,
    items:[
        {name:'Linh thảo',desc:'Nguyên liệu hồi phục',qty:2},
        {name:'Linh thạch',desc:'Tiền tệ tu tiên',qty:30}
    ],
    logs:[]
};

let s;
try {
    const saved = JSON.parse(localStorage.getItem(SAVE) || '{}');
    s = {...defaults, ...saved};
} catch {
    s = {...defaults};
}
if(s.questHerbAccepted === undefined) s.questHerbAccepted = false;
if(s.questHerbCompleted === undefined) s.questHerbCompleted = false;
if(s.skillsUnlocked === undefined) s.skillsUnlocked = [0];
if(s.shieldActive === undefined) s.shieldActive = false;

s.level = Math.max(1, Number(s.level) || 1);
s.realm = Math.max(0, Math.min(4, Number(s.realm) || 0));
s.xp = Math.max(0, Math.min(99, Number(s.xp) || 0));
s.hp = Math.max(0, Math.min(s.maxHp, Number(s.hp) || s.maxHp));
s.gold = Math.max(0, Number(s.gold) || 0);
s.area = Math.max(0, Math.min(2, Number(s.area) || 0));
s.x = Math.max(22, Math.min(698, Number(s.x) || 360));
s.y = Math.max(35, Math.min(398, Number(s.y) || 250));
s.items = Array.isArray(s.items) ? s.items.filter(i
