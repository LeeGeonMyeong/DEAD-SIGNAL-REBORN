'use strict';
const $=id=>document.getElementById(id), W=1280,H=720, canvas=$('arena'), ctx=canvas.getContext('2d'), clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), rand=(a,b)=>a+Math.random()*(b-a), dist=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.5);
const stages=[
 {name:'버려진 외곽',boss:'기근의 라그너',faction:'굶주린 자들',tag:'THE HUNGER',color:'#df9665',desc:'굶주림에 지친 군단을 구하라. 외곽을 탐색해 잊힌 보급소로 이어지는 길을 찾아내야 한다.',pattern:'탐색 · 지도 복원 · 경로 찾기',hp:330,power:19,speed:120,art:1,pin:[50,77]},
 {name:'감염 연구시설',boss:'망각의 엘리아',faction:'버려진 아이들',tag:'LOST MEMORIES',color:'#54c7ac',desc:'잃어버린 기억을 복원해 이들이 인간이었던 과거를 되찾아 주어라.',pattern:'단서 수집 · 기억 복원',hp:420,power:21,speed:100,art:2,pin:[23,34]},
 {name:'폐허의 작업장',boss:'철혈의 바르크',faction:'의심하는 자들',tag:'THE DOUBT',color:'#e19b55',desc:'당신이 새로운 왕으로서 자격이 있음을 보여주고 신뢰를 얻어라.',pattern:'대화 · 신뢰 · 증명',hp:545,power:25,speed:85,art:3,pin:[24,55]},
 {name:'군단 집결지',boss:'그림자의 카인',faction:'검은 송곳니',tag:'THE BETRAYAL',color:'#fc5144',desc:'모순되는 기록과 진술을 연결해 군단 내부의 배신자를 찾아라.',pattern:'증거 수집 · 추리',hp:660,power:27,speed:145,art:4,pin:[78,46]},
 {name:'중앙 성채',boss:'현 감염왕 아르칸',faction:'왕의 친위대',tag:'THE KING',color:'#ea4d62',desc:'네 군단의 신뢰를 바탕으로 새로운 지도자로 인정받아라.',pattern:'군단 집결 · 왕위 계승',hp:850,power:30,speed:125,art:5,pin:[55,18]}
];
const upgrades=[
 {id:'power',label:'육체 강화',icon:'✦',desc:'기본 공격 및 스킬 피해 +20%',apply:s=>s.power+=.2},
 {id:'health',label:'재생 강화',icon:'✚',desc:'최대 체력 +35, 재생 효과 강화',apply:s=>s.health+=35},
 {id:'speed',label:'신경 강화',icon:'◈',desc:'이동속도 +13%, 회피 재사용 시간 감소',apply:s=>s.speed+=.13},
 {id:'rage',label:'지배 강화',icon:'♜',desc:'폭주 에너지 획득과 군단 지원 피해 증가',apply:s=>s.rage+=.22}
];
const fresh=()=>({cleared:0,army:[],power:1,health:150,speed:1,rage:1,upgrades:[],best:0,pendingReward:null,quest:null,supplySupport:false,leadership:null});
let save=fresh();try{const old=JSON.parse(localStorage.getItem('blood-throne-alliance-v1'));if(old&&Number.isInteger(old.cleared)&&old.cleared>=0&&old.cleared<=5)save={...save,...old};}catch{}
function persist(){try{localStorage.setItem('blood-throne-alliance-v1',JSON.stringify(save))}catch{}}
let screen='title',selected=Math.min(save.cleared,4),mode='idle',stage=0,p=null,enemies=[],hazards=[],projectiles=[],particles=[],texts=[],effects=[],allies=[],wave=0,spawnAt=0,elapsed=0,sim=0,shake=0,hitstop=0,noticeUntil=0,combo=0,comboUntil=0,keys=new Set(),mouseAttack=false,attackQueue=false,mute=true,audio=null,last=0,frame=0,tries=0,stats={hits:0,kills:0,dodges:0},stageTimer=0;
const sprites=Array.from({length:6},(_,i)=>{let im=new Image();im.src='fighter-'+i+'.png';return im;});
const backgrounds=Array.from({length:5},(_,i)=>{let im=new Image();im.src='arena-'+i+'.webp';return im;});
const fallback=new Image();fallback.src='citadel.webp';
function isImage(i){return i&&i.complete&&i.naturalWidth>0}
function show(s){screen=s;document.querySelectorAll('.screen').forEach(el=>el.classList.toggle('active',el.id===s));keys.clear();mouseAttack=false;attackQueue=false;if(s==='map')renderMap();if(s==='title')updateChapterProgress();}
function openModal(html){$('modalBody').innerHTML=html;$('modal').classList.remove('hidden')}
function closeModal(){$('modal').classList.add('hidden');}
function soundOn(){mute=!mute;if(!mute){try{audio ||= new (window.AudioContext||window.webkitAudioContext)();audio.resume()}catch{}}$('soundTitle').textContent=mute?'소리 켜기':'소리 끄기'}
function sound(kind){if(mute||!audio)return;try{const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();let settings={hit:[85,39,.105,.12,'sawtooth'],slash:[250,80,.09,.055,'triangle'],dash:[440,140,.14,.035,'triangle'],danger:[160,250,.22,.045,'triangle'],win:[420,800,.45,.08,'sine'],hurt:[65,30,.16,.12,'square'],skill:[110,45,.25,.1,'sawtooth']}[kind]||[180,100,.1,.04,'sine'];o.type=settings[4];o.frequency.setValueAtTime(settings[0],t);o.frequency.exponentialRampToValueAtTime(settings[1],t+settings[2]);g.gain.setValueAtTime(settings[3],t);g.gain.exponentialRampToValueAtTime(.0001,t+settings[2]);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+settings[2])}catch{}}
$('soundTitle').onclick=soundOn;
function enterInterior(){selected=Math.min(save.cleared,4);show('map');if(save.pendingReward!==null&&save.pendingReward!==undefined){const i=save.pendingReward;openModal('<p class="eyebrow">변이 보상</p><h2>미수령 변이 선택</h2><div class="rewardgrid">'+upgrades.filter((_,j)=>j!==((i+2)%4)).map(u=>'<button class="reward" data-resume-up="'+u.id+'"><strong>'+u.label+'</strong><small>'+u.desc+'</small></button>').join('')+'</div>');document.querySelectorAll('[data-resume-up]').forEach(b=>b.onclick=()=>{const u=upgrades.find(v=>v.id===b.dataset.resumeUp);u.apply(save);save.upgrades.push(u.id);save.pendingReward=null;persist();closeModal();renderMap()})}};
let entering=false, zoom=1, tiltX=0, tiltY=0, drag=null;
function updateChapterProgress(){ $('chapterProgress').textContent=save.cleared+' / 5 합류'; }
function updateChapterView(){ $('chapterDiorama').style.transform='rotateX('+tiltX+'deg) rotateY('+tiltY+'deg) scale('+zoom+')'; }
function resetChapterView(){zoom=1;tiltX=0;tiltY=0;updateChapterView()}
function changeZoom(amount){zoom=clamp(zoom+amount,.78,1.55);updateChapterView()}
function enterChapter(){if(entering||screen!=='title')return;entering=true;$('title').classList.add('entering');setTimeout(()=>{enterInterior();$('title').classList.remove('entering');entering=false;resetChapterView()},560)}
$('enter').onclick=enterChapter;
$('gateEnter').onclick=enterChapter;
$('zoomIn').onclick=()=>changeZoom(.13);
$('zoomOut').onclick=()=>changeZoom(-.13);
$('resetView').onclick=resetChapterView;
const view=$('chapterViewport'),model=$('chapterDiorama');
view.addEventListener('wheel',e=>{e.preventDefault();changeZoom(e.deltaY<0?.09:-.09)},{passive:false});
model.addEventListener('pointerdown',e=>{if(e.target.closest('button')||e.button!==0)return;drag={x:e.clientX,y:e.clientY,rx:tiltX,ry:tiltY};model.setPointerCapture(e.pointerId);model.classList.add('dragging')});
model.addEventListener('pointermove',e=>{if(!drag)return;tiltY=clamp(drag.ry+(e.clientX-drag.x)*.09,-20,20);tiltX=clamp(drag.rx-(e.clientY-drag.y)*.07,-15,15);updateChapterView()});
function stopDrag(){drag=null;model.classList.remove('dragging')}
model.addEventListener('pointerup',stopDrag);model.addEventListener('pointercancel',stopDrag);
updateChapterProgress();
$('home').onclick=()=>show('title');
$('guideBtn').onclick=()=>{openModal('<p class="eyebrow">GAME GUIDE</p><h2>군단의 신뢰를 얻는 법</h2><div class="guidegrid"><div><b>탐색</b> 디오라마의 조사 지점 클릭</div><div><b>수집</b> 물건을 조사하여 단서 확보</div><div><b>복원</b> 지도 조각 연결 기호 맞추기</div><div><b>판단</b> 단서를 활용해 안전한 경로 선택</div></div><p>전투 대신 각 군단의 부탁을 해결하세요. 현재 STAGE 01을 체험할 수 있습니다.</p><button class="primary" id="close">확인</button>');$('close').onclick=closeModal};
$('resetRun').onclick=()=>{openModal('<h2>새로운 여정</h2><p>군단 합류와 탐색 진행 기록이 초기화됩니다.</p><button class="plain" id="cancel">취소</button><button class="primary" id="confirm">초기화</button>');$('cancel').onclick=closeModal;$('confirm').onclick=()=>{save=fresh();persist();selected=0;closeModal();renderMap()}};
function renderMap(){
 $('progressLabel').textContent='합류 군단 '+save.cleared+' / 5';
 const status=i=>i<save.cleared?'합류':i===0?'탐색':'준비 중';
 $('stageList').innerHTML=stages.map((s,i)=>`<button class="stagebtn ${i===selected?'current':''} ${i>0?'locked':''} ${i<save.cleared?'joined':''}" data-stage="${i}"><span class="num">${String(i+1).padStart(2,'0')}</span><span><strong>${s.name}</strong><small>${s.faction}</small></span><span class="lock">${status(i)}</span></button>`).join('');
 $('pins').innerHTML=stages.map((s,i)=>`<button class="pin ${i===selected?'active':''} ${i>0?'locked':''} ${i<save.cleared?'joined':''}" style="left:${s.pin[0]}%;top:${s.pin[1]}%" data-stage="${i}" aria-label="스테이지 ${i+1} ${s.name}"><span class="pin-num">${i<save.cleared?'✓':i+1}</span><span class="pin-name">${s.name}</span></button>`).join('');
 document.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>{selected=+b.dataset.stage;renderMap()});
 const s=stages[selected],label=selected===0?(save.cleared?'임무 다시 보기':save.quest?.introduced?'탐색 계속하기':'탐색 시작'):'개발 예정';
 $('stageDetail').innerHTML=`<p class="eyebrow">STAGE ${String(selected+1).padStart(2,'0')} / 05</p><div class="bossart"><img src="fighter-${s.art}.png" alt="${s.boss}"></div><div class="bossName">${s.tag}</div><h3>${s.faction}</h3><p class="faction-leader">${s.boss}</p><p>${s.desc}</p><p style="color:${s.color};font-size:12px">${s.pattern}</p><button class="primary" id="fight" ${selected!==0?'disabled':''}>${label}</button>`;
 $('fight').onclick=()=>{if(selected===0)startQuest()};
 $('army').innerHTML='<span class="armylabel">합류 군단</span>'+stages.map((s,i)=>save.army.includes(i)?`<span class="armyunit" title="${s.faction}"><img src="fighter-${s.art}.png" alt="${s.faction}"></span>`:'<span class="armyunit empty">—</span>').join('')+`<span style="margin-left:8px">${save.supplySupport?'보급 지원 확보':'보급 지원 미확보'}</span>`;
}
const skillDefs=[['J','연속 공격','╱','attack'],['SPACE','회피','»','dash'],['Q','변이 강타','✦','q'],['E','감염 폭발','✺','e'],['R','폭주','◆','r'],['F','군단 지원','♜','f']];
$('skills').innerHTML=skillDefs.map(([k,n,i,a])=>`<button class="skill" data-action="${a}" id="skill-${a}"><i>${i}</i><b>${k}</b><span>${n}</span><div class="cd" hidden></div></button>`).join('');
function startStage(index){stage=index;tries++;p={x:320,y:495,hp:save.health,max:save.health,face:1,inv:0,attack:0,attackTotal:0,aType:'',step:0,lastAttack:-10,dash:0,stun:0,cd:{q:0,e:0,dash:0,r:0,f:0},rage:0,berserk:0,flash:0,dx:0,dy:0,moving:false};enemies=[];hazards=[];projectiles=[];particles=[];texts=[];effects=[];allies=[];wave=1;spawnAt=0;stageTimer=sim=elapsed=0;shake=hitstop=0;combo=0;comboUntil=0;stats={hits:0,kills:0,dodges:0};mode='playing';show('battle');closeModal();spawnMinion(920,470);spawnMinion(1060,565);if(stage>=3)spawnMinion(990,440);announce('ROUND 01 · 군단 전초전',2.4);updateHUD();}
function spawnMinion(x,y){let s=stages[stage];enemies.push({x,y,hp:75+stage*16,max:75+stage*16,name:'군단 추종자',art:stage+1,face:-1,scale:.7,power:7+stage*2,speed:105+stage*8,cd:rand(.45,1.25),attack:null,flash:0,stun:0,dead:0,boss:false,armor:0,seed:Math.random()*6});}
function spawnBoss(){let s=stages[stage];wave=2;enemies.push({x:985,y:500,hp:s.hp,max:s.hp,name:s.boss,art:s.art,face:-1,scale:1.22,power:s.power,speed:s.speed,cd:.9,attack:null,flash:0,stun:0,dead:0,boss:true,armor:stage===2?1:0,armorBroken:0,seed:2,count:0,phase:1});p.hp=Math.min(p.max,p.hp+Math.round(p.max*.3));p.rage=Math.min(100,p.rage+15);announce('BOSS · '+s.boss,2.5);sound('danger');}
function announce(message,time=1.3){$('notice').textContent=message;$('notice').classList.add('show');noticeUntil=sim+time;}
function floatText(x,y,text,color='#fff0cf',big=false){texts.push({x,y,text,color,life:.9,max:.9,big});}
function burst(x,y,color,n=14){for(let i=0;i<n;i++){let a=rand(0,Math.PI*2),v=rand(60,260);particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-55,g:rand(100,350),life:rand(.22,.6),max:.6,color,size:rand(2,6)})}}
function attackEffect(x,y,face,color,size,type='slash'){effects.push({x,y,face,color,size,type,life:type==='ring'?.48:.25,max:type==='ring'?.48:.25})}
function hit(e,amount,{push=30,stun=.18,breakArmor=false}={}){if(e.dead)return false;let value=amount*save.power*(p.berserk>0?1.45:1);if(e.armor){if(breakArmor){e.armor=0;e.armorBroken=5;floatText(e.x,e.y-145,'장갑 파괴!', '#ffc77f',true)}else value*=.35}value=Math.max(1,Math.round(value));e.hp=Math.max(0,e.hp-value);e.flash=.13;e.stun=Math.max(e.stun,e.boss&&!breakArmor?Math.min(.07,stun):stun);if(!e.boss||breakArmor||e.hp===0){let sign=e.x>=p.x?1:-1;e.x=clamp(e.x+push*sign,85,1195)}if(e.attack&&(!e.boss||breakArmor))e.attack=null;stats.hits++;combo=sim<comboUntil?combo+1:1;comboUntil=sim+2;save.best=Math.max(save.best,combo);p.rage=Math.min(100,p.rage+Math.min(12,value*.2*save.rage));floatText(e.x,e.y-120,value.toString(),breakArmor?'#ffce8b':'#ffe6d4',breakArmor);burst(e.x,e.y-78,'#ffab69',breakArmor?28:14);shake=Math.max(shake,breakArmor?9:4);hitstop=Math.max(hitstop,breakArmor?.065:.035);sound('hit');if(e.hp===0){e.dead=.7;stats.kills++;p.rage=Math.min(100,p.rage+12);p.hp=Math.min(p.max,p.hp+(save.health>150?12:7));burst(e.x,e.y-60,'#bd4f50',24)}return true;}
function hurt(amount,source){if(p.inv>0||p.hp<=0||mode!=='playing')return false;amount=Math.round(amount*(p.berserk>0?.7:1));p.hp=Math.max(0,p.hp-amount);p.inv=.55;p.stun=.17;p.flash=.15;combo=0;comboUntil=0;shake=10;hitstop=.065;floatText(p.x,p.y-135,'−'+amount,'#ff685b',true);burst(p.x,p.y-70,'#e75b52',18);sound('hurt');if(source)p.x=clamp(p.x+(p.x>=source.x?1:-1)*23,70,1210);if(p.hp<=0){mode='defeat';keys.clear();setTimeout(()=>{if(mode==='defeat')showDefeat()},450)}return true;}
function nearest(range=210){return enemies.filter(e=>!e.dead&&dist(p,e)<range).sort((a,b)=>dist(p,a)-dist(p,b))[0]}
function basic(){if(p.stun>0||p.dash>0)return;if(p.attack>0){if(p.aType==='basic')attackQueue=true;return}let e=nearest(180);if(e)p.face=e.x>=p.x?1:-1;p.step=sim-p.lastAttack<.65?p.step%3+1:1;p.lastAttack=sim;p.aType='basic';p.attack=p.attackTotal=[.24,.26,.34][p.step-1];p.pending={at:.08,done:false};sound('slash')}
function trigger(a){if(mode!=='playing'||screen!=='battle')return;if(a==='attack'){basic();return}if(a==='dash'){if(p.cd.dash>0)return;p.cd.dash=Math.max(.65,1.12-(save.speed-1)*.8);p.dash=.23;p.inv=.27;p.stun=0;p.attack=0;p.pending=null;let dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),dy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);if(!dx&&!dy)dx=p.face;let l=Math.hypot(dx,dy)||1;p.dx=dx/l;p.dy=dy/l;stats.dodges++;sound('dash');attackEffect(p.x,p.y-45,p.face,'#8fcbd7',65,'dash');return}if(p.dash>0||p.stun>0)return;if((a==='q'||a==='e'||a==='f')&&p.cd[a]>0)return;if(a==='r'&&p.rage<100)return;if(a==='f'&&!save.army.length)return;if(p.attack>0){if(p.aType!=='basic')return; if(!p.pending?.done){p.queuedSkill=a;return}p.attack=0;p.pending=null;attackQueue=false;}
 if(a==='q'&&p.cd.q<=0){p.cd.q=4.5;p.aType='q';p.attack=p.attackTotal=.52;p.pending={at:.22,done:false};let e=nearest(260);if(e)p.face=e.x>=p.x?1:-1;sound('skill')}
 if(a==='e'&&p.cd.e<=0){p.cd.e=7.5;p.aType='e';p.attack=p.attackTotal=.55;p.pending={at:.24,done:false};sound('skill')}
 if(a==='r'&&p.rage>=100&&p.berserk<=0){p.rage=0;p.berserk=9;p.hp=Math.min(p.max,p.hp+20);attackEffect(p.x,p.y-40,1,'#ff654a',175,'ring');burst(p.x,p.y-50,'#ff442e',40);announce('폭주 · 9초',1.25);sound('skill')}
 if(a==='f'&&p.cd.f<=0&&save.army.length){p.cd.f=14;let ai=save.army.filter(i=>i!==stage).at(-1)??save.army.at(-1);allies.push({art:stages[ai].art,x:p.x-p.face*95,y:p.y,face:p.face,life:1.3,ai,done:false});announce(stages[ai].boss+' 지원!',1.2);sound('skill')}
}
function resolveAttack(){let a=p.aType;if(a==='basic'){let range=[100,112,143][p.step-1],damage=[17,20,28][p.step-1];attackEffect(p.x+p.face*50,p.y-70,p.face,'#ea8468',range);for(let e of enemies)if(!e.dead&&Math.abs(e.y-p.y)<67&&Math.abs(e.x-p.x)<range&&(e.x-p.x)*p.face>-28)hit(e,damage,{push:p.step===3?45:14,stun:.17})}
 if(a==='q'){attackEffect(p.x+p.face*87,p.y-70,p.face,'#ff533d',190);for(let e of enemies)if(!e.dead&&Math.abs(e.y-p.y)<92&&Math.abs(e.x-p.x)<205&&(e.x-p.x)*p.face>-40)hit(e,58,{push:70,stun:.6,breakArmor:true});shake=Math.max(shake,7);burst(p.x+p.face*85,p.y-65,'#ff8a53',26)}
 if(a==='e'){attackEffect(p.x,p.y-18,1,'#c05ced',200,'ring');for(let e of enemies)if(!e.dead&&dist(p,e)<220)hit(e,47,{push:65,stun:.35});burst(p.x,p.y-55,'#c16fff',31);shake=Math.max(shake,6)}
}
function enemyAI(e,dt){if(e.dead){e.dead-=dt;if(e.dead<=0)e.removed=true;return}e.flash=Math.max(0,e.flash-dt);e.stun=Math.max(0,e.stun-dt);e.cd-=dt;if(e.armorBroken>0){e.armorBroken-=dt;if(e.armorBroken<=0)e.armor=1}if(e.stun>0&&!e.attack)return;let d=dist(p,e),dx=p.x-e.x,dy=p.y-e.y;if(!e.attack)e.face=dx>=0?1:-1;
 if(e.attack){let a=e.attack;a.t-=dt;if(a.t<=0){e.attack=null;e.cd=e.boss?rand(.8,1.3):rand(1.05,1.5);if(a.type==='lunge'){let old=e.x;e.x=clamp(a.x,85,1195);e.y=clamp(a.y,430,635);attackEffect(e.x,e.y-70,e.face,'#ff4f40',145);if(Math.abs(p.y-e.y)<70&&p.x>Math.min(old,e.x)-45&&p.x<Math.max(old,e.x)+45)hurt(e.power,e)}
 else if(a.type==='poison'){hazards.push({x:a.x,y:a.y,r:100,life:4.3,tick:0,kind:'poison'});attackEffect(a.x,a.y,1,'#45dba4',110,'ring');if(dist(p,a)<100)hurt(e.power,e)}
 else if(a.type==='projectile'){let vx=a.x-e.x,vy=a.y-e.y,l=Math.hypot(vx,vy)||1;projectiles.push({x:e.x,y:e.y,vx:vx/l*410,vy:vy/l*410,life:2.4,power:e.power,color:'#50df9b'});}
 else if(a.type==='slam'||a.type==='king'){attackEffect(a.x,a.y,1,stage===4?'#eb435d':'#ed9252',a.r,'ring');shake=Math.max(shake,14);if(dist(p,a)<a.r)hurt(e.power+5,e);if(a.type==='king'){for(let k=0;k<3;k++)hazards.push({x:clamp(a.x+rand(-220,220),100,1180),y:clamp(a.y+rand(-100,100),410,610),r:57,life:1.6,tick:-.8,kind:'burst'});}}
 else if(a.type==='summon'){spawnMinion(clamp(e.x-150,100,1100),clamp(e.y-65,405,605));spawnMinion(clamp(e.x+150,100,1180),clamp(e.y+60,405,605));announce('군단 증원!',1)}
 else{attackEffect(e.x+e.face*50,e.y-65,e.face,'#ff5143',95);if(Math.abs(p.y-e.y)<70&&Math.abs(p.x-e.x)<125)hurt(e.power,e)}
 }return}
 if(e.boss&&e.hp<e.max*.45)e.phase=2;
 let desired=e.boss?(stage===1?155:105):72;if(d>desired){let len=Math.hypot(dx,dy*1.5)||1;e.x+=dx/len*e.speed*(e.phase===2?1.25:1)*dt;e.y+=dy/len*e.speed*.8*dt;e.x=clamp(e.x,85,1195);e.y=clamp(e.y,430,635)}
 if(e.cd<=0&&d<(e.boss?335:116)){let type='claw',time=e.boss?.63:.48,r=100;if(e.boss){e.count++;if(stage===0){type=e.count%2?'lunge':'claw';time=.68}if(stage===1){type=e.count%2?'poison':'projectile';time=.72}if(stage===2){type='slam';time=.9;r=157}if(stage===3){type=e.count%4===0&&enemies.filter(x=>!x.dead).length<3?'summon':'lunge';time=.5}if(stage===4){type=e.count%2?'king':'lunge';r=180;time=.72}}e.attack={type,t:time,max:time,x:type==='slam'?e.x:p.x,y:type==='slam'?e.y:p.y,r};if(e.boss)sound('danger')}
}
function update(dt){
 sim+=dt;elapsed+=dt;stageTimer+=dt;shake=Math.max(0,shake-dt*37);
 if(noticeUntil&&sim>noticeUntil)$('notice').classList.remove('show');if(comboUntil<sim)combo=0;
 for(let k in p.cd)p.cd[k]=Math.max(0,p.cd[k]-dt);p.inv=Math.max(0,p.inv-dt);p.stun=Math.max(0,p.stun-dt);p.flash=Math.max(0,p.flash-dt);p.berserk=Math.max(0,p.berserk-dt);
 if(p.dash>0){p.dash-=dt;p.x+=p.dx*715*dt;p.y+=p.dy*400*dt;if(Math.random()<.7)particles.push({x:p.x,y:p.y-30,vx:-p.dx*45,vy:-8,g:0,color:'#bdd3d9',size:4,life:.22,max:.22})}
 else {let dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),dy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);let n=Math.hypot(dx,dy)||1;p.moving=!!(dx||dy)&&p.stun<=0;if(p.stun<=0){let speed=230*save.speed*(p.attack>0?.26:1)*(p.berserk>0?1.2:1);p.x+=dx/n*speed*dt;p.y+=dy/n*speed*.7*dt;if(dx&&p.attack<=0)p.face=dx>0?1:-1;}if(p.attack>0){p.attack=Math.max(0,p.attack-dt);if(p.pending&&!p.pending.done&&p.attackTotal-p.attack>=p.pending.at){p.pending.done=true;resolveAttack()}if(p.attack===0){p.pending=null;if(p.queuedSkill){let a=p.queuedSkill;p.queuedSkill=null;trigger(a)}else if(attackQueue||mouseAttack||keys.has('j')){attackQueue=false;basic()}}}else if(mouseAttack||keys.has('j'))basic();}
 p.x=clamp(p.x,70,1210);p.y=clamp(p.y,430,635);
 for(let e of [...enemies])enemyAI(e,dt);
 for(let h of hazards){h.life-=dt;h.tick-=dt;if(h.kind==='burst'){if(h.life<.8&&!h.fired){h.fired=true;attackEffect(h.x,h.y,1,'#ff3f63',h.r,'ring');if(dist(p,h)<h.r)hurt(stages[stage].power*.7,h)}}else if(h.tick<=0&&dist(p,h)<h.r){h.tick=.7;hurt(8,h)}}
 hazards=hazards.filter(h=>h.life>0);
 for(let a of projectiles){a.x+=a.vx*dt;a.y+=a.vy*dt;a.life-=dt;if(dist(p,a)<37){hurt(a.power,a);a.life=0}}
 projectiles=projectiles.filter(a=>a.life>0&&a.x>0&&a.x<W&&a.y>330&&a.y<670);
 for(let a of allies){a.life-=dt;a.x+=a.face*310*dt;if(!a.done&&a.life<.8){a.done=true;attackEffect(a.x,a.y-50,a.face,stages[a.ai].color,190,'ring');for(let e of enemies)if(!e.dead&&dist(a,e)<260)hit(e,55*save.rage,{push:35,stun:.4,breakArmor:a.ai===2})}}
 allies=allies.filter(a=>a.life>0);
 enemies=enemies.filter(e=>!e.removed);
 if(mode==='playing'&&enemies.length===0){if(wave===1){if(!spawnAt){spawnAt=sim+1.2;announce('전초전 승리 · 보스 등장',1.2)}if(sim>=spawnAt){spawnAt=0;spawnBoss()}}else if(wave===2){mode='win';keys.clear();sound('win');announce('VICTORY',3);setTimeout(()=>{if(mode==='win')showWin()},650)}}
 updateEffects(dt);
}
function updateEffects(dt){for(let v of particles){v.x+=v.vx*dt;v.y+=v.vy*dt;v.vy+=v.g*dt;v.life-=dt}particles=particles.filter(v=>v.life>0);for(let v of texts){v.y-=dt*46;v.life-=dt}texts=texts.filter(v=>v.life>0);for(let v of effects)v.life-=dt;effects=effects.filter(v=>v.life>0)}
function updateHUD(){if(!p)return;const s=stages[stage],boss=enemies.find(e=>e.boss&&!e.dead),live=enemies.filter(e=>!e.dead);$('hptext').textContent=Math.ceil(p.hp)+' / '+p.max;$('hpbar').style.width=p.hp/p.max*100+'%';$('rageText').textContent=p.berserk>0?'폭주 '+p.berserk.toFixed(1)+'s':Math.round(p.rage)+'%';$('ragebar').style.width=(p.berserk>0?p.berserk/9*100:p.rage)+'%';$('stageTag').textContent='STAGE '+String(stage+1).padStart(2,'0')+' / 05';$('stageName').textContent=s.name;$('waveText').textContent=wave===1?'전초전 · 남은 적 '+live.length:'BOSS · 지배권 결투';$('enemyName').textContent=boss?boss.name:'군단 추종자';let allHp=live.reduce((a,e)=>a+e.hp,0),allMax=live.reduce((a,e)=>a+e.max,0);$('enemyHP').textContent=boss?Math.ceil(boss.hp)+' / '+boss.max:live.length+'명';$('enemyBar').style.width=(boss?boss.hp/boss.max:allMax?allHp/allMax:0)*100+'%';$('enemyState').textContent=boss?.armor?'장갑 활성 · Q로 파괴':boss?.attack?'⚠ '+({'lunge':'돌진','poison':'독성 장판','projectile':'산성탄','slam':'지면 강타','king':'감염 폭발','summon':'증원','claw':'할퀴기'}[boss.attack.type]||'공격'):'';
 $('combo').innerHTML=combo>=2?combo+' <small style="font-size:14px">HITS</small>':'';$('battleStats').innerHTML='격파 '+stats.kills+'<br>'+Math.floor(elapsed)+'초 · 군단 '+save.army.length;
 for(let [k,n,i,a] of skillDefs){let el=$('skill-'+a),cd=el.querySelector('.cd'),v=a==='attack'?0:a==='r'?(p.berserk>0?p.berserk:p.rage<100?-1:0):a==='f'&&!save.army.length?-2:p.cd[a]||0;cd.hidden=v===0;cd.style.display=v===0?'none':'grid';cd.textContent=v===-1?Math.floor(p.rage)+'%':v===-2?'잠김':v>0?v.toFixed(v<1?1:0):'';el.classList.toggle('cool',v!==0);el.classList.toggle('active',v===0);}
}
function showDefeat(){openModal('<p class="eyebrow">DEFEAT</p><h2>결투에서 패배했다</h2><p>적의 공격 예고를 확인하고 SPACE로 회피하세요.<br>Q 강타와 E 광역 공격을 활용하면 전세를 뒤집을 수 있습니다.</p><button class="plain" id="toMap">거점으로</button><button class="primary" id="retry">재도전</button>');$('toMap').onclick=()=>{mode='idle';closeModal();show('map')};$('retry').onclick=()=>startStage(stage)}
function showWin(){let first=stage===save.cleared;let title=stage===4?'군단의 지배자':'지배권 획득';if(first){save.cleared=Math.min(5,stage+1);save.army.push(stage);if(stage<4)save.pendingReward=stage;persist();}const next=stage<4;let choices=upgrades.filter((_,i)=>i!==((stage+2)%4));openModal(`<p class="eyebrow">VICTORY · ${stages[stage].tag}</p><h2>${title}</h2><div class="bossart"><img src="fighter-${stages[stage].art}.png" alt=""></div><p><strong style="color:#f4b798">${stages[stage].boss}</strong> ${first?'가 당신의 군단에 복종했습니다.':'결투를 다시 승리했습니다.'}<br>${Math.floor(elapsed)}초 · 명중 ${stats.hits}회 · 회피 ${stats.dodges}회</p>${first&&next?'<p>새로운 변이를 선택하세요.</p><div class="rewardgrid">'+choices.map(u=>`<button class="reward" data-up="${u.id}"><span style="font-size:24px;color:#ee986f">${u.icon}</span><strong>${u.label}</strong><small>${u.desc}</small></button>`).join('')+'</div>':`<p>${next?'다음 결투에 도전할 수 있습니다.':'다섯 군단이 통합되었습니다. 인간과의 전쟁을 준비하십시오.'}</p><button class="primary" id="finish">성채로 돌아가기</button>`}`);
 function done(){mode='idle';closeModal();selected=Math.min(save.cleared,4);show('map')}
 document.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{const u=upgrades.find(x=>x.id===b.dataset.up);u.apply(save);save.upgrades.push(u.id);save.pendingReward=null;persist();done()});if($('finish'))$('finish').onclick=done;
}
function pause(){if(mode==='playing'){mode='paused';keys.clear();mouseAttack=false;openModal('<h2>일시정지</h2><p>결투를 계속하거나 성채로 돌아갈 수 있습니다.</p><button class="primary" id="resume">계속하기</button><button class="plain" id="audioToggle">'+(mute?'소리 켜기':'소리 끄기')+'</button><button class="plain" id="leave">성채로</button>');$('resume').onclick=()=>{mode='playing';closeModal()};$('audioToggle').onclick=()=>{soundOn();$('audioToggle').textContent=mute?'소리 켜기':'소리 끄기'};$('leave').onclick=()=>{mode='idle';closeModal();show('map')}}else if(mode==='paused'){mode='playing';closeModal()}}
$('pause').onclick=pause;
window.addEventListener('keydown',e=>{let k=e.key.toLowerCase();if(screen!=='battle')return;if([' ','arrowleft','arrowright','arrowup','arrowdown'].includes(k))e.preventDefault();keys.add(k);if(e.repeat)return;if(k==='escape')pause();if(k===' ')trigger('dash');else if(k==='j')trigger('attack');else if(['q','e','r','f'].includes(k))trigger(k)});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();mouseAttack=false;if(mode==='playing')pause()});
canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();if(mode==='playing'){mouseAttack=true;trigger('attack')}});window.addEventListener('pointerup',()=>mouseAttack=false);canvas.addEventListener('contextmenu',e=>e.preventDefault());document.querySelectorAll('[data-action]').forEach(el=>el.addEventListener('click',()=>trigger(el.dataset.action)));document.querySelectorAll('[data-hold]').forEach(el=>{el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);keys.add(el.dataset.hold)});el.addEventListener('pointerup',()=>keys.delete(el.dataset.hold));el.addEventListener('pointercancel',()=>keys.delete(el.dataset.hold))});
// Canvas presentation: detailed illustrated environments, animated sprite motion,
// depth sorting, ground telegraphs and impact feedback.
function drawBackground(){
 const bi=[0,1,3,4,2][stage],bg=backgrounds[bi]||backgrounds[0];
 ctx.fillStyle='#111c23';ctx.fillRect(0,0,W,H);
 if(isImage(bg)){ctx.drawImage(bg,0,0,W,H); }
 else if(isImage(backgrounds[0]))ctx.drawImage(backgrounds[0],0,0,W,H);
 else if(isImage(fallback)){ctx.drawImage(fallback,0,-160,W,850)}
 if(stage===2||stage===3){ctx.fillStyle=stage===2?'#a44b1c18':'#8f19351a';ctx.fillRect(0,0,W,H)}
 let gradient=ctx.createLinearGradient(0,0,0,H);gradient.addColorStop(0,'#070b13aa');gradient.addColorStop(.2,'#0b101a15');gradient.addColorStop(.55,'#0000');gradient.addColorStop(1,'#050910a0');ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H);
 // Atmospheric ember specks with modest motion.
 ctx.save();for(let i=0;i<45;i++){let x=(i*293.7+elapsed*(9+i%4*4))%W,y=350+(i*113.2)%340-((elapsed*(4+i%3))%72);ctx.globalAlpha=.1+.22*(Math.sin(elapsed*1.8+i)+1)/2;ctx.fillStyle=stage===1?'#87e4c7':'#ff9a57';ctx.fillRect(x,y,1.8+(i%3)*.7,1.8+(i%3)*.7)}ctx.restore();
}
function ellipse(x,y,rx,ry,fill,stroke,w=2){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}}
function drawTelegraph(a,e){let t=clamp(1-a.t/a.max,0,1);ctx.save();ctx.globalAlpha=.65+.35*Math.sin(t*Math.PI/2);let color=stage===1&&e.boss?'#69ff9c':'#ff5143';if(a.type==='lunge'||a.type==='projectile'){let x=e.x,y=e.y,dx=a.x-x,dy=a.y-y,ang=Math.atan2(dy,dx);ctx.translate(x,y);ctx.rotate(ang);ctx.fillStyle=stage===1?'#54df8233':'#ff473630';ctx.fillRect(0,-27,Math.hypot(dx,dy)+45,54);ctx.strokeStyle=color;ctx.setLineDash([12,8]);ctx.lineWidth=3;ctx.strokeRect(0,-27,Math.hypot(dx,dy)+45,54);ctx.setLineDash([]);ctx.fillStyle=color;ctx.fillRect(0,-3,(Math.hypot(dx,dy)+45)*t,6);}
 else {let x=a.type==='claw'?e.x:a.x,y=a.type==='claw'?e.y:a.y,r=a.type==='claw'?108:a.type==='poison'?100:a.r;ellipse(x,y,r,r*.38,'#b8262839',color,3);ellipse(x,y,r*t,r*.38*t,'#db37234f');ctx.strokeStyle=color;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,y,r+7,(r+7)*.38,0,-Math.PI/2,-Math.PI/2+Math.PI*2*t);ctx.stroke();}
 ctx.restore();
}
function drawHazard(h){ctx.save();let is=h.kind==='poison',c=is?'#61e9a1':'#ff4363';ctx.globalAlpha=clamp(h.life,0,1)*.9;ellipse(h.x,h.y,h.r,h.r*.43,is?'#2e7f536a':'#c62e4c4b',c,2);ellipse(h.x,h.y,h.r*.7,h.r*.3,is?'#61f8a83b':'#fa476b30');for(let i=0;i<7;i++){let a=i*2.4+sim*.8,rr=h.r*(.2+i*.09);ellipse(h.x+Math.cos(a)*rr,h.y+Math.sin(a)*rr*.38,4,2,c);}ctx.restore();}
function drawFallback(x,y,height,art,face){ctx.save();ctx.translate(x,y);ctx.scale(face,1);let color=['#d1c8b6','#68745d','#45a68f','#a58b68','#922f31','#713b42'][art];ctx.strokeStyle='#252b2c';ctx.lineCap='round';ctx.lineWidth=height*.12;for(let i of [-1,1]){ctx.beginPath();ctx.moveTo(i*height*.10,-height*.48);ctx.lineTo(i*height*.15,-height*.23);ctx.lineTo(i*height*.18,-height*.04);ctx.stroke()}ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-height*.23,-height*.78);ctx.lineTo(height*.18,-height*.8);ctx.lineTo(height*.18,-height*.35);ctx.lineTo(-height*.18,-height*.35);ctx.closePath();ctx.fill();ellipse(height*.05,-height*.88,height*.11,height*.13,color);ctx.strokeStyle=color;ctx.lineWidth=height*.12;ctx.beginPath();ctx.moveTo(height*.17,-height*.73);ctx.lineTo(height*.3,-height*.56);ctx.lineTo(height*.42,-height*.49);ctx.stroke();ctx.restore()}
function drawActor(a,player=false,ally=false){
 let height=(player?188:ally?170:185*a.scale)*(0.82+(a.y-400)/410),im=sprites[player?0:a.art],face=a.face||1;let dead=a.dead>0,alpha=dead?clamp(a.dead/.7,0,1):ally?clamp(a.life/.35,0,.9):1;
 let bob=(player?a.moving:!a.attack&&!a.stun)?Math.abs(Math.sin(sim*(player?17:12)+(a.seed||0)))*-2.4:Math.sin(sim*4)*.6;
 let tilt=player?(a.dash>0?face*.22:a.attack>0?face*(a.aType==='q'?.19:.12)*Math.sin(Math.PI*(1-a.attack/a.attackTotal)):0):a.attack?face*-.1:a.stun>0?-face*.12:0;
 let scale=player&&a.berserk>0?1.07:1;
 ctx.save();ctx.globalAlpha=alpha;ctx.save();ctx.translate(a.x,a.y+3);ctx.scale(1,.23);let shadow=ctx.createRadialGradient(0,0,0,0,0,height*.4);shadow.addColorStop(0,'#010305b8');shadow.addColorStop(1,'#0000');ctx.fillStyle=shadow;ctx.beginPath();ctx.arc(0,0,height*.4,0,Math.PI*2);ctx.fill();ctx.restore();if(player)ellipse(a.x,a.y+2,42,13,null,a.berserk>0?'#ee5841':'#84c1c8a8',2);if(a.boss)ellipse(a.x,a.y,49,16,null,'#e4514a9c',2);
 ctx.translate(a.x,a.y+bob);ctx.rotate(dead?face*.5:tilt);ctx.scale(face*scale,scale);
 if(isImage(im)){let width=height*im.naturalWidth/im.naturalHeight;ctx.filter=a.flash>0?'brightness(2.3) saturate(.3)':player&&a.berserk>0?'drop-shadow(0 0 12px #f94739) saturate(1.5)':ally?'drop-shadow(0 0 12px #67dcba)':a.boss?'brightness(1.13) contrast(1.12)':'brightness(1.08)';ctx.drawImage(im,-width*.5,-height,width,height);ctx.filter='none'}else drawFallback(0,0,height,player?0:a.art,1);
 ctx.restore();
 if(!player&&!ally&&!dead){let w=a.boss?104:60,y=a.y-height-13;ctx.fillStyle='#05090edc';ctx.fillRect(a.x-w/2-1,y-1,w+2,7);ctx.fillStyle=a.armor?'#b99a58':'#c4433e';ctx.fillRect(a.x-w/2,y,w*(a.hp/a.max),5);if(a.attack){ctx.font='900 18px system-ui';ctx.fillStyle='#ffbc75';ctx.textAlign='center';ctx.fillText('!',a.x,y-8)}}
 if(player&&p.inv>0&&p.dash>0){ctx.save();ctx.globalAlpha=.35;ellipse(a.x,a.y+4,58,18,null,'#92e0ff',3);ctx.restore()}
}
function drawEffect(v){let t=1-v.life/v.max;ctx.save();ctx.translate(v.x,v.y);ctx.globalAlpha=Math.max(0,1-t);ctx.shadowBlur=20;ctx.shadowColor=v.color;
 if(v.type==='ring'){let r=v.size*(.25+t*.9);ellipse(0,0,r,r*.5,null,v.color,13*(1-t)+1);ellipse(0,0,r*.85,r*.43,null,'#ffe7c6',3);}
 else if(v.type==='dash'){ctx.strokeStyle=v.color;ctx.lineWidth=4;for(let i=0;i<7;i++){ctx.beginPath();ctx.moveTo(-v.face*(15+i*10),-35+i*12);ctx.lineTo(-v.face*(90+i*13),-35+i*12);ctx.stroke()}}
 else{ctx.scale(v.face,1);ctx.rotate(-.25+t*.35);let r=v.size;for(let k=0;k<3;k++){ctx.strokeStyle=k===0?v.color:k===1?'#ffce91':'#fff2d6';ctx.lineWidth=(k===0?20:k===1?9:3)*(1-t)+1;ctx.beginPath();ctx.ellipse(-15,-13,r*(.65+t*.22),r*.55,-.47,-1.17+k*.12,1.2+k*.13);ctx.stroke()}}
 ctx.restore();}
