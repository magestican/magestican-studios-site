



const words = (title, sub, buy, go, here, home, china, homeNote, chinaNote, shaleNote, deepNote, shale, deep, prize, names) => Object.freeze({
  travel: Object.freeze({ title, sub, buy, go, here, places: Object.freeze({ home, china }), placeNotes: Object.freeze({ home: homeNote, china: chinaNote }) }),
  drawerNotes: Object.freeze({ shale: shaleNote, deep: deepNote }),
  drawers: Object.freeze({ shale, deep }),
  prizes: Object.freeze({ china: prize }),
  collections: Object.freeze({ china }),
  names: Object.freeze(names),
});

export const TRAVEL_WORDS = Object.freeze({
  es: words('Viajar', 'Cada lugar tiene su propia roca y sus propios tesoros.', 'Billete por {n}', 'Ir allí', 'Estás aquí', 'Inglaterra', 'China',
    'Creta, caliza y pizarra, donde todos empiezan a cavar.', 'Esquisto de papel que se levanta en láminas enteras.', 'Golpea una lámina de plano y se levanta entera.', 'Levanta láminas para llegar al fondo. El sílex protege al dragón.',
    'Esquisto de papel', 'Esquisto profundo', 'Todos los hallazgos de China',
    { carp: 'Carpa', lotus: 'Loto', earlybird: 'Ave primitiva', longneck: 'Lagarto de cuello largo', plumed: 'Dinosaurio con plumas', dragon: 'Dragón de jade' }),
  pt: words('Viajar', 'Cada lugar tem sua própria rocha e seus próprios tesouros.', 'Passagem por {n}', 'Ir para lá', 'Você está aqui', 'Inglaterra', 'China',
    'Giz, calcário e ardósia, onde todos começam a cavar.', 'Folhelho de papel que sai em lâminas inteiras.', 'Bata de frente numa lâmina e ela sai inteira.', 'Tire lâminas para chegar ao fundo. O sílex protege o dragão.',
    'Folhelho de papel', 'Folhelho profundo', 'Todos os achados da China',
    { carp: 'Carpa', lotus: 'Lótus', earlybird: 'Ave primitiva', longneck: 'Lagarto de pescoço longo', plumed: 'Dinossauro com penas', dragon: 'Dragão de jade' }),
  tl: words('Maglakbay', 'May sariling bato at sariling kayamanan ang bawat lugar.', 'Tiket sa {n}', 'Pumunta roon', 'Narito ka', 'Inglatera', 'Tsina',
    'Tisa, apog at pisara, kung saan nagsisimula ang lahat.', 'Manipis na batong umaangat nang buong suson.', 'Tamaan ang patag ng isang suson at aangat ito nang buo.', 'Mag-angat ng suson para lumalim. Binabantayan ng batong kiskisan ang dragon.',
    'Manipis na bato', 'Malalim na bato', 'Lahat ng tuklas sa Tsina',
    { carp: 'Karpa', lotus: 'Lotus', earlybird: 'Sinaunang ibon', longneck: 'Butiking mahaba ang leeg', plumed: 'Dinosaurong may balahibo', dragon: 'Dragong jade' }),
  ja: words('旅に出る', '場所ごとに、岩も宝物もちがいます。', '{n}で切符を買う', 'そこへ行く', 'いまここ', 'イングランド', '中国',
    '白亜、石灰岩、粘板岩。だれもがここから始めます。', '紙のような頁岩が、一枚まるごとはがれます。', '層の平らな面を打つと、一枚まるごとはがれます。', '層をはがして奥へ。竜はフリントに守られています。',
    '紙の頁岩', '深い頁岩', '中国の発見ぜんぶ',
    { carp: 'コイ', lotus: 'ハス', earlybird: 'はじまりの鳥', longneck: '首長トカゲ', plumed: '羽毛恐竜', dragon: '翡翠の竜' }),
  ko: words('여행', '곳마다 바위도 보물도 달라요.', '{n}에 표 사기', '그곳으로 가기', '지금 여기', '잉글랜드', '중국',
    '백악, 석회암, 점판암. 모두 여기서 시작해요.', '종이 같은 셰일이 한 장씩 통째로 들려요.', '층의 평평한 면을 치면 통째로 들려요.', '층을 들어내며 깊이 들어가세요. 부싯돌이 용을 지켜요.',
    '종이 셰일', '깊은 셰일', '중국의 모든 발견',
    { carp: '잉어', lotus: '연꽃', earlybird: '초기 새', longneck: '목 긴 도마뱀', plumed: '깃털 공룡', dragon: '옥룡' }),
  id: words('Bepergian', 'Setiap tempat punya batu dan hartanya sendiri.', 'Tiket seharga {n}', 'Pergi ke sana', 'Kamu di sini', 'Inggris', 'Tiongkok',
    'Kapur, batu gamping dan sabak, tempat semua penggali mulai.', 'Serpih kertas yang terangkat selembar utuh.', 'Pukul sisi datar lembaran, dan ia terangkat utuh.', 'Angkat lembaran untuk masuk lebih dalam. Rijang menjaga sang naga.',
    'Serpih kertas', 'Serpih dalam', 'Semua temuan di Tiongkok',
    { carp: 'Ikan mas', lotus: 'Teratai', earlybird: 'Burung purba', longneck: 'Kadal leher panjang', plumed: 'Dinosaurus berbulu', dragon: 'Naga giok' }),
  vi: words('Du hành', 'Mỗi nơi có loại đá riêng và báu vật riêng.', 'Vé giá {n}', 'Đến đó', 'Bạn đang ở đây', 'Anh', 'Trung Quốc',
    'Đá phấn, đá vôi và đá phiến, nơi ai cũng bắt đầu.', 'Đá phiến giấy bong ra nguyên cả lớp.', 'Gõ vào mặt phẳng của một lớp, cả lớp sẽ bong ra.', 'Bóc từng lớp để vào sâu. Đá lửa canh giữ con rồng.',
    'Đá phiến giấy', 'Đá phiến sâu', 'Mọi phát hiện ở Trung Quốc',
    { carp: 'Cá chép', lotus: 'Hoa sen', earlybird: 'Chim cổ', longneck: 'Thằn lằn cổ dài', plumed: 'Khủng long lông vũ', dragon: 'Rồng ngọc' }),
});
