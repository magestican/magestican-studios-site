











const RANKS = ['Apprentice', 'Journeyman', 'Artisan', 'Master', 'Grandmaster', 'Magestican Legend'];
const BADGES = [
  'first-steps', 'tried-two', 'tried-all', 'rank-drover', 'rank-stockhand', 'rank-boss', 'rank-legend',
  'streak-3', 'streak-7', 'streak-30', 'streak-100', 'days-10', 'days-50', 'days-250', 'tour-1', 'tour-5', 'tour-25',
  'age-7', 'age-100', 'age-365', 'explorer', 'collector', 'polymath', 'night-owl', 'social', 'rival', 'weekender',
];
const zip = (keys, names) => Object.freeze(Object.fromEntries(keys.map((k, i) => [k, names[i]])));
const ranks = (...names) => zip(RANKS, names);
const badges = (...names) => zip(BADGES, names);
const tiers = (...names) => zip(['common', 'uncommon', 'rare', 'legendary'], names);

export const TOAST_WORDS = Object.freeze({
  
  en: {
    level: 'Level {n}', trophy: 'Trophy: {name}', badge: 'Badge: {name}', rating: '{game} rating {r}',
    more: 'and {n} more badges', seeAll: 'See them all on your page', share: 'Share', copied: 'Link copied', copy: 'Copy this link:',
    shareLevel: 'I just reached {name} on Magestican Studios - free games, no download:',
    shareTrophy: 'I just won the {name} trophy on Magestican Studios - free games, no download:',
    shareBadge: 'I just earned the {name} badge on Magestican Studios - free games, no download:',
  },
  es: {
    level: 'Nivel {n}', trophy: 'Trofeo: {name}', badge: 'Insignia: {name}', rating: 'Puntuación en {game}: {r}',
    more: 'y {n} insignias más', seeAll: 'Están todas en tu página', share: 'Compartir', copied: 'Enlace copiado', copy: 'Copia este enlace:',
    shareLevel: 'Acabo de llegar al {name} en Magestican Studios. Juegos gratis, sin descargas:',
    shareTrophy: 'Acabo de ganar el trofeo «{name}» en Magestican Studios. Juegos gratis, sin descargas:',
    shareBadge: 'Acabo de ganar la insignia «{name}» en Magestican Studios. Juegos gratis, sin descargas:',
    grandTour: 'Todos los juegos probados', firstRated: 'Primera victoria puntuada', rated: 'Puntuación {n}', season: 'Temporada {n} completa',
    firstWin: '{game}, primera victoria', tenWins: '{game}, diez victorias', mastered: '{game}, maestría',
    tiers: tiers('Común', 'Poco común', 'Rara', 'Legendaria'),
    ranks: ranks('Aprendiz', 'Oficial', 'Artesano', 'Maestro', 'Gran maestro', 'Leyenda de Magestican'),
    badges: badges(
      'Primeros pasos', 'Otro más', 'Toda la granja', 'Arriero', 'Peón de campo', 'Capataz', 'Leyenda del granero',
      'Tres días seguidos', 'Una semana seguida', 'Un mes de mañanas', 'Cien días', 'De los habituales', 'Nunca falta', 'Como de la casa',
      'Vuelta a la granja', 'Abono de temporada', 'Guía de la granja', 'Una semana aquí', 'Cien días aquí', 'Aniversario',
      'Con ganas de explorar', 'De colección', 'Mil talentos', 'Ave nocturna', 'En buena compañía', 'Gran rivalidad', 'Fin de semana'),
  },
  pt: {
    level: 'Nível {n}', trophy: 'Troféu: {name}', badge: 'Medalha: {name}', rating: 'Pontuação em {game}: {r}',
    more: 'e mais {n} medalhas', seeAll: 'Estão todas na sua página', share: 'Compartilhar', copied: 'Link copiado', copy: 'Copie este link:',
    shareLevel: 'Acabei de chegar ao {name} no Magestican Studios. Jogos grátis, sem baixar nada:',
    shareTrophy: 'Acabei de ganhar o troféu “{name}” no Magestican Studios. Jogos grátis, sem baixar nada:',
    shareBadge: 'Acabei de ganhar a medalha “{name}” no Magestican Studios. Jogos grátis, sem baixar nada:',
    grandTour: 'Todos os jogos jogados', firstRated: 'Primeira vitória ranqueada', rated: 'Pontuação {n}', season: 'Temporada {n} completa',
    firstWin: '{game}, primeira vitória', tenWins: '{game}, dez vitórias', mastered: '{game}, maestria',
    tiers: tiers('Comum', 'Incomum', 'Rara', 'Lendária'),
    ranks: ranks('Aprendiz', 'Oficial', 'Artesão', 'Mestre', 'Grão-mestre', 'Lenda da Magestican'),
    badges: badges(
      'Primeiros passos', 'Mais um', 'A fazenda toda', 'Boiadeiro', 'Peão', 'Capataz', 'Lenda do celeiro',
      'Três dias seguidos', 'Uma semana seguida', 'Um mês de manhãs', 'Cem dias', 'Da turma de sempre', 'Nunca falta', 'Já é de casa',
      'Volta pela fazenda', 'Passe da temporada', 'Guia da fazenda', 'Uma semana aqui', 'Cem dias aqui', 'Aniversário',
      'Vontade de explorar', 'Coleção', 'Mil talentos', 'Coruja', 'Em boa companhia', 'Grande rivalidade', 'Fim de semana'),
  },
  tl: {
    level: 'Level {n}', trophy: 'Tropeo: {name}', badge: 'Badge: {name}', rating: 'Rating sa {game}: {r}',
    more: 'at {n} pang badge', seeAll: 'Nasa page mo ang lahat', share: 'Ibahagi', copied: 'Nakopya ang link', copy: 'Kopyahin ang link na ito:',
    shareLevel: 'Naabot ko ang {name} sa Magestican Studios. Libreng laro, walang ida-download:',
    shareTrophy: 'Nakuha ko ang tropeong “{name}” sa Magestican Studios. Libreng laro, walang ida-download:',
    shareBadge: 'Nakuha ko ang badge na “{name}” sa Magestican Studios. Libreng laro, walang ida-download:',
    grandTour: 'Nalaro ang lahat', firstRated: 'Unang panalong may rating', rated: 'Rating na {n}', season: 'Tapos ang season {n}',
    firstWin: '{game}, unang panalo', tenWins: '{game}, sampung panalo', mastered: '{game}, bihasa na',
    tiers: tiers('Karaniwan', 'Di-karaniwan', 'Bihira', 'Maalamat'),
    ranks: ranks('Baguhan', 'Sanay na', 'Artisano', 'Maestro', 'Grandmaster', 'Alamat ng Magestican'),
    badges: badges(
      'Unang hakbang', 'Isa pa', 'Buong bukid', 'Pastol', 'Katiwala', 'Boss ng rantso', 'Alamat ng kamalig',
      'Tatlong araw na sunod-sunod', 'Isang buong linggo', 'Isang buwan ng umaga', 'Isang daang araw', 'Suki', 'Laging nandito', 'Parang kapamilya',
      'Ikot sa bukid', 'Season ticket', 'Gabay sa bukid', 'Isang linggo na', 'Isang daang araw na', 'Anibersaryo',
      'Manlalakbay', 'Kolektor', 'Maraming galing', 'Gising sa gabi', 'Palakaibigan', 'Karibal', 'Pang-weekend'),
  },
  ja: {
    level: 'レベル{n}', trophy: 'トロフィー：{name}', badge: 'バッジ：{name}', rating: '{game}のレーティング {r}',
    more: 'ほかにバッジ{n}個', seeAll: 'すべて自分のページで見られます', share: 'シェア', copied: 'リンクをコピーしました', copy: 'このリンクをコピーしてください：',
    shareLevel: 'Magestican Studiosで{name}になりました。ダウンロードなしで遊べる無料ゲームです：',
    shareTrophy: 'Magestican Studiosでトロフィー「{name}」を獲得しました。ダウンロードなしで遊べる無料ゲームです：',
    shareBadge: 'Magestican Studiosでバッジ「{name}」を獲得しました。ダウンロードなしで遊べる無料ゲームです：',
    grandTour: '全ゲーム制覇', firstRated: 'レート戦で初勝利', rated: 'レーティング{n}', season: 'シーズン{n}達成',
    firstWin: '{game} 初勝利', tenWins: '{game} 10勝', mastered: '{game} マスター',
    tiers: tiers('コモン', 'アンコモン', 'レア', 'レジェンド'),
    
    ranks: ranks('見習い', '一人前', '職人', '名人', 'グランドマスター', 'Magesticanの伝説'),
    badges: badges(
      'はじめの一歩', 'おかわり', '農場ひとめぐり', '牛追い', '牧場の働き手', '牧場主', '納屋の伝説',
      '3日連続', '1週間連続', '1か月の朝', '100日連続', '常連さん', 'いつもの顔', 'もう家族',
      '農場ツアー', 'シーズンパス', 'ツアーガイド', '1週間たちました', '100日たちました', '1周年',
      '探検家', 'コレクター', '多才', '夜ふかし', 'みんなで遊ぶ', 'ライバル', '週末プレイヤー'),
  },
  ko: {
    level: '레벨 {n}', trophy: '트로피: {name}', badge: '배지: {name}', rating: '{game} 레이팅 {r}',
    more: '배지 {n}개 더', seeAll: '내 페이지에서 모두 볼 수 있어요', share: '공유', copied: '링크를 복사했어요', copy: '이 링크를 복사하세요:',
    
    shareLevel: 'Magestican Studios에서 {name}에 올랐어요. 다운로드 없이 바로 하는 무료 게임이에요:',
    shareTrophy: 'Magestican Studios에서 ‘{name}’ 트로피를 받았어요. 다운로드 없이 바로 하는 무료 게임이에요:',
    shareBadge: 'Magestican Studios에서 ‘{name}’ 배지를 받았어요. 다운로드 없이 바로 하는 무료 게임이에요:',
    grandTour: '모든 게임 해 보기', firstRated: '레이팅전 첫 승리', rated: '레이팅 {n}', season: '시즌 {n} 완주',
    firstWin: '{game} 첫 승리', tenWins: '{game} 10승', mastered: '{game} 마스터',
    tiers: tiers('일반', '고급', '희귀', '전설'),
    ranks: ranks('견습생', '숙련공', '장인', '명인', '그랜드마스터', 'Magestican의 전설'),
    badges: badges(
      '첫걸음', '한 판 더', '농장 한 바퀴', '소몰이꾼', '목장 일꾼', '목장주', '헛간의 전설',
      '사흘 연속', '일주일 연속', '한 달의 아침', '100일 연속', '단골', '터줏대감', '이제 한 식구',
      '농장 투어', '시즌권', '투어 가이드', '함께한 일주일', '함께한 100일', '1주년',
      '탐험가', '수집가', '팔방미인', '올빼미', '어울림', '라이벌', '주말 단골'),
  },
  id: {
    level: 'Level {n}', trophy: 'Piala: {name}', badge: 'Lencana: {name}', rating: 'Peringkat {game}: {r}',
    more: 'dan {n} lencana lagi', seeAll: 'Semuanya ada di halamanmu', share: 'Bagikan', copied: 'Tautan disalin', copy: 'Salin tautan ini:',
    shareLevel: 'Aku baru mencapai {name} di Magestican Studios. Gim gratis, tanpa unduhan:',
    shareTrophy: 'Aku baru meraih piala “{name}” di Magestican Studios. Gim gratis, tanpa unduhan:',
    shareBadge: 'Aku baru meraih lencana “{name}” di Magestican Studios. Gim gratis, tanpa unduhan:',
    grandTour: 'Semua gim dicoba', firstRated: 'Menang berperingkat pertama', rated: 'Peringkat {n}', season: 'Musim {n} tuntas',
    firstWin: '{game}, menang pertama', tenWins: '{game}, sepuluh kemenangan', mastered: '{game}, mahir',
    tiers: tiers('Umum', 'Tidak umum', 'Langka', 'Legendaris'),
    ranks: ranks('Pemula', 'Terampil', 'Perajin', 'Ahli', 'Grandmaster', 'Legenda Magestican'),
    badges: badges(
      'Langkah pertama', 'Tambah lagi', 'Keliling peternakan', 'Penggembala', 'Pekerja peternakan', 'Bos peternakan', 'Legenda lumbung',
      'Tiga hari beruntun', 'Seminggu beruntun', 'Sebulan setiap pagi', 'Seratus hari', 'Pelanggan tetap', 'Selalu hadir', 'Sudah seperti keluarga',
      'Tur peternakan', 'Tiket musiman', 'Pemandu tur', 'Seminggu bersama', 'Seratus hari bersama', 'Ulang tahun',
      'Penjelajah', 'Kolektor', 'Serbabisa', 'Burung hantu', 'Suka berteman', 'Rival', 'Teman akhir pekan'),
  },
  vi: {
    level: 'Cấp {n}', trophy: 'Cúp: {name}', badge: 'Huy hiệu: {name}', rating: 'Điểm xếp hạng {game}: {r}',
    more: 'và {n} huy hiệu nữa', seeAll: 'Xem tất cả ở trang của bạn', share: 'Chia sẻ', copied: 'Đã sao chép liên kết', copy: 'Hãy sao chép liên kết này:',
    shareLevel: 'Tôi vừa lên {name} trên Magestican Studios. Trò chơi miễn phí, không cần tải về:',
    shareTrophy: 'Tôi vừa giành cúp “{name}” trên Magestican Studios. Trò chơi miễn phí, không cần tải về:',
    shareBadge: 'Tôi vừa nhận huy hiệu “{name}” trên Magestican Studios. Trò chơi miễn phí, không cần tải về:',
    grandTour: 'Chơi đủ mọi trò', firstRated: 'Thắng ván xếp hạng đầu tiên', rated: 'Điểm xếp hạng {n}', season: 'Hoàn thành mùa {n}',
    firstWin: '{game}, thắng lần đầu', tenWins: '{game}, mười lần thắng', mastered: '{game}, thành thạo',
    tiers: tiers('Phổ thông', 'Ít gặp', 'Hiếm', 'Huyền thoại'),
    ranks: ranks('Học việc', 'Thợ lành nghề', 'Nghệ nhân', 'Bậc thầy', 'Đại kiện tướng', 'Huyền thoại Magestican'),
    badges: badges(
      'Bước đầu tiên', 'Thêm ván nữa', 'Khắp nông trại', 'Người chăn bò', 'Tay thợ nông trại', 'Chủ trang trại', 'Huyền thoại nhà kho',
      'Ba ngày liền', 'Một tuần liền', 'Một tháng ban mai', 'Trăm ngày', 'Khách quen', 'Luôn có mặt', 'Như người nhà',
      'Dạo quanh nông trại', 'Vé cả mùa', 'Hướng dẫn viên', 'Tròn một tuần', 'Tròn trăm ngày', 'Tròn một năm',
      'Nhà thám hiểm', 'Nhà sưu tầm', 'Đa tài', 'Cú đêm', 'Đông vui', 'Kỳ phùng địch thủ', 'Bạn cuối tuần'),
  },
  zh: {
    level: '等级 {n}', trophy: '奖杯：{name}', badge: '徽章：{name}', rating: '{game} 等级分 {r}',
    more: '还有 {n} 枚徽章', seeAll: '都在你的个人页里', share: '分享', copied: '链接已复制', copy: '复制这个链接：',
    shareLevel: '我在 Magestican Studios 升到了“{name}”。免费游戏，不用下载：',
    shareTrophy: '我在 Magestican Studios 拿到了奖杯“{name}”。免费游戏，不用下载：',
    shareBadge: '我在 Magestican Studios 拿到了徽章“{name}”。免费游戏，不用下载：',
    grandTour: '玩遍所有游戏', firstRated: '排位赛首胜', rated: '等级分 {n}', season: '第 {n} 赛季完成',
    firstWin: '{game} 首胜', tenWins: '{game} 十胜', mastered: '{game} 精通',
    tiers: tiers('普通', '少见', '稀有', '传说'),
    ranks: ranks('学徒', '熟手', '匠人', '名家', '特级大师', 'Magestican 传奇'),
    badges: badges(
      '第一步', '再来一局', '农场走一圈', '赶牛人', '牧场帮手', '牧场主', '谷仓传奇',
      '连续三天', '连续一周', '一个月的早晨', '连续一百天', '常客', '天天见', '像一家人',
      '农场游览', '季票', '农场导游', '相识一周', '相识百日', '一周年',
      '探险家', '收藏家', '多面手', '夜猫子', '好人缘', '老对手', '周末玩家'),
  },
});


export function toastWords(lang) {
  
  if (/^zh-(hant|tw|hk|mo)\b/i.test(lang ?? '')) return TOAST_WORDS.en;
  const code = String(lang ?? '').toLowerCase().split('-')[0];
  return Object.hasOwn(TOAST_WORDS, code) ? TOAST_WORDS[code] : TOAST_WORDS.en;
}
