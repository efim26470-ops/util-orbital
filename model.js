'use strict';
(function(out){
const KEY='util.station.v1';
const sectors=[
 ['Сухой док',180,'Старые крепления, листы обшивки и один вполне живой пресс.'],
 ['Склад обломков',1250,'Ржавые контейнеры укрыли светлые куски сплава.'],
 ['Кольцо антенн',7200,'Диспетчерский узел молчит. Металла здесь с запасом.'],
 ['Мёртвый реактор',33000,'Тяжёлые блоки экранирования выдержат не один удар.'],
 ['Камера ядра',120000,'Освободи последний отсек и верни станции питание.']
].map(([name,target,desc])=>({name,target,desc}));
const branches={
press:[
 ['p1','Усиленная плита',35,'+7 сплава за удар','▰'],
 ['p2','Гидравлика',115,'+15 сплава за удар','↧'],
 ['p3','Двойной ход',460,'35% ударов дают вдвое больше','⇊'],
 ['p4','Титановые зубья',2100,'×2 к силе пресса','◇'],
 ['p5','Гравипресс',9100,'×3 к силе пресса','⬢']],
auto:[
 ['a1','Первый дрон',90,'+3 сплава/с','◉'],
 ['a2','Рой сборщиков',270,'+12 сплава/с','⠿'],
 ['a3','Конвейер',950,'+40 сплава/с','▤'],
 ['a4','Автолиния',4700,'+150 сплава/с','⇥'],
 ['a5','Фабрика на орбите',18000,'×3 к автоматической добыче','✦']],
reactor:[
 ['r1','Стабилизация',65,'Серия держится дольше и растёт быстрее','✧'],
 ['r2','Дополнительный контур',220,'Быстрее заряжается форсаж','⏵'],
 ['r3','Горячее ядро',780,'Форсаж ×4 вместо ×3','✹'],
 ['r4','Рекуперация',3500,'×1,6 ко всей выработке','↻'],
 ['r5','Контур «Омега»',14000,'×2 ко всей выработке; форсаж дольше','Ω']]
};
const nodes=Object.fromEntries(Object.values(branches).flatMap(rows=>rows.map(([id,name,cost,desc,icon],i)=>[id,{id,name,cost,desc,icon,prev:i?rows[i-1][0]:null}])));
const defaults=(now=Date.now())=>({bank:0,total:0,progress:0,sector:0,bought:[],charge:0,combo:0,lastHit:0,boostUntil:0,playMs:0,clicks:0,muted:true,won:false,saved:now});
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
function parse(raw,now=Date.now()){
 let t;try{t=JSON.parse(raw)}catch{return defaults(now)}
 if(!t||typeof t!=='object')return defaults(now);
 const s=defaults(now), val=(key,max)=>typeof t[key]==='number'&&Number.isFinite(t[key])?clamp(t[key],0,max):s[key];
 for(const k of ['bank','total','playMs','clicks'])s[k]=val(k,1e15);
 s.sector=Math.floor(val('sector',4));s.progress=val('progress',sectors[s.sector].target);s.charge=val('charge',100);s.saved=val('saved',now);
 if(Array.isArray(t.bought))for(const id of Object.keys(nodes))if(t.bought.includes(id)&&(!nodes[id].prev||s.bought.includes(nodes[id].prev)))s.bought.push(id);
 s.muted=t.muted!==false;s.won=t.won===true&&s.sector===4&&s.progress===sectors[4].target;return s;
}
const has=(s,id)=>s.bought.includes(id);
const global=s=>(has(s,'r4')?1.6:1)*(has(s,'r5')?2:1);
const tier=s=>[1,2.4,6,16,42][s.sector];
const power=s=>(5+7*has(s,'p1')+15*has(s,'p2'))*(has(s,'p4')?2:1)*(has(s,'p5')?3:1)*global(s)*tier(s);
const auto=s=>(3*has(s,'a1')+12*has(s,'a2')+40*has(s,'a3')+150*has(s,'a4'))*(has(s,'a5')?3:1)*global(s)*tier(s);
const boost=(s,now)=>s.boostUntil>now?(has(s,'r3')?4:3):1;
const windowMs=s=>has(s,'r1')?1500:950;
const cleared=s=>s.progress>=sectors[s.sector].target;
function gain(s,n){if(s.won||!Number.isFinite(n)||n<=0)return 0;s.bank+=n;s.total+=n;s.progress=Math.min(sectors[s.sector].target,s.progress+n);return n;}
function hit(s,now=Date.now(),random=Math.random){
 if(s.won)return null;
 s.combo=now-s.lastHit<=windowMs(s)?Math.min(s.combo+1,20):1;
 s.lastHit=now;s.clicks++;s.charge=Math.min(100,s.charge+(has(s,'r2')?8:4));
 const crit=has(s,'p3')&&random()<.35;
 const factor=1+Math.floor((s.combo-1)/(has(s,'r1')?3:4))*.1;
 const n=gain(s,Math.round(power(s)*factor*boost(s,now)*(crit?2:1)));
 return {n,crit,combo:s.combo};
}
function activate(s,now=Date.now()){if(s.won||s.charge<100||s.boostUntil>now)return false;s.charge=0;s.boostUntil=now+(has(s,'r5')?16000:10000);return true;}
function buy(s,id){const n=nodes[id];if(s.won||!n||has(s,id)||n.prev&&!has(s,n.prev)||s.bank+1e-8<n.cost)return false;s.bank=Math.max(0,s.bank-n.cost);s.bought.push(id);return true;}
function advance(s){if(s.won||!cleared(s))return false;if(s.sector===sectors.length-1){s.won=true;return 'won';}s.sector++;s.progress=0;s.combo=0;s.lastHit=0;return 'next';}
function tick(s,elapsed,now=Date.now()){if(s.won)return 0;const dt=Math.min(700,Math.max(0,elapsed));s.playMs+=dt;if(now-s.lastHit>windowMs(s))s.combo=0;return gain(s,auto(s)*boost(s,now)*dt/1000);}
function idle(s,now=Date.now()){
 const sec=clamp((now-s.saved)/1000,0,45*60);
 s.saved=now;return sec>3?gain(s,Math.floor(auto(s)*sec*.35)):0;
}
const api={KEY,sectors,branches,nodes,defaults,parse,has,power,auto,boost,cleared,gain,hit,activate,buy,advance,tick,idle};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else out.UTIL=api;
})(typeof globalThis!=='undefined'?globalThis:this);
