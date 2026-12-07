// 떠나보자 세계일주 — 여행지 데이터
// 각 사진 항목: { id, wiki(사진 출처 문서), title, text }
// 사진 파일 경로: img/c/<나라 id>/<항목 id>.jpg

const T = (id, wiki, title, text) => ({ id, wiki, title, text });

const std = (o) => ({
  ...o,
  tabs: [
    { key: 'landmark', icon: '🏛️', label: '대표 건축물', items: o.landmarks },
    { key: 'overview', icon: '📖', label: '개요', items: o.scenery, facts: true },
    { key: 'food', icon: '🍽️', label: '음식 문화', items: o.foods },
    { key: 'music', icon: '🎵', label: '음악', items: o.musics },
    { key: 'dance', icon: '💃', label: '춤·공연', items: o.dances },
    { key: 'more', icon: '🌟', label: '더 알아보기', items: o.extras },
  ],
});

export const COUNTRIES = [
  std({
    id: 'kr', name: '대한민국', en: 'KOREA', code: 'ICN', flag: 'kr', lat: 37.57, lng: 126.98,
    continent: '아시아', capital: '서울', language: '한국어', currency: '원(₩)',
    greeting: ['안녕하세요', '만나서 반가워요'],
    food: '김치, 비빔밥', landmark: '경복궁',
    overview: '아시아 대륙 동쪽 끝 한반도에 있는 우리나라예요. 사계절이 뚜렷하고, 한글이라는 고유한 글자를 쓰며, 케이팝과 한식으로 세계에 널리 알려져 있어요.',
    landmarks: [
      T('gyeongbokgung', 'Gyeongbokgung', '경복궁', '1395년 조선 시대에 지어진 가장 큰 궁궐이에요. 임금님이 나랏일을 돌보던 근정전과 연못 위에 떠 있는 듯한 경회루가 유명해요.'),
      T('namsan', 'N Seoul Tower', '남산서울타워', '서울 한가운데 남산 꼭대기에 우뚝 선 전망 탑이에요. 전망대에 오르면 서울 시내가 한눈에 내려다보여요.'),
    ],
    scenery: [T('seoul', 'Bukchon Hanok Village', '북촌 한옥마을', '서울에는 높은 빌딩과 옛 한옥이 함께 어우러져 있어요. 한옥은 온돌과 마루가 있는 우리나라 전통 집이에요.')],
    foods: [
      T('kimchi', 'Kimchi', '김치', '배추나 무를 소금에 절여 고춧가루, 마늘 등으로 양념해 발효시킨 음식이에요. 겨울을 앞두고 김치를 함께 담그는 김장 문화는 유네스코 인류무형문화유산이에요.'),
      T('bibimbap', 'Bibimbap', '비빔밥', '밥 위에 여러 가지 나물과 고기, 달걀을 올리고 고추장에 쓱쓱 비벼 먹어요. 색깔이 알록달록해서 보기에도 예뻐요.'),
    ],
    musics: [T('gayageum', 'Gayageum', '가야금과 국악', '가야금은 열두 줄을 손가락으로 뜯어 소리 내는 전통 현악기예요. 꽹과리·징·장구·북으로 신나게 연주하는 사물놀이도 유명해요.')],
    dances: [
      T('buchaechum', 'Buchaechum', '부채춤', '화려한 한복을 입고 양손에 꽃 그림 부채를 들고 추는 춤이에요. 여럿이 부채를 모아 꽃이나 물결 모양을 만들어요.'),
      T('talchum', 'Talchum', '탈춤', '탈(가면)을 쓰고 춤추며 재미있는 이야기를 들려주는 전통 공연이에요. 유네스코 인류무형문화유산으로 등재되어 있어요.'),
    ],
    extras: [
      T('hanbok', 'Hanbok', '한복', '우리나라 전통 옷이에요. 부드러운 곡선과 고운 색이 아름답고, 설날이나 추석 같은 명절에 즐겨 입어요.'),
      T('hangul', 'Hunminjeongeum', '한글', '1443년 세종대왕이 백성들이 쉽게 배워 쓸 수 있도록 만든 글자예요. 만든 사람과 만든 원리가 알려진 세계에서 드문 글자예요.'),
    ],
  }),
  std({
    id: 'jp', name: '일본', en: 'JAPAN', code: 'NRT', flag: 'jp', lat: 35.68, lng: 139.69,
    continent: '아시아', capital: '도쿄', language: '일본어', currency: '엔(¥)',
    greeting: ['こんにちは', '곤니치와 — 안녕하세요'],
    food: '초밥, 라멘', landmark: '히메지성',
    overview: '네 개의 큰 섬과 수천 개의 작은 섬으로 이루어진 섬나라예요. 화산과 온천이 많고 지진이 자주 일어나며, 전통문화와 첨단 기술이 함께 발달했어요.',
    landmarks: [
      T('himeji', 'Himeji Castle', '히메지성', '하얀 벽이 날개를 편 백로를 닮아 "백로성"이라고도 불려요. 400년 넘게 옛 모습을 잘 간직한 유네스코 세계유산이에요.'),
      T('fushimi', 'Fushimi Inari-taisha', '후시미 이나리 신사', '교토에 있는 신사로, 붉은 기둥 문(도리이)이 끝없이 이어진 길이 유명해요.'),
    ],
    scenery: [T('fuji', 'Mount Fuji', '후지산', '높이 3,776m로 일본에서 가장 높은 산이에요. 꼭대기에 눈이 덮인 모습이 일본을 대표하는 풍경이에요.')],
    foods: [
      T('sushi', 'Sushi', '초밥(스시)', '식초로 간을 한 밥 위에 신선한 생선이나 해산물을 올려 먹는 음식이에요. 바다로 둘러싸인 일본에서 발달했어요.'),
      T('ramen', 'Ramen', '라멘', '진하게 우린 국물에 면을 말고 고기, 달걀, 파 등을 올려 먹는 국수예요. 지역마다 국물 맛이 달라요.'),
    ],
    musics: [T('taiko', 'Taiko', '다이코(일본 북)', '커다란 북을 온몸으로 힘차게 두드리는 일본의 전통 북 연주예요. 축제(마쓰리)에서 빠지지 않아요.')],
    dances: [T('kabuki', 'Kabuki', '가부키', '화려한 옷과 독특한 분장을 한 배우들이 노래와 춤으로 이야기를 들려주는 전통 연극이에요. 400년이 넘는 역사를 가졌어요.')],
    extras: [
      T('kimono', 'Kimono', '기모노', '일본의 전통 옷이에요. 넓은 소매와 허리에 두르는 띠(오비)가 특징이고, 명절이나 특별한 날에 입어요.'),
      T('sakura', 'Hanami', '벚꽃놀이(하나미)', '봄이 되면 가족, 친구와 함께 활짝 핀 벚꽃 아래에서 도시락을 먹으며 꽃구경을 즐겨요.'),
    ],
  }),
  std({
    id: 'cn', name: '중국', en: 'CHINA', code: 'PEK', flag: 'cn', lat: 39.9, lng: 116.4,
    continent: '아시아', capital: '베이징', language: '중국어', currency: '위안(¥)',
    greeting: ['你好', '니하오 — 안녕하세요'],
    food: '베이징 덕, 만두', landmark: '만리장성',
    overview: '세계에서 인구가 매우 많고 땅이 넓은 나라예요. 종이, 나침반, 화약, 인쇄술을 발명한 오랜 역사의 나라이며 56개 민족이 함께 살아요.',
    landmarks: [
      T('greatwall', 'Great Wall of China', '만리장성', '북쪽의 침입을 막기 위해 오랜 세월에 걸쳐 쌓은 성벽이에요. 모두 이으면 길이가 2만 km가 넘는, 인류가 만든 가장 긴 건축물이에요.'),
      T('forbidden', 'Forbidden City', '자금성', '명나라와 청나라의 황제들이 살던 궁궐이에요. 붉은 벽과 황금빛 지붕의 건물이 끝없이 이어져 있어요.'),
    ],
    scenery: [T('tiananmen', 'Temple of Heaven', '베이징 천단', '수도 베이징에는 옛 건축물이 많이 남아 있어요. 천단은 황제가 풍년을 기원하며 하늘에 제사를 지내던 곳이에요.')],
    foods: [
      T('duck', 'Peking duck', '베이징 덕', '오리를 통째로 화덕에 구워 껍질은 바삭하고 속은 촉촉해요. 얇은 밀전병에 파, 소스와 함께 싸 먹어요.'),
      T('jiaozi', 'Jiaozi', '자오쯔(만두)', '얇은 반죽에 고기와 채소 소를 넣어 빚은 만두예요. 설날(춘절)에 온 가족이 모여 함께 빚어 먹어요.'),
    ],
    musics: [T('erhu', 'Erhu', '얼후', '줄이 두 개뿐인 중국의 전통 현악기예요. 활로 줄을 문질러 사람 목소리처럼 구슬픈 소리를 내요.')],
    dances: [
      T('opera', 'Peking opera', '경극', '화려한 분장과 의상을 한 배우가 노래, 대사, 춤, 무술로 이야기를 전하는 중국의 전통 연극이에요. 얼굴 색으로 인물의 성격을 나타내요.'),
      T('liondance', 'Lion dance', '사자춤', '사자 탈을 쓴 두 사람이 한 몸처럼 움직이며 추는 춤이에요. 명절에 복을 부르고 나쁜 기운을 쫓는다고 믿어요.'),
    ],
    extras: [
      T('panda', 'Giant panda', '대왕판다', '중국 쓰촨성의 대나무 숲에 사는 중국의 상징 동물이에요. 하루의 대부분을 대나무를 먹으며 보내요.'),
      T('newyear', 'Chinese New Year', '춘절', '음력 1월 1일, 중국에서 가장 큰 명절이에요. 붉은 등과 장식을 달고 폭죽을 터뜨리며 새해를 맞아요.'),
    ],
  }),
  std({
    id: 'vn', name: '베트남', en: 'VIETNAM', code: 'HAN', flag: 'vn', lat: 21.03, lng: 105.85,
    continent: '아시아', capital: '하노이', language: '베트남어', currency: '동(₫)',
    greeting: ['Xin chào', '신 짜오 — 안녕하세요'],
    food: '쌀국수(퍼), 반미', landmark: '후에 황성',
    overview: '남북으로 길쭉한 S자 모양의 나라예요. 날씨가 덥고 비가 많이 내려 벼농사가 발달했고, 오토바이를 타는 사람이 아주 많아요.',
    landmarks: [
      T('hue', 'Imperial City of Huế', '후에 황성', '베트남의 마지막 왕조인 응우옌 왕조의 궁궐이에요. 성벽과 해자로 둘러싸인 유네스코 세계유산이에요.'),
      T('goldenbridge', 'Golden Bridge (Vietnam)', '골든 브리지', '다낭의 산 위에 있는 다리로, 거대한 두 손이 황금빛 다리를 받쳐 든 모습이 유명해요.'),
    ],
    scenery: [T('halong', 'Hạ Long Bay', '하롱베이', '에메랄드빛 바다 위에 약 2,000개의 섬과 바위가 솟아 있어요. 유네스코 세계자연유산이에요.')],
    foods: [
      T('pho', 'Pho', '퍼(쌀국수)', '쌀로 만든 납작한 면을 뜨거운 고기 국물에 말아 먹는 국수예요. 숙주와 향긋한 채소, 라임을 곁들여요.'),
      T('banhmi', 'Bánh mì', '반미', '바삭한 바게트 빵 사이에 고기, 채소, 고수를 넣은 베트남식 샌드위치예요.'),
    ],
    musics: [T('danbau', 'Đàn bầu', '단보우', '줄이 단 하나뿐인 베트남의 전통 악기예요. 한 줄만으로도 여러 음을 내는 신비로운 소리가 나요.')],
    dances: [T('puppet', 'Water puppetry', '수상 인형극', '물 위에서 나무 인형이 춤추고 움직이는 베트남의 전통 공연이에요. 인형을 조종하는 사람은 발 뒤 물속에 숨어 있어요.')],
    extras: [
      T('aodai', 'Áo dài', '아오자이', '베트남의 전통 옷이에요. 긴 윗옷 아래에 바지를 입어 우아하면서도 움직이기 편해요.'),
      T('nonla', 'Asian conical hat', '논라', '야자잎으로 만든 원뿔 모양의 모자예요. 뜨거운 햇볕과 비를 모두 막아 줘요.'),
    ],
  }),
  std({
    id: 'ph', name: '필리핀', en: 'PHILIPPINES', code: 'MNL', flag: 'ph', lat: 14.6, lng: 120.98,
    continent: '아시아', capital: '마닐라', language: '필리핀어, 영어', currency: '페소(₱)',
    greeting: ['Mabuhay', '마부하이 — 환영해요'],
    food: '아도보, 할로할로', landmark: '산 아구스틴 성당',
    overview: '7,600개가 넘는 섬으로 이루어진 섬나라예요. 일 년 내내 따뜻하고 바다가 아름다우며, 사람들이 밝고 노래를 좋아해요.',
    landmarks: [
      T('sanagustin', 'San Agustin Church (Manila)', '산 아구스틴 성당', '1607년에 완성된, 필리핀에서 가장 오래된 돌 성당이에요. 여러 번의 지진에도 무너지지 않은 유네스코 세계유산이에요.'),
      T('banaue', 'Banaue Rice Terraces', '바나우에 계단식 논', '약 2,000년 전 이푸가오 사람들이 산비탈을 깎아 만든 논이에요. 하늘로 올라가는 계단처럼 보여요.'),
    ],
    scenery: [T('chocolate', 'Chocolate Hills', '초콜릿 힐', '보홀섬에 1,000개가 넘는 둥근 언덕이 모여 있어요. 건기에 풀이 갈색으로 변하면 초콜릿처럼 보여요.')],
    foods: [
      T('adobo', 'Philippine adobo', '아도보', '고기를 간장, 식초, 마늘에 졸여 만든 필리핀의 대표 음식이에요. 밥과 함께 먹어요.'),
      T('halohalo', 'Halo-halo', '할로할로', '간 얼음에 과일, 콩, 젤리, 아이스크림을 올린 필리핀식 빙수예요. "할로할로"는 "섞다"라는 뜻이에요.'),
    ],
    musics: [T('kulintang', 'Kulintang', '쿨린탕', '크기가 다른 작은 징(공)을 나란히 놓고 채로 두드려 연주하는 전통 악기예요.')],
    dances: [T('tinikling', 'Tinikling', '티니클링', '두 사람이 긴 대나무 막대를 맞부딪치면, 무용수가 그 사이를 발이 걸리지 않게 뛰어넘으며 추는 춤이에요.')],
    extras: [
      T('jeepney', 'Jeepney', '지프니', '알록달록하게 꾸민 필리핀의 대중교통 버스예요. 군용 지프를 고쳐 만든 것에서 시작됐어요.'),
      T('tarsier', 'Philippine tarsier', '안경원숭이', '어른 손바닥보다 작은 영장류예요. 커다란 눈으로 밤에도 잘 볼 수 있어요.'),
    ],
  }),
  std({
    id: 'ru', name: '러시아', en: 'RUSSIA', code: 'SVO', flag: 'ru', lat: 55.75, lng: 37.62,
    continent: '유럽 · 아시아', capital: '모스크바', language: '러시아어', currency: '루블(₽)',
    greeting: ['Здравствуйте', '즈드라스트부이쩨 — 안녕하세요'],
    food: '펠메니, 블리니', landmark: '성 바실리 대성당',
    overview: '세계에서 땅이 가장 넓은 나라로, 유럽과 아시아에 걸쳐 있어요. 한 나라 안에 시간대가 11개나 있고 겨울이 길고 몹시 추워요.',
    landmarks: [
      T('basil', "Saint Basil's Cathedral", '성 바실리 대성당', '모스크바 붉은 광장에 있는 성당이에요. 알록달록한 양파 모양 지붕이 동화 속 성처럼 보여요.'),
      T('winterpalace', 'Winter Palace', '겨울 궁전(에르미타주)', '상트페테르부르크에 있는 옛 황제의 궁전이에요. 지금은 세계적인 에르미타주 박물관으로 쓰여요.'),
    ],
    scenery: [T('redsquare', 'Red Square', '붉은 광장', '수도 모스크바의 한가운데에 있는 넓은 광장이에요. 크렘린 궁전과 성 바실리 대성당이 광장을 둘러싸고 있어요.')],
    foods: [
      T('pelmeni', 'Pelmeni', '펠메니', '얇은 반죽에 고기 소를 넣고 삶은 러시아식 만두예요. 사워크림을 얹어 먹어요.'),
      T('blini', 'Blini', '블리니', '얇게 부친 러시아식 팬케이크예요. 잼, 꿀, 사워크림 등을 올려 먹어요.'),
    ],
    musics: [T('balalaika', 'Balalaika', '발랄라이카', '몸통이 세모 모양이고 줄이 세 개인 러시아의 전통 현악기예요. 밝고 경쾌한 소리가 나요.')],
    dances: [T('bolshoi', 'Bolshoi Theatre', '발레와 볼쇼이 극장', '러시아는 발레로 유명해요. 모스크바 볼쇼이 극장에서는 "백조의 호수", "호두까기 인형" 같은 발레가 공연돼요.')],
    extras: [
      T('matryoshka', 'Matryoshka doll', '마트료시카', '인형 안에 작은 인형이 계속 들어 있는 러시아의 전통 나무 인형이에요.'),
      T('baikal', 'Lake Baikal', '바이칼호', '세계에서 가장 깊고 오래된 호수예요. 겨울에는 호수 전체가 투명한 얼음으로 꽁꽁 얼어요. 사진은 인공위성에서 내려다본 바이칼호예요.'),
    ],
  }),
  std({
    id: 'au', name: '호주', en: 'AUSTRALIA', code: 'SYD', flag: 'au', lat: -33.87, lng: 151.21,
    continent: '오세아니아', capital: '캔버라', language: '영어', currency: '호주 달러($)',
    greeting: ["G'day", '그다이 — 안녕하세요'],
    food: '미트 파이, 파블로바', landmark: '시드니 오페라 하우스',
    overview: '나라 하나가 대륙 전체를 차지하고 있어요. 남반구에 있어서 우리나라와 계절이 반대이고, 캥거루와 코알라처럼 이곳에만 사는 동물이 많아요.',
    landmarks: [
      T('opera', 'Sydney Opera House', '시드니 오페라 하우스', '조개껍데기나 돛단배를 닮은 하얀 지붕의 공연장이에요. 1973년에 문을 연 유네스코 세계유산이에요.'),
      T('bridge', 'Sydney Harbour Bridge', '시드니 하버 브리지', '시드니 항구를 가로지르는 거대한 아치형 철교예요. 모양 때문에 "옷걸이"라는 별명이 있어요.'),
    ],
    scenery: [T('uluru', 'Uluru', '울루루', '사막 한가운데 솟은 거대한 바위예요. 해가 뜨고 질 때 붉게 물들며, 원주민들이 신성하게 여기는 곳이에요.')],
    foods: [
      T('meatpie', 'Meat pie (Australia and New Zealand)', '미트 파이', '손바닥만 한 파이 안에 다진 고기와 소스가 들어 있어요. 호주 사람들이 간식으로 즐겨 먹어요.'),
      T('pavlova', 'Pavlova (dessert)', '파블로바', '겉은 바삭하고 속은 폭신한 머랭 위에 생크림과 과일을 올린 디저트예요.'),
    ],
    musics: [T('didgeridoo', 'Didgeridoo', '디저리두', '속이 빈 긴 나무통을 불어 "웅—" 하는 낮은 소리를 내는 호주 원주민의 전통 악기예요.')],
    dances: [T('corroboree', 'Corroboree', '코로보리', '호주 원주민들이 몸에 무늬를 그리고 노래와 춤으로 조상의 이야기를 전하는 전통 의식이에요.')],
    extras: [
      T('kangaroo', 'Kangaroo', '캥거루', '배에 있는 주머니에서 새끼를 키우는 호주의 상징 동물이에요. 튼튼한 뒷다리로 껑충껑충 뛰어다녀요.'),
      T('koala', 'Koala', '코알라', '유칼립투스 나무 위에서 살며 잎을 먹어요. 하루에 20시간 가까이 잠을 자요.'),
      T('reef', 'Great Barrier Reef', '그레이트배리어리프', '세계에서 가장 큰 산호초 지대예요. 수많은 물고기와 바다거북이 살아요.'),
    ],
  }),
  std({
    id: 'hi', name: '하와이(미국)', en: 'HAWAII', code: 'HNL', flag: 'us', lat: 21.31, lng: -157.86,
    continent: '오세아니아 (미국의 50번째 주)', capital: '호놀룰루(주도)', language: '영어, 하와이어', currency: '미국 달러($)',
    greeting: ['Aloha', '알로하 — 안녕, 사랑해요'],
    food: '포케, 로코모코', landmark: '이올라니 궁전',
    overview: '태평양 한가운데 화산이 만든 섬들이에요. 미국의 50번째 주이며, 일 년 내내 따뜻하고 고유한 하와이 문화가 살아 있어요.',
    landmarks: [
      T('iolani', 'ʻIolani Palace', '이올라니 궁전', '옛 하와이 왕국의 왕이 살던 궁전이에요. 미국 땅에 남아 있는 하나뿐인 왕궁이에요.'),
      T('aloha', 'Aloha Tower', '알로하 타워', '1926년 호놀룰루 항구에 세워진 시계탑 등대예요. 배를 타고 온 여행자를 가장 먼저 맞이했어요.'),
    ],
    scenery: [T('waikiki', 'Waikiki', '와이키키 해변', '호놀룰루의 유명한 해변이에요. 뒤로 보이는 다이아몬드 헤드는 오래전 화산이 폭발해 생긴 분화구예요.')],
    foods: [
      T('poke', 'Poke (dish)', '포케', '깍둑썬 신선한 생선을 간장, 참기름 등으로 양념한 하와이 음식이에요. 밥 위에 올려 먹기도 해요.'),
      T('locomoco', 'Loco moco', '로코모코', '밥 위에 햄버그스테이크와 달걀프라이를 올리고 그레이비소스를 뿌려 먹어요.'),
    ],
    musics: [T('ukulele', 'Ukulele', '우쿨렐레', '줄이 네 개인 작은 기타 모양의 악기예요. "우쿨렐레"는 하와이 말로 "뛰는 벼룩"이라는 뜻이에요.')],
    dances: [T('hula', 'Hula', '훌라', '손짓과 몸짓으로 자연과 옛이야기를 표현하는 하와이의 전통 춤이에요. 손동작 하나하나에 뜻이 담겨 있어요.')],
    extras: [
      T('kilauea', 'Kīlauea', '킬라우에아 화산', '지금도 용암이 흘러나오는 살아 있는 화산이에요. 하와이의 섬들은 모두 화산 활동으로 만들어졌어요.'),
      T('lei', 'Lei (garland)', '레이', '꽃을 엮어 만든 목걸이예요. 반가운 손님을 맞이하거나 축하할 때 목에 걸어 줘요.'),
    ],
  }),
  std({
    id: 'us', name: '미국', en: 'USA', code: 'JFK', flag: 'us', lat: 38.9, lng: -77.04,
    continent: '북아메리카', capital: '워싱턴 D.C.', language: '영어', currency: '미국 달러($)',
    greeting: ['Hello', '헬로 — 안녕하세요'],
    food: '햄버거, 핫도그', landmark: '자유의 여신상',
    overview: '50개의 주가 모여 이루어진 넓은 나라예요. 세계 여러 곳에서 온 사람들이 함께 살아 다양한 문화가 어우러져 있어요.',
    landmarks: [
      T('liberty', 'Statue of Liberty', '자유의 여신상', '1886년 프랑스가 미국 독립 100주년을 축하하며 선물한 조각상이에요. 뉴욕 항구에서 횃불을 높이 들고 있어요.'),
      T('whitehouse', 'White House', '백악관', '수도 워싱턴 D.C.에 있는, 미국 대통령이 살면서 일하는 하얀 집이에요.'),
    ],
    scenery: [T('timessquare', 'Times Square', '뉴욕 타임스스퀘어', '뉴욕은 미국에서 가장 큰 도시예요. 타임스스퀘어는 커다란 전광판이 밤에도 환하게 빛나는 번화가예요.')],
    foods: [
      T('hamburger', 'Hamburger', '햄버거', '둥근 빵 사이에 구운 고기 패티와 채소, 치즈를 넣어 먹어요. 빠르고 간편한 미국의 대표 음식이에요.'),
      T('hotdog', 'Hot dog', '핫도그', '길쭉한 빵에 소시지를 끼우고 케첩과 머스터드를 뿌려 먹어요. 야구장의 인기 간식이에요.'),
    ],
    musics: [T('jazz', 'Louis Armstrong', '재즈', '미국 남부 뉴올리언스에서 아프리카계 미국인들이 만든 음악이에요. 연주자가 그 자리에서 자유롭게 가락을 만들어 연주해요. 사진은 트럼펫 연주자 루이 암스트롱이에요.')],
    dances: [T('broadway', 'Broadway theatre', '브로드웨이 뮤지컬', '뉴욕 브로드웨이에는 극장이 모여 있어요. 노래와 춤, 연기가 어우러진 뮤지컬이 매일 공연돼요.')],
    extras: [
      T('grandcanyon', 'Grand Canyon', '그랜드 캐니언', '콜로라도강이 수백만 년 동안 땅을 깎아 만든 거대한 협곡이에요. 깊이가 약 1.6km나 돼요.'),
      T('hollywood', 'Hollywood Sign', '할리우드', '로스앤젤레스의 할리우드는 세계 영화의 중심지예요. 언덕 위의 하얀 글자 간판이 유명해요.'),
    ],
  }),
  std({
    id: 'ca', name: '캐나다', en: 'CANADA', code: 'YYZ', flag: 'ca', lat: 45.42, lng: -75.7,
    continent: '북아메리카', capital: '오타와', language: '영어, 프랑스어', currency: '캐나다 달러($)',
    greeting: ['Hello · Bonjour', '헬로 · 봉주르 — 안녕하세요'],
    food: '푸틴, 메이플 시럽', landmark: 'CN 타워',
    overview: '세계에서 두 번째로 넓은 나라예요. 숲과 호수가 아주 많고 겨울이 길며, 국기에는 빨간 단풍잎이 그려져 있어요.',
    landmarks: [
      T('cntower', 'ko:CN 타워', 'CN 타워', '토론토에 있는 높이 553m의 탑이에요. 전망대의 유리 바닥 위에 서면 발아래로 도시가 내려다보여요.'),
      T('parliament', 'Parliament Hill', '국회의사당', '수도 오타와의 언덕 위에 있는 건물이에요. 가운데 우뚝 솟은 "평화의 탑"이 유명해요.'),
    ],
    scenery: [T('moraine', 'Moraine Lake', '로키산맥과 모레인 호수', '로키산맥의 빙하가 녹은 물이 모여 만들어진 호수예요. 물빛이 신비로운 청록색이에요.')],
    foods: [
      T('poutine', 'Poutine', '푸틴', '감자튀김 위에 치즈 덩어리를 올리고 따뜻한 그레이비소스를 뿌려 먹는 퀘벡 지방 음식이에요.'),
      T('maple', 'Maple syrup', '메이플 시럽', '단풍나무 수액을 끓여 만든 달콤한 시럽이에요. 세계 메이플 시럽의 대부분이 캐나다에서 만들어져요.'),
    ],
    musics: [T('throat', 'Inuit throat singing', '이누이트 목노래', '북쪽에 사는 이누이트 사람들의 전통 노래예요. 두 사람이 마주 보고 목을 울려 번갈아 소리를 내요.')],
    dances: [T('cirque', 'ko:태양의 서커스', '태양의 서커스', '1984년 캐나다 퀘벡에서 시작된 공연단이에요. 곡예와 춤, 음악이 어우러진 공연으로 세계를 돌아요. 사진은 공연이 열리는 커다란 천막이에요.')],
    extras: [
      T('niagara', 'Niagara Falls', '나이아가라 폭포', '캐나다와 미국의 국경에 있는 거대한 폭포예요. 엄청난 양의 물이 천둥 같은 소리를 내며 떨어져요.'),
      T('hockey', 'Ice hockey', '아이스하키', '얼음 위에서 스케이트를 타고 스틱으로 퍽을 쳐서 골을 넣는 경기예요. 캐나다 사람들이 가장 사랑하는 운동이에요.'),
    ],
  }),
  std({
    id: 'mx', name: '멕시코', en: 'MEXICO', code: 'MEX', flag: 'mx', lat: 19.43, lng: -99.13,
    continent: '북아메리카', capital: '멕시코시티', language: '스페인어', currency: '멕시코 페소($)',
    greeting: ['¡Hola!', '올라 — 안녕'],
    food: '타코, 과카몰레', landmark: '치첸이트사',
    overview: '마야와 아스테카 같은 옛 문명이 꽃핀 나라예요. 옥수수와 고추를 많이 먹고, 화려한 색과 흥겨운 음악을 사랑해요.',
    landmarks: [
      T('chichen', 'Chichen Itza', '치첸이트사', '마야 사람들이 세운 고대 도시예요. 계단식 피라미드 "엘 카스티요"에는 달력의 원리가 숨어 있어요.'),
      T('teotihuacan', 'Teotihuacan', '테오티우아칸', '"신들의 도시"라고 불리는 고대 도시예요. 거대한 해의 피라미드와 달의 피라미드가 있어요.'),
    ],
    scenery: [T('zocalo', 'Zócalo', '멕시코시티 소칼로 광장', '수도 멕시코시티의 중심 광장이에요. 옛 아스테카 제국의 수도가 있던 자리에 만들어졌어요.')],
    foods: [
      T('taco', 'Taco', '타코', '옥수수로 만든 얇은 빵(토르티야)에 고기, 양파, 고수, 살사 소스를 올려 싸 먹어요.'),
      T('guacamole', 'Guacamole', '과카몰레', '잘 익은 아보카도를 으깨 토마토, 양파, 라임즙을 섞어 만든 소스예요.'),
    ],
    musics: [T('mariachi', 'Mariachi', '마리아치', '챙 넓은 모자와 멋진 옷을 입고 기타, 바이올린, 트럼펫을 연주하며 노래하는 악단이에요.')],
    dances: [T('jarabe', 'Folk dance of Mexico', '하라베 타파티오', '"멕시코 모자 춤"으로 알려진 멕시코의 대표 춤이에요. 넓은 치마를 펄럭이며 경쾌하게 춰요.')],
    extras: [
      T('muertos', 'Day of the Dead', '죽은 자들의 날', '11월 초, 세상을 떠난 가족을 기억하며 즐겁게 맞이하는 명절이에요. 주황색 꽃과 해골 장식으로 제단을 꾸며요.'),
      T('pinata', 'Piñata', '피냐타', '사탕과 장난감을 채운 종이 인형이에요. 잔칫날 눈을 가리고 막대로 쳐서 터뜨려요.'),
    ],
  }),
  std({
    id: 'br', name: '브라질', en: 'BRAZIL', code: 'GIG', flag: 'br', lat: -22.9, lng: -43.2,
    continent: '남아메리카', capital: '브라질리아', language: '포르투갈어', currency: '헤알(R$)',
    greeting: ['Olá', '올라 — 안녕하세요'],
    food: '슈하스코, 팡지케이주', landmark: '리우 예수상',
    overview: '남아메리카에서 가장 넓은 나라예요. 세계에서 가장 큰 열대 우림인 아마존이 있고, 축구와 삼바 축제를 사랑해요.',
    landmarks: [
      T('christ', 'Christ the Redeemer (statue)', '리우 예수상', '리우데자네이루의 코르코바두산 꼭대기에서 두 팔을 벌리고 서 있는 높이 30m의 조각상이에요.'),
      T('cathedral', 'Cathedral of Brasília', '브라질리아 대성당', '수도 브라질리아에 있는 성당이에요. 하늘을 향해 모은 손이나 왕관처럼 생긴 독특한 현대 건축물이에요.'),
    ],
    scenery: [T('sugarloaf', 'Sugarloaf Mountain', '리우데자네이루', '리우데자네이루는 바다와 산이 어우러진 아름다운 항구 도시예요. 케이블카를 타고 팡지아수카르산에 오를 수 있어요.')],
    foods: [
      T('churrasco', 'Churrasco', '슈하스코', '큼직한 고기를 긴 쇠꼬챙이에 꿰어 숯불에 구운 뒤 잘라 먹는 브라질식 바비큐예요.'),
      T('paodequeijo', 'Pão de queijo', '팡지케이주', '카사바 가루와 치즈로 만든 동글동글 쫄깃한 치즈 빵이에요.'),
    ],
    musics: [T('samba', 'Samba', '삼바 음악', '여러 가지 북과 타악기가 만드는 빠르고 신나는 리듬의 브라질 음악이에요.')],
    dances: [
      T('carnival', 'Rio Carnival', '리우 카니발', '해마다 2~3월에 열리는 세계적인 축제예요. 화려한 옷을 입은 삼바 학교 사람들이 춤추며 행진해요.'),
      T('capoeira', 'Capoeira', '카포에이라', '음악에 맞추어 춤추듯 발차기와 재주넘기를 하는 브라질의 전통 무예예요.'),
    ],
    extras: [
      T('amazon', 'Amazon rainforest', '아마존 열대 우림', '수많은 동식물이 사는 세계에서 가장 큰 열대 우림이에요. 산소를 많이 만들어 "지구의 허파"라고 불려요.'),
      T('iguazu', 'Iguazu Falls', '이구아수 폭포', '브라질과 아르헨티나의 국경에 있어요. 270개가 넘는 물줄기가 한꺼번에 쏟아져요.'),
    ],
  }),
  std({
    id: 'gb', name: '영국', en: 'UNITED KINGDOM', code: 'LHR', flag: 'gb', lat: 51.5, lng: -0.12,
    continent: '유럽', capital: '런던', language: '영어', currency: '파운드(£)',
    greeting: ['Hello', '헬로 — 안녕하세요'],
    food: '피시 앤드 칩스, 애프터눈 티', landmark: '빅 벤',
    overview: '잉글랜드, 스코틀랜드, 웨일스, 북아일랜드가 모여 이루어진 섬나라예요. 지금도 왕이 있으며, 영어와 축구가 시작된 나라예요.',
    landmarks: [
      T('bigben', 'Big Ben', '빅 벤', '런던 국회의사당에 있는 커다란 시계탑이에요. "빅 벤"은 원래 탑 안에 있는 큰 종의 별명이에요.'),
      T('towerbridge', 'Tower Bridge', '타워 브리지', '템스강 위에 놓인 다리예요. 큰 배가 지나갈 때면 다리 가운데가 양쪽으로 들어 올려져요.'),
    ],
    scenery: [T('buckingham', 'Buckingham Palace', '버킹엄 궁전', '영국의 왕이 사는 궁전이에요. 궁전 앞에서 열리는 근위병 교대식을 보려고 많은 사람이 모여요.')],
    foods: [
      T('fishchips', 'Fish and chips', '피시 앤드 칩스', '흰살생선 튀김과 두툼한 감자튀김을 함께 먹는 영국의 대표 음식이에요.'),
      T('tea', 'Tea (meal)', '애프터눈 티', '오후에 홍차와 함께 샌드위치, 스콘, 케이크를 먹는 영국의 차 문화예요.'),
    ],
    musics: [
      T('beatles', 'The Beatles', '비틀스', '1960년대 리버풀에서 결성된 4인조 밴드예요. "Yesterday", "Let It Be" 같은 노래로 전 세계의 사랑을 받았어요.'),
      T('bagpipe', 'Great Highland bagpipe', '백파이프', '공기 주머니에 바람을 불어 넣어 소리 내는 스코틀랜드의 전통 악기예요.'),
    ],
    dances: [T('globe', "Shakespeare's Globe", '셰익스피어 연극', '영국은 "로미오와 줄리엣"을 쓴 작가 셰익스피어의 나라예요. 런던 글로브 극장에서는 옛날 방식 그대로 연극을 공연해요.')],
    extras: [
      T('stonehenge', 'Stonehenge', '스톤헨지', '수천 년 전 선사 시대 사람들이 거대한 돌을 둥글게 세워 만든 유적이에요. 왜 만들었는지는 아직도 수수께끼예요.'),
      T('guard', "King's Guard", '왕실 근위병', '빨간 제복에 검은 털모자를 쓰고 왕궁을 지키는 병사들이에요.'),
    ],
  }),
  std({
    id: 'fr', name: '프랑스', en: 'FRANCE', code: 'CDG', flag: 'fr', lat: 48.85, lng: 2.35,
    continent: '유럽', capital: '파리', language: '프랑스어', currency: '유로(€)',
    greeting: ['Bonjour', '봉주르 — 안녕하세요'],
    food: '크루아상, 바게트', landmark: '에펠탑',
    overview: '예술과 패션, 요리로 유명한 나라예요. 세계에서 관광객이 가장 많이 찾는 나라 가운데 하나이고, 수도 파리는 "빛의 도시"라고 불려요.',
    landmarks: [
      T('eiffel', 'Eiffel Tower', '에펠탑', '1889년 파리 만국 박람회를 기념해 세운 높이 약 330m의 철탑이에요. 설계자 귀스타브 에펠의 이름을 땄어요.'),
      T('louvre', 'Louvre', '루브르 박물관', '옛 궁전을 고쳐 만든 세계적인 박물관이에요. 유리 피라미드가 입구이고 "모나리자"가 전시되어 있어요.'),
    ],
    scenery: [T('arc', 'Arc de Triomphe', '파리 개선문', '파리 샹젤리제 거리 끝에 있는 높이 50m의 문이에요. 개선문을 중심으로 12개의 길이 별 모양으로 뻗어 있어요.')],
    foods: [
      T('croissant', 'Croissant', '크루아상', '버터를 넣은 반죽을 여러 겹 접어 구운 초승달 모양의 빵이에요. 겉은 바삭하고 속은 부드러워요.'),
      T('baguette', 'Baguette', '바게트', '길쭉한 막대 모양의 프랑스 빵이에요. 프랑스 사람들은 아침마다 빵집에서 갓 구운 바게트를 사요.'),
      T('macaron', 'Macaron', '마카롱', '알록달록한 동그란 과자 사이에 크림을 넣은 달콤한 디저트예요.'),
    ],
    musics: [T('accordion', 'Accordion', '샹송과 아코디언', '샹송은 프랑스의 대중가요예요. 주름상자를 접었다 폈다 하며 연주하는 아코디언 소리가 파리의 거리와 잘 어울려요.')],
    dances: [T('garnier', 'Palais Garnier', '발레와 오페라 가르니에', '발레의 용어는 대부분 프랑스어예요. 파리의 오페라 가르니에는 화려하기로 손꼽히는 발레·오페라 극장이에요.')],
    extras: [
      T('versailles', 'Palace of Versailles', '베르사유 궁전', '태양왕 루이 14세가 지은 호화로운 궁전이에요. 거울의 방과 넓은 정원이 유명해요.'),
      T('montsaintmichel', 'Mont-Saint-Michel', '몽생미셸', '바위섬 위에 지은 수도원이에요. 밀물 때는 바다 위에 뜬 섬이 되고 썰물 때는 육지와 이어져요.'),
    ],
  }),
  std({
    id: 'it', name: '이탈리아', en: 'ITALY', code: 'FCO', flag: 'it', lat: 41.9, lng: 12.5,
    continent: '유럽', capital: '로마', language: '이탈리아어', currency: '유로(€)',
    greeting: ['Ciao', '차오 — 안녕'],
    food: '피자, 파스타', landmark: '콜로세움',
    overview: '장화 모양으로 생긴 반도의 나라예요. 옛 로마 제국의 중심지였고, 피자와 파스타, 오페라가 태어난 곳이에요.',
    landmarks: [
      T('colosseum', 'Colosseum', '콜로세움', '약 2,000년 전 고대 로마 사람들이 지은 원형 경기장이에요. 5만 명이 넘는 관중이 들어갈 수 있었어요.'),
      T('pisa', 'Leaning Tower of Pisa', '피사의 사탑', '땅이 물러 한쪽으로 기울어진 종탑이에요. 쓰러질 듯 쓰러지지 않고 수백 년을 서 있어요.'),
    ],
    scenery: [T('venice', 'Grand Canal (Venice)', '물의 도시 베네치아', '100개가 넘는 작은 섬을 다리로 이은 도시예요. 자동차 대신 곤돌라와 배를 타고 다녀요.')],
    foods: [
      T('pizza', 'Neapolitan pizza', '피자', '나폴리에서 시작된 음식이에요. 얇은 반죽에 토마토소스와 모차렐라 치즈를 올려 화덕에 구워요.'),
      T('pasta', 'Spaghetti', '파스타', '밀가루 반죽으로 만든 이탈리아의 면 요리예요. 스파게티, 펜네 등 모양이 수백 가지나 돼요.'),
      T('gelato', 'Gelato', '젤라토', '우유와 과일로 만든 이탈리아의 아이스크림이에요. 쫀득하고 맛이 진해요.'),
    ],
    musics: [T('scala', 'La Scala', '오페라', '오페라는 이탈리아에서 시작된, 노래로 하는 연극이에요. 밀라노의 라 스칼라는 세계에서 손꼽히는 오페라 극장이에요.')],
    dances: [T('tarantella', 'Italian folk dance', '타란텔라', '이탈리아 남부의 빠르고 경쾌한 민속춤이에요. 탬버린을 흔들며 빙글빙글 돌면서 춰요.')],
    extras: [
      T('carnevale', 'Carnival of Venice', '베네치아 카니발', '화려한 가면과 옛날 옷을 차려입고 즐기는 축제예요.'),
      T('trevi', 'Trevi Fountain', '트레비 분수', '로마에 있는 아름다운 분수예요. 뒤돌아서서 동전을 던지면 로마에 다시 온다는 이야기가 전해져요.'),
    ],
  }),
  std({
    id: 'es', name: '스페인', en: 'SPAIN', code: 'MAD', flag: 'es', lat: 40.42, lng: -3.7,
    continent: '유럽', capital: '마드리드', language: '스페인어', currency: '유로(€)',
    greeting: ['¡Hola!', '올라 — 안녕'],
    food: '파에야, 추로스', landmark: '사그라다 파밀리아',
    overview: '유럽 남서쪽 이베리아반도에 있는 나라예요. 햇볕이 뜨거워 점심 뒤에 쉬는 "시에스타" 문화가 있고, 축구와 축제를 사랑해요.',
    landmarks: [
      T('sagrada', 'Sagrada Família', '사그라다 파밀리아', '건축가 가우디가 설계한 바르셀로나의 성당이에요. 1882년부터 140년 넘게 짓고 있어요.'),
      T('alhambra', 'Alhambra', '알람브라 궁전', '그라나다 언덕 위에 있는 이슬람 양식의 궁전이에요. 섬세한 무늬 장식과 분수 정원이 아름다워요.'),
    ],
    scenery: [T('plazamayor', 'Plaza Mayor, Madrid', '마드리드 마요르 광장', '수도 마드리드의 중심에 있는 네모난 광장이에요. 사람들이 모여 쉬고 축제를 즐겨요.')],
    foods: [
      T('paella', 'Paella', '파에야', '넓적한 팬에 쌀과 해산물, 고기, 채소를 넣고 사프란으로 노랗게 물들여 익힌 쌀 요리예요.'),
      T('churro', 'Churro', '추로스', '길쭉하게 짠 반죽을 기름에 튀긴 간식이에요. 진한 초콜릿에 찍어 먹어요.'),
    ],
    musics: [T('guitar', 'Flamenco guitar', '스페인 기타', '기타는 스페인에서 발달한 악기예요. 빠르고 열정적인 플라멩코 기타 연주가 유명해요.')],
    dances: [T('flamenco', 'Flamenco', '플라멩코', '남부 안달루시아 지방의 춤이에요. 기타와 노래, 손뼉 장단에 맞추어 발을 힘차게 구르며 춰요.')],
    extras: [
      T('tomatina', 'ko:토마티나', '토마토 축제', '해마다 8월 부뇰 마을에서 열려요. 사람들이 잘 익은 토마토를 서로 던지며 즐겨요.'),
      T('castell', 'Castell', '인간 탑 쌓기', '카탈루냐 지방의 전통이에요. 사람들이 어깨를 딛고 올라서서 높은 탑을 쌓아요.'),
    ],
  }),
  std({
    id: 'eg', name: '이집트', en: 'EGYPT', code: 'CAI', flag: 'eg', lat: 30.04, lng: 31.24,
    continent: '아프리카', capital: '카이로', language: '아랍어', currency: '이집트 파운드(E£)',
    greeting: ['السلام عليكم', '앗살라무 알라이쿰 — 평화가 함께하기를'],
    food: '코샤리, 팔라펠', landmark: '기자의 피라미드',
    overview: '세계에서 손꼽히게 긴 나일강을 따라 고대 문명이 꽃핀 나라예요. 국토의 대부분이 사막이라 사람들은 주로 나일강 가까이에 모여 살아요.',
    landmarks: [
      T('pyramid', 'Giza pyramid complex', '기자의 피라미드', '약 4,500년 전에 만든 파라오(왕)의 무덤이에요. 가장 큰 쿠푸왕의 피라미드에는 돌이 약 230만 개나 쓰였어요.'),
      T('sphinx', 'Great Sphinx of Giza', '스핑크스', '사람의 머리에 사자의 몸을 한 거대한 석상이에요. 피라미드 앞을 지키고 있어요.'),
    ],
    scenery: [T('nile', 'Nile', '나일강', '나일강은 해마다 넘쳐 땅을 기름지게 해 주었어요. 이집트 사람들은 그 덕분에 사막에서도 농사를 지을 수 있었어요.')],
    foods: [
      T('koshary', 'Koshary', '코샤리', '쌀, 마카로니, 렌틸콩을 섞고 토마토소스와 튀긴 양파를 올린 이집트의 국민 음식이에요.'),
      T('falafel', 'Falafel', '팔라펠(타메야)', '콩을 갈아 동그랗게 빚어 튀긴 음식이에요. 납작한 빵에 채소와 함께 넣어 먹어요.'),
    ],
    musics: [T('darbuka', 'Goblet drum', '다르부카', '잔 모양으로 생긴 북이에요. 무릎 위에 올리고 손가락과 손바닥으로 두드려요.')],
    dances: [T('tanoura', 'Tanoura (dance)', '타누라', '알록달록한 넓은 치마를 입고 쉬지 않고 빙글빙글 도는 이집트의 전통 춤이에요.')],
    extras: [
      T('tut', 'Mask of Tutankhamun', '투탕카멘의 황금 가면', '약 3,300년 전 소년 왕 투탕카멘의 무덤에서 발견된 황금 가면이에요.'),
      T('hieroglyph', 'Egyptian hieroglyphs', '상형 문자', '사물의 모양을 본떠 만든 고대 이집트의 그림 글자예요.'),
      T('abusimbel', 'Abu Simbel', '아부심벨 신전', '바위산을 깎아 만든 람세스 2세의 신전이에요. 입구에 높이 20m의 거대한 석상 넷이 앉아 있어요.'),
    ],
  }),
  std({
    id: 'ke', name: '케냐', en: 'KENYA', code: 'NBO', flag: 'ke', lat: -1.29, lng: 36.82,
    continent: '아프리카', capital: '나이로비', language: '스와힐리어, 영어', currency: '케냐 실링(KSh)',
    greeting: ['Jambo', '잠보 — 안녕하세요'],
    food: '우갈리, 냐마 초마', landmark: '케냐타 국제 컨벤션 센터',
    overview: '적도가 지나가는 동아프리카의 나라예요. 넓은 초원에 사자, 코끼리, 기린 등 야생 동물이 살고, 세계적인 마라톤 선수가 많아요.',
    landmarks: [
      T('kicc', 'Kenyatta International Convention Centre', '케냐타 국제 컨벤션 센터', '수도 나이로비의 상징인 원통 모양 건물이에요. 지붕은 아프리카 전통 오두막을 본떠 만들었어요.'),
      T('fortjesus', 'Fort Jesus', '포트 지저스', '16세기 말 포르투갈 사람들이 항구 도시 몸바사에 지은 요새예요. 유네스코 세계유산이에요.'),
    ],
    scenery: [T('nairobi', 'Nairobi National Park', '나이로비', '나이로비는 높은 빌딩 바로 옆에 국립 공원이 있는 도시예요. 도시의 빌딩을 배경으로 기린과 얼룩말을 볼 수 있어요.')],
    foods: [
      T('ugali', 'Ugali', '우갈리', '옥수수 가루를 뜨거운 물에 넣고 저어 만든 떡 같은 주식이에요. 손으로 떼어 반찬과 함께 먹어요.'),
      T('nyamachoma', 'Nyama choma', '냐마 초마', '스와힐리어로 "구운 고기"라는 뜻이에요. 염소고기나 소고기를 숯불에 구워 먹어요.'),
    ],
    musics: [T('nyatiti', 'Nyatiti', '냐티티', '줄이 여덟 개인 루오족의 전통 현악기예요. 연주자가 발로 박자를 맞추며 노래해요.')],
    dances: [T('adumu', 'Adumu', '마사이 점프 춤(아두무)', '마사이족 전사들이 둥글게 모여 제자리에서 높이높이 뛰어오르는 춤이에요.')],
    extras: [
      T('mara', 'Maasai Mara', '마사이마라', '사자, 치타, 코끼리가 사는 넓은 초원이에요. 해마다 수많은 누 떼가 풀을 찾아 대이동을 해요.'),
      T('nakuru', 'Lake Nakuru', '나쿠루 호수', '수많은 홍학(플라밍고)이 모여들어 호수가 분홍빛으로 물드는 곳이에요.'),
    ],
  }),
  std({
    id: 'za', name: '남아프리카 공화국', en: 'SOUTH AFRICA', code: 'CPT', flag: 'za', lat: -33.92, lng: 18.42,
    continent: '아프리카', capital: '프리토리아 · 케이프타운 · 블룸폰테인', language: '줄루어, 영어 등 11개가 넘는 공용어', currency: '랜드(R)',
    greeting: ['Sawubona', '사우보나 — 안녕하세요(줄루어)'],
    food: '브라이, 보보티', landmark: '유니언 빌딩',
    overview: '아프리카 대륙의 가장 남쪽에 있는 나라예요. 수도가 세 곳이고, 여러 민족이 어울려 살아 "무지개 나라"라고 불려요. 넬슨 만델라 대통령이 인종 차별을 없애는 데 앞장섰어요.',
    landmarks: [
      T('union', 'Union Buildings', '유니언 빌딩', '프리토리아에 있는 대통령 집무실이에요. 넬슨 만델라가 이곳에서 대통령 취임식을 했어요.'),
      T('castle', 'Castle of Good Hope', '희망봉 성', '17세기에 케이프타운에 지어진 별 모양의 요새예요. 남아공에서 가장 오래된 식민지 시대 건축물이에요.'),
    ],
    scenery: [T('tablemountain', 'Table Mountain', '테이블산과 케이프타운', '꼭대기가 식탁처럼 평평한 산이에요. 산 아래로 항구 도시 케이프타운이 펼쳐져 있어요.')],
    foods: [
      T('bobotie', 'Bobotie', '보보티', '양념한 다진 고기 위에 달걀물을 부어 오븐에 구운 요리예요.'),
      T('biltong', 'Biltong', '빌통', '소고기 등을 양념해 바람에 말린 육포예요. 남아공 사람들의 인기 간식이에요.'),
    ],
    musics: [T('vuvuzela', '2010 FIFA World Cup', '부부젤라', '길쭉한 나팔 모양의 응원 도구예요. 2010년 남아공 월드컵 때 경기장을 가득 채운 소리로 유명해졌어요.')],
    dances: [T('gumboot', 'Gumboot dance', '검부츠 댄스', '고무장화를 손으로 치고 발을 굴러 리듬을 만드는 춤이에요. 광산에서 일하던 사람들이 서로 신호를 주고받던 데서 시작됐어요.')],
    extras: [
      T('kruger', 'Kruger National Park', '크루거 국립 공원', '사자, 코끼리, 코뿔소, 표범, 물소를 모두 볼 수 있는 아프리카의 대표적인 야생 동물 보호 구역이에요.'),
      T('penguin', 'Boulders Beach', '볼더스 비치의 펭귄', '아프리카에도 펭귄이 살아요! 케이프타운 근처 해변에서 아프리카펭귄을 가까이에서 볼 수 있어요.'),
    ],
  }),
  std({
    id: 'mg', name: '마다가스카르', en: 'MADAGASCAR', code: 'TNR', flag: 'mg', lat: -18.88, lng: 47.5,
    continent: '아프리카', capital: '안타나나리보', language: '말라가시어, 프랑스어', currency: '아리아리(Ar)',
    greeting: ['Manao ahoana', '마나오 아호아나 — 안녕하세요'],
    food: '로마자바(고기 채소 국)와 쌀밥', landmark: '안타나나리보 로바 궁전',
    overview: '아프리카 동쪽 인도양에 있는, 세계에서 네 번째로 큰 섬이에요. 오랫동안 대륙과 떨어져 있어서 여우원숭이처럼 이곳에만 사는 동식물이 아주 많아요.',
    landmarks: [
      T('rova', 'Rova of Antananarivo', '안타나나리보 로바 궁전', '수도에서 가장 높은 언덕 위에 있는 옛 메리나 왕국의 궁전이에요. "여왕의 궁전"이라고도 불러요.'),
      T('ambohimanga', 'Ambohimanga', '암보히망가 왕실 언덕', '옛 왕들이 살던 신성한 언덕 마을이에요. 유네스코 세계유산이에요.'),
    ],
    scenery: [T('tana', 'Antananarivo', '안타나나리보', '수도 안타나나리보는 언덕이 많은 고원 도시예요. 언덕을 따라 알록달록한 집들이 모여 있어요.')],
    foods: [
      T('romazava', 'Romazava', '로마자바', '고기와 여러 가지 푸른 잎채소를 넣고 끓인 국물 요리예요. 마다가스카르의 국민 음식이에요.'),
    ],
    musics: [T('valiha', 'Valiha', '발리하', '대나무 통 둘레에 줄을 매어 뜯는 마다가스카르의 국민 악기예요. 맑고 고운 소리가 나요.')],
    dances: [T('hiragasy', 'Hiragasy', '히라가시', '노래, 춤, 연설이 어우러진 마다가스카르 고원 지방의 전통 공연이에요. 온종일 이어지기도 해요.')],
    extras: [
      T('lemur', 'Ring-tailed lemur', '알락꼬리여우원숭이', '줄무늬 꼬리가 특징인 여우원숭이예요. 여우원숭이는 세계에서 마다가스카르에만 살아요.'),
      T('baobab', 'Avenue of the Baobabs', '바오바브나무 거리', '굵은 줄기에 물을 저장하는 바오바브나무가 줄지어 서 있어요. "어린 왕자"에 나오는 나무예요.'),
    ],
  }),
  std({
    id: 'qa', name: '카타르', en: 'QATAR', code: 'DOH', flag: 'qa', lat: 25.29, lng: 51.53,
    continent: '아시아 (서아시아)', capital: '도하', language: '아랍어', currency: '카타르 리얄(QR)',
    greeting: ['السلام عليكم', '앗살라무 알라이쿰 — 평화가 함께하기를'],
    food: '마크부스, 루카이마트', landmark: '이슬람 예술 박물관',
    overview: '페르시아만으로 튀어나온 작은 반도의 사막 나라예요. 석유와 천연가스가 많이 나고, 2022년에 월드컵 축구 대회가 열렸어요.',
    landmarks: [
      T('mia', 'Museum of Islamic Art, Doha', '이슬람 예술 박물관', '도하 앞바다의 인공 섬 위에 지은 박물관이에요. 네모난 상자를 쌓아 올린 듯한 모양이에요.'),
      T('nmoq', 'National Museum of Qatar', '카타르 국립 박물관', '사막에서 생기는 꽃 모양 광물 "사막의 장미"를 본떠 지은 박물관이에요.'),
    ],
    scenery: [T('doha', 'Doha', '도하', '수도 도하에는 바닷가를 따라 독특한 모양의 높은 빌딩들이 늘어서 있어요.')],
    foods: [
      T('machboos', 'Kabsa', '마크부스', '향신료를 넣어 지은 밥 위에 고기를 올린 카타르의 대표 음식이에요. 커다란 접시에 담아 여럿이 나누어 먹어요.'),
      T('luqaimat', 'Lokma', '루카이마트', '동그랗게 튀긴 반죽에 달콤한 시럽을 뿌린 간식이에요.'),
    ],
    musics: [T('dhow', 'Dhow', '진주잡이 노래와 다우 배', '옛 카타르 사람들은 "다우"라는 나무배를 타고 진주를 캤어요. 힘든 일을 하며 함께 부르던 노래 "피지리"가 전해져요.')],
    dances: [T('ardah', 'Ardah', '아르다(칼춤)', '남자들이 두 줄로 서서 북소리와 시에 맞추어 칼을 들고 추는 아라비아의 전통 춤이에요.')],
    extras: [
      T('souq', 'Souq Waqif', '수크 와키프', '향신료, 옷감, 공예품을 파는 도하의 전통 시장이에요.'),
      T('lusail', 'Lusail Stadium', '루사일 스타디움', '2022년 카타르 월드컵 결승전이 열린 경기장이에요.'),
    ],
  }),
  std({
    id: 'ae', name: '아랍에미리트(두바이)', en: 'UAE · DUBAI', code: 'DXB', flag: 'ae', lat: 25.2, lng: 55.27,
    continent: '아시아 (서아시아)', capital: '아부다비', language: '아랍어', currency: '디르함(AED)',
    greeting: ['مرحبا', '마르하바 — 안녕하세요'],
    food: '하리스, 대추야자', landmark: '부르즈 할리파',
    overview: '아부다비, 두바이 등 7개의 토후국이 모여 만든 나라예요. 두바이는 그중 한 도시로, 사막 위에 세운 높은 빌딩과 인공 섬으로 유명해요.',
    landmarks: [
      T('burj', 'Burj Khalifa', '부르즈 할리파', '두바이에 있는 높이 828m의 빌딩이에요. 세계에서 가장 높은 건물이에요.'),
      T('mosque', 'Sheikh Zayed Grand Mosque', '셰이크 자이드 모스크', '수도 아부다비에 있는 눈부시게 하얀 이슬람 사원이에요. 둥근 지붕(돔)이 80개가 넘어요.'),
    ],
    scenery: [T('palm', 'Palm Jumeirah', '팜 주메이라', '바다를 메워 야자나무 모양으로 만든 두바이의 인공 섬이에요. 하늘에서 보면 모양이 또렷해요.')],
    foods: [
      T('harees', 'Harees', '하리스', '밀과 고기를 오랫동안 푹 끓여 죽처럼 만든 음식이에요. 명절과 잔칫날에 즐겨 먹어요.'),
      T('dates', 'Date palm', '대추야자', '사막의 오아시스에서 자라는 달콤한 열매예요. 손님이 오면 아랍 커피와 함께 대접해요.'),
    ],
    musics: [T('oud', 'Oud', '우드', '배를 반으로 자른 모양의 몸통을 가진 아랍의 전통 현악기예요. "악기의 왕"이라고 불려요.')],
    dances: [T('ayyala', 'Al-Ayyala', '알 아이얄라', '남자들이 두 줄로 마주 서서 가느다란 대나무 지팡이를 들고 북소리에 맞추어 추는 춤이에요.')],
    extras: [
      T('falcon', 'Falconry', '매사냥', '훈련한 매로 사냥하는 아랍의 오랜 전통이에요. 매는 아랍에미리트를 상징하는 새예요.'),
      T('burjalarab', 'Burj Al Arab', '부르즈 알 아랍', '바다 위 인공 섬에 지은 돛단배 모양의 호텔이에요.'),
    ],
  }),
  std({
    id: 'sa', name: '사우디아라비아', en: 'SAUDI ARABIA', code: 'RUH', flag: 'sa', lat: 24.71, lng: 46.68,
    continent: '아시아 (서아시아)', capital: '리야드', language: '아랍어', currency: '사우디 리얄(SR)',
    greeting: ['السلام عليكم', '앗살라무 알라이쿰 — 평화가 함께하기를'],
    food: '캅사, 아랍 커피와 대추야자', landmark: '킹덤 센터',
    overview: '아라비아반도의 대부분을 차지하는 사막의 나라예요. 석유가 아주 많이 나고, 이슬람교가 시작된 곳이어서 성지 메카를 찾는 순례자가 많아요.',
    landmarks: [
      T('kingdom', 'Kingdom Centre', '킹덤 센터', '수도 리야드에 있는 높이 약 300m의 빌딩이에요. 꼭대기가 병따개처럼 뚫려 있고 그 위로 구름다리가 놓여 있어요.'),
      T('hegra', 'ko:마다인 살레', '헤그라', '약 2,000년 전 나바테아 사람들이 커다란 바위를 깎아 만든 무덤 유적이에요. 사우디아라비아의 첫 유네스코 세계유산이에요.'),
    ],
    scenery: [T('riyadh', 'Riyadh', '리야드', '수도 리야드는 사막 한가운데 세워진 큰 도시예요.')],
    foods: [
      T('kabsa', 'Kabsa', '캅사', '향신료를 넣은 밥 위에 닭고기나 양고기를 올린 음식이에요. 큰 쟁반에 담아 가족이 둘러앉아 먹어요.'),
      T('coffee', 'Arabic coffee', '아랍 커피', '카다멈이라는 향신료를 넣어 끓인 커피예요. 작은 잔에 조금씩 따라 손님에게 대접해요.'),
    ],
    musics: [T('rebab', 'Rebab', '라바브', '활로 줄을 문질러 소리 내는 아랍의 옛 현악기예요. 사막의 유목민(베두인)들이 시를 읊으며 연주했어요.')],
    dances: [T('ardah', 'Ardah', '아르다(칼춤)', '남자들이 어깨를 나란히 하고 서서 북소리와 시에 맞추어 칼을 들고 추는 전통 춤이에요.')],
    extras: [
      T('desert', "Rub' al Khali", '룹알할리 사막', '"텅 빈 곳"이라는 뜻을 가진, 세계에서 가장 넓은 모래사막이에요.'),
      T('camel', 'Dromedary', '낙타', '등의 혹에 지방을 저장해 물 없이도 오래 버텨요. 옛날부터 "사막의 배"라고 불렸어요.'),
    ],
  }),
  {
    id: 'aq', name: '남극 · 세종과학기지', en: 'ANTARCTICA', code: 'KSJ', flag: 'kr', lat: -62.22, lng: -58.79, polar: true,
    continent: '남극', capital: '없음 (어느 나라의 땅도 아니에요)', language: '기지마다 달라요', currency: '없음',
    greeting: ['안녕하세요!', '대한민국 과학자들이 일하고 있어요'],
    food: '고유 음식은 없어요 · 기지에서는 조리 대원이 만든 한식을 먹어요', landmark: '세종과학기지, 장보고과학기지',
    overview: '지구의 가장 남쪽에 있는, 얼음으로 덮인 대륙이에요. 지구에서 가장 춥고 바람이 세며, 여러 나라가 평화롭게 과학 연구만 하기로 약속한 곳이에요.',
    tabs: [
      { key: 'landmark', icon: '🏛️', label: '과학기지', items: [
        T('sejong', 'King George Island (South Shetland Islands)', '세종과학기지', '1988년 남극 킹조지섬에 세운 우리나라의 첫 남극 과학기지예요. 기후, 바다, 생물을 연구해요. 사진은 우리나라 인공위성 아리랑 2호가 하늘에서 찍은 세종기지 주변 모습이에요.'),
        T('jangbogo', 'Jang Bogo Station', '장보고과학기지', '2014년 남극 대륙 테라노바만에 세운 두 번째 기지예요. 빙하와 우주, 운석을 연구해요.'),
      ] },
      { key: 'overview', icon: '📖', label: '개요', facts: true, items: [
        T('antarctica', 'Antarctica', '얼음 대륙', '남극 대륙은 대부분 두꺼운 얼음으로 덮여 있어요. 얼음의 평균 두께가 약 2km나 돼요. 사진은 하늘에서 본 남극의 산맥과 빙하예요.'),
      ] },
      { key: 'food', icon: '🚢', label: '기지 생활', items: [
        T('araon', 'RV Araon', '쇄빙 연구선 아라온호와 기지 생활', '아라온호는 얼음을 깨며 나아가는 우리나라의 연구선으로, 기지에 식량과 연료를 실어 날라요. 대원들은 약 1년 동안 기지에서 함께 살며 조리 대원이 만든 한식을 먹어요.'),
      ] },
      { key: 'music', icon: '🐧', label: '동물', items: [
        T('gentoo', 'Gentoo penguin', '젠투펭귄', '세종과학기지 가까이에는 펭귄들이 모여 사는 "펭귄 마을"이 있어요. 젠투펭귄은 머리의 흰 무늬가 특징이에요.'),
        T('emperor', 'Emperor penguin', '황제펭귄', '펭귄 가운데 몸집이 가장 커요. 아빠 펭귄이 추운 겨울 내내 발 위에 알을 올려 품어요.'),
        T('seal', 'Weddell seal', '웨들해물범', '남극의 얼음 위에서 쉬고, 얼음 아래 바다에서 물고기를 잡아먹어요.'),
        T('krill', 'Antarctic krill', '남극크릴', '새우를 닮은 작은 동물이에요. 펭귄, 물범, 고래의 중요한 먹이예요.'),
      ] },
      { key: 'dance', icon: '🌌', label: '자연', items: [
        T('iceberg', 'Iceberg', '빙산', '빙하에서 떨어져 나와 바다에 떠다니는 얼음덩어리예요. 물 위로 보이는 부분은 전체의 아주 일부예요.'),
        T('aurora', 'Aurora', '오로라', '극지방의 밤하늘에 커튼처럼 펼쳐지는 빛이에요. 남극에서 보이는 오로라를 "남극광"이라고 해요.'),
      ] },
      { key: 'more', icon: '🔬', label: '연구', items: [
        T('icecore', 'Ice core', '빙하 속 타임캡슐', '과학자들은 빙하를 깊이 뚫어 얼음 기둥을 꺼내요. 얼음 속 공기 방울로 수십만 년 전 지구의 기후를 알아내요.'),
      ] },
    ],
  },
  {
    id: 'ar', name: '북극 · 다산과학기지', en: 'ARCTIC', code: 'DSN', flag: 'kr', lat: 78.92, lng: 11.93, polar: true,
    continent: '북극 (노르웨이 스발바르 제도)', capital: '없음', language: '기지마다 달라요', currency: '노르웨이 크로네(스발바르)',
    greeting: ['안녕하세요!', '대한민국 과학자들이 일하고 있어요'],
    food: '고유 음식은 없어요 · 여러 나라 과학자들이 공동 식당에서 함께 먹어요', landmark: '다산과학기지',
    overview: '지구의 가장 북쪽이에요. 남극은 땅(대륙)이지만 북극은 얼음이 떠 있는 바다(북극해)예요. 기후 변화로 얼음이 빠르게 줄어들고 있어요.',
    tabs: [
      { key: 'landmark', icon: '🏛️', label: '과학기지', items: [
        T('dasan', 'ko:다산과학기지', '다산과학기지', '2002년 노르웨이 스발바르 제도 니알슨에 세운 우리나라의 북극 과학기지예요. 조선 시대 학자 정약용의 호 "다산"에서 이름을 땄어요.'),
        T('nyalesund', 'Ny-Ålesund', '니알슨 과학기지촌', '세계에서 가장 북쪽에 있는 마을 가운데 하나예요. 여러 나라의 과학기지가 모여 있어요.'),
      ] },
      { key: 'overview', icon: '📖', label: '개요', facts: true, items: [
        T('svalbard', 'Svalbard', '스발바르 제도', '북극해에 있는 노르웨이의 섬들이에요. 땅의 절반 넘게 빙하로 덮여 있어요.'),
      ] },
      { key: 'food', icon: '🛷', label: '사람들', items: [
        T('igloo', 'Igloo', '이글루', '눈 덩어리를 벽돌처럼 쌓아 만든 집이에요. 이누이트 사람들이 사냥을 나갔을 때 머물던 곳이에요.'),
      ] },
      { key: 'music', icon: '🐻‍❄️', label: '동물', items: [
        T('polarbear', 'Polar bear', '북극곰', '북극을 대표하는 동물이에요. 바다 얼음 위에서 물범을 사냥하는데, 얼음이 녹아 살 곳이 줄어들고 있어요.'),
        T('fox', 'Arctic fox', '북극여우', '겨울에는 눈처럼 하얀 털, 여름에는 갈색 털로 털갈이를 해요.'),
        T('walrus', 'Walrus', '바다코끼리', '기다란 엄니 두 개가 특징이에요. 엄니로 얼음을 찍어 몸을 끌어 올려요.'),
        T('reindeer', 'Svalbard reindeer', '스발바르순록', '다리가 짧고 몸이 통통한 순록이에요. 눈을 파헤쳐 이끼와 풀을 먹어요.'),
      ] },
      { key: 'dance', icon: '🌌', label: '자연', items: [
        T('aurora', 'Aurora', '오로라', '밤하늘에 초록빛, 보랏빛 커튼처럼 펼쳐지는 빛이에요. 북극에서 보이는 오로라를 "북극광"이라고 해요.'),
        T('midnightsun', 'Midnight sun', '백야', '여름에는 한밤중에도 해가 지지 않아요. 반대로 겨울에는 낮에도 해가 뜨지 않는 "극야"가 이어져요.'),
      ] },
      { key: 'more', icon: '🔬', label: '연구', items: [
        T('seaice', 'Arctic sea ice decline', '줄어드는 북극 얼음', '지구가 따뜻해지면서 북극의 바다 얼음이 줄어들고 있어요. 과학자들은 이 변화가 우리나라 날씨에 주는 영향을 연구해요.'),
      ] },
    ],
  },
];

export const byId = Object.fromEntries(COUNTRIES.map((c) => [c.id, c]));
export const photoPath = (cid, itemId) => `img/c/${cid}/${itemId}.jpg`;
export const allItems = (c) => c.tabs.flatMap((t) => t.items);
export const heroPhoto = (c) => photoPath(c.id, c.tabs[0].items[0].id);
