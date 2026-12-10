'use strict';
const M=window.UTIL, $=x=>document.getElementById(x);
let s,failSave=false,branch='press',lastFrame=performance.now(),lastDraw=0,lastUi=0,kick=0,particles=[],treeKey='',routeKey='',toastTimer,audio,holding=false,heldTimer;
let raw=null;
try{raw=localStorage.getItem(M.KEY)}catch{failSave=true;}
s=M.parse(raw);const offline=M.idle(s);
const int=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:0});
const dec=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:1});
const f=n=>int.format(Math.floor(n+1e-8)), compact=n=>n>=1e9?dec.format(n/1e9)+' млрд':n>=1e6?dec.format(n/1e6)+' млн':n>=1e4?dec.format(n/1e3)+' тыс.':f(n), nn=n=>String(n).padStart(2,'0');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function save(){try{s.saved=Date.now();localStorage.setItem(M.KEY,JSON.stringify(s));failSave=false;}catch{failSave=true;}}
function toast(t){clearTimeout(toastTimer);$('toast').textContent=t;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,2400);}
function dialog(title,lines,buttons){
 $('dialogBody').replaceChildren();const h=document.createElement('h2');h.textContent=title;$('dialogBody').append(h);
 for(const line of lines){const p=document.createElement('p');p.textContent=line;$('dialogBody').append(p);}
 $('dialogActions').replaceChildren();
 for(const [label,action] of buttons){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{$('dialog').close();if(action)action();};$('dialogActions').append(b);}
 if(!$('dialog').open)$('dialog').showModal();
}
function tone(type){
 if(s.muted)return;
 try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});
 const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.connect(g);g.connect(audio.destination);
 o.type=type==='buy'?'sine':'triangle';o.frequency.setValueAtTime(type==='crit'?320:type==='buy'?520:110,t);
 o.frequency.exponentialRampToValueAtTime(type==='buy'?750:57,t+.095);
 g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.001,t+.11);o.start();o.stop(t+.12);}catch{}
}
function press(){
 if($('dialog').open)return;
 const t=Date.now(),a=M.hit(s,t);
 if(!a)return;
 kick=performance.now();tone(a.crit?'crit':'hit');$('press').classList.add('hit');clearTimeout(press.glow);press.glow=setTimeout(()=>$('press').classList.remove('hit'),115);
 if(!reduce){
 const el=document.createElement('span');el.setAttribute('aria-hidden','true');el.className='float'+(a.crit?' crit':'');el.textContent=(a.pulse?'РЕЗОНАНС ':a.crit?'КРИТ ':'')+'+'+compact(a.n);el.style.left=(49+Math.random()*18)+'%';el.style.top=(35+Math.random()*14)+'%';$('arena').append(el);setTimeout(()=>el.remove(),760);
 for(let i=0;i<13;i++)particles.push({x:0,y:0,vx:(Math.random()-.5)*8,vy:-2-Math.random()*5,l:1,c:i%3===0?'#ffc579':'#d1ff71'});
 } render(t);
}
const branchInfo={press:['УДАРНАЯ ЛИНИЯ','Криты, длинные серии и мощные удары.'],auto:['РОЙ','Автоматическая переработка, усиление от серий и офлайн-выработка.'],reactor:['РЕАКТОР','Заряд, длинный форсаж и усиление всей станции.']};
function getTree(){
 const rows=M.branches[branch];
 const key=branch+':'+s.sector+':'+s.bought.join(',')+':'+rows.map(([id])=>Number(M.nodes[id].cost<=s.bank)).join('')+s.won;
 if(key===treeKey)return;treeKey=key;
 const focus=document.activeElement?.dataset?.node;
 $('branchIntro').innerHTML='<b>'+branchInfo[branch][0]+'</b>'+branchInfo[branch][1];
 const t=$('tree');t.replaceChildren();t.dataset.branch=branch;
 for(const indexes of M.rows){
  const row=document.createElement('div');row.className='treeTier '+(indexes.length>1?'split':'single');
  for(const i of indexes){
   const [id]=rows[i], n=M.nodes[id],own=M.has(s,id),need=M.requirements(s,id),later=s.sector<n.sector,locked=later||need.length>0,able=!locked&&!own&&n.cost<=s.bank&&!s.won;
   const why=later?'Отсек '+nn(n.sector+1):need.length?'Нужно: '+need.map(p=>Array.isArray(p)?p.map(x=>M.nodes[x].name).join(' или '):M.nodes[p].name).join(' + '):'';
   const b=document.createElement('button');b.type='button';b.dataset.node=id;b.className='node '+(own?'owned':locked?'locked':able?'buyable':'open');
   b.innerHTML='<span class="ico" aria-hidden="true"></span><span class="nodeCopy"><strong></strong><small></small><em></em></span><span class="cost"></span>';
   b.querySelector('.ico').textContent=own?'✓':n.icon;b.querySelector('strong').textContent=n.name;b.querySelector('small').textContent=n.desc;b.querySelector('em').textContent=own?'':why;
   b.querySelector('.cost').textContent=own?'ГОТОВО':compact(n.cost)+' ▲';
   b.title=own?'Установлено':f(n.cost)+' сплава'+(why?' · '+why:'');
   b.setAttribute('aria-disabled',String(!able));b.onclick=()=>{if(M.buy(s,id)){tone('buy');save();render(Date.now());toast(n.name+' установлено');}else if(!own){toast(locked?why:s.won?'Контракт завершён':'Не хватает '+f(n.cost-s.bank)+' сплава');}};
   row.append(b);
  }
  t.append(row);
 }
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('aria-hidden','true');svg.classList.add('treeLines');t.prepend(svg);
 function edges(){
  if(!svg.isConnected)return;
  const r=t.getBoundingClientRect();svg.setAttribute('viewBox','0 0 '+r.width+' '+r.height);svg.replaceChildren();
  for(const [id] of rows){
   const child=t.querySelector('[data-node="'+id+'"]').getBoundingClientRect();
   for(const dep of M.nodes[id].prev.flat()){
    const root=t.querySelector('[data-node="'+dep+'"]')?.getBoundingClientRect();if(!root)continue;
    const x=root.left+root.width*.5-r.left,y=root.bottom-r.top,xx=child.left+child.width*.5-r.left,yy=child.top-r.top;
    const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d','M'+x+' '+y+' C'+x+' '+(y+12)+' '+xx+' '+(yy-12)+' '+xx+' '+yy);p.setAttribute('class',M.has(s,dep)?'lit':'');svg.append(p);
   }
  }
 }
 edges();
 if(getTree.observer)getTree.observer.disconnect();getTree.observer=new ResizeObserver(edges);getTree.observer.observe(t);
 if(focus)t.querySelector('[data-node="'+focus+'"]')?.focus({preventScroll:true});
}
function render(now){
 const q=M.sectors[s.sector], mult=M.boost(s,now), length=M.sectors.length;
 $('bank').textContent=compact(s.bank);$('bank').title=f(s.bank)+' сплава';$('rate').innerHTML=compact(M.autoLive(s,now))+'<span> /с</span>';
 $('sectorStat').innerHTML=nn(s.sector+1)+' <span>/ '+length+'</span>';
 $('sectorStatName').textContent=q.name;$('sectorCode').textContent='СЕКТОР '+nn(s.sector+1)+' / '+q.chapter.toUpperCase();
 $('sectorName').textContent=s.won?'Станция ожила':q.name;$('sectorFlavor').textContent=s.won?'Ядро запущено. Станция снова в строю.':q.desc;
 $('main').dataset.biome=q.biome;
 $('biomeTag').firstChild.nodeValue=q.name.toUpperCase()+' ';
 $('mode').textContent=s.won?'КОНТРАКТ ЗАКРЫТ':mult>1?'ФОРСАЖ ×'+mult:M.auto(s)?'АВТО + РУЧНОЙ':'РУЧНОЙ РЕЖИМ';
 $('machineLabel').textContent=s.won?'ЗАПУЩЕНО':mult>1?'ПЕРЕГРЕВ':'ГОТОВ';
 $('combo').textContent='СЕРИЯ '+s.combo;$('unit').textContent='+ '+compact(M.power(s)*mult)+' СПЛАВА';
 $('boost').disabled=s.won||s.charge<100||mult>1;$('boostSub').textContent=mult>1?Math.ceil((s.boostUntil-now)/1000)+' сек. осталось':'Заряд '+Math.floor(s.charge)+'%';
 $('boostFill').style.width=(mult>1?100:s.charge)+'%';$('press').disabled=s.won;
 $('goal').max=q.target;$('goal').value=s.progress;$('goal').setAttribute('aria-label','Переработано в отсеке');
 $('goalCount').textContent=compact(s.progress)+' / '+compact(q.target);$('goalCount').title=f(s.progress)+' / '+f(q.target);
 $('next').hidden=!M.cleared(s)||s.won;$('next').textContent=s.sector===length-1?'Запустить ядро «Искра»':'Открыть следующий отсек';
 $('hint').textContent=s.won?'Итог: '+f(s.total)+' сплава, '+f(s.clicks)+' ручных ударов.':M.cleared(s)?'Отсек чист. Можно двигаться дальше.':!s.bought.length?'На '+f(M.nodes.p1.cost)+' сплава доступна усиленная плита.':'Попробуй новый режим установки или собери кассеты со сплавом.';
 $('skillCount').textContent=nn(s.bought.length)+' / '+Object.keys(M.nodes).length;$('saveLabel').textContent=failSave?'БЕЗ СОХРАНЕНИЯ':'ЛОКАЛЬНО';
 const d=s.sector+Number(M.cleared(s));$('routeDone').textContent=d+' ИЗ '+length+' ОЧИЩЕНО';$('introDone').textContent=d+' / '+length;
 $('fieldkit').hidden=s.sector===0||s.won;$('chargePack').textContent=s.pack+' / 3';
 const scan=M.scanReady(s);$('scan').disabled=!scan;
 $('scan').textContent=scan?'▧ Вскрыть кассету  +'+compact(Math.ceil(q.target*(M.has(s,'r8')?.054:.027))):s.pack===3?'✓ Все кассеты собраны':'▧ Следующая кассета: '+[23,54,79][s.pack]+'% отсека';
 $('setupRow').hidden=s.sector<2||s.won;$('setupNote').textContent={balanced:'без штрафов',manual:'пресс +26% / дроны −22%',drone:'дроны +25% / пресс −20%'}[s.setup];
 for(const b of document.querySelectorAll('[data-setup]'))b.setAttribute('aria-pressed',String(b.dataset.setup===s.setup));
 const order=M.orderInfo(s);$('orderTitle').textContent=order.label;$('orderReward').textContent=order.claimed?'✓ ЗАЧТЕНО':'+'+compact(order.reward)+' ▲';$('orderStat').textContent=compact(order.value)+' / '+compact(order.count);
 $('claim').hidden=order.claimed||order.value<order.count||s.won;
 const rk=s.sector+':'+M.cleared(s);
 if(rk!==routeKey){routeKey=rk;$('route').replaceChildren();M.sectors.forEach((v,i)=>{const a=document.createElement('div'),b=document.createElement('b'),done=i<s.sector||i===s.sector&&M.cleared(s);a.className='stop '+(done?'done':i===s.sector?'live':'');a.dataset.biome=v.biome;a.textContent=(done?'✓ ':'')+nn(i+1);b.textContent=v.name;a.append(b);$('route').append(a);});}
 getTree();
}
$('scan').onclick=()=>{const n=M.scan(s);if(n){tone('buy');render(Date.now());save();toast('Кассета вскрыта · +'+compact(n)+' сплава');}};
$('claim').onclick=()=>{const n=M.claim(s);if(n){tone('buy');render(Date.now());save();toast('Контракт закрыт · +'+compact(n)+' сплава');}};
for(const b of document.querySelectorAll('[data-setup]'))b.onclick=()=>{if(M.setUp(s,b.dataset.setup)){save();render(Date.now());toast('Режим: '+M.patterns[s.setup].label);}};
$('press').addEventListener('click',press);
const stopHold=()=>{holding=false;clearTimeout(heldTimer)};
$('press').addEventListener('pointerdown',e=>{if(e.button!==0)return;holding=true;const h=()=>{if(holding){press();heldTimer=setTimeout(h,280);}};heldTimer=setTimeout(h,370);});
for(const k of ['pointerup','pointercancel','blur'])window.addEventListener(k,stopHold);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopHold();});
document.addEventListener('keydown',e=>{if(e.code!=='Space'||e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('button,a,input,dialog'))return;e.preventDefault();if(!e.repeat)press();});
$('boost').onclick=()=>{if(M.activate(s)){tone('crit');render(Date.now());toast('Форсаж запущен');}};
$('next').onclick=()=>{const a=M.advance(s);if(!a)return;save();render(Date.now());if(a==='won'){tone('buy');dialog('Контракт выполнен',['Ты очистил 12 отсеков и запустил ядро «Искра».','Переработано '+f(s.total)+' единиц сплава. Кассет: '+f(s.packClaimed)+'. Контрактов: '+f(s.contracts)+'.','В игре: '+(Math.round(s.playMs/60000))+' мин. Без учёта офлайн-выработки.'],[['К станции']]);}else toast('Открыт '+M.sectors[s.sector].name);};
$('sound').onclick=()=>{s.muted=!s.muted;updateSound();if(!s.muted)tone('buy');save();};
function updateSound(){$('sound').textContent='ЗВУК: '+(s.muted?'ВЫКЛ':'ВКЛ');$('sound').setAttribute('aria-pressed',String(!s.muted));$('sound').setAttribute('aria-label',(s.muted?'Включить':'Выключить')+' звук');}
for(const button of document.querySelectorAll('.tabs button'))button.onclick=()=>{branch=button.dataset.branch;document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));getTree();};
$('help').onclick=()=>dialog('Управление',['Нажимай «В пресс» или пробел. На телефоне кнопку можно удерживать. Серия ударов увеличивает выработку.','Трать сплав в дереве навыков, а заполненный форсаж запускай вручную. Улучшения переходят между отсеками. Начиная со Склада, ищи кассеты, выполняй побочные контракты и переключай режимы установки.','Базовая офлайн-выработка дронов: 35% мощности до 45 минут. Ветка дронов расширяет лимит. Игра хранит прогресс в этом браузере.'],[['Понятно']]);
$('reset').onclick=()=>dialog('Начать заново?',['Прогресс на этом устройстве будет удалён.'],[['Отмена'],['Сбросить',()=>{s=M.defaults();treeKey='';routeKey='';updateSound();save();render(Date.now());toast('Контракт начат заново');}]]);
const canvas=$('machine'),ctx=canvas.getContext('2d');let cw=0,ch=0;
function resize(){const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);cw=r.width;ch=r.height;canvas.width=Math.max(1,Math.round(cw*d));canvas.height=Math.max(1,Math.round(ch*d));ctx.setTransform(d,0,0,d,0,0);draw(performance.now());} if(ctx)new ResizeObserver(resize).observe(canvas);
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function poly(pts,c){ctx.fillStyle=c;ctx.beginPath();for(let i=0;i<pts.length;i++)i?ctx.lineTo(...pts[i]):ctx.moveTo(...pts[i]);ctx.closePath();ctx.fill();}
function draw(t){
 if(window.ORBIT&&$('arena').classList.contains('is-3d')){window.ORBIT.render(t,s,M.boost(s,Date.now())>1);return;}
 if(!ctx||!cw||!ch)return;
 const w=cw,h=ch,c=w/2,unit=Math.min(w/440,h/225),x=c,y=h*.49;
 const hot=M.boost(s,Date.now())>1,ac=hot?'#ffbf6a':'#d1ff71';
 const q=!reduce?Math.max(0,1-(t-kick)/195):0, drop=q>0?Math.sin((1-q)*Math.PI)*36:0;
 const grad=ctx.createRadialGradient(c,h*.48,5,c,h*.48,h*.95);grad.addColorStop(0,hot?'#3b2d1f':'#283229');grad.addColorStop(1,'#151919');rect(0,0,w,h,grad);
 ctx.strokeStyle='#a5d09512';ctx.lineWidth=1;ctx.beginPath();
 for(let i=18;i<w;i+=22){ctx.moveTo(i,0);ctx.lineTo(i,h);}
 for(let j=12;j<h;j+=22){ctx.moveTo(0,j);ctx.lineTo(w,j);}ctx.stroke();
 ctx.save();ctx.translate(x,y);ctx.scale(unit,unit);
 const neon=ctx.createRadialGradient(0,38,5,0,38,114);neon.addColorStop(0,hot?'#ffb75e49':'#caff7240');neon.addColorStop(1,'#a4f26a00');rect(-128,-70,256,207,neon);
 poly([[-153,63],[120,63],[150,78],[-130,78]],'#36443b');
 poly([[-130,78],[150,78],[150,92],[-130,92]],'#202823');
 poly([[-153,63],[-130,78],[-130,92],[-153,77]],'#101714');
 rect(-113,-58,17,121,'#202b27');rect(-109,-54,5,111,'#5b7460');rect(92,-58,17,121,'#202b27');rect(95,-55,5,114,'#546b59');
 poly([[-126,-73],[89,-73],[116,-58],[-103,-58]],'#61916e');
 poly([[-103,-58],[116,-58],[116,-35],[-103,-35]],'#3b664c');
 poly([[-126,-73],[-103,-58],[-103,-35],[-126,-48]],'#243b30');
 for(let i=0;i<7;i++)rect(-87+i*12,-51,6,9,i%2?'#253329':ac);
 rect(78,-51,20,7,'#162a20');rect(81,-49,14,3,ac);
 rect(-11,-37,22,32+drop,'#78917b');rect(-2,-37,6,33+drop,'#a3b6a1');
 const py=-8+drop;
 poly([[-66,py],[45,py],[65,py+10],[-49,py+10]],'#78977e');
 poly([[-49,py+10],[65,py+10],[65,py+24],[-49,py+24]],'#45614e');
 poly([[-66,py],[-49,py+10],[-49,py+24],[-66,py+14]],'#293e32');rect(-39,py+19,95,2,ac);
 const height=s.won?0:Math.max(.24,1-s.progress/M.sectors[s.sector].target*.76); 
 for(let i=0;i<21;i++){const bx=((i*43)%137)-68,by=55-((i*37)%24)*height;const cc=['#9eac89','#566b5d','#b0c982','#768952','#95a477'][i%5];
 if(!s.won)poly([[bx,by],[bx+8,by-6],[bx+19,by-4],[bx+16,by+3],[bx+4,by+5]],cc);}
 if(M.auto(s)>0)for(let i=0;i<2;i++){const phase=reduce?i*3:t/550+i*3;const bx=Math.cos(phase)*130,by=-9+Math.sin(phase)*17;rect(bx-10,by,20,9,'#496749');rect(bx-5,by+3,10,3,ac);rect(bx-13,by-2,26,2,'#859986');}
 particles=particles.filter(p=>p.l>0);for(const p of particles){p.x+=p.vx;p.y+=p.vy;p.vy+=.27;p.l-=.055;ctx.globalAlpha=p.l;rect(p.x,47+p.y,3,2,p.c);}ctx.globalAlpha=1;
 ctx.restore();
}
function loop(t){const elapsed=t-lastFrame;lastFrame=t;const now=Date.now();if(!document.hidden)M.tick(s,elapsed,now);if(t-lastUi>210){lastUi=t;render(now);}if(t-lastDraw>30&&(!reduce||t-lastDraw>240)){lastDraw=t;draw(t);}requestAnimationFrame(loop);}
let hiddenAt=0;
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();hiddenAt=Date.now();}else if(hiddenAt){s.saved=hiddenAt;const n=M.idle(s);hiddenAt=0;lastFrame=performance.now();if(n)toast('Дроны переработали '+f(n)+' сплава');save();render(Date.now());}});
window.addEventListener('pagehide',save);setInterval(()=>{if(!document.hidden)save();},2500);
updateSound();save();render(Date.now());requestAnimationFrame(loop);
if(offline)toast('Пока тебя не было: +'+f(offline)+' сплава');
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
