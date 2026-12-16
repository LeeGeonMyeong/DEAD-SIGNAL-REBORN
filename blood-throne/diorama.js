/* 실제 3차원 좌표/면을 투영하는 가벼운 디오라마. 외부 라이브러리 없이 회전과 확대 지원. */
class Diorama {
 constructor(canvas,stage,onPick,found,options={}) {
  this.canvas=canvas;this.ctx=canvas.getContext('2d');this.stage=stage;this.onPick=onPick;this.found=found;this.options=options;
  this.az=.7;this.el=.66;this.zoom=1;this.parts=[];this.floor=[];this.targets=[];this.hit=[];this.pointer=null;this.points=new Map();this.hover=null;this.dead=false;this.resize=()=>this.draw();
  this.build();this.bind();this.ro=new ResizeObserver(this.resize);this.ro.observe(canvas);this.draw();
 }
 stop(){this.dead=true;this.ro.disconnect()}
 reset(){this.az=.7;this.el=.66;this.zoom=1;this.draw()}
 zoomBy(n){this.zoom=Math.max(.72,Math.min(1.85,this.zoom*n));this.draw()}
 rotate(n){this.az+=n;this.draw()}
 bind(){
  let c=this.canvas;c.style.touchAction='none';
  c.onwheel=e=>{e.preventDefault();this.zoomBy(e.deltaY<0?1.10:.91)};
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);this.points.set(e.pointerId,{x:e.clientX,y:e.clientY});this.pointer={x:e.clientX,y:e.clientY,moved:false};c.style.cursor='grabbing'};
  c.onpointermove=e=>{
   let rect=c.getBoundingClientRect();
   if(this.points.has(e.pointerId)){
    let prev=this.points.get(e.pointerId);if(this.points.size===2){const other=[...this.points.entries()].find(([id])=>id!==e.pointerId)[1],d1=Math.hypot(prev.x-other.x,prev.y-other.y),d2=Math.hypot(e.clientX-other.x,e.clientY-other.y);if(d1>0)this.zoomBy(d2/d1);this.pointer.moved=true}
    else {let dx=e.clientX-prev.x,dy=e.clientY-prev.y;if(Math.hypot(e.clientX-this.pointer.x,e.clientY-this.pointer.y)>5)this.pointer.moved=true;if(this.pointer.moved){this.az-=dx*.009;this.el=Math.max(.35,Math.min(1.22,this.el+dy*.006));this.draw()}}
    this.points.set(e.pointerId,{x:e.clientX,y:e.clientY});
   }else{let target=this.pick(e.clientX-rect.left,e.clientY-rect.top);if(target!==this.hover){this.hover=target;this.draw()}c.style.cursor=target?'pointer':'grab'}
  };
  c.onpointerup=e=>{let pt=this.pointer,rect=c.getBoundingClientRect();if(pt&&!pt.moved&&this.points.size===1){let p=this.pick(e.clientX-rect.left,e.clientY-rect.top);if(p)this.onPick(p.id)}this.points.delete(e.pointerId);if(!this.points.size)this.pointer=null;c.style.cursor='grab'};
  c.onpointercancel=e=>{this.points.delete(e.pointerId);this.pointer=null};c.onpointerleave=()=>{if(!this.points.size){this.hover=null;this.draw()}};
 }
 pick(x,y){let near=this.hit.filter(h=>Math.hypot(x-h.x,y-h.y)<Math.max(16,h.size)).sort((a,b)=>Math.hypot(x-a.x,y-a.y)-Math.hypot(x-b.x,y-b.y));return near[0]?.target||null}
 face(v,c,n,group='solid',detail=false){(group==='floor'?this.floor:this.parts).push({v,c,n,detail})}
 box(x,y,z,w,h,d,c,group='solid',rot=0){
  let pts=[[-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1],[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]].map(([a,b,f])=>{let X=a*w/2,Z=f*d/2;return [x+X*Math.cos(rot)+Z*Math.sin(rot),y+b*h,z-X*Math.sin(rot)+Z*Math.cos(rot)]});
  let n=(a,b,d)=>[a*Math.cos(rot)+d*Math.sin(rot),b,-a*Math.sin(rot)+d*Math.cos(rot)];
  [[[0,1,5,4],n(0,0,-1)],[[1,2,6,5],n(1,0,0)],[[2,3,7,6],n(0,0,1)],[[3,0,4,7],n(-1,0,0)],[[4,5,6,7],n(0,1,0)]].forEach(([ids,normal])=>this.face(ids.map(i=>pts[i]),c,normal,group,true));
 }
 cyl(x,y,z,r,h,c,segments=10,axis='y'){
  let p=(a,b)=>{let u=Math.cos(a)*r,v=Math.sin(a)*r;return axis==='x'?[x+b,y+u,z+v]:[x+u,y+b,z+v]};
  for(let i=0;i<segments;i++){let a=i*Math.PI*2/segments,b=(i+1)*Math.PI*2/segments,m=(a+b)/2;
   this.face([p(a,0),p(b,0),p(b,h),p(a,h)],c,axis==='x'?[0,Math.cos(m),Math.sin(m)]:[Math.cos(m),0,Math.sin(m)],'solid',true)}
  this.face(Array.from({length:segments},(_,i)=>p(i*Math.PI*2/segments,h)),c,axis==='x'?[1,0,0]:[0,1,0]);
  if(axis==='x')this.face(Array.from({length:segments},(_,i)=>p(-i*Math.PI*2/segments,0)),c,[-1,0,0]);
 }
 target(id,x,y,z,opts={}){this.targets.push({id,x,y,z,...opts})}
 rubble(x,z,n=8){for(let i=0;i<n;i++){let a=i*2.399,d=.18+((i*17)%8)*.12;this.box(x+Math.cos(a)*d,0,z+Math.sin(a)*d,.18+(i%3)*.13,.1+(i%4)*.075,.19+(i%2)*.21,['#6e6660','#55595a','#85776a'][i%3],'solid',a)}} 
 fence(x,z,length,rot=0){let X=v=>x+Math.cos(rot)*v,Z=v=>z-Math.sin(rot)*v;for(let i=0;i<=length;i+=.75){this.box(X(i-length/2),0,Z(i-length/2),.095,1.45,.095,'#73736a');if(i<length-.5){this.box(X(i-length/2+.35),.16,Z(i-length/2+.35),.035,1.10,.045,'#77766a');this.box(X(i-length/2+.60),.16,Z(i-length/2+.60),.035,1.10,.045,'#686d67')}}
  for(let y of [.3,.79,1.28])this.box(x,y,z,length,.055,.075,'#878078','solid',rot)}
 wall(x,z,w,h,d,rot=0){this.box(x,0,z,w,h,d,'#5b6264','solid',rot);this.box(x,h,z,w+.13,.16,d+.13,'#7e7b71','solid',rot);for(let i=0;i<Math.floor(w/.75);i++){let v=-w/2+.38+i*.75;this.box(x+Math.cos(rot)*v,.1,z-Math.sin(rot)*v,.69,.1,d+.025,'#3d464b','solid',rot)}}
 crate(x,z,size=.65,y=0){this.box(x,y,z,size,size*.7,size,'#7d6446');for(let a of [-.32,.32]){this.box(x+size*a,y,z,size*.09,size*.75,size+.035,'#b09462');this.box(x,y+size*.64,z+size*a,size+.025,.08,size*.1,'#a2875c')}this.box(x,y+size*.71,z,size*.9,.05,size*.9,'#665640')}
 barrel(x,z,y=0,c='#966a44'){this.cyl(x,y,z,.27,.64,c);this.cyl(x,y+.13,z,.285,.07,'#454e50');this.cyl(x,y+.51,z,.285,.07,'#454e50');this.cyl(x,y+.64,z,.265,.045,'#817b65')}
 person(x,z,c='#8e6e55',small=false,y=0,kneel=false){let s=small?.65:1,h=kneel?.55:1;this.box(x-.13*s,y,z,.17*s,.50*s*h,.21*s,'#343c3c');this.box(x+.13*s,y,z,.17*s,.50*s*h,.21*s,'#343c3c');this.box(x,y+.48*s*h,z,.50*s,.63*s,.32*s,c);this.box(x-.31*s,y+.48*s*h,z,.14*s,.52*s,.16*s,c);this.box(x+.31*s,y+.48*s*h,z,.14*s,.52*s,.16*s,c);this.cyl(x,y+1.10*s-.48*s*(1-h),z,.19*s,.29*s,'#b0a28e',8);this.box(x,y+1.25*s-.48*s*(1-h),z+.177*s,.13*s,.045*s,.035*s,'#e0583d')}
 paper(x,y,z,c='#e3d3a0'){this.box(x,y,z,.42,.065,.30,c);this.box(x,y+.065,z,.29,.013,.026,'#7b6248');this.box(x,y+.065,z+.085,.23,.013,.018,'#7b6248')}
 desk(x,z){this.box(x,.73,z,1.15,.12,.7,'#947b5d');for(let dx of [-.47,.47])for(let dz of [-.24,.24])this.box(x+dx,0,z+dz,.09,.74,.09,'#555759')}
 tower(x,z){for(let dx of [-.50,.50])for(let dz of [-.50,.50])this.box(x+dx,0,z+dz,.16,3.0,.16,'#7b7a71');for(let y of [.45,1.42,2.43]){this.box(x,y,z,1.16,.12,.15,'#646f71');this.box(x,y,z,.15,.12,1.16,'#646f71')}
  this.box(x,2.85,z,1.55,.18,1.55,'#8c8d81');for(let dx of [-.71,.71]){this.box(x+dx,3.03,z,.09,.43,1.48,'#646d71')}this.box(x,3.03,z-.71,1.48,.43,.09,'#646d71');this.box(x,3.03,z+.71,1.48,.20,.09,'#646d71');
  for(let i=0;i<9;i++)this.box(x-.58,.30+i*.29,z+.7,.42,.065,.075,'#9b9384');this.box(x-.82,0,z+.7,.06,2.9,.06,'#85877f');this.box(x-.34,0,z+.7,.06,2.9,.06,'#85877f')}
 build(){
  const st=this.stage;
  // 섬의 단면, 부서진 콘크리트 바닥, 돌 조각과 배관
  this.box(0,-.58,0,11.6,.42,9.6,'#303b41','floor');
  this.box(0,-.19,0,11.1,.19,9.1,'#6f7775','floor');
  for(let i=0;i<11;i++)for(let j=0;j<9;j++){let v=(i*47+j*29)%7;this.box(i-5,.004,j-4,.97,.025,.97,['#666b65','#727570','#77786f','#6b706d','#68695f','#75786f','#616a69'][v],'floor')}
  for(let i=0;i<34;i++){let a=i*2.399,x=Math.sin(a)*5.20,z=Math.cos(a)*4.25;this.box(x,-.45,z,.35+(i%3)*.17,.38+(i%4)*.12,.32+(i%5)*.16,['#4c595a','#666a61','#3d484e'][i%3],'floor',a)}
  for(let i=0;i<16;i++){let x=((i*31)%106)/10-5.3,z=((i*53)%82)/10-4.1;this.box(x,.035,z,.14+(i%4)*.12,.055,.12+(i%5)*.10,'#474d4c','floor',i*.7)}
  if(st===0){
   // 버려진 배급소: 트럭, 허물어진 벽, 식량 창고
   this.wall(-2.2,-3.7,5.0,1.7,.34);this.wall(-4.65,-2.0,3.3,1.9,.35,Math.PI/2);this.wall(3.8,-3.1,2.6,2.24,.35);
   this.box(3.75,0,-2.15,2.7,2.05,1.8,'#656765');this.box(3.75,2.05,-2.15,2.95,.22,2.1,'#886c50');this.box(3.75,0,-1.22,1.2,1.58,.09,'#222e32');
   for(let i=0;i<4;i++)this.box(3.0+i*.48,2.30,-2.15,.08,.04,2.07,'#bd8d57');
   // 트럭이 옆으로 넘어져 바퀴와 프레임이 측면에서 드러남
   this.box(-2.2,.35,.72,3.60,1.48,1.37,'#927453','solid',-.06);this.box(-3.95,.38,.65,1.25,1.3,1.25,'#716d5f');
   this.box(-4.04,1.15,1.3,.81,.40,.06,'#28383d');this.box(-4.60,.5,.65,.13,.22,1.3,'#ac9a79');
   for(let x of [-3.3,-1.1]){this.cyl(x-.13,.77,1.52,.47,.27,'#272e30',12,'x');this.cyl(x-.15,.77,1.52,.24,.30,'#787b73',10,'x')}
   for(let i=0;i<6;i++)this.box(-3.65+i*.53,.7,1.43,.10,.75,.10,'#ba965d');
   this.box(-2.1,.08,1.43,2.25,.15,.38,'#242e33');this.paper(-2.14,.12,1.69);this.target('map1',-2.14,.20,1.69,{az:0.05,angle:.95,maxEl:.61});
   this.wall(.25,-.55,2.8,1.96,.22);this.box(.25,1.16,-.69,1.20,.73,.05,'#6c493d');this.box(.25,1.26,-.73,.79,.45,.018,'#e0c8a3');this.target('map2',.25,1.48,-.82,{az:Math.PI,angle:1.08});
   this.crate(3.9,1.4,.78);this.crate(4.65,1.65,.58);this.barrel(3.3,0.6);this.crate(2.8,2.00,.65);this.cyl(2.8,.49,2.0,.14,.25,'#c7aa56');this.target('food',2.8,.77,2.0);
   this.person(.6,2.83,'#8c7164',true);this.target('child',.6,1.03,2.84);this.target('crate',4.65,.55,1.65);this.person(2.8,-.65,'#936849');
   this.fence(-.9,4.3,6);this.rubble(-3.9,-2.7,12);this.rubble(1.6,-.4,10);this.rubble(4.2,3.2,7);this.barrel(-4.45,2.8);this.box(4.52,0,3.72,.23,1.25,.23,'#76776c');this.box(4.52,1.25,3.72,.56,.14,.42,'#8d774c');
  }else if(st===1){
   // 지붕이 무너진 교실과 책상; 교무실 구역
   this.wall(-1.5,-3.7,6.8,2.5,.26);this.wall(-4.85,-2,3.5,2.5,.25,Math.PI/2);this.wall(1,-2.3,2.6,2.3,.24,Math.PI/2);
   for(let i=0;i<4;i++){this.box(-4.05+i*1.3,1.32,-3.55,.83,.7,.04,'#34474d');this.box(-4.05+i*1.3,1.6,-3.51,.86,.06,.04,'#a1b2aa')}
   for(let x of [-3.6,-2.15,-.7])for(let z of [-2.6,-1.2,.2]){this.desk(x,z);this.box(x,.22,z+.55,.45,.09,.41,'#8d7760');this.box(x,.0,z+.7,.06,.45,.17,'#53615e')}
   for(let i=0;i<3;i++){this.box(-4.5,0,1.4+i*.52,.58,1.38,.47,'#7b8684');this.box(-4.19,.21,1.4+i*.52,.04,.91,.42,'#536666')}
   this.paper(-4.12,.67,1.91,'#d1b773');this.target('drawing',-4.05,.84,1.91,{az:1.5,angle:1.45});
   this.desk(3.1,-2.2);this.paper(3.1,.86,-2.2);this.target('certificate',3.1,.98,-2.2,{az:2.15,angle:1.45});this.wall(3.65,-3.65,3.05,1.55,.25);
   this.fence(3.5,2.1,3.6,Math.PI/2);this.box(3.52,1.12,2.2,.22,.17,.08,'#da7a65');this.target('bracelet',3.52,1.3,2.2);
   this.fence(-1.7,4.2,3.5);this.fence(2.8,4.2,2.6);this.box(.43,.72,4.2,1.28,.11,.1,'#929c90');this.box(.45,.56,4.1,.19,.24,.19,'#c2a471');this.target('padlock',.45,.87,4.05,{az:Math.PI,angle:1.8});
   this.box(2,.01,.55,2.4,.05,2.7,'#526d68');this.box(1.1,.065,.55,.04,.02,2.6,'#c2bc9f');this.person(1.2,2.7,'#7299a5',true);this.person(2.3,2.8,'#ad928d',true);this.crate(-2,2.1,.66);this.box(-2,.52,2.1,.34,.23,.3,'#ad8c5f');this.target('music',-2,.85,2.1);this.target('desk',-2.15,.95,-1.2);this.rubble(-.4,-3.6,10);
  }else if(st===2){
   this.wall(-2.4,-3.55,5.2,2.23,.32);this.wall(-4.8,-1.95,3.2,2.05,.28,Math.PI/2);this.wall(-.1,-2.2,2.7,1.45,.24,Math.PI/2);
   for(let z of [-2.5,-.8]){this.box(-3.6,.33,z,1.85,.17,.78,'#718279');for(let x of [-4.4,-2.8])this.box(x,0,z,.09,.36,.8,'#4a5554');this.box(-4.2,.51,z,.38,.15,.6,'#a4aa9e')}
   this.desk(-1.65,-2.35);this.paper(-1.65,.87,-2.35);this.target('ledger',-1.65,1,-2.35,{az:0.45,angle:1.65});this.tower(3.1,-2.6);this.paper(3.1,3.05,-2.6,'#c3d4d8');this.target('report',3.1,3.18,-2.6,{minEl:1.0});
   this.crate(3.1,1.8,.95);this.box(3.1,.4,1.8,.74,.34,.7,'#292d2c');this.paper(3.1,.74,1.8,'#c6a36d');this.target('order',3.1,.82,1.8,{az:.8,angle:1.65});
   this.fence(-2.6,3.9,4.8);this.rubble(-3.8,3.0,8);this.box(-3.77,.22,3.08,.26,.07,.18,'#b7bfc1');this.target('dogtag',-3.77,.43,3.08);
   this.desk(1.3,2.75);this.paper(1.3,.85,2.75,'#adbaaf');this.target('photo',1.3,1.0,2.75);this.barrel(4.55,2.7);this.crate(4.4,-.35,.7);this.box(4.4,.56,-.35,.4,.22,.30,'#606968');this.target('radio',4.4,.9,-.35);this.person(.2,.3,'#566b72');this.person(1.2,.7,'#6a7b83');this.rubble(0,-3.3,10);
  }else if(st===3){
   this.box(0,.04,-.2,1.5,.045,8.3,'#273e3e','floor');this.box(0,.08,1.2,2.1,.17,.7,'#766e62');
   this.wall(-3.5,-3.85,3.5,2.3,.38);this.wall(3.4,-3.85,3.5,2.3,.38);this.wall(-5,-.1,7,1.65,.3,Math.PI/2);this.wall(5,-.1,7,1.65,.3,Math.PI/2);
   for(let [x,z] of [[-3,-1.5],[3,-1.5],[-3,2],[3,2]]){this.desk(x,z);for(let dx of [-.62,.62])for(let dz of [-.48,.48])this.box(x+dx,0,z+dz,.07,1.95,.07,'#92816e');this.box(x,1.88,z,1.62,.13,1.42,x<0?'#796c62':'#827069');for(let j=0;j<4;j++){this.box(x-.55+j*.35,2.02,z,.17,.02,1.38,'#a5957e')}}
   this.person(-3,-.45,'#73644b');this.person(3,-.45,'#87765f');this.person(-3,3,'#5d6369');this.person(3,3,'#867497',true);this.person(1.5,-3.25,'#656b81');
   this.box(3,.87,-1.5,.36,.30,.31,'#997d54');this.cyl(3.28,.5,-1.26,.08,.32,'#91b9b2');this.target('clue1',3.3,.60,-1.21,{az:1.5,angle:1.3,maxEl:.85});
   this.box(.1,.08,-3.55,.18,.025,.36,'#251e25');this.box(-.24,.08,-3.2,.18,.025,.36,'#251e25');this.target('clue2',.08,.24,-3.35,{minEl:1.0});
   this.paper(3.08,.87,-1.65);this.target('clue3',3.04,1.04,-1.66);this.box(-2.65,.20,2.47,.22,.10,.15,'#c9c5a7');this.target('clue4',-2.65,.42,2.47);
   this.box(-3,.86,-1.5,.49,.21,.30,'#775d49');this.cyl(-3,.94,-1.48,.14,.14,'#a18269');this.target('clue5',-3,1.16,-1.5);
   this.box(2.95,.86,2.02,.22,.12,.22,'#c99cc6');this.target('candy',2.95,1.03,2.02);this.target('pin',3,1.03,3);
   for(let x of [-4.2,4.2])for(let z of [-2.5,.3,3.3]){this.barrel(x,z,.0,'#675a67');this.cyl(x,.67,z,.055,.21,'#f2bb76')}
   this.rubble(-4.4,3.9,9);
  }else{
   // 왕좌의 방: 기둥, 중앙 계단, 군단장
   this.box(0,.03,-.1,2.0,.045,8,'#783d3f','floor');
   this.wall(0,-4.0,9.5,2.0,.5);for(let x of [-4.4,-2.2,2.2,4.4])for(let z of [-3.5,2.4]){this.box(x,0,z,.66,.24,.66,'#9b8a78');this.cyl(x,.24,z,.24,2.55,'#858379',8);this.box(x,2.72,z,.73,.24,.73,'#a28b72');}
   this.box(0,.04,-2.55,3.4,.36,2.6,'#82786a');this.box(0,.04,-.85,2.9,.18,.8,'#8e8070');this.box(0,.4,-2.7,2.5,.42,1.65,'#695e55');this.box(0,.82,-3.06,1.45,.65,.87,'#a05e51');this.box(0,.82,-3.45,1.6,1.72,.28,'#b26a58');for(let x of [-.8,.8]){this.box(x,.82,-3.03,.22,.85,.94,'#a68d60');this.cyl(x,1.65,-2.64,.16,.2,'#d0a66e')}
   this.person(0,-2.74,this.options.ending?'#9d4748':'#88756a',false,1.35);for(let i=0;i<4;i++){let x=i<2?-2.9:2.9,z=(i%2)*1.65-.45;this.person(x,z,['#936849','#7599a5','#657e97','#887097'][i],false,0,this.options.ending);this.box(x-.4,1.6,z,.08,1.0,.08,'#95876a');this.box(x-.4,2.0,z,.48,.62,.06,['#af7751','#77a5b8','#6f829b','#9974b0'][i])}this.rubble(-3.6,-3.3,6);this.rubble(3.6,-3.3,6);
  }
 }
 visible(t){if(t.minEl&&this.el<t.minEl)return false;if(t.maxEl&&this.el>t.maxEl)return false;if(t.az!==undefined&&Math.acos(Math.max(-1,Math.min(1,Math.cos(this.az-t.az))))>(t.angle||1.2))return false;return true}
 draw(){
  if(this.dead)return;let c=this.canvas,rect=c.getBoundingClientRect(),w=rect.width,h=rect.height;if(w<10||h<10)return;let ratio=Math.min(2,devicePixelRatio||1);if(c.width!==Math.round(w*ratio)||c.height!==Math.round(h*ratio)){c.width=Math.round(w*ratio);c.height=Math.round(h*ratio)}
  let ctx=this.ctx;ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
  let az=this.az,el=this.el,ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(el),se=Math.sin(el),cam=[sa*ce,se,ca*ce],scale=Math.min(w/15.2,h/10.2)*this.zoom,cx=w*.5,cy=h*.53+scale*.45;
  const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
  const project=([x,y,z])=>[cx+(x*ca-z*sa)*scale,cy-(-x*sa*se+y*ce-z*ca*se)*scale,x*cam[0]+y*cam[1]+z*cam[2]];
  let g=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(w,h)*.65);g.addColorStop(0,'#26343b');g.addColorStop(.65,'#101a20');g.addColorStop(1,'#090d12');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  // 바닥 아래의 부드러운 그림자
  ctx.save();ctx.translate(cx,cy+scale*2.3);ctx.scale(1,.33);let glow=ctx.createRadialGradient(0,0,scale,0,0,scale*6.7);glow.addColorStop(0,'#000c');glow.addColorStop(1,'#0000');ctx.fillStyle=glow;ctx.fillRect(-scale*7,-scale*7,scale*14,scale*14);ctx.restore();
  function shade(hex,f){let v=parseInt(hex.slice(1),16),r=v>>16,g=(v>>8)&255,b=v&255;return 'rgb('+[r,g,b].map((v,i)=>Math.min(255,Math.round(v*f+[5,8,10][i]))).join(',')+')'}
  const drawFaces=faces=>{let ff=[];for(let f of faces){if(dot(f.n,cam)<=.015)continue;let p=f.v.map(project);let depth=p.reduce((s,v)=>s+v[2],0)/p.length;ff.push({f,p,depth})}ff.sort((a,b)=>a.depth-b.depth);for(let {f,p} of ff){let light=.63+.34*Math.max(0,dot(f.n,[-.35,.83,.42]))+.22*Math.max(0,f.n[1]);ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)ctx.lineTo(p[i][0],p[i][1]);ctx.closePath();ctx.fillStyle=shade(f.c,light);ctx.fill();ctx.strokeStyle='rgba(12,17,19,.25)';ctx.lineWidth=.65;ctx.stroke();}};
  drawFaces(this.floor);drawFaces(this.parts);
  // 실제 위치에 표시되며 각도 조건에 맞아야 보이는 조사 표식
  this.hit=[];let color=CHAPTER[this.stage].color;
  for(let t of this.targets.filter(t=>this.visible(t))){if(this.found(t.id))continue;let [x,y]=project([t.x,t.y,t.z]);if(x<12||x>w-12||y<14||y>h-14)continue;
   this.hit.push({x,y,size:20,target:t});let hot=this.hover===t,red=['map2','bracelet','padlock','order'].includes(t.id);ctx.save();ctx.strokeStyle=red?'#ff7771':color;ctx.fillStyle=red?'#ff7771':color;ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=hot?18:8;ctx.lineWidth=hot?2:1.3;let r=hot?10:6;
   ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();ctx.stroke();ctx.globalAlpha=.9;ctx.beginPath();ctx.arc(x,y,2.0,0,7);ctx.fill();ctx.restore();
   if(hot){let obj=[...CHAPTER[this.stage].clues,...CHAPTER[this.stage].extras].find(o=>o.id===t.id);if(obj){ctx.font='600 12px system-ui';let tw=ctx.measureText(obj.name).width+22,tx=Math.max(tw/2+4,Math.min(w-tw/2-4,x)),ty=Math.max(25,y-20);ctx.fillStyle='#10171bf0';ctx.fillRect(tx-tw/2,ty-19,tw,23);ctx.strokeStyle=color;ctx.strokeRect(tx-tw/2,ty-19,tw,23);ctx.textAlign='center';ctx.fillStyle='#f4f0e6';ctx.fillText(obj.name,tx,ty-3);ctx.textAlign='start'}}
  }
  // 방향 표시
  ctx.save();ctx.translate(34,h-34);ctx.strokeStyle='#768a91';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,17,0,7);ctx.stroke();let nx=Math.sin(az)*12,ny=-Math.cos(az)*12;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(nx,ny);ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();ctx.font='10px system-ui';ctx.fillStyle='#bbc6c8';ctx.textAlign='center';ctx.fillText('N',nx,ny-5);ctx.restore();
  this.viewStatus={az,el,visible:this.hit.map(h=>h.target.id)};if(this.options.onView)this.options.onView(this.viewStatus)
 }
}
