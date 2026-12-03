



const words = (title, sub, buy, go, here, home, china, homeNote, chinaNote, shaleNote, deepNote, shale, deep, prize, names) => Object.freeze({
  travel: Object.freeze({ title, sub, buy, go, here, places: Object.freeze({ home, china }), placeNotes: Object.freeze({ home: homeNote, china: chinaNote }) }),
  drawerNotes: Object.freeze({ shale: shaleNote, deep: deepNote }),
  drawers: Object.freeze({ shale, deep }),
  prizes: Object.freeze({ china: prize }),
  collections: Object.freeze({ china }),
  names: Object.freeze(names),
});

const FIRST = Object.freeze({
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


const egypt = (place, note, sand, tomb, sandNote, tombNote, prize, names) => ({ place, note, sand, tomb, sandNote, tombNote, prize, names });
const EGYPT = {
  es: egypt('Egipto', 'Arenisca seca que se escurre si no tiene nada debajo.', 'Arenisca seca', 'Hiladas de tumba', 'La roca sin nada debajo se escurre. Cava desde arriba.', 'Las hiladas de caliza sostienen la arena de encima.', 'Todos los hallazgos de Egipto',
    { ankh: 'Anj', scarab: 'Escarabeo', walkingwhale: 'Ballena caminante', seacow: 'Vaca marina', sphinx: 'Gato esfinge', crocodile: 'Cocodrilo' }),
  pt: egypt('Egito', 'Arenito seco que escorre quando não há nada embaixo.', 'Arenito seco', 'Fiadas da tumba', 'Rocha sem nada embaixo escorre. Cave de cima para baixo.', 'As fiadas de calcário seguram a areia de cima.', 'Todos os achados do Egito',
    { ankh: 'Ankh', scarab: 'Escaravelho', walkingwhale: 'Baleia andante', seacow: 'Peixe-boi', sphinx: 'Gato esfinge', crocodile: 'Crocodilo' }),
  tl: egypt('Ehipto', 'Tuyong batong-buhangin na bumubuhos kapag walang nasa ilalim.', 'Tuyong batong-buhangin', 'Mga patong ng libingan', 'Bumubuhos ang batong walang nasa ilalim. Maghukay mula sa itaas.', 'Hawak ng mga patong na apog ang buhangin sa itaas nila.', 'Lahat ng tuklas sa Ehipto',
    { ankh: 'Ankh', scarab: 'Iskarabe', walkingwhale: 'Balyenang lumalakad', seacow: 'Dugong', sphinx: 'Pusang espinghe', crocodile: 'Buwaya' }),
  ja: egypt('エジプト', '下に何もなくなると流れ落ちる、乾いた砂岩。', '乾いた砂岩', '墓の石積み', '下に何もない岩は流れ落ちます。上から掘りましょう。', '石灰岩の段が、上の砂を支えています。', 'エジプトの発見ぜんぶ',
    { ankh: 'アンク', scarab: 'スカラベ', walkingwhale: '歩くクジラ', seacow: 'カイギュウ', sphinx: 'スフィンクスの猫', crocodile: 'ワニ' }),
  ko: egypt('이집트', '아래가 비면 쏟아져 내리는 마른 사암이에요.', '마른 사암', '무덤 돌층', '아래가 빈 바위는 쏟아져요. 위에서부터 파세요.', '석회암 층이 위의 모래를 받쳐요.', '이집트의 모든 발견',
    { ankh: '앙크', scarab: '스카라베', walkingwhale: '걷는 고래', seacow: '바다소', sphinx: '스핑크스 고양이', crocodile: '악어' }),
  id: egypt('Mesir', 'Batu pasir kering yang tercurah bila di bawahnya kosong.', 'Batu pasir kering', 'Lapis makam', 'Batu tanpa penyangga di bawahnya akan tercurah. Gali dari atas.', 'Lapis gamping menahan pasir di atasnya.', 'Semua temuan di Mesir',
    { ankh: 'Ankh', scarab: 'Skarab', walkingwhale: 'Paus berjalan', seacow: 'Sapi laut', sphinx: 'Kucing sfinks', crocodile: 'Buaya' }),
  vi: egypt('Ai Cập', 'Sa thạch khô, hễ bên dưới trống là chảy xuống.', 'Sa thạch khô', 'Lớp đá lăng mộ', 'Đá không có gì bên dưới sẽ chảy đi. Hãy đào từ trên xuống.', 'Các lớp đá vôi đỡ phần cát phía trên.', 'Mọi phát hiện ở Ai Cập',
    { ankh: 'Ankh', scarab: 'Bọ hung', walkingwhale: 'Cá voi biết đi', seacow: 'Bò biển', sphinx: 'Mèo nhân sư', crocodile: 'Cá sấu' }),
};


const australia = (place, note, opal, boulder, opalNote, boulderNote, prize, chips, names) => ({ place, note, opal, boulder, opalNote, boulderNote, prize, chips: Object.freeze(chips), names });
const AUSTRALIA = {
  es: australia('Australia', 'Roca roja con vetas de ópalo que puedes vender.', 'Campo de ópalo', 'Ópalo en roca', 'El ópalo que sale entero con el pico es una esquirla. Lo más pesado lo rompe.', 'Nudos duros en la roca roja, con ópalo entre ellos.', 'Todos los hallazgos de Australia',
    ['{n} esquirla de ópalo vendida por {m} monedas', '{n} esquirlas de ópalo vendidas por {m} monedas'],
    { koala: 'Koala', kangaroo: 'Canguro', sealizard: 'Lagarto marino de ópalo', platypus: 'Ornitorrinco', thornylizard: 'Lagarto espinoso', wombat: 'Uómbat' }),
  pt: australia('Austrália', 'Rocha vermelha com veios de opala que você pode vender.', 'Campo de opala', 'Opala na rocha', 'A opala que sai inteira com a picareta é uma lasca. Algo mais pesado a quebra.', 'Nós duros na rocha vermelha, com opala entre eles.', 'Todos os achados da Austrália',
    ['{n} lasca de opala vendida por {m} moedas', '{n} lascas de opala vendidas por {m} moedas'],
    { koala: 'Coala', kangaroo: 'Canguru', sealizard: 'Lagarto marinho de opala', platypus: 'Ornitorrinco', thornylizard: 'Lagarto espinhoso', wombat: 'Vombate' }),
  tl: australia('Australia', 'Pulang bato na may mga ugat ng opal na maibebenta mo.', 'Bukid ng opal', 'Opal sa bato', 'Ang opal na buong nakuha ng piko ay isang tipak. Nababasag ito ng mas mabigat.', 'Matitigas na buko sa pulang bato, may opal sa pagitan.', 'Lahat ng tuklas sa Australia',
    ['{n} tipak ng opal, naibenta sa {m} barya', '{n} tipak ng opal, naibenta sa {m} barya'],
    { koala: 'Koala', kangaroo: 'Kanggaro', sealizard: 'Opal na butiking-dagat', platypus: 'Platipus', thornylizard: 'Matinik na butiki', wombat: 'Wombat' }),
  ja: australia('オーストラリア', '売れるオパールの筋が走る、赤い岩。', 'オパールの原', '岩の中のオパール', 'つるはしで丸ごと取れたオパールは、かけらになります。重い道具では割れます。', '赤い岩のかたいこぶと、その間のオパール。', 'オーストラリアの発見ぜんぶ',
    ['オパールのかけら{n}個が{m}コインで売れました', 'オパールのかけら{n}個が{m}コインで売れました'],
    { koala: 'コアラ', kangaroo: 'カンガルー', sealizard: 'オパールの海トカゲ', platypus: 'カモノハシ', thornylizard: 'トゲトカゲ', wombat: 'ウォンバット' }),
  ko: australia('호주', '팔 수 있는 오팔 줄기가 지나는 붉은 바위예요.', '오팔 벌판', '바위 속 오팔', '곡괭이로 온전히 캔 오팔은 조각이 돼요. 무거운 도구는 깨뜨려요.', '붉은 바위의 단단한 덩이와 그 사이의 오팔이에요.', '호주의 모든 발견',
    ['오팔 조각 {n}개를 {m}코인에 팔았어요', '오팔 조각 {n}개를 {m}코인에 팔았어요'],
    { koala: '코알라', kangaroo: '캥거루', sealizard: '오팔 바다도마뱀', platypus: '오리너구리', thornylizard: '가시도마뱀', wombat: '웜뱃' }),
  id: australia('Australia', 'Batu merah dengan urat opal yang bisa kamu jual.', 'Ladang opal', 'Opal dalam batu', 'Opal yang terambil utuh dengan beliung menjadi kepingan. Alat berat memecahkannya.', 'Simpul keras di batu merah, dengan opal di antaranya.', 'Semua temuan di Australia',
    ['{n} keping opal terjual seharga {m} koin', '{n} keping opal terjual seharga {m} koin'],
    { koala: 'Koala', kangaroo: 'Kanguru', sealizard: 'Kadal laut opal', platypus: 'Platipus', thornylizard: 'Kadal berduri', wombat: 'Wombat' }),
  vi: australia('Úc', 'Đá đỏ có những mạch opal mà bạn có thể bán.', 'Cánh đồng opal', 'Opal trong đá', 'Opal lấy nguyên khối bằng cuốc là một mảnh. Dụng cụ nặng làm nó vỡ.', 'Những cục cứng trong đá đỏ, xen giữa là opal.', 'Mọi phát hiện ở Úc',
    ['{n} mảnh opal bán được {m} xu', '{n} mảnh opal bán được {m} xu'],
    { koala: 'Gấu túi koala', kangaroo: 'Chuột túi', sealizard: 'Thằn lằn biển opal', platypus: 'Thú mỏ vịt', thornylizard: 'Thằn lằn gai', wombat: 'Gấu túi wombat' }),
};


const antarctica = (place, note, ice, moraine, iceNote, moraineNote, prize, thaw, names) => ({ place, note, ice, moraine, iceNote, moraineNote, prize, thaw, names });
const ANTARCTICA = {
  es: antarctica('Antártida', 'Hielo duro que el sol bajo derrite por ti.', 'Hielo azul', 'Hielo con piedras', 'Pon una cara de frente al sol y su hielo se derrite.', 'Las piedras del hielo no se derriten y dan sombra a lo que tienen debajo.', 'Todos los hallazgos de la Antártida', 'El tesoro descubierto está al sol. Gíralo antes de que se agriete.',
    { seal: 'Foca', penguin: 'Pingüino', snowflake: 'Copo de nieve', tongueleaf: 'Hoja lengua helada', newt: 'Tritón gigante', combdino: 'Dinosaurio de cresta' }),
  pt: antarctica('Antártida', 'Gelo duro que o sol baixo derrete para você.', 'Gelo azul', 'Gelo com pedras', 'Vire uma face de frente para o sol e o gelo dela derrete.', 'As pedras no gelo não derretem e fazem sombra no que está embaixo.', 'Todos os achados da Antártida', 'O tesouro descoberto está ao sol. Vire-o antes que rache.',
    { seal: 'Foca', penguin: 'Pinguim', snowflake: 'Floco de neve', tongueleaf: 'Folha-língua congelada', newt: 'Tritão gigante', combdino: 'Dinossauro de crista' }),
  tl: antarctica('Antarctica', 'Matigas na yelo na tinutunaw ng mababang araw para sa iyo.', 'Asul na yelo', 'Mabatong yelo', 'Iharap sa araw ang isang mukha at matutunaw ang yelo nito.', 'Hindi natutunaw ang mga bato sa yelo, at nililiman nila ang nasa ilalim.', 'Lahat ng tuklas sa Antarctica', 'Nasa araw ang nakalitaw na kayamanan. Ilayo ito bago mabitak.',
    { seal: 'Poka', penguin: 'Penguin', snowflake: 'Snowflake', tongueleaf: 'Nagyelong dahong-dila', newt: 'Higanteng newt', combdino: 'Dinosaurong may palong' }),
  ja: antarctica('南極', '低い太陽がとかしてくれる、かたい氷。', '青い氷', '石まじりの氷', '面をまっすぐ太陽に向けると、その氷がとけます。', '氷の中の石はとけず、下の氷をかげにします。', '南極の発見ぜんぶ', 'むき出しの宝に日が当たっています。ひびが入る前に向きを変えて。',
    { seal: 'アザラシ', penguin: 'ペンギン', snowflake: '雪の結晶', tongueleaf: '凍った舌の葉', newt: '大イモリ', combdino: 'とさか恐竜' }),
  ko: antarctica('남극', '낮은 해가 대신 녹여 주는 단단한 얼음이에요.', '푸른 얼음', '돌 섞인 얼음', '한 면을 해 쪽으로 똑바로 돌리면 그 얼음이 녹아요.', '얼음 속 돌은 녹지 않고, 그 아래에 그늘을 만들어요.', '남극의 모든 발견', '드러난 보물이 햇볕을 받고 있어요. 금이 가기 전에 돌려 주세요.',
    { seal: '물범', penguin: '펭귄', snowflake: '눈송이', tongueleaf: '얼어붙은 혀잎', newt: '거대 도롱뇽', combdino: '볏 공룡' }),
  id: antarctica('Antarktika', 'Es keras yang dicairkan matahari rendah untukmu.', 'Es biru', 'Es berbatu', 'Hadapkan satu sisi lurus ke matahari dan esnya mencair.', 'Batu di dalam es tidak mencair, dan menaungi yang di bawahnya.', 'Semua temuan di Antarktika', 'Harta yang terbuka terkena matahari. Putar sebelum retak.',
    { seal: 'Anjing laut', penguin: 'Penguin', snowflake: 'Kepingan salju', tongueleaf: 'Daun lidah beku', newt: 'Kadal air raksasa', combdino: 'Dinosaurus berjambul' }),
  vi: antarctica('Nam Cực', 'Băng cứng được mặt trời thấp làm tan giúp bạn.', 'Băng xanh', 'Băng lẫn đá', 'Xoay một mặt thẳng về phía mặt trời thì băng ở đó tan ra.', 'Đá trong băng không tan, và che bóng cho phần bên dưới.', 'Mọi phát hiện ở Nam Cực', 'Kho báu lộ ra đang bị nắng chiếu. Hãy xoay đi trước khi nó nứt.',
    { seal: 'Hải cẩu', penguin: 'Chim cánh cụt', snowflake: 'Bông tuyết', tongueleaf: 'Lá lưỡi đóng băng', newt: 'Sa giông khổng lồ', combdino: 'Khủng long có mào' }),
};

export const TRAVEL_WORDS = Object.freeze(Object.fromEntries(Object.entries(FIRST).map(([code, t]) => {
  const e = EGYPT[code], a = AUSTRALIA[code], s = ANTARCTICA[code];
  return [code, Object.freeze({
    travel: Object.freeze({ ...t.travel, chips: a.chips, thaw: s.thaw, places: Object.freeze({ ...t.travel.places, egypt: e.place, australia: a.place, antarctica: s.place }), placeNotes: Object.freeze({ ...t.travel.placeNotes, egypt: e.note, australia: a.note, antarctica: s.note }) }),
    drawerNotes: Object.freeze({ ...t.drawerNotes, sand: e.sandNote, tomb: e.tombNote, opal: a.opalNote, boulder: a.boulderNote, ice: s.iceNote, moraine: s.moraineNote }),
    drawers: Object.freeze({ ...t.drawers, sand: e.sand, tomb: e.tomb, opal: a.opal, boulder: a.boulder, ice: s.ice, moraine: s.moraine }),
    prizes: Object.freeze({ ...t.prizes, egypt: e.prize, australia: a.prize, antarctica: s.prize }),
    collections: Object.freeze({ ...t.collections, egypt: e.place, australia: a.place, antarctica: s.place }),
    names: Object.freeze({ ...t.names, ...e.names, ...a.names, ...s.names }),
  })];
})));
