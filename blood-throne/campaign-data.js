/* 챕터 1 콘텐츠 — 대사, 단서, 퍼즐 데이터 */
const CHAPTER = [
 {name:'무너진 배급소',faction:'굶주린 군단',leader:'아귀',color:'#edaa70',perk:'물량',perkDesc:'가장 많은 수의 병력',pin:[78,65],art:1,background:'depot-overview.webp',mode:'탐색 · 경로 연결',desc:'굶주린 동료들에게 안전한 보급 경로를 찾아주어라.',intro:['인간 냄새가 난다. 네놈도 저쪽에서 왔지?','쫓겨난 건 나도 마찬가지다. 너희가 굶는 이유를 안다.','배가 고프다. 흩어진 지도를 찾아 인간의 창고로 가는 길을 알려줘라.'],join:'길을 찾아왔구나. 좋다. 우리 배는 네가 채워라.',hint:'트럭 밑, 오른쪽 게시판, 도토를 조사하자. 뒤집은 지도에서 윤씨의 흔적을 찾고, 사무실도 살펴보자.',clues:[
 {id:'map1',name:'트럭 아래 지도 조각',icon:'▧',text:'찢긴 지도에는 무너진 교량과 감시 거점이 그려져 있다.',hint:'왼쪽 트럭의 표식을 눌러 가까이 보세요. 바닥에 종이가 있습니다.',memo:'오늘도 리본 줄은 빈손으로 돌려보냈다. 남은 통조림은 창고 뒤에 둔다.',loyalty:15},
 {id:'map2',name:'배급소 게시판 지도',icon:'▧',text:'배급 중단 공고 뒤의 지도. 인간은 이곳의 리본을 내쫓았다.',hint:'오른쪽 벽의 게시판을 가까이 살펴보세요.',memo:'감독관이 눈치챘다. 길을 그려둔다. 누군가 찾기를.',loyalty:15,rage:10},
 {id:'map3',name:'도토가 간직한 지도',icon:'▧',text:'아이가 쥔 마지막 조각에는 창고로 연결되는 길이 표시되어 있다.',hint:'식량 더미에서 통조림을 발견한 뒤 도토를 만나 선택하세요.',memo:'이 지도를 가진 사람은 굶지 마라. 윤.',loyalty:15}
 ],extras:[{id:'food',name:'통조림 한 개',icon:'◉',text:'먼지 속에 아직 뜯지 않은 통조림 하나가 남아 있다.',rage:10},{id:'child',name:'굶주린 아이 도토',icon:'●',text:'엄마가 돌아오면 같이 먹을 거야.'},{id:'journal',name:'윤씨의 일지',icon:'✦',text:'배급소 사무실에 남겨진 인간 배급원의 일지.',loyalty:15},{id:'crate',name:'빈 보급 상자',icon:'□',text:'오래전에 텅 비었다. 배급은 끊긴 지 오래다.'}]},
 {name:'격리 학교',faction:'버려진 아이들 군단',leader:'루미',color:'#8ac7e1',perk:'잠입',perkDesc:'들키지 않고 인간 구역에 진입',pin:[22,45],art:2,background:'school-diorama.webp',mode:'탐색 · 기억 복원',desc:'아이들의 기억을 되찾고 버려진 진실을 밝혀라.',intro:['아저씨도 우리처럼 버려졌어? 눈이 우리랑 똑같아.','네가 잊은 게 아니다. 그들이 지운 거다.','엄마 얼굴이 기억나지 않아. 우리가 왜 여기 있는지 알려줘.'],join:'이제 기억나. 우리 이제 아저씨 따라갈래.',hint:'교실 벽의 그림, 보건실, 운동장 철조망, 정문을 조사하자.',clues:[
 {id:'drawing',name:'크레파스 그림',icon:'▨',text:'햇살이 비추는 집 앞, 네 가족이 손을 잡고 웃는다. 모든 것이 시작되기 전의 기억.',hint:'왼쪽 아래 교실 벽의 그림을 살펴보세요.',loyalty:15,memory:'가족과 함께 살던 날'},
 {id:'certificate',name:'치료제 접종 확인증',icon:'▤',text:'아이들의 이름과 접종 날짜가 적혀 있다. 치료되면 평범하게 돌아갈 거라 믿었다.',hint:'오른쪽 위 보건실 책상을 살펴보세요.',loyalty:15,memory:'치료제를 맞던 날'},
 {id:'bracelet',name:'R 낙인 손목 밴드',icon:'R',text:'치료 이후 모두에게 붉은 R 표시가 채워졌다. 교실은 격리소로 바뀌었다.',hint:'운동장 철조망을 살펴보세요.',loyalty:15,rage:10,memory:'낙인이 채워지던 날'},
 {id:'padlock',name:'닫힌 교문의 자물쇠',icon:'▣',text:'보호자 면회 금지. 닫힌 문 너머 부모의 발걸음이 멀어진다.',hint:'오른쪽 아래 정문 자물쇠를 살펴보세요.',loyalty:15,rage:10,memory:'문이 영영 닫힌 날'}
 ],extras:[{id:'music',name:'낡은 오르골',icon:'♫',text:'희미한 자장가가 흘러나온다.',calm:35},{id:'desk',name:'빈 책상',icon:'□',text:'이름표만 붙은 낡은 책상이다.'}]},
 {name:'무너진 병영',faction:'의심 많은 군단',leader:'베인',color:'#a0b6cf',perk:'정찰',perkDesc:'방어선과 위험 구역 사전 확인',pin:[28,24],art:3,background:'barracks-diorama.webp',mode:'증거 수집 · 심문',desc:'첩자가 아닌 진짜 리본이라는 사실을 증명하라.',intro:['인간 냄새를 지운다고 리본이 되는 건 아니다.','내 몸에 남은 흔적이 증거다. 숨길 생각 없다.','시간을 주지. 둘러보고 와라. 말로는 누구나 리본이라 할 수 있다.'],join:'좋다. 네 눈이 되어주지. 다만 배신하면 내가 제일 먼저 물어뜯는다.',hint:'막사 책상, 감시탑 꼭대기, 불탄 상자, 철조망 아래를 확인하자. 네 가지 증거를 모두 확보한 뒤 심문에 들어가자.',clues:[
 {id:'ledger',name:'리본 관리 대장',icon:'▤',text:'격리 번호 R-027. 인간 사회 복귀 허가는 취소되었다.',hint:'막사 내부 책상 위를 보세요.'},
 {id:'report',name:'치료제 부작용 보고서',icon:'▧',text:'재변이와 극심한 분노 반응의 위험을 숨긴 연구 보고서.',hint:'오른쪽 감시탑을 근접 조사하세요.'},
 {id:'order',name:'처형 명령서',icon:'▥',text:'인간 측이 리본들을 강제 정리하라는 비밀 명령을 내렸다.',hint:'불탄 상자의 안쪽을 찾으세요.',rage:15},
 {id:'dogtag',name:'베인의 옛 군번줄',icon:'◇',text:'과거 인간 군대에서 쓰던 베인의 군번줄. 그의 이름은 지워졌다.',hint:'철조망 옆 흙더미 가까이 보세요.'}
 ],extras:[{id:'photo',name:'낡은 사진',icon:'▨',text:'병영 앞에서 웃던 전우들의 모습.',calm:35},{id:'radio',name:'고장 난 무전기',icon:'▣',text:'잡음만 들린다.'}],questions:[
 {q:'네 격리 번호는?',choices:['R-014였다.','R-027이다.','번호 같은 건 받은 적 없다.'],answer:1,evidence:'ledger',proof:'관리 대장의 R-027 항목을 보여준다.'},
 {q:'치료제를 맞고 무엇이 변했지?',choices:['모든 흔적이 사라졌다.','특별한 건 없었다.','흔적과 분노를 숨길 수 없었다.'],answer:2,evidence:'report',proof:'부작용 보고서를 펼쳐 보인다.'},
 {q:'인간들이 리본을 어떻게 하려 했지?',choices:['우리를 없애려 했다.','보호하려 했다.','치료만 계속했다.'],answer:0,evidence:'order',proof:'처형 명령서를 직접 보여준다.'},
 {q:'왜 혼자가 아니라 군단을 모으지?',choices:['내가 가장 강해서다.','혼자서는 복수할 수 없으니까.','너희가 필요 없어진다면 버리겠다.'],answer:1},
 {q:'나를 믿어야 할 이유가 뭐지?',choices:['너에게 복종을 요구한다.','과거는 중요하지 않다.','나도 너처럼 인간에게 배신당했다.'],answer:2,evidence:'dogtag',proof:'베인의 옛 군번줄을 조용히 돌려준다.'}
 ]},
 {name:'하수도 시장',faction:'배신자 군단',leader:'하운',color:'#bd92dc',perk:'교란',perkDesc:'적의 통신과 보급을 교란',pin:[78,35],art:4,background:'market-diorama.webp',mode:'현장 수사 · 추리 지목',desc:'다섯 용의자의 증거와 알리바이를 대조하여 배신자를 찾아라.',intro:['인간 냄새는 숨길 수 있어도 배신의 냄새는 못 숨기지.','동료 셋이 사라졌다. 누군가 우리를 팔아넘기고 있어.','도크, 세라, 탈, 핀, 오르. 누구도 예외는 아니다. 찾아내면 따르겠다.'],join:'넌 칼 대신 눈으로 우리를 지켰다. 시장의 모든 귀가 네 것이다.',hint:'용의자의 노점과 하수도 출구를 조사하자. 아이 핀은 사탕을 좋아한다.',clues:[
 {id:'clue1',name:'새 치료제 앰플',icon:'⚗',text:'세라의 바구니 아래 숨겨진 새 치료제. 최근 제조된 인간 연구소의 물건이다.',hint:'왼쪽 위 약초 바구니를 근접 조사하세요.',loyalty:5},
 {id:'clue2',name:'인간 군화 발자국',icon:'▥',text:'하수도 출구에 선명한 인간 군화 자국이 남았다.',hint:'오른쪽 위 하수도 출구를 조사하세요.',loyalty:5},
 {id:'clue3',name:'치료 기록',icon:'▤',text:'사라진 세 사람 모두 실종 직전 세라에게 치료받았다.',hint:'약초상 노점의 기록 장부를 찾으세요.',loyalty:5},
 {id:'clue4',name:'졸음 방지 약 껍데기',icon:'▧',text:'문지기 탈은 밤새 경계를 서지 못한 듯하다.',hint:'초소 옆 의자 아래.',loyalty:5},
 {id:'clue5',name:'녹슨 무전 부품',icon:'⚙',text:'도크가 팔던 부품은 오래된 녹으로 뒤덮여 있다. 최근 인간이 건넨 물건이 아니다.',hint:'고물상 작업대를 확인하세요.',loyalty:5},
 {id:'clue6',name:'핀의 그림',icon:'▨',text:'밤에 바구니를 든 사람이 하수도 출구로 나가는 모습을 그렸다.',hint:'핀의 마음을 열려면 사탕이 필요하다.',loyalty:5}
 ],extras:[{id:'candy',name:'작은 사탕',icon:'◇',text:'노점에 남은 설탕 사탕. 아이에게 주면 좋아할 것이다.',calm:25},{id:'pin',name:'꼬마 핀',icon:'●',text:'아무것도 몰라요… 진짜예요.'}],suspects:[
 {id:'dock',name:'고물상 도크',role:'무전기 부품 상인',alibi:'부품은 폐허에서 주웠다.',evidence:'clue5',reaction:'봐, 오래된 녹이잖아! 새 물건일 리가 없지.'},
 {id:'sera',name:'약초꾼 세라',role:'치료 담당',alibi:'밤엔 약초를 캐러 나간다.',evidence:'clue1',reaction:'…그건 그냥 오래된 약이야. 묻지 마.'},
 {id:'tal',name:'문지기 탈',role:'시장 입구 경비',alibi:'자리를 비운 적 없다.',evidence:'clue4',reaction:'알겠어. 그날 밤 잠깐 졸았어. 하지만 아무도 팔지 않았다고!',reveals:true},
 {id:'pin',name:'꼬마 핀',role:'심부름꾼',alibi:'아무것도 몰라요.',evidence:'clue6',reaction:'밤에… 세라가 바구니를 들고 나가는 걸 봤어요.',reveals:true},
 {id:'orr',name:'전령 오르',role:'성채와 시장의 전령',alibi:'하운 님 명령만 따른다.',reaction:'난 숨길 게 없다. 하운 님께 확인해 봐.'}
 ]},
 {name:'왕좌의 방',faction:'왕좌의 주인',leader:'카론',color:'#e46862',perk:'피의 왕좌',perkDesc:'모든 군단의 지휘권',pin:[53,16],art:5,background:'throne-diorama.webp',mode:'군단 회의 · 폭주 억제',desc:'네 군단의 증언으로 카론을 설득하고 새로운 왕이 되어라.',intro:['인간에게 복수해서 무엇이 남지? 또 다른 성채, 또 다른 추방뿐이다.','우리는 살아남기 위해 숨었다. 이제 모두의 증언을 들어라.','좋다. 네가 우리를 이끌 자격이 있는지 증명해 보아라.'],join:'그날, 버림받은 자들에게 왕이 생겼다.',clues:[],extras:[],rounds:[
 {q:'저자는 인간 냄새가 난다. 첩자다.',answers:[2],reply:'내가 직접 심문했다. 저자는 우리와 같은 낙인을 가졌다.'},
 {q:'저자는 우리를 전쟁터로 끌고 가 굶겨 죽일 것이다.',answers:[0],reply:'저자가 창고로 가는 길을 찾아줬다. 우린 배부르다.'},
 {q:'저자는 우리를 이용하고 버릴 것이다.',answers:[1,3],reply:'우릴 버린 건 인간이야.',replyH:'저자는 배신자도 죽이지 않고 판단했다.'}
 ],provokes:['치료제를 맞던 날을 기억하나? 넌 감사하다고 울었지.','추방당하던 날, 누구도 돌아보지 않았다.','네가 왕이 된다면, 그 분노를 누구에게 돌릴 셈인가?']}
];

/* Photographic scene hotspots: normalized coordinates, shared by overview and zoom. */
const SCENE_POINTS = {
 1: [['drawing','교실 벽의 그림',.215,.49],['certificate','보건실 책상',.595,.247],['bracelet','운동장 철조망',.837,.34],['padlock','교문 자물쇠',.782,.765],['music','낡은 오르골',.19,.72],['desk','빈 책상',.255,.30]],
 2: [['ledger','막사 책상',.208,.318],['report','감시탑',.817,.18],['order','불탄 상자',.145,.755],['dogtag','철조망 옆 흙더미',.779,.845],['photo','낡은 전우 사진',.385,.24],['radio','고장 난 무전기',.33,.74]],
 3: [['clue1','약초 바구니',.239,.42],['clue2','하수도 출구',.792,.288],['clue3','치료 기록 장부',.31,.322],['clue4','문지기 초소',.827,.72],['clue5','고물상 작업대',.196,.74],['candy','사탕 노점',.53,.31],['pin','꼬마 핀',.607,.84]]
};
function sceneConfig(index){return {image:CHAPTER[index].background,points:(SCENE_POINTS[index]||[]).map(([id,label,x,y])=>({id,label,overview:[x,y],detail:[x,y]}))}}
