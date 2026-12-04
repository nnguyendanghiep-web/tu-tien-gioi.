'use strict';
(() => {
const $=id=>document.getElementById(id), canvas=$('world'),ctx=canvas.getContext('2d');
const SAVE='tienlo_pixel_save_v1';
const defaults={
    name:'Vô Danh',
    level:1,
    realm:0,
    xp:0,
    hp:100,
    gold:30,
    x:360,
    y:250,
    area:0,
    herbs:0,
    stones:0,
    steps:0,
    casts:0,
    questHerbAccepted: false,
    questHerbCompleted: false,
    items:[
        {name:'Linh thảo',desc:'Nguyên liệu hồi phục',qty:2},
        {name:'Linh thạch',desc:'Tiền tệ tu tiên',qty:30}
    ],
    logs:[]
};
let s;
try {
    const saved=JSON.parse(localStorage.getItem(SAVE)||'{}');
    s={...defaults,...saved};
} catch {
    s={...defaults};
}
// Fix cho bản lưu cũ thiếu trường
if(s.questHerbAccepted === undefined) s.questHerbAccepted = false;
if(s.questHerbCompleted === undefined) s.questHerbCompleted = false;

s.level=Math.max(1,Number(s.level)||1);
s.realm=Math.max(0,Math.min(4,Number(s.realm)||0));
s.xp=Math.max(0,Math.min(99,Number(s.xp)||0));
s.hp=Math.max(0,Math.min(100,Number(s.hp)||100));
s.gold=Math.max(0,Number(s.gold)||0);
s.area=Math.max(0,Math.min(2,Number(s.area)||0));
s.x=Math.max(22,Math.min(698,Number(s.x)||360));
s.y=Math.max(35,Math.min(398,Number(s.y)||250));
s.items=Array.isArray(s.items)?s.items.filter(i=>i&&typeof i.name==='string').map(i=>({name:i.name,desc:String(i.desc||''),qty:Math.max(0,Number(i.qty)||0)})):defaults.items.map(i=>({...i}));
s.logs=Array.isArray(s.logs)?s.logs.filter(v=>typeof v==='string').slice(0,12):[];

const realms=['Phàm Nhân','Luyện Khí','Trúc Cơ','Kim Đan','Nguyên Anh'];
const areas=[
    {name:'Thanh Vân Sơn',short:'Thanh Vân',weather:'☀ Trời quang',desc:'Khu vực an toàn'},
    {name:'Linh Thảo Cốc',short:'Linh Thảo',weather:'☁ Sương mỏng',desc:'Thung lũng linh khí'},
    {name:'Tĩnh Tâm Hồ',short:'Tĩnh Tâm',weather:'✧ Linh quang',desc:'Hồ nước tĩnh lặng'}
];
let keys={x:0,y:0},last=0,toastTimer=0,enemy=null,attackCooldown=0,walkFrame=0,facing=1,moveSaveTicks=0,stepDistance=0;

function save(){try{localStorage.setItem(SAVE,JSON.stringify(s));}catch(e){console.warn('Không thể lưu tiến trình',e);}}
function addItem(name,desc,qty=1){const found=s.items.find(it=>it.name===name);if(found)found.qty+=qty;else s.items.push({name,desc,qty});}
function log(t){s.logs.unshift(t);s.logs=s.logs.slice(0,12);$('log').innerHTML=s.logs.map(v=>`<div>✧ ${v}</div>`).join('');save();}
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),1800);}

function addXP(n){
    s.xp+=n;
    while(s.xp>=100){
        s.xp-=100;
        s.level++;
        s.hp=100;
        if(s.level>=5&&s.realm<1){s.realm=1;log('Đột phá cảnh giới: Luyện Khí!');}
        if(s.level>=10&&s.realm<2){s.realm=2;log('Đột phá cảnh giới: Trúc Cơ!');}
        if(s.level>=15&&s.realm<3){s.realm=3;log('Đột phá cảnh giới: Kim Đan!');}
        if(s.level>=20&&s.realm<4){s.realm=4;log('Đột phá cảnh giới: Nguyên Anh!');}
        log('Đạt cấp '+s.level+'. Tu vi tiến thêm một bước!');
    }
    render();
}

function render(){
    $('playerName').textContent=s.name;
    $('realm').text
