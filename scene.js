'use strict';
(function(){
  let cn=document.getElementById('viewport3d');const frame=document.getElementById('arena'), reset=document.getElementById('cameraReset');
  if(!cn)return;
  let gl=cn.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:false,powerPreference:'low-power'});
  const V='attribute vec3 p,n; uniform mat4 viewProj,model; varying vec3 normal,world; void main(){vec4 w=model*vec4(p,1.);world=w.xyz;normal=normalize(mat3(model)*n);gl_Position=viewProj*w;}';
  const F='precision mediump float; uniform vec3 tint; uniform float emit; varying vec3 normal,world; void main(){float a=max(dot(normalize(normal),normalize(vec3(-.6,.9,.48))),0.); float rim=max(dot(normalize(normal),normalize(vec3(.4,.25,-.9))),0.); float haze=smoothstep(5.,15.,length(world.xz)); vec3 c=tint*(.48+.65*a+.16*rim+emit); gl_FragColor=vec4(mix(c,vec3(.055,.078,.073),haze*.7),1.);}';
  function shader(kind,src){const z=gl.createShader(kind);gl.shaderSource(z,src);gl.compileShader(z);if(!gl.getShaderParameter(z,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(z));return z;}
  let program, cpu;
  if(gl){try{program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,V));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,F));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
  }catch{const replacement=cn.cloneNode(false);cn.replaceWith(replacement);cn=replacement;gl=null;}}
  if(!gl){cpu=cn.getContext('2d',{alpha:false});if(!cpu)return;}
  const pts=[];
  function face(a,b,c,d,normal){for(const p of [a,b,c,a,c,d])pts.push(...p,...normal);}
  face([-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5],[0,0,1]);
  face([.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5],[0,0,-1]);
  face([-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5],[-1,0,0]);
  face([.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5],[1,0,0]);
  face([-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5],[0,1,0]);
  face([-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5],[0,-1,0]);
  let U=null;
  if(gl){const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(pts),gl.STATIC_DRAW);
    for(const [name,offset] of [['p',0],['n',12]]){const l=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,24,offset);}
    U=Object.fromEntries(['viewProj','model','tint','emit'].map(x=>[x,gl.getUniformLocation(program,x)]));
  }
  let vp, eye, faces, ground, onGround;
  function screen(x,y,z){
    const u=vp[0]*x+vp[4]*y+vp[8]*z+vp[12],v=vp[1]*x+vp[5]*y+vp[9]*z+vp[13],m=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];
    return m>.15?[(u/m*.5+.5)*w,(.5-v/m*.5)*h,m]:null;
  }
  function drawFaces(list){
    list.sort((a,b)=>b.depth-a.depth);
    for(const f of list){const [one,...rest]=f.points;cpu.beginPath();cpu.moveTo(one[0],one[1]);for(const p of rest)cpu.lineTo(p[0],p[1]);cpu.closePath();cpu.fillStyle=f.fill;cpu.fill();}
  }
  function softBox(x,y,z,w0,h0,d0,tint,a,b,p,q,emit){
    for(let i=0;i<pts.length;i+=36){
      const vx=pts[i+3],vy=pts[i+4],vz=pts[i+5];
      const ni=[a*p*vx-a*q*vy+b*vz,q*vx+p*vy,-b*p*vx+b*q*vy+a*vz];
      if(dot(ni,[eye[0]-x,eye[1]-y,eye[2]-z])<=0)continue;
      const v=[];
      for(const j of [0,6,12,30]){const k=i+j, x0=pts[k]*w0,y0=pts[k+1]*h0,z0=pts[k+2]*d0;v.push(screen(x+a*p*x0-a*q*y0+b*z0,y+q*x0+p*y0,z-b*p*x0+b*q*y0+a*z0));}
      if(v.some(pt=>!pt))continue;
      const h=Math.min(.70,Math.max(0,(Math.hypot(x,z)-5)/10)*.7);
      const shade=.48+.65*Math.max(0,dot(ni,[-.48,.72,.38]))+.16*Math.max(0,dot(ni,[.39,.24,-.87]))+emit;
      const arr=tint.map((c,i)=>Math.min(255,Math.round((c*shade*(1-h)+[.055,.078,.073][i]*h)*255)));
      (onGround?ground:faces).push({depth:v.reduce((s,p)=>s+p[2],0)/4,points:v,fill:'rgb('+arr.join(',')+')'});
    }
  }
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const norm=a=>{const d=Math.hypot(...a)||1;return a.map(x=>x/d);};
  const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
  function look(eye,target){
    const z=norm(eye.map((x,i)=>x-target[i])),x=norm(cross([0,1,0],z)),y=cross(z,x);
    return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1];
  }
  function mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o;}
  function proj(fov,a){const f=1/Math.tan(fov/2),n=.1,b=70;return [f/a,0,0,0,0,f,0,0,0,0,(b+n)/(n-b),-1,0,0,2*b*n/(n-b),0];}
  const colors={
    floor:[.13,.185,.16], grid:[.19,.25,.22], grid2:[.27,.33,.29], shadow:[.055,.084,.067], steel:[.26,.42,.33], dark:[.10,.18,.145],
    deep:[.07,.115,.10], light:[.43,.57,.46], beam:[.83,1,.42], amber:[1,.62,.27], ice:[.34,.83,.80],
    plate:[.36,.40,.28], pale:[.60,.67,.40], rust:[.56,.31,.16], white:[.61,.71,.63]
  };
  const envs={
    dock:{key:[.70,1,.56],sky:'#192e32',shadow:'#09171c',planet:'#64999a',air:[.075,.13,.14],metal:[.26,.45,.39],tag:'orbital'},
    thermal:{key:[1,.62,.33],sky:'#502824',shadow:'#150c16',planet:'#a6594c',air:[.18,.075,.061],metal:[.52,.27,.25],tag:'thermal'},
    ice:{key:[.44,.86,1],sky:'#163951',shadow:'#091922',planet:'#66a9bd',air:[.063,.15,.21],metal:[.26,.46,.58],tag:'cryo'},
    void:{key:[.75,.61,1],sky:'#30284a',shadow:'#100e20',planet:'#7560ad',air:[.12,.09,.19],metal:[.41,.33,.57],tag:'void'},
    sun:{key:[1,.83,.44],sky:'#5b422b',shadow:'#191019',planet:'#d99c57',air:[.20,.135,.071],metal:[.56,.42,.26],tag:'sun'}
  };
  const STARS=Array.from({length:90},(_,i)=>[((i*271)%997)/997,((i*137)%647)/647,i%9===0?2:1,((i*47)%51+14)/100]);
  function orbitSky(e,t){
    const from=cpu.createLinearGradient(0,0,w,h);from.addColorStop(0,e.sky);from.addColorStop(.83,e.shadow);from.addColorStop(1,'#0b1118');cpu.fillStyle=from;cpu.fillRect(0,0,w,h);
    for(const [x0,y0,r,opacity] of STARS){const x=((x0+yaw*.032)%1+1)%1*w,y=y0*h*.64;cpu.fillStyle='rgba(215,235,255,'+opacity+')';cpu.fillRect(x,y,r,r);}
    const x=w*(.71+.12*Math.sin(yaw)),y=h*.31,r=h*.25;
    const glow=cpu.createRadialGradient(x,y,r*.2,x,y,r*1.6);glow.addColorStop(0,e.planet+'bb');glow.addColorStop(.45,e.planet+'44');glow.addColorStop(1,e.planet+'00');
    cpu.fillStyle=glow;cpu.fillRect(x-r*2,y-r*2,4*r,4*r);
    const disk=cpu.createRadialGradient(x-r*.43,y-r*.56,.08*r,x,y,r);
    disk.addColorStop(0,e.planet);disk.addColorStop(.57,e.sky);disk.addColorStop(1,e.shadow);
    cpu.beginPath();cpu.arc(x,y,r,0,Math.PI*2);cpu.fillStyle=disk;cpu.fill();
    cpu.beginPath();cpu.arc(x,y,r,3.54,5.67);cpu.lineWidth=1.5;cpu.strokeStyle=e.planet+'95';cpu.stroke();
    if(e.tag==='sun'||e.tag==='void'){cpu.save();cpu.translate(x,y);cpu.rotate(-.27);cpu.strokeStyle=e.planet+'70';cpu.lineWidth=1.5;for(const m of [1.32,1.43,1.55]){cpu.beginPath();cpu.ellipse(0,0,r*m,r*.28,0,0,Math.PI);cpu.stroke();}cpu.restore();}
    const floor=cpu.createLinearGradient(0,h*.4,0,h);floor.addColorStop(0,e.shadow+'05');floor.addColorStop(1,e.shadow);cpu.fillStyle=floor;cpu.fillRect(0,h*.42,w,h*.58);
  }
  function block(x,y,z,w,h,d,c,ry=0,rz=0,e=0){
    const a=Math.cos(ry),b=Math.sin(ry),p=Math.cos(rz),q=Math.sin(rz);
    if(cpu){softBox(x,y,z,w,h,d,colors[c]||c,a,b,p,q,e);return;}
    gl.uniformMatrix4fv(U.model,false,[a*p*w,q*w,-b*p*w,0,-a*q*h,p*h,b*q*h,0,b*d,0,a*d,0,x,y,z,1]);
    gl.uniform3fv(U.tint,colors[c]||c);gl.uniform1f(U.emit,e);gl.drawArrays(gl.TRIANGLES,0,36);
  }
  const PIECES=Array.from({length:29},(_,i)=>({x:-2.7+((i*71)%99)/55,z:.4+((i*43)%109)/57,y:.21+(i%5)*.11,a:i*2.39,c:['plate','pale','rust','light','dark'][i%5]}));
  const normalMotion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  let yaw=.66,pitch=.45,drag=null,w=0,h=0,lastDraw=0,lastHit=0,impact=0,flown=[],enabled=true;
  
  function size(){const r=cn.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,1.7);w=Math.max(1,Math.round(r.width*d));h=Math.max(1,Math.round(r.height*d));if(cn.width!==w||cn.height!==h){cn.width=w;cn.height=h;if(gl)gl.viewport(0,0,w,h);}}
  function useOnce(){if(enabled&&typeof press==='function')press();}
  cn.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,moved:false};cn.setPointerCapture(e.pointerId);});
  cn.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const x=e.clientX-drag.x,y=e.clientY-drag.y;if(Math.hypot(x,y)>7||drag.moved){drag.moved=true;yaw=drag.yaw-x*.011;pitch=Math.max(.22,Math.min(.94,drag.pitch+y*.007));}});
  cn.addEventListener('pointerup',e=>{if(drag&&drag.id===e.pointerId){const moved=drag.moved;drag=null;if(!moved)useOnce();}});
  cn.addEventListener('pointercancel',()=>drag=null);
  cn.addEventListener('keydown',e=>{if(e.code==='Enter'||e.code==='Space'){e.preventDefault();e.stopPropagation();if(!e.repeat)useOnce();}else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();yaw+=e.key==='ArrowLeft'?.18:-.18;}else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();pitch=Math.max(.22,Math.min(.94,pitch+(e.key==='ArrowUp'?.09:-.09)));}});
  reset.onclick=()=>{yaw=.66;pitch=.45;};
  cn.addEventListener('webglcontextlost',e=>{e.preventDefault();enabled=false;frame.classList.remove('is-3d');cn.hidden=true;reset.hidden=true;});
  cn.hidden=false;reset.hidden=false;frame.classList.add('is-3d');frame.dataset.renderer=gl?'webgl':'software';new ResizeObserver(size).observe(cn);size();
  function render(t,state,hot){
    if(!enabled||!w||!h||document.hidden||t-lastDraw<(normalMotion?29:110))return;
    lastDraw=t;
    if(lastHit!==state.clicks){lastHit=state.clicks;impact=t;if(normalMotion&&!state.won){for(let i=0;i<8;i++)flown.push([t,(Math.random()-.5)*5,Math.random()*1.8-1.1,Math.random()]);}}
    const f=Math.min(1,(t-impact)/215),drop=normalMotion&&impact?Math.sin(f*Math.PI)*.52:0;
    const q=window.UTIL.sectors[state.sector],env=envs[q.biome],c=hot?'amber':env.key,r=w/h;
    const distance=r<1.38?12.4:10.4;
    eye=[Math.sin(yaw)*Math.cos(pitch)*distance,Math.sin(pitch)*distance+1.05,Math.cos(yaw)*Math.cos(pitch)*distance];
    vp=mul(proj(r<1.4?.73:.66,r),look(eye,[0,1.02,.45]));
    if(gl){gl.clearColor(...env.air,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(U.viewProj,false,vp);
      block(0,-.17,0,28,.32,28,'floor');
      for(let i=-9;i<=9;i++){block(i,.004,0,.026,.008,20,i%5?'grid':'grid2');block(0,.004,i,20,.008,.026,i%5?'grid':'grid2');}
      block(0,.015,0,5.6,.01,4.6,'shadow');
    }else{
      orbitSky(env,t);
      cpu.strokeStyle=env.planet+'38';cpu.lineWidth=1;cpu.beginPath();
      for(let i=-10;i<=10;i++)for(let j=-10;j<10;j++)for(const g of [[i,j,i,j+1],[j,i,j+1,i]]){const p=screen(g[0],0,g[1]),q=screen(g[2],0,g[3]);if(p&&q){cpu.moveTo(p[0],p[1]);cpu.lineTo(q[0],q[1]);}}
      cpu.stroke();
      faces=[];ground=[];onGround=true;block(0,.015,0,5.6,.01,4.6,'shadow');drawFaces(ground);onGround=false;
    }
block(0,.12,-.12,5.25,.25,3.8,'deep');
    block(0,.30,-.24,4.2,.18,2.4,'dark');
    block(0,.38,-.24,3.7,.085,2.07,'light');
    for(const x of [-1.6,1.6])for(const z of [-1.07,.58]){
      block(x,1.47,z,.22,2.29,.24,'dark');block(x+.035,1.47,z+.05,.11,2.27,.15,'steel');block(x,.48,z,.34,.20,.37,'light');
    }
    block(0,2.69,-.27,3.98,.44,2.18,'dark');
    block(0,2.86,-.27,3.82,.31,2.06,env.metal);
    block(0,2.94,-.195,3.5,.11,1.95,'light');
    for(let i=0;i<8;i++)block(-1.43+i*.31,2.73,.85,.155,.14,.026,i%3===0?'deep':c,0,0,i%3===0?0:.45);
    block(1.47,2.73,.85,.4,.21,.03,'deep');block(1.47,2.73,.87,.27,.055,.02,c,0,0,.54);
    block(0,2.03-drop*.4,-.23,.32,1.04+drop*.52,.31,'white');
    block(0,1.42-drop,-.25,2.24,.24,1.42,'steel');
    block(0,1.25-drop,-.25,2.12,.13,1.34,'dark');block(0,1.27-drop,.43,1.88,.036,.035,c,0,0,.48);
    block(0,.52,1.13,2.10,.16,1.17,'dark');
    for(let i=0;i<7;i++)block(0,.61,.62+i*.168,1.92,.055,.042,i%2?'steel':'light');
    for(const x of [-1.05,1.05])block(x,.62,1.13,.12,.19,1.24,'steel');
    block(-2.16,.22,1.48,2.15,.22,2.02,'dark');
    for(const x of [-3.17,-1.15])block(x,.45,1.48,.13,.35,2.04,'steel');
    block(-2.16,.43,2.45,2.04,.28,.13,'light');
    const fill=Math.max(.12,1-state.progress/q.target);const pile=state.won?0:Math.ceil(PIECES.length*fill);
    for(let i=0;i<pile;i++){const p=PIECES[i];block(p.x-.18,p.y+.13,p.z,.27,.13,.32,p.c,p.a,p.a*.3);}
    if(!state.won)for(let i=0;i<4;i++){const pos=(normalMotion?(t*.0011+i*.36)%1.3:i*.31);block(Math.sin(i*2)*.62,.67,1.68-pos,.23,.09,.26,PIECES[i].c,i*1.1,.12);}
    block(2.58,.22,-.15,1.30,.32,1.1,'deep');block(2.58,.42,-.15,1.20,.12,1.03,'steel');
    for(let i=0;i<3;i++)block(2.58,.53+i*.045,-.15,.83-i*.1,.07,.63-i*.07,i===2?c:'plate',i*.17,0,i===2?.29:0);
    for(const side of [-1,1]){
      const x=side*4.3;
      block(x,.25,-2.36,.45,.50,.53,'dark');
      block(x,1.15,-2.36,.16,2.05,.17,env.metal);
      block(x,2.40,-2.36,.28,.10,.27,c,0,0,.65);
      block(x-side*.38,.10,-1.43,.26,.12,1.30,'deep');
    }
    for(let i=0;i<5;i++){block(-3.2+i*.34,.02,3.26,.18,.018,.11,c,0,.1,.20);block(1.86+i*.23,.02,2.72,.12,.02,.08,c,0,0,.24);}
    if(env.tag==='thermal')for(let i=0;i<4;i++){block(-3.6+i*.29,.17,-1.43,.19,.16,1.14,'rust');block(-3.6+i*.29,.26,-1.43,.08,.04,1.11,c,0,0,.35);}
    if(env.tag==='cryo')for(let i=0;i<4;i++){block(3.42,.3+i*.16,-1.55,.60-i*.09,.14,.53-i*.09,env.metal,i*.38);if(i===3)block(3.42,.84,-1.54,.20,.09,.18,c,.5,0,.3);}
    if(env.tag==='void')for(let i=0;i<3;i++){block(-3.58,.22+i*.34,-.88,.75,.30,.67,env.metal,i*.11);block(-3.58,.24+i*.34,-.52,.32,.053,.025,c,0,0,.35);}
    if(env.tag==='sun')for(let i=0;i<3;i++){block(3.55,.45+i*.34,-1.29,.89,.06,.67,env.metal,-.22,.43);for(let j of [-.23,0,.23])block(3.55+j,.5+i*.34,-1.29,.025,.02,.64,c,-.22,.43,.28);}
    if(window.UTIL.scanReady(state)){const amp=normalMotion?.05*Math.sin(t*.004):0;block(-2.39,.79+amp,1.30,.59,.22,.46,'dark',.3);block(-2.39,.924+amp,1.30,.45,.04,.32,c,.3,0,.84);}
    if(state.bought.some(k=>k[0]==='a'))for(let i=0;i<2;i++){
      const phase=normalMotion?t/710+i*3.14:i*3.14,bx=Math.cos(phase)*2.65,bz=Math.sin(phase)*1.1,by=1.42+Math.sin(phase*2)*.2;
      block(bx,by,bz,.38,.16,.29,'steel',-phase);block(bx,by-.081,bz,.22,.025,.17,c,-phase,0,.65);
      for(const j of [-.22,.22])block(bx+j,by+.07,bz,.28,.025,.22,'light',phase);
    }
    flown=flown.filter(p=>t-p[0]<470);
    for(const [start,vx,vz,roll] of flown){const x=(t-start)/1000;block(vx*x,.6+(3+roll*2)*x-9*x*x,.3+vz*x,.045,.045,.045,c,roll+x*8,0,.72);}
    if(cpu)drawFaces(faces);
  }
  window.ORBIT={render};
})();
