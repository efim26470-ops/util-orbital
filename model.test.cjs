const test=require('node:test'),assert=require('node:assert/strict'),m=require('./model.js');
test('manual rhythm and prerequisites',()=>{const s=m.defaults(0);assert(!m.buy(s,'p2'));assert.equal(m.hit(s,1000,()=>1).n,5);assert.equal(m.hit(s,1100),null);for(let t=2000;t<=17000;t+=1000)m.hit(s,t,()=>1);assert(s.bank>=m.nodes.p1.cost);assert(m.buy(s,'p1'));assert.equal(m.power(s),12);assert(!m.buy(s,'p6'));});
test('forge splits, later tiers, and specialization',()=>{const s=m.defaults();s.sector=4;s.bank=20000000;assert(m.buy(s,'p1'));assert(m.buy(s,'p2'));assert(m.buy(s,'p6'));assert(m.buy(s,'p7'));assert(m.buy(s,'p8'));assert(!m.buy(s,'p9'));s.sector=5;assert(m.buy(s,'p9'));const p=m.power(s);assert(m.setUp(s,'manual'));assert(Math.abs(m.power(s)-p*1.26)<.00001);assert(!m.setUp(s,'typo'));});
test('combo, charge, active boost and decay',()=>{const s=m.defaults(0);for(let i=0;i<25;i++)m.hit(s,1000+i*300,()=>1);assert.equal(s.combo,20);assert.equal(s.charge,100);assert(m.activate(s,8500));assert.equal(m.boost(s,8600),3);assert.equal(m.boost(s,18500),1);assert.equal(m.activate(s,8501),false);});
test('offline limit and side contracts',()=>{const s=m.defaults(0);s.bank=500;assert(m.buy(s,'a1'));assert.equal(m.tick(s,500,500),1.5);assert.equal(m.idle(s,3600000),2835);s.sector=1;s.progress=m.sectors[1].target*.55;assert(m.scanReady(s));assert(m.scan(s)>0);assert(m.scan(s)>0);assert.equal(m.scan(s),0);assert(m.claim(s)>0);assert.equal(m.claim(s),0);const r=m.parse(JSON.stringify(s));assert.equal(r.pack,2);assert(r.order.claimed);});
test('v1 save migration retains upgrades and unlocks the continuation',()=>{const old={sector:4,progress:120000,won:true,bank:264173,bought:['p1','p2','a1','r1']};const s=m.parse(JSON.stringify(old),Date.now());assert.equal(s.sector,5);assert.equal(s.progress,0);assert.equal(s.bank,264173);assert.deepEqual(s.bought,old.bought);assert(!s.won);assert.equal(m.parse('{',0).bank,0);});
test('mixed-play pacing: full 12-sector campaign around an hour',()=>{const s=m.defaults(0);let t=1000,last=0,seed=31;function random(){seed=(1664525*seed+1013904223)>>>0;return seed/2**32;}
for(let i=0;i<27000&&!s.won;i++,t+=200){
 if(t-last>=650){m.hit(s,t,random);last=t;}
 if(i%20===0){const u=Object.values(m.nodes).filter(n=>!m.has(s,n.id)&&s.sector>=n.sector&&!m.requirements(s,n.id).length).sort((a,b)=>a.cost-b.cost);if(u.length)m.buy(s,u[0].id);}
 if(i%8===0){m.activate(s,t);m.scan(s);m.claim(s);}
 m.tick(s,200,t);if(m.cleared(s))m.advance(s);
}
assert(s.won);assert.equal(s.sector,11);assert.equal(s.bought.length,36);assert(s.playMs/60000>=55&&s.playMs/60000<=70);assert.equal(m.hit(s,t),null);assert(m.parse(JSON.stringify(s)).won);});
