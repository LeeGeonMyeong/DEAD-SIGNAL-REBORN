'use strict';
// Chapter 01 — non-combat campaign. Stage 01 saves its own investigation,
// restored map, route and recruitment. The former arena code is not used here.
const qFresh=()=>({introduced:false,found:[],ordered:[],assembled:false,path:['gate'],routeDone:false,completed:false,choice:null});
const clues=[
 {id:'north',name:'북쪽 기록',from:'정문',to:'◆',hint:'고가도로가 무너졌다. 북쪽 길은 사용할 수 없다.',source:'폐차량·운전석 지도',icon:'지도 조각 A'},
 {id:'water',name:'남쪽 기록',from:'◆',to:'●',hint:'낮은 수로와 하역장에는 검은 포자가 고여 있다.',source:'초소·순찰 수첩',icon:'지도 조각 B'},
 {id:'rail',name:'보급 기록',from:'●',to:'보급소',hint:'철문은 잠겼다. 급수탑을 지나 연결된 폐철도는 아직 통행 가능하다.',source:'창고·운송 기록',icon:'지도 조각 C'}
];
const spots=[
 {id:'bus',name:'버려진 차량',x:20,y:65,desc:'식물과 녹이 차량을 뒤덮었다. 떠나기 직전까지 누군가가 이 차량을 사용했던 흔적이 보인다.',items:[
  {name:'부서진 헤드라이트',result:'깨진 유리뿐이다. 지도와 관련된 흔적은 없다.'},
  {name:'운전석의 접힌 종이',result:'낡은 지도 모서리에 무너진 고가도로가 표시되어 있다.',clue:'north'},
  {name:'빈 연료통',result:'바닥까지 말라 있다. 가져갈 물자는 남아 있지 않다.'}]},
 {id:'sentry',name:'버려진 초소',x:19,y:31,desc:'문이 반쯤 열린 초소다. 먼지가 쌓인 책상 위에 오래된 감시 기록이 남아 있다.',items:[
  {name:'깨진 무전기',result:'전원이 들어오지 않는다.'},
  {name:'순찰 수첩',result:'수첩 안쪽에 지형도가 끼워져 있다. 두 지역에 검은 포자가 퍼졌다고 적혀 있다.',clue:'water'},
  {name:'텅 빈 사물함',result:'녹슨 자물쇠만 발견했다.'}]},
 {id:'warehouse',name:'보급 창고',x:80,y:54,desc:'보급 상자는 모두 비어 있다. 입구 한쪽에는 운송 기록을 보관했던 서류함이 있다.',items:[
  {name:'비어 있는 나무 상자',result:'마른 방진포가 들어 있다. 보급품은 없다.'},
  {name:'철제 선반',result:'낡은 도구가 흩어져 있다.'},
  {name:'운송 기록 서류함',result:'창고로 향하는 마지막 운송 지도 조각을 찾아냈다. 안전한 길에 대한 메모가 남아 있다.',clue:'rail'}]},
 {id:'radio',name:'고장 난 전파탑',x:46,y:36,desc:'한때 외부와 신호를 주고받던 시설이다.',items:[
  {name:'수신기 조사',result:'무전은 끊겼다. 주변 지역의 자료는 차량이나 초소에 남아 있을 것 같다.'}]},
 {id:'pipes',name:'무너진 콘크리트 관',x:59,y:46,desc:'부서진 배수관 사이에 침전물이 쌓여 있다.',items:[
  {name:'배수관 조사',result:'검은 포자 흔적이 있다. 수로에 관한 기록을 찾는 것이 좋겠다.'}]}
];
const nodes=[
 {id:'gate',name:'외곽 정문',x:11,y:50,kind:'start'},
 {id:'overpass',name:'북쪽 고가',x:34,y:18,kind:'danger'},
 {id:'tower',name:'급수탑',x:34,y:50,kind:'safe'},
 {id:'canal',name:'낮은 수로',x:34,y:82,kind:'danger'},
 {id:'iron',name:'철문',x:66,y:18,kind:'danger'},
 {id:'railway',name:'폐철도',x:66,y:50,kind:'safe'},
 {id:'dock',name:'하역장',x:66,y:82,kind:'danger'},
 {id:'depot',name:'폐보급소',x:89,y:50,kind:'end'}
];
const edges=[['gate','overpass'],['gate','tower'],['gate','canal'],['overpass','iron'],['overpass','railway'],['tower','iron'],['tower','railway'],['tower','dock'],['canal','railway'],['canal','dock'],['iron','depot'],['railway','depot'],['dock','depot']];
const routeSolution=['gate','tower','railway','depot'];
const hazardText={overpass:'북쪽 고가는 붕괴되어 통과할 수 없다.',canal:'낮은 수로에는 검은 포자가 고여 있다.',iron:'철문이 잠겨 있다.',dock:'하역장에 검은 포자가 남아 있다.'};
let qSpot=null,qMessage='',qHint=false,qError=false;
function qState(){ if(!save.quest)save.quest=qFresh();return save.quest; }
function qPersist(){persist();}
function phase(){const q=qState();return q.completed?'recruited':q.routeDone?'report':q.assembled?'route':q.found.length===3?'assembly':q.introduced?'search':'intro';}
function startQuest(){qState();qSpot=null;qMessage='';qHint=false;qError=false;show('quest');qRender();}
$('questBack').onclick=()=>{qPersist();selected=0;show('map');};
function qSet(message,error=false){qMessage=message;qError=error;}
function qClear(){qMessage='';qError=false;}
function qRender(){
 const q=qState(),p=phase(),step=p==='intro'||p==='search'?0:p==='assembly'?1:p==='route'?2:3;
 $('questHeaderStatus').textContent=q.completed?'군단 합류 완료':'지도 조각 '+q.found.length+' / 3';
 $('questSteps').innerHTML=['외곽 탐색','지도 복원','경로 찾기','군단 합류'].map((v,i)=>`<div class="q-step ${i===step?'now':''} ${i<step||q.completed?'done':''}"><span>${i<step||q.completed?'✓':i+1}</span>${v}</div>`).join('');
 if(p==='intro'||p==='search' || p==='assembly'&&qSpot!==null) renderExplore(p);
 else if(p==='assembly') renderAssembly();
 else if(p==='route') renderRoute();
 else if(p==='report') renderReport();
 else renderRecruited();
}
function feedback(){return qMessage?`<div class="q-feedback ${qError?'error':''}" role="status">${qMessage}</div>`:'';}
function portrait(){return '<div class="q-leader"><img src="fighter-1.png" alt="라그너"><div><span>굶주린 자들의 군단장</span><h3>기근의 라그너</h3></div></div>';}
function inventory(){const q=qState();return `<div class="q-inventory"><div class="q-inv-head"><b>수집한 지도 조각</b><span>${q.found.length} / 3</span></div><div class="q-inv-grid">${clues.map(c=>`<div class="q-fragment ${q.found.includes(c.id)?'found':''}" title="${q.found.includes(c.id)?c.hint:'미발견'}"><span>${q.found.includes(c.id)?'▧':'?'}</span><small>${q.found.includes(c.id)?c.name:'미발견'}</small></div>`).join('')}</div></div>`;}
function renderExplore(p){
 const q=qState(),current=spots.find(s=>s.id===qSpot),intro=!q.introduced,all=q.found.length===3;
 $('questContent').innerHTML=`<div class="q-layout"><div class="q-scene">
 <img class="q-scene-art" src="stage1.webp" alt="폐차량, 초소, 창고가 있는 버려진 외곽 디오라마" draggable="false">
 <div class="q-scene-top"><span class="q-live-dot"></span> 버려진 외곽 <span class="q-divider"></span> ${intro?'군단장의 요청':'조사할 장소를 선택하세요'}</div>
 ${!intro?spots.map(s=>`<button class="q-spot ${qSpot===s.id?'active':''} ${s.items.some(i=>i.clue&&q.found.includes(i.clue))?'collected':''}" style="left:${s.x}%;top:${s.y}%" data-spot="${s.id}" aria-label="${s.name} 조사"><span>${s.items.some(i=>i.clue&&q.found.includes(i.clue))?'✓':'+'}</span><b>${s.name}</b></button>`).join(''):''}
 <div class="q-scene-bottom">눈앞의 사물과 폐허에 숨겨진 기록을 찾으세요.</div>
 </div><aside class="q-panel">${intro?portrait()+'<p class="q-quote">“우리를 이끌겠다고? 굶주림조차 해결하지 못하는 자를 따를 이유는 없다.”</p><p>버려진 인간의 보급소로 가는 길이 적힌 지도는 세 조각으로 찢어졌다. 보급소에 무사히 도달할 수 있는 길을 찾아달라.</p><button class="primary q-full" id="acceptQuest">부탁을 받아들인다</button>':current?`<p class="q-kicker">현장 조사</p><h2>${current.name}</h2><p>${current.desc}</p><div class="q-items">${current.items.map((i,k)=>`<button class="q-item" data-item="${k}"><span>${i.clue&&q.found.includes(i.clue)?'✓':'⌕'}</span><b>${i.name}</b></button>`).join('')}</div>${feedback()}`:`<p class="q-kicker">라그너의 의뢰</p><h2>잊힌 보급 지도</h2><p>디오라마에 흩어진 기록을 조사해 지도 조각 세 개를 찾으세요. 각 장소의 물건도 개별적으로 살펴볼 수 있습니다.</p><p class="q-quote">“한때 보급을 운반하던 사람들은 흔적을 남겼을 거다.”</p>${feedback()}`}
 ${inventory()}${!intro?'<button class="primary q-full" id="toAssembly" '+(!all?'disabled':'')+'>'+(!all?'지도 조각을 모두 찾으세요':'지도 복원 시작 →')+'</button>':''}
 </aside></div>`;
 if($('acceptQuest'))$('acceptQuest').onclick=()=>{q.introduced=true;qPersist();sound('win');qRender();};
 document.querySelectorAll('[data-spot]').forEach(b=>b.onclick=()=>{qSpot=b.dataset.spot;qClear();qRender();});
 document.querySelectorAll('[data-item]').forEach(b=>b.onclick=()=>{const item=current.items[+b.dataset.item];if(item.clue&&!q.found.includes(item.clue)){q.found.push(item.clue);qPersist();qSet(item.result+' · 지도 조각 획득!');sound('win')}else qSet(item.result);qRender()});
 if($('toAssembly'))$('toAssembly').onclick=()=>{if(!all)return;qSpot=null;qClear();qRender()};
}
function tile(c,used=false){return `<div class="tile-symbols"><span>${c.from}</span><i></i><span>${c.to}</span></div><strong>${c.name}</strong><small>${c.source.split('·')[0]}</small>`;}
function renderAssembly(){
 const q=qState();
 $('questContent').innerHTML=`<div class="q-layout q-puzzle-layout"><div class="q-puzzle">
 <div class="q-puzzle-head"><p class="q-kicker">지도 복원</p><h2>찢어진 보급 지도</h2><p>왼쪽에서 오른쪽으로 조각을 배치하세요. 이웃한 조각의 기호가 같아야 이어집니다.</p></div>
 <div class="q-paper"><div class="q-slots">${Array.from({length:3},(_,i)=>{const c=clues.find(v=>v.id===q.ordered[i]);return `<button class="q-slot ${c?'filled':''}" data-slot="${i}" aria-label="${c?c.name+' 제거':(i+1)+'번 빈 자리'}">${c?tile(c):'<span class="q-slot-empty">+</span><small>빈 자리</small>'}</button>`}).join('')}</div><div class="q-paper-label"><span>정문부터</span><span>보급소까지</span></div></div>
 <div class="q-tile-tray">${['rail','north','water'].map(id=>{const c=clues.find(v=>v.id===id);return `<button class="q-tile" data-tile="${id}" ${q.ordered.includes(id)?'disabled':''}>${tile(c)}</button>`}).join('')}</div>
 <div class="q-actions"><button class="plain" id="clearTiles">배치 초기화</button><button class="primary" id="verifyTiles" ${q.ordered.length!==3?'disabled':''}>지도 복원</button></div>${feedback()}</div>
 <aside class="q-panel"><p class="q-kicker">조립 방법</p><h2>세 개의 조각</h2><p>조각을 눌러 빈 자리에 놓고, 놓은 조각을 다시 누르면 회수할 수 있습니다.</p><div class="q-note">지도는 정문에서 시작해 보급소에서 끝난다. 다이아몬드 ◆와 원 ● 표식이 서로 맞닿아야 한다.</div>${inventory()}<button class="plain q-full" id="backSearch">현장 다시 보기</button></aside></div>`;
 document.querySelectorAll('[data-tile]').forEach(b=>b.onclick=()=>{if(q.ordered.length<3&&!q.ordered.includes(b.dataset.tile)){q.ordered.push(b.dataset.tile);qClear();qPersist();qRender()}});
 document.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{const i=+b.dataset.slot;if(i<q.ordered.length){q.ordered.splice(i,1);qClear();qPersist();qRender()}});
 $('clearTiles').onclick=()=>{q.ordered=[];qClear();qPersist();qRender()};
 $('verifyTiles').onclick=()=>{if(q.ordered.join(',')!==clues.map(c=>c.id).join(',')){qSet('연결 기호가 맞지 않습니다. 지도 양 끝과 기호를 다시 확인하세요.',true);qRender();return}q.assembled=true;qClear();qPersist();sound('win');qRender()};
 $('backSearch').onclick=()=>{qSpot='bus';qClear();qRender()};
}
function connected(a,b){return edges.some(([x,y])=>(a===x&&b===y)||(a===y&&b===x));}
function renderRoute(){
 const q=qState(),last=q.path.at(-1),adjacent=id=>connected(last,id)&&!q.path.includes(id);
 $('questContent').innerHTML=`<div class="q-layout q-puzzle-layout"><div class="q-puzzle">
 <div class="q-puzzle-head"><p class="q-kicker">경로 조사</p><h2>보급소로 가는 길</h2><p>복원한 지도의 기록을 읽고, 연결된 지점을 순서대로 선택하세요.</p></div>
 <div class="route-map"><canvas id="routeCanvas" width="1000" height="540" aria-hidden="true"></canvas>${nodes.map(n=>`<button class="route-node ${n.id===last?'current':''} ${q.path.includes(n.id)?'visited':''} ${adjacent(n.id)?'adjacent':''} ${n.kind==='end'?'destination':''}" style="left:${n.x}%;top:${n.y}%" data-node="${n.id}" ${!adjacent(n.id)?'disabled':''} aria-label="${n.name}${q.path.includes(n.id)?' (경로 선택됨)':''}"><span>${n.kind==='start'?'⚑':n.kind==='end'?'▣':q.path.includes(n.id)?'✓':'•'}</span><b>${n.name}</b></button>`).join('')}</div>
 <div class="route-status"><span>선택 경로</span><strong>${q.path.map(id=>nodes.find(n=>n.id===id).name).join(' → ')}</strong></div>
 <div class="q-actions"><button class="plain" id="undoPath" ${q.path.length===1?'disabled':''}>한 단계 되돌리기</button><button class="plain" id="resetPath">경로 초기화</button><button class="primary" id="validatePath" ${last!=='depot'?'disabled':''}>경로 확정</button></div>${feedback()}</div>
 <aside class="q-panel"><p class="q-kicker">복원한 기록</p><h2>위험 지역 메모</h2><div class="q-clue-list">${clues.map(c=>`<div class="q-clue"><b>${c.name}</b><p>${c.hint}</p></div>`).join('')}</div><button class="plain q-full" id="routeHint">힌트 보기</button>${qHint?'<p class="q-note">북쪽과 남쪽이 위험하다는 기록을 먼저 참고하세요. 안전한 지점을 연결하고 철길을 이용하세요.</p>':''}</aside></div>`;
 const ctx=$('routeCanvas').getContext('2d'),w=1000,h=540;
 ctx.clearRect(0,0,w,h);const point=id=>{const n=nodes.find(x=>x.id===id);return [n.x*w/100,n.y*h/100]};
 for(const [a,b] of edges){const [x,y]=point(a),[u,v]=point(b);ctx.setLineDash([8,8]);ctx.lineWidth=3;ctx.strokeStyle='#697783';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()}
 ctx.setLineDash([]);ctx.strokeStyle='#eeb376';ctx.lineWidth=5;ctx.shadowColor='#c98540';ctx.shadowBlur=15;ctx.lineJoin='round';ctx.beginPath();q.path.forEach((id,i)=>{const [x,y]=point(id);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();
 document.querySelectorAll('[data-node]').forEach(b=>b.onclick=()=>{const id=b.dataset.node;if(!adjacent(id)||last==='depot')return;q.path.push(id);qClear();qPersist();qRender()});
 $('undoPath').onclick=()=>{if(q.path.length>1)q.path.pop();qClear();qPersist();qRender()};
 $('resetPath').onclick=()=>{q.path=['gate'];qClear();qPersist();qRender()};
 $('routeHint').onclick=()=>{qHint=!qHint;qRender()};
 $('validatePath').onclick=()=>{if(last!=='depot')return;const unsafe=q.path.find(id=>hazardText[id]);if(q.path.join(',')!==routeSolution.join(',')){qSet((unsafe?hazardText[unsafe]:'불필요한 우회가 포함되어 있습니다.')+' 경로를 되돌려 다시 계획하세요.',true);qRender();return}q.routeDone=true;qClear();qPersist();sound('win');qRender()};
}
function renderReport(){
 $('questContent').innerHTML=`<div class="q-layout"><div class="q-scene q-report-art"><img class="q-scene-art" src="stage1.webp" alt="라그너가 기다리는 외곽 성채"><div class="q-report-banner"><span>안전한 경로 확보</span><strong>보급소의 위치를 찾았다.</strong><p>외곽 정문 → 급수탑 → 폐철도 → 폐보급소</p></div></div><aside class="q-panel">${portrait()}<p class="q-quote">“정말로 길을 찾아냈군. 네 덕분에 우리도 다시 살아갈 희망이 생겼다. 하지만 네가 원하는 것은 무엇이지?”</p><h2>당신의 답변</h2><div class="q-items"><button class="q-item" data-leader="care">“그 누구도 굶주림 때문에 버림받지 않도록 하겠다.”</button><button class="q-item" data-leader="unity">“함께라면 더 강해질 수 있다. 내 곁에 서다오.”</button></div><p class="q-note">선택한 답변은 당신의 지도자 성향으로 기록됩니다.</p></aside></div>`;
 document.querySelectorAll('[data-leader]').forEach(b=>b.onclick=()=>{const q=qState();q.choice=b.dataset.leader;q.completed=true;save.leadership=q.choice;save.supplySupport=true;if(!save.army.includes(0))save.army.push(0);save.cleared=Math.max(save.cleared,1);qPersist();sound('win');qRender()});
}
function renderRecruited(){
 const q=qState();
 $('questContent').innerHTML=`<div class="q-layout"><div class="q-scene q-victory"><img class="q-scene-art" src="stage1.webp" alt="굶주린 군단과 동맹을 맺은 외곽 성채"><div class="q-victory-shade"></div><div class="q-victory-content"><img src="fighter-1.png" alt="라그너"><span>군단 합류</span><h2>굶주린 자들</h2><p>“내 군단은 이제 그대를 따르겠다.”</p></div></div><aside class="q-panel"><p class="q-kicker">STAGE 01 CLEAR</p><h2>첫 번째 신뢰</h2><p>라그너와 굶주린 자들이 당신의 편에 섰다. 다섯 군단을 하나로 통합하기 위한 첫 걸음을 내디뎠다.</p><div class="q-reward"><span>✓</span><div><b>굶주린 자들 합류</b><p>군단 1 / 5</p></div></div><div class="q-reward"><span>▣</span><div><b>보급 지원 확보</b><p>추후 CHAPTER 02에서 활용할 예정</p></div></div><div class="q-reward"><span>◇</span><div><b>지도자 성향</b><p>${q.choice==='care'?'보호 · 생존 우선':'연대 · 군단 통합'}</p></div></div><button class="primary q-full" id="questFinish">성채로 돌아가기</button><button class="plain q-full" id="questReplay">임무 다시 체험하기</button><p class="q-small">STAGE 02는 제작 예정입니다.</p></aside></div>`;
 $('questFinish').onclick=()=>{selected=1;show('map')};
 $('questReplay').onclick=()=>{save.quest=qFresh();qSpot=null;qClear();qHint=false;qPersist();qRender()};
}
