/* Stage 01 branching scenario and route puzzle. Content values remain separate
   from interaction rules so they can be tuned without rewriting rendering. */
const DEPOT_RULES={
  food:{
    doto:{name:'도토에게 준다',loyalty:15,rage:0,desc:'아이의 배를 채운다. 군단원들의 불만은 감수해야 한다.',reply:'도토: "고마워. 엄마가 돌아오면 같이 먹을 거야." 일부 군단원은 수군거린다.',future:'루미가 도토의 이야기를 듣고 크레파스 그림을 먼저 건넨다.'},
    aggui:{name:'아귀에게 준다',loyalty:15,rage:0,desc:'굶주린 군단장에게 우선 배급한다. 아이의 신뢰를 잃을 수 있다.',reply:'아귀는 음식을 받아 든다. 도토는 지도를 던지고 몸을 숨겼다.',future:'왕좌 회의에서 카론이 아이를 굶긴 결정을 비난한다.'},
    self:{name:'내가 먹는다',loyalty:0,rage:-30,desc:'스스로 분노를 가라앉힌다. 군단의 신뢰는 오르지 않는다.',reply:'분노가 가라앉는다. 도토는 말없이 지도를 내려놓고 떠났다.',future:'윤씨의 일지가 있어야 굶주린 군단의 신뢰를 완성할 수 있다.'}
  },
  routes:{
    shortcut:{name:'피난민 마을 지름길',icon:'⌖',desc:'가장 빠르게 창고에 도착하지만 피난민이 사는 마을을 지난다.',warning:'이 길은 피난민 마을을 지납니다. 아이들도 그곳에 살고 있습니다.',future:'챕터 2에서 피난민 마을이 첫 감염지가 된다.',hint:'마을 입구와 피난민 광장을 지나 창고에 도달하라.'},
    detour:{name:'폐철도 우회로',icon:'↪',desc:'피난민 마을을 피한다. 긴 길을 걸어야 하는 약한 군단원이 대가를 치른다.',warning:'모두가 도착하지는 못합니다. 먼 길을 걷는 동안 약한 군단원이 쓰러집니다.',future:'챕터 2에서 물량 특기의 전력이 일부 감소한다.',hint:'폐철도와 배수로를 따라 마을 밖으로 우회하라.'},
    yoon:{name:'윤씨의 비밀 통로',icon:'✦',desc:'잊힌 배급원만 알고 있던 통로. 누구도 희생하지 않지만 기록대로 정확히 길을 이어야 한다.',warning:'윤씨의 기록대로 숨은 통로를 이용합니다. 피난민과 약한 군단원을 모두 보호할 수 있습니다.',future:'챕터 2에서 윤씨처럼 리본을 돕는 인간과 만날 가능성이 열린다.',hint:'일지의 이동 기록을 확인하고 폐쇄된 통로의 표식을 순서대로 연결하라.'}
  },
  tiles:[
    ['북쪽 환기구','○'],['철문','▥'],['감시탑','×'],['중계실','✦'],['비밀 출구','↗'],
    ['지하 입구','↓'],['물자 통로','▧'],['낡은 배수관','≋'],['교차 통로','╋'],['출구 계단','↟'],
    ['성채','◆'],['마을 입구','⌂'],['피난민 광장','⌂'],['창고 외곽','▤'],['보급 창고','▣'],
    ['파손된 도로','≋'],['감시 구역','×'],['감시 구역','×'],['배수로 출구','≋'],['감시 구역','×'],
    ['폐철도 입구','║'],['버려진 철도','║'],['우회로','↪'],['배수로','≋'],['감시 구역','×']
  ],
  dangerous:[2,16,17,19,24],
  hidden:[0,1,3,4,5,6,7,8,9],
  secretPath:[10,5,0,1,6,7,8,3,4,9,14],
  yoonDirections:'성채에서 위 → 위 → 오른쪽 → 아래 → 오른쪽 → 오른쪽 → 위 → 오른쪽 → 아래 → 아래.',
  journalText:'윤씨는 빈 배급표를 모아 몰래 리본들에게 먹을 것을 나눠주었다. 마지막 장에는 감독관의 추적과 자신이 발견한 비밀 통로의 이동 기록이 남아 있다.',
  journalQuote:'“그들이 누군가의 아이이듯 우리도 누군가의 가족이다. 이 길을 기억해 줘.”'
};
function depotFresh(){return {revision:2,foodChoice:null,route:null,yoonJournal:false,readMemos:[],routeDraft:[10],routePlan:'shortcut',routeReward:false,routePath:[],foodOutcome:null,routeOutcome:null,recoveryCount:0}}
function migrateDepot(chapter){
 const s=chapter.stages[0];if(s.revision===2)return;
 const prior={...s};Object.assign(s,depotFresh());
 if(prior.found.includes('map3')){s.foodChoice='doto';s.foodOutcome=DEPOT_RULES.food.doto.future}
 s.readMemos=[...prior.found.filter(v=>v.startsWith('map'))]; // old saves already read the evidence
 if(!s.done){s.loyalty=clamp(prior.found.filter(v=>v.startsWith('map')).length*15+(s.foodChoice?15:0),0,100)}
}
function depotProgress(){
 const s=state(),names=DEPOT_RULES.food;
 return '<div class="depot-tracker"><div><span>메모 확인</span><b>'+s.readMemos.length+' / 3</b></div><div><span>통조림</span><b>'+(s.foodChoice?names[s.foodChoice].name:s.extras.includes('food')?'선택 대기':'미발견')+'</b></div><div><span>윤씨의 일지</span><b class="'+(s.yoonJournal?'journal-found':'')+'">'+(s.yoonJournal?'확보 완료':'선택 조사')+'</b></div></div>'
}
function depotOptionalNotebook(){
 let s=state();return '<button class="clue-entry optional-clue '+(s.yoonJournal?'found':'')+'" id="journalEntry" '+(!s.yoonJournal?'disabled':'')+'><span>'+(s.yoonJournal?'✦':'?')+'</span><div><b>'+(s.yoonJournal?'윤씨의 일지':'선택 단서')+'</b><small>'+(s.yoonJournal?'비밀 통로 해금':'사무실 조사')+'</small></div></button>'
}
function showDepotClue(o,isNew){
 const s=state(), memo=s.readMemos.includes(o.id);
 openModal('<div class="clue-modal"><p class="stage-tag">'+(isNew?'새 지도 조각 획득':'증거 수첩')+'</p><h2>'+o.name+'</h2><div id="evidenceFace">'+depotArtifact(o.id)+'<p>'+o.text+'</p></div><div class="memo-area" id="depotMemo" '+(!memo?'hidden':'')+'><span class="memo-label">지도 뒷면 · 손글씨 메모</span><blockquote>“'+o.memo+'”</blockquote></div>'+(isNew?'<p class="positive">충성도 +15</p>':'')+(isNew&&o.rage?'<p class="bad-text">폭주 +'+o.rage+'</p>':'')+'<div class="depot-modal-actions"><button class="plain" id="flipMemo">'+(memo?'앞면 보기':'지도 뒤집기')+'</button><button class="primary" id="modalClose">수첩 닫기</button></div></div>');
 if(memo)$('evidenceFace').hidden=true;
 $('flipMemo').onclick=()=>{let flipped=$('depotMemo').hidden;$('depotMemo').hidden=!flipped;$('evidenceFace').hidden=flipped;$('flipMemo').textContent=flipped?'앞면 보기':'지도 뒤집기';if(flipped&&!s.readMemos.includes(o.id)){s.readMemos.push(o.id);persist();sfx('found');render();if(s.readMemos.length===3)toast('지도는 인간이 그렸다. 누군가 우리를 살리려 했다는 뜻이다.',false,'REBORN')}};
 modalClose()
}
function showJournal(isNew){
 openModal('<div class="clue-modal"><p class="stage-tag">'+(isNew?'선택 단서 발견 · 비밀 통로 해금':'증거 수첩')+'</p><h2>윤씨의 일지</h2>'+depotArtifact('journal')+'<p>'+DEPOT_RULES.journalText+'</p><div class="memo-area"><blockquote>'+DEPOT_RULES.journalQuote+'</blockquote><p><b>이동 기록</b><br>'+DEPOT_RULES.yoonDirections+'</p></div>'+(isNew?'<p class="positive">충성도 +15</p>':'')+'<button class="primary" id="modalClose">수첩 닫기</button></div>');modalClose()
}
function inspectDepot(id){
 const s=state(),d=data(),o=[...d.clues,...d.extras].find(v=>v.id===id);if(!o)return;
 if(d.clues.includes(o)){collect(o);return}
 if(id==='journal'){
  if(!s.yoonJournal){s.yoonJournal=true;s.extras.push('journal');adjust(15);persist();sfx('found');render();showJournal(true)}else showJournal(false);return
 }
 if(id==='child'){
  if(s.foodChoice){if(!s.found.includes('map3'))collect(d.clues[2]);else showDepotClue(d.clues[2],false);return}
  if(!s.extras.includes('food')){openModal('<h2>도토</h2>'+depotArtifact('child')+'<p>“엄마가 돌아오면 같이 먹을 거야…”</p><p>아이에게 보여줄 음식이 없다. 배급소의 식량 더미를 조사하자.</p><button id="modalClose" class="primary">돌아가기</button>');modalClose();return}
  openModal('<p class="stage-tag">남아 있는 통조림 · 1개</p><h2>누구에게 줄 것인가?</h2>'+depotArtifact('child')+'<p>도토는 빈 통조림을 모으고 있다. “엄마가 돌아오면 같이 먹을 거야.”</p><div class="depot-choice-list">'+Object.entries(DEPOT_RULES.food).map(([k,v])=>'<button class="depot-choice" data-food="'+k+'"><strong>'+v.name+'</strong><span>'+v.desc+'</span><small>'+(v.loyalty?'충성도 +'+v.loyalty:'폭주 −30')+'</small></button>').join('')+'</div><button id="modalClose" class="plain">아직 결정하지 않는다</button>');modalClose();
  document.querySelectorAll('[data-food]').forEach(b=>b.onclick=()=>{if(s.foodChoice)return;const k=b.dataset.food,v=DEPOT_RULES.food[k];s.foodChoice=k;s.foodOutcome=v.future;adjust(v.loyalty,v.rage);persist();sfx('found');closeModal();render();
   openModal('<p class="stage-tag">돌이킬 수 없는 선택</p><h2>'+v.name+'</h2><p>'+v.reply+'</p><div class="memo-area">도토가 간직하고 있던 마지막 지도 조각이 바닥에 놓여 있다.</div><button id="takeMap" class="primary">지도 조각을 줍는다</button>');$('takeMap').onclick=()=>{closeModal();collect(d.clues[2])}
  });return
 }
 if(!s.extras.includes(id)){
  s.extras.push(id);if(id==='food')adjust(0,10);persist();sfx('found');model?.draw();render()
 }
 openModal('<h2>'+o.name+'</h2>'+depotArtifact(id)+'<p>'+o.text+'</p>'+(id==='food'?'<div class="memo-area">라벨에 찍힌 붉은 도장: “인간 전용”</div><p class="bad-text">폭주 +10</p><p>도토를 만난 뒤 이 통조림을 누구에게 줄지 정할 수 있다.</p>':'')+'<button id="modalClose" class="primary">확인</button>');modalClose()
}
function depotRouteVerdict(path,plan,hasJournal){
 const r=DEPOT_RULES;
 if(path.at(-1)!==14)return {ok:false,reason:'보급 창고까지 연결하세요.'};
 if(path.some(i=>r.dangerous.includes(i)))return {ok:false,penalty:true,reason:'감시탑 시야에 들어갔다. 감시 구역을 피해 다시 연결하자.'};
 if(path.some(i=>r.hidden.includes(i))){
  if(plan!=='yoon'||!hasJournal||path.join(',')!==r.secretPath.join(','))return {ok:false,reason:'윤씨의 숨은 통로는 일지의 이동 기록대로 정확히 연결해야 한다.'};
  return {ok:true}
 }
 if(plan==='yoon')return {ok:false,reason:'일지의 비밀 통로를 지나지 않았다.'};
 const village=path.includes(11)&&path.includes(12),anyVillage=path.includes(11)||path.includes(12);
 if(plan==='shortcut'&&!village)return {ok:false,reason:'지름길을 선택했다면 마을 입구와 피난민 광장을 지나야 한다.'};
 if(plan==='detour'&&(anyVillage||!path.includes(21)||!path.includes(23)))return {ok:false,reason:'우회로를 선택했다면 마을을 피하고 폐철도와 배수로를 지나야 한다.'};
 return {ok:true}
}
function renderDepotRoute(){
 const s=state(),r=DEPOT_RULES;if(s.routeReward){setPhase('depotRecovery');return}
 let path=s.routeDraft,plan=s.routePlan,info=r.routes[plan];if(!Array.isArray(path)||path[0]!==10){path=s.routeDraft=[10]}
 panel('보급 경로 복원','지도 세 조각을 합쳤다. 길을 정하고 인접한 칸을 이어 보급 창고까지 도달하자. 선택에 따라 다음 장의 이야기가 달라진다.','<div class="route-workspace depot-route-workspace"><div class="route-map"><div class="route-map-header"><span>배급소 정찰 지도</span><span>'+Math.max(0,path.length-1)+'칸 이동</span></div><div class="map-grid depot-map-grid">'+r.tiles.map((t,i)=>{let hidden=r.hidden.includes(i),blocked=hidden&&!s.yoonJournal,guard=r.dangerous.includes(i),village=i===11||i===12;return '<button data-tile="'+i+'" class="route-tile '+(guard?'danger-tile ':'')+(hidden?'secret-tile ':'')+(blocked?'blocked-tile ':'')+(village?'village-tile ':'')+(path.includes(i)?'routed ':'')+(i===10?'start-tile ':i===14?'goal-tile ':'')+(path.at(-1)===i?'current-tile':'')+'" '+(blocked?'disabled':'')+' aria-label="'+(blocked?'미발견 통로':t[0])+'"><span>'+(blocked?'·':path.includes(i)&&i!==10&&i!==14?'●':t[1])+'</span><small>'+(blocked?'지도 없음':t[0])+'</small>'+(path.includes(i)?'<em>'+(path.indexOf(i)+1)+'</em>':'')+'</button>'}).join('')+'</div><div class="route-legend"><span><i class="legend danger"></i>감시 구역</span><span><i class="legend path"></i>연결한 길</span><span>✦ 비밀 통로</span></div></div><aside class="puzzle-aside depot-route-aside"><h3>어떤 길을 선택할 것인가</h3><div class="route-plans">'+Object.entries(r.routes).map(([k,v])=>'<button data-plan="'+k+'" class="route-plan '+(plan===k?'chosen':'')+'" '+(k==='yoon'&&!s.yoonJournal?'disabled':'')+'><b>'+v.icon+' '+v.name+'</b><span>'+(k==='yoon'&&!s.yoonJournal?'잠김 · 윤씨의 일지 필요':v.desc)+'</span></button>').join('')+'</div><p class="route-hint">'+info.hint+'</p>'+ (plan==='yoon'?'<button id="routeJournal" class="plain">일지의 이동 기록 읽기</button>':'')+'<div class="depot-route-actions"><button id="routeUndo" class="plain">한 칸 되돌리기</button><button id="routeReset" class="plain">경로 지우기</button><button id="backDepot" class="plain">현장 재조사</button><button id="submitRoute" class="primary" '+(path.at(-1)!==14?'disabled':'')+'>경로 제출</button></div></aside></div>');
 document.querySelectorAll('[data-plan]:not(:disabled)').forEach(b=>b.onclick=()=>{if(s.routePlan===b.dataset.plan)return;s.routePlan=b.dataset.plan;s.routeDraft=[10];persist();sfx();renderDepotRoute()});
 document.querySelectorAll('[data-tile]:not(:disabled)').forEach(b=>b.onclick=()=>{let i=+b.dataset.tile,last=path.at(-1);if(i===last)return;if(path.includes(i)){s.routeDraft=path.slice(0,path.indexOf(i)+1);persist();renderDepotRoute();return}if(Math.abs(i%5-last%5)+Math.abs(Math.floor(i/5)-Math.floor(last/5))!==1){toast('상하좌우로 인접한 칸만 연결할 수 있다.',true);return}if(last===14)return;path.push(i);persist();sfx();renderDepotRoute()});
 $('routeUndo').onclick=()=>{if(path.length>1)path.pop();persist();renderDepotRoute()};$('routeReset').onclick=()=>{s.routeDraft=[10];persist();renderDepotRoute()};$('backDepot').onclick=()=>setPhase('explore');if($('routeJournal'))$('routeJournal').onclick=()=>showJournal(false);
 $('submitRoute').onclick=()=>{const verdict=depotRouteVerdict(path,plan,s.yoonJournal);if(!verdict.ok){if(verdict.penalty)fail(10,20,verdict.reason);else toast(verdict.reason,true,'REBORN');return}
  if(s.foodChoice==='self'&&!s.yoonJournal){openModal('<h2>아직 신뢰가 부족하다</h2><p>통조림을 직접 먹었다. 윤씨가 남긴 일지를 발견해 군단의 신뢰를 더 얻어야 한다.</p><button id="findJournal" class="primary">배급소 다시 조사하기</button><button id="modalClose" class="plain">닫기</button>');modalClose();$('findJournal').onclick=()=>{closeModal();setPhase('explore')};return}
  openModal('<p class="stage-tag">경로 확정 · 이후에는 변경할 수 없음</p><h2>'+info.name+'</h2><p>'+info.warning+'</p><div class="memo-area"><b>다음 장에 남는 결과</b><p>'+info.future+'</p></div><div class="depot-modal-actions"><button id="modalClose" class="plain">다시 생각한다</button><button id="confirmRoute" class="primary">이 길로 간다</button></div>');modalClose();
  $('confirmRoute').onclick=()=>{closeModal();if(s.routeReward)return;s.route=plan;s.routePath=[...path];s.routeOutcome=info.future;s.routeReward=true;adjust(40);persist();sfx('found');setPhase('depotResult')}
 }
}
function renderDepotResult(){
 const s=state(),v=DEPOT_RULES.routes[s.route],f=DEPOT_RULES.food[s.foodChoice];message='윤… 줄 끝에서 몰래 빵을 쥐여주던 놈이다. 그놈도 인간이었지.';speaker='아귀';
 panel('윤씨의 마지막 배급','모든 인간이 적은 아니었다. 윤씨가 남긴 지도가 굶주린 군단에게 길을 열었다.','<div class="depot-result"><div class="story-art"><img src="depot-detail.webp" alt="윤씨가 남긴 폐허 배급소"></div><div class="depot-result-copy"><p class="stage-tag">아귀의 증언</p><h3>살아남는다는 것</h3><p>윤씨는 몰래 리본에게 식량을 나눠주다가 감독관에게 발각되어 돌아오지 못했다.</p><p>“'+(s.foodChoice==='aggui'?'아이를 굶긴 왕이라… 이 길의 책임도 네가 져야 할 것이다.':s.foodChoice==='self'?'네가 살아남기 위해 한 선택을 기억하겠다.':'도토의 배를 채웠구나. 하지만 그 길에 누가 살든, 군단은 네가 먹여야 한다.')+'”</p><div class="depot-outcome"><b>'+f?.name+'</b><span>'+f?.future+'</span><b>'+v?.name+'</b><span>'+v?.future+'</span></div><button id="depotResultNext" class="primary">'+(s.loyalty>=100?'군단의 맹세 →':'신뢰 회복 대화 →')+'</button></div></div>');
 $('depotResultNext').onclick=()=>{if(s.loyalty>=100)win();else setPhase('depotRecovery')}
}
function renderDepotRecovery(){
 const s=state();if(s.loyalty>=100){win();return}message='길을 찾았다는 사실만으로 부족하다. 그 길의 대가도 알고 있느냐?';speaker='아귀';
 const prompts=[
  ['윤씨가 목숨을 걸고 지도를 남긴 이유는?',['리본을 굶기지 않으려고','인간 군대의 명령 때문에','군단의 약점을 팔기 위해'],0],
  ['경로를 선택할 때 왕이 책임져야 할 것은?',['신뢰보다 속도가 중요하다','피난민과 군단원에게 생길 대가','지도를 빨리 버리는 것'],1],
  ['군단이 믿을 수 있는 지도자는?',['폭주로 모두를 위협하는 사람','실수를 숨기는 사람','잘못을 인정하고 책임을 지는 사람'],2]
 ];
 const q=prompts[s.recoveryCount%prompts.length];
 panel('신뢰 회복','잘못된 경로 제출이나 폭주로 잃은 충성도를 되찾는다. 지도와 선택을 기억해 답하자.','<div class="depot-recovery"><p class="stage-tag">부족한 충성도 '+Math.ceil(100-s.loyalty)+'</p><h3>'+q[0]+'</h3><div class="depot-choice-list">'+q[1].map((v,i)=>'<button class="depot-choice" data-recovery="'+i+'"><strong>'+v+'</strong></button>').join('')+'</div>'+(s.yoonJournal?'':'<button id="recoverySearch" class="plain">윤씨의 일지를 더 조사한다</button>')+'</div>');
 document.querySelectorAll('[data-recovery]').forEach(b=>b.onclick=()=>{if(+b.dataset.recovery!==q[2]){toast('윤씨의 지도와 선택의 대가를 다시 생각해 보자.',true,'아귀');return}adjust(Math.min(15,100-s.loyalty));s.recoveryCount++;persist();sfx('found');if(s.loyalty>=100)win();else renderDepotRecovery()});if($('recoverySearch'))$('recoverySearch').onclick=()=>setPhase('explore')
}
function depotWinRecord(){
 const s=state(),f=DEPOT_RULES.food[s.foodChoice],r=DEPOT_RULES.routes[s.route];
 if(!r&&!f)return '';
 return '<div class="depot-outcome"><span class="stage-tag">왕의 선택 기록</span>'+(f?'<b>'+f.name+'</b><span>'+f.future+'</span>':'')+(r?'<b>'+r.name+'</b><span>'+r.future+'</span>':'')+'<span>윤씨의 일지 · '+(s.yoonJournal?'발견':'미발견')+'</span></div>'
}
