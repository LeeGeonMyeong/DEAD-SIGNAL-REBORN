/* Stage 01: two photographic miniature viewpoints. Interactive hotspots remain
   tied to their pictured location as the camera zooms and pans. */
const DEPOT_POINTS=[
  {id:'map1',label:'낡은 트럭',overview:[.311,.591],detail:[.316,.624]},
  {id:'map2',label:'배급 공고 게시판',overview:[.846,.451],detail:[.883,.401]},
  {id:'food',label:'식량 더미',overview:[.188,.744],detail:[.132,.815]},
  {id:'child',label:'굶주린 아이',overview:[.650,.560],detail:[.687,.534]},
  {id:'journal',label:'배급소 사무실',overview:[.626,.259],detail:[.614,.274]},
  {id:'crate',label:'보급 상자',overview:[.807,.730],detail:[.894,.768]}
];
class DepotDiorama{
 constructor(root,inspect,found,options={}){
  this.root=root;this.inspect=inspect;this.found=found;this.options=options;this.view='overview';this.zoom=1;this.cx=.5;this.cy=.5;this.dead=false;this.down=null;this.points=new Map();this.lastMoved=0;
  this.scene=options.scene;this.targets=this.scene?.points||DEPOT_POINTS;
  root.innerHTML='<div class="depot-picture"><img class="depot-bg" alt="현장 미니어처 전경" src="'+(this.scene?.image||'depot-overview.webp')+'" draggable="false"><img class="depot-bg depot-close" alt="현장 근접 시점" src="'+(this.scene?.image||'depot-detail.webp')+'" draggable="false"></div><div class="depot-shading"></div><div class="depot-points"></div>';
  this.img=root.querySelector('.depot-picture');this.layer=root.querySelector('.depot-points');
  for(const p of this.targets){const b=document.createElement('button');b.className='depot-point'+(p.id==='journal'?' optional-point':'');b.dataset.target=p.id;b.setAttribute('aria-label',p.label+' 조사');b.innerHTML='<span class="point-ring"><i></i></span><span class="point-label">'+p.label+'</span>';b.addEventListener('click',e=>{e.stopPropagation();if(Date.now()-this.lastMoved<180)return;if(this.view==='overview'){this.focus(p.id);return}this.inspect(p.id)});this.layer.append(b);this.points.set(p.id,b)}
  this.ro=new ResizeObserver(()=>this.draw());this.ro.observe(root);
  this.listeners=[];
  const on=(name,fn,opts)=>{root.addEventListener(name,fn,opts);this.listeners.push([name,fn,opts])};
  on('pointerdown',e=>{if(e.target.closest('button')||e.button!==0)return;this.down={x:e.clientX,y:e.clientY,cx:this.cx,cy:this.cy,moved:false};root.setPointerCapture(e.pointerId);root.classList.add('panning')});
  on('pointermove',e=>{if(!this.down)return;const dx=e.clientX-this.down.x,dy=e.clientY-this.down.y;if(Math.hypot(dx,dy)>4)this.down.moved=true;if(this.down.moved){this.cx=this.down.cx-dx/this.iw;this.cy=this.down.cy-dy/this.ih;this.draw()}});
  const up=()=>{if(this.down?.moved)this.lastMoved=Date.now();this.down=null;root.classList.remove('panning')};on('pointerup',up);on('pointercancel',up);
  on('wheel',e=>{e.preventDefault();this.zoomBy(e.deltaY<0?1.12:.89)},{passive:false});
  this.draw()
 }
 snapshot(){return {view:this.view,zoom:this.zoom,cx:this.cx,cy:this.cy}}
 stop(){this.dead=true;this.ro.disconnect();this.listeners.forEach(([name,fn,opts])=>this.root.removeEventListener(name,fn,opts))}
 reset(){this.setView('overview')}
 setView(view){this.view=view;this.zoom=this.scene&&view==='detail'?1.18:1;this.cx=.5;this.cy=.5;this.draw()}
 focus(id){const p=this.targets.find(v=>v.id===id);if(!p)return;this.view='detail';this.zoom=this.scene?1.85:1.65;[this.cx,this.cy]=p.detail;this.draw();this.points.get(id)?.focus({preventScroll:true})}
 zoomBy(n){this.zoom=Math.max(1,Math.min(2.65,this.zoom*n));this.draw()}
 draw(){
  if(this.dead)return;const w=this.root.clientWidth,h=this.root.clientHeight;if(!w||!h)return;
  const scale=Math.min(w/1672,h/941)*this.zoom;this.iw=1672*scale;this.ih=941*scale;
  const limit=(v,sz,viewport)=>sz<=viewport?.5:Math.max(viewport/(2*sz),Math.min(1-viewport/(2*sz),v));
  this.cx=limit(this.cx,this.iw,w);this.cy=limit(this.cy,this.ih,h);
  const x=w/2-this.cx*this.iw,y=h/2-this.cy*this.ih;
  Object.assign(this.img.style,{width:this.iw+'px',height:this.ih+'px',left:x+'px',top:y+'px'});
  this.root.classList.toggle('close-view',this.view==='detail');
  for(const p of this.targets){const b=this.points.get(p.id),at=p[this.view],px=x+at[0]*this.iw,py=y+at[1]*this.ih;const visible=px>18&&px<w-18&&py>34&&py<h-30&&!this.found(p.id);b.hidden=!visible;b.style.left=px+'px';b.style.top=py+'px';b.classList.toggle('detail-point',this.view==='detail');b.setAttribute('aria-label',p.label+(this.view==='overview'?' 근접 보기':' 조사'))}
  this.options.onView?.({view:this.view,zoom:this.zoom})
 }
}