function draw(){if(screen!=='battle'||!p)return;ctx.save();if(shake>0)ctx.translate(rand(-shake,shake),rand(-shake*.55,shake*.55));drawBackground();for(let h of hazards)drawHazard(h);for(let e of enemies)if(e.attack&&!e.dead)drawTelegraph(e.attack,e);let actors=[{...p,player:true},...enemies,...allies.map(a=>({...a,ally:true}))].sort((a,b)=>a.y-b.y);for(let a of actors)drawActor(a,a.player,a.ally);
 for(let b of projectiles){ctx.save();ctx.shadowColor=b.color;ctx.shadowBlur=20;ellipse(b.x,b.y-68,13,13,b.color);ellipse(b.x,b.y-68,6,6,'#e7ffd1');ctx.restore()}
 for(let v of effects)drawEffect(v);
 for(let v of particles){ctx.save();ctx.globalAlpha=clamp(v.life/v.max,0,1);ctx.fillStyle=v.color;ctx.translate(v.x,v.y);ctx.rotate(v.life*7);ctx.fillRect(-v.size/2,-v.size/2,v.size*1.8,v.size*.6);ctx.restore()}
 for(let v of texts){ctx.save();ctx.globalAlpha=Math.min(1,v.life*2);ctx.textAlign='center';ctx.font=(v.big?'900 27px':'900 21px')+' system-ui';ctx.lineWidth=4;ctx.strokeStyle='#15100ee0';ctx.strokeText(v.text,v.x,v.y);ctx.fillStyle=v.color;ctx.fillText(v.text,v.x,v.y);ctx.restore()}
 ctx.restore();if(p.flash>0){ctx.fillStyle='rgba(220,35,35,'+(p.flash*.46)+')';ctx.fillRect(0,0,W,H)}
}
function loop(t){let dt=Math.min(.12,(t-last)/1000||.016);last=t;frame++;if(screen==='battle'&&p){if(mode==='playing'){let remaining=dt;while(remaining>0&&mode==='playing'){let step=Math.min(.025,remaining);remaining-=step;if(hitstop>0){hitstop-=step;updateEffects(step*.3)}else update(step)}}else if(mode==='win'||mode==='defeat')updateEffects(dt);if(frame%2===0)updateHUD();draw()}requestAnimationFrame(loop)}
requestAnimationFrame(loop);

