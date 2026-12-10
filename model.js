'use strict';
(function(out){
const KEY='util.station.v1', VERSION=2;
const quotaScale=[2,6,13,22,33,49,57,65,68,73,80,89];
const sectors=[
 ['Сухой док',1,180,'Учебный шлюз','Дроби обшивку и собери первый модуль.','dock','hit',15],
 ['Склад обломков',1.35,1450,'Кольцо грузовых отсеков','За контейнерами спрятаны уцелевшие грузовые кассеты.','dock','scan',2],
 ['Кольцо антенн',1.7,6200,'Кольцо грузовых отсеков','Питание пропало. Дроны могут вытащить проводку из-под опор.','dock','auto',700],
 ['Мёртвый реактор',2.1,24500,'Инженерный пояс','На раскалённых панелях хорошо работают короткие форсажи.','thermal','boost',4],
 ['Камера ядра',2.55,95000,'Инженерный пояс','Первое ядро подало сигнал: по ту сторону станции есть второй контур.','thermal','hit',120],
 ['Криоотсек',3.2,345000,'Инженерный пояс','Морозные контейнеры полны лома. Ищи плотные кассеты в глубине.','ice','scan',3],
 ['Магистраль',4,1060000,'Внешний пояс','У длинной магистрали хватит работы на целый рой.','ice','auto',120000],
 ['Верфь «Зенит»',4.7,3700000,'Внешний пояс','Здесь разбирали целые корабли. Не оставляй конвейер пустым.','void','hit',240],
 ['Красная шахта',5.5,7700000,'Внешний пояс','Повреждённые амортизаторы выдержат только серию сильных циклов.','thermal','boost',10],
 ['Солнечная ферма',6.6,13800000,'Перезапуск станции','Панели ловят свет звезды, но питание пока заблокировано ломом.','sun','auto',4500000],
 ['Главный шлюз',7.8,22300000,'Перезапуск станции','Под створками остались последние диагностические кассеты.','void','scan',3],
 ['Ядро «Искра»',9.3,39000000,'Перезапуск станции','Последний контур. Очисти шахту и дай станции новый старт.','sun','boost',16]
].map(([name,tier,target,chapter,desc,biome,objective,count],i)=>({name,tier,target:target*quotaScale[i],chapter,desc,biome,objective,count:objective==='auto'?count*quotaScale[i]:objective==='boost'?count*2:objective==='hit'&&i>0?count*2:count}));
const branches={
press:[
 ['p1','Усиленная плита',35,'+7 сплава за удар','▰',[],0],
 ['p2','Гидравлика',115,'+15 сплава за удар','↧',['p1'],0],
 ['p3','Двойной ход',460,'35% ударов дают крит ×2','⇊',['p2'],0],
 ['p6','Маховик',1100,'Серия держится дольше; максимум 32 удара','◈',['p2'],1],
 ['p4','Титановые зубья',2100,'×2 к силе пресса','◇',['p3'],1],
 ['p7','Инерционный шов',6700,'Серия даёт на 40% больше бонуса','⌁',['p6'],2],
 ['p5','Гравипресс',9100,'×3 к силе пресса','⬢',['p4'],3],
 ['p8','Резонатор',52000,'Каждый 8-й удар серии: ×3','◉',['p7'],4],
 ['p9','Сжатие материи',245000,'×1,8 к силе пресса','⟠',[['p5','p8']],5],
 ['p10','Иридиевый штамп',920000,'Криты ×3; шанс крита +10 п.п.','◆',['p9','p3'],6],
 ['p11','Сверхпроводник',2600000,'×1,65 к силе пресса','⧉',['p9'],8],
 ['p12','Абсолютный удар',7400000,'×2 к силе пресса, пока включён форсаж','✷',['p11',['p8','p10']],9]],
auto:[
 ['a1','Первый дрон',90,'+3 сплава/с','◉',[],0],
 ['a2','Рой сборщиков',270,'+12 сплава/с','⠿',['a1'],0],
 ['a3','Конвейер',950,'+40 сплава/с','▤',['a2'],1],
 ['a6','Ночная вахта',1550,'Офлайн-выработка: 60% вместо 35%','◐',['a2'],1],
 ['a4','Автолиния',4700,'+150 сплава/с','⇥',['a3'],2],
 ['a7','Автокалибровка',8200,'Удерживай серию от 8: дроны работают ×1,5','⟳',['a6'],2],
 ['a5','Фабрика на орбите',18000,'×3 к постоянной автодобыче','✦',['a4'],3],
 ['a8','Вторая смена',76000,'+260 сплава/с до множителей','⠶',['a7'],4],
 ['a9','Умный сортировщик',350000,'×1,7 к постоянной автодобыче','⊞',[['a5','a8']],5],
 ['a10','Тихий ход',980000,'До 75 минут офлайн, 75% выработки','☾',['a9','a6'],6],
 ['a11','Рой «Орион»',3300000,'×1,65 к постоянной автодобыче','✳',['a9'],8],
 ['a12','Самосборка',8200000,'×1,8 к постоянной автодобыче','♢',['a11',['a8','a10']],9]],
reactor:[
 ['r1','Стабилизация',65,'Серия держится дольше и растёт быстрее','✧',[],0],
 ['r2','Дополнительный контур',220,'+8 заряда за удар вместо +4','⏵',['r1'],0],
 ['r3','Горячее ядро',780,'Форсаж ×4 вместо ×3','✹',['r2'],1],
 ['r6','Катушка дронов',1800,'Дроны заряжают форсаж: +1,5%/с','⊚',['r2'],1],
 ['r4','Рекуперация',3500,'×1,6 ко всей выработке','↻',['r3'],2],
 ['r7','Быстрый розжиг',9900,'Получай 25% заряда после форсажа','ϟ',['r6'],2],
 ['r5','Контур «Омега»',14000,'×2 ко всей выработке; форсаж до 16 с','Ω',['r4'],3],
 ['r8','Магнитный захват',99000,'Кассеты с ломом дают вдвое больше сплава','⌖',['r7'],4],
 ['r9','Горизонт событий',480000,'×1,4 ко всей выработке','◍',[['r5','r8']],6],
 ['r10','Плазменный контур',1380000,'Форсаж ×5 на 20 секунд','◒',['r9','r3'],7],
 ['r11','Резервная батарея',3800000,'Ещё +1,5% заряда/с от дронов','▮',['r9'],8],
 ['r12','Реактор «Искра»',11300000,'×1,6 ко всей выработке','✷',['r11',['r10','r8']],10]]
};
const names={hit:'Сделать ручные удары',scan:'Вскрыть кассеты',auto:'Переработать дронами',boost:'Запустить форсаж'};
const nodes=Object.fromEntries(Object.values(branches).flatMap(rows=>rows.map(([id,name,cost,desc,icon,prev,sector])=>[id,{id,name,cost:cost*Math.max(1,Math.round(quotaScale[sector]*.78)),desc,icon,prev,sector}])));
const rows=[[0],[1],[2,3],[4,5],[6,7],[8],[9,10],[11]];
const oldQuotas=[180,1250,7200,33000,120000], packAt=[.23,.54,.79];
const patterns={balanced:{label:'Баланс',p:1,a:1},manual:{label:'Штурм',p:1.26,a:.78},drone:{label:'Рой',p:.8,a:1.25}};
const defaults=(now=Date.now())=>({version:VERSION,bank:0,total:0,progress:0,sector:0,bought:[],charge:0,combo:0,lastHit:0,boostUntil:0,boostPending:false,playMs:0,clicks:0,boosts:0,pack:0,packClaimed:0,contracts:0,order:{hit:0,auto:0,scan:0,boost:0,claimed:false},setup:'balanced',muted:true,won:false,saved:now});
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
function parse(raw,now=Date.now()){
 let t;try{t=JSON.parse(raw)}catch{return defaults(now);}
 if(!t||typeof t!=='object')return defaults(now);
 const s=defaults(now), val=(key,max)=>typeof t[key]==='number'&&Number.isFinite(t[key])?clamp(t[key],0,max):s[key];
 for(const k of ['bank','total','playMs','clicks','boosts','packClaimed','contracts'])s[k]=val(k,1e15);
 s.sector=Math.floor(val('sector',sectors.length-1));s.progress=val('progress',sectors[s.sector].target);s.charge=val('charge',100);s.saved=val('saved',now);
 if(t.version!==VERSION&&s.sector<5){
  const at=s.sector;const ratio=Math.min(1,s.progress/oldQuotas[at]);s.progress=ratio*sectors[at].target;
  if(t.won===true&&at===4){s.sector=5;s.progress=0;}
 }
 if(Array.isArray(t.bought))s.bought=Object.keys(nodes).filter(id=>t.bought.includes(id));
 s.pack=Math.floor(val('pack',packAt.length));s.muted=t.muted!==false;
 if(t.version===VERSION&&t.order&&typeof t.order==='object')for(const k of Object.keys(s.order))s.order[k]=k==='claimed'?t.order[k]===true:typeof t.order[k]==='number'&&Number.isFinite(t.order[k])?clamp(t.order[k],0,1e15):0;
 s.setup=Object.hasOwn(patterns,t.setup)&&s.sector>=2?t.setup:'balanced';
 s.won=t.version===VERSION&&t.won===true&&s.sector===sectors.length-1&&s.progress===sectors[s.sector].target;
 return s;
}
const has=(s,id)=>s.bought.includes(id);
const requirements=(s,id)=>nodes[id].prev.filter(p=>Array.isArray(p)?!p.some(x=>has(s,x)):!has(s,p));
const mult=(s,arr)=>arr.reduce((v,[id,f])=>v*(has(s,id)?f:1),1);
const global=s=>mult(s,[['r4',1.6],['r5',2],['r9',1.4],['r12',1.6]]);
const tier=s=>sectors[s.sector].tier;
const power=s=>(5+7*has(s,'p1')+15*has(s,'p2'))*mult(s,[['p4',2],['p5',3],['p9',1.8],['p11',1.65]])*global(s)*tier(s)*patterns[s.setup].p;
const auto=s=>(3*has(s,'a1')+12*has(s,'a2')+40*has(s,'a3')+150*has(s,'a4')+260*has(s,'a8'))*mult(s,[['a5',3],['a9',1.7],['a11',1.65],['a12',1.8]])*global(s)*tier(s)*patterns[s.setup].a;
const boost=(s,now)=>s.boostUntil>now?(has(s,'r10')?5:has(s,'r3')?4:3):1;
const autoLive=(s,now)=>auto(s)*boost(s,now)*(has(s,'a7')&&s.combo>=8?1.5:1);
const windowMs=s=>950+550*has(s,'r1')+650*has(s,'p6');
const cleared=s=>s.progress>=sectors[s.sector].target;
function gain(s,n){if(s.won||!Number.isFinite(n)||n<=0)return 0;s.bank+=n;s.total+=n;s.progress=Math.min(sectors[s.sector].target,s.progress+n);return n;}
function hit(s,now=Date.now(),random=Math.random){
 if(s.won||s.lastHit&&now-s.lastHit<265)return null;
 s.combo=now-s.lastHit<=windowMs(s)?Math.min(s.combo+1,has(s,'p6')?32:20):1;
 s.lastHit=now;s.clicks++;s.order.hit++;
 if(boost(s,now)===1)s.charge=Math.min(100,s.charge+(has(s,'r2')?8:4));
 const crit=has(s,'p3')&&random()<(has(s,'p10')?.45:.35), pulse=has(s,'p8')&&s.combo>=8&&s.clicks%8===0;
 const factor=1+Math.floor((s.combo-1)/(has(s,'r1')?3:4))*(has(s,'p7')?.14:.1);
 const b=boost(s,now),n=gain(s,Math.round(power(s)*factor*b*(b>1&&has(s,'p12')?2:1)*(crit?(has(s,'p10')?3:2):1)*(pulse?3:1)));
 return {n,crit,pulse,combo:s.combo};
}
function activate(s,now=Date.now()){if(s.won||s.charge<100||s.boostUntil>now)return false;s.charge=0;s.boostUntil=now+(has(s,'r10')?20000:has(s,'r5')?16000:10000);s.boostPending=true;s.order.boost++;s.boosts++;return true;}
function buy(s,id){const n=nodes[id];if(s.won||!n||has(s,id)||s.sector<n.sector||requirements(s,id).length||s.bank+1e-8<n.cost)return false;s.bank=Math.max(0,s.bank-n.cost);s.bought.push(id);return true;}
function advance(s){if(s.won||!cleared(s))return false;if(s.sector===sectors.length-1){s.won=true;return 'won';}s.sector++;s.progress=0;s.combo=0;s.lastHit=0;s.pack=0;s.order=defaults().order;return 'next';}
const scanReady=s=>!s.won&&s.sector>0&&s.pack<packAt.length&&s.progress>=sectors[s.sector].target*packAt[s.pack];
function scan(s){if(!scanReady(s))return 0;s.pack++;s.packClaimed++;s.order.scan++;return gain(s,Math.ceil(sectors[s.sector].target*(has(s,'r8')?.054:.027)));}
function orderInfo(s){const {objective,count,target}=sectors[s.sector];return{label:names[objective],count,value:Math.min(count,Math.floor(s.order[objective])),reward:Math.ceil(.06*target),claimed:s.order.claimed};}
function claim(s){const v=orderInfo(s);if(v.claimed||v.value<v.count||s.won)return 0;s.order.claimed=true;s.bank+=v.reward;s.contracts++;return v.reward;}
function setUp(s,key){if(s.won||s.sector<2||!Object.hasOwn(patterns,key))return false;s.setup=key;return true;}
function tick(s,elapsed,now=Date.now()){if(s.won)return 0;
 const dt=Math.min(700,Math.max(0,elapsed));s.playMs+=dt;if(now-s.lastHit>windowMs(s))s.combo=0;
 const b=boost(s,now);
 if(b===1&&s.boostPending){s.boostPending=false;if(has(s,'r7'))s.charge=Math.max(s.charge,25);}
 if(auto(s)>0&&b===1)s.charge=Math.min(100,s.charge+dt/1000*(1.5*has(s,'r6')+1.5*has(s,'r11')));
 const n=gain(s,autoLive(s,now)*dt/1000);s.order.auto+=n;return n;
}
function idle(s,now=Date.now()){
 const sec=clamp((now-s.saved)/1000,0,(has(s,'a10')?75:45)*60);
 s.saved=now;const n=sec>3?gain(s,Math.floor(auto(s)*sec*(has(s,'a10')?.75:has(s,'a6')?.60:.35))):0;s.order.auto+=n;return n;
}
const api={KEY,VERSION,sectors,branches,nodes,rows,patterns,defaults,parse,has,requirements,power,auto,autoLive,boost,cleared,gain,hit,activate,buy,advance,tick,idle,scan,scanReady,orderInfo,claim,setUp};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else out.UTIL=api;
})(typeof globalThis!=='undefined'?globalThis:this);
