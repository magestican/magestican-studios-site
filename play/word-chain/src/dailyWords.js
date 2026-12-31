










const list = (s) => Object.freeze(s.split('|').map((w) => w.trim()));


export const FOLLOWERS = Object.freeze({ ko: 25, en: 25, es: 25, pt: 25, ja: 25, tl: 13, id: 12, vi: 3, zh: 15 });

export const DAILY_WORDS = Object.freeze({
  ko: list(`
    눈보라|일기|소나무|기지개|바구니|봄비|번개|거미|고등어|보조개|가수|머리|기자|공장|농부|수도|청소기|윷놀이|달팽이|라디오|기린|개구리|목소리|숙제|할머니|가지|대나무|망아지|
    오징어|포도|종이|사자|편지|친구|바지|세탁기|버드나무|다리|대전|사다리|수영|야구|부엉이|오이|전기|상어|안경|인사|된장|거북이|할아버지|지구|안개|새우|고양이|이슬비|우유|화가|
    문어|그림자|너구리|송아지|경주|고구마|두부|자전거|나비|이불|치마|기러기|접시|국수|호수|우주|의사|개나리|잠자리|메뚜기|울타리|선풍기|딸기|별자리|도로|거실|바닷가|모자|무지개|
    이야기|생일|비행기|회사|바이올린|대구|어머니|호랑이|낙지|냉장고|바람개비|개미|불고기|부모|어부|거리|두루미|교과서|무대|언니|농구|지우개|감자|태양|나무|주전자|바나나|메아리|
    제기|과자|떡볶이|고기|계산기|보자기|운동|소나기|미소|극장|동생|파도|제주도|돋보기|오리|이마|해바라기|날개|유리|강아지|요리사|병아리|아기|누나|가방|아버지|매미|도시|시장|
    도자기|휴가|정거장|지도|선수|꼬리|냄비|고니|장미|다리미|항아리|의자|축구|여우|도토리|베개|피아노|고추장|돼지|비둘기`),
  en: list(`
    planet|orange|singer|turtle|carrot|dance|guitar|mirror|castle|forest|baker|painter|doctor|rabbit|
    farmer|basket|sheep|blanket|garden|rocket|apple|penguin|teacher|beach|tiger|flower|winter|ladder|
    sugar|tomato|music|thunder|ocean|dinner|mountain|candle|jacket|breakfast|friend|camera|dragon|
    picture|river|pepper|bread|letter|umbrella|cheese|station|butter|ticket|summer|pencil|spider|pillow|
    hammer|dolphin|elephant|coffee|kitchen|train|island|button|sweater|window|chicken|lemon|bridge|
    school|horse|market|potato|rainbow`),
  es: list(`
    nieve|zapato|fiesta|bosque|limón|nube|estrella|flor|leche|jardín|ciudad|lápiz|mar|patata|caballo|
    plaza|río|arroz|verano|puente|silla|árbol|casa|sol|pájaro|sopa|hermano|guitarra|barco|cocina|
    elefante|regalo|pera|mercado|invierno|escuela|manzana|familia|música|libro|tren|reloj|luna|gato|
    tigre|mesa|conejo|avión|plátano|fresa|espejo|uva|sombrero|puerta|lago|carta|oveja|baile|vaca|perro|
    delfín|montaña|camisa|viento|amigo|ventana|abuela|tortuga|lluvia|tomate|cielo|gallina|playa|queso|
    naranja`),
  pt: list(`
    floresta|relógio|flor|laranja|sol|espelho|jardim|escola|batata|nuvem|lápis|padaria|sorriso|cavalo|
    música|sopa|mar|trem|mercado|cadeira|árvore|casa|barco|pássaro|ovo|avião|guitarra|família|cozinha|
    queijo|coelho|pera|elefante|verão|festa|inverno|rio|camisa|uva|estrela|presente|lua|gato|tigre|mesa|
    cidade|ponte|banana|livro|chapéu|morango|neve|porta|lago|carta|ovelha|dança|vaca|cachorro|golfinho|
    montanha|sapato|vento|amigo|irmão|janela|tartaruga|chuva|tomate|céu|galinha|praia|leite|limão`),
  tl: list(`
    awit|puno|salamin|pinya|bulaklak|niyog|bintana|gatas|barko|kabayo|bituin|gagamba|pista|kusina|regalo|
    kama|mesa|aso|dahon|ina|lolo|ibon|gubat|palengke|ilaw|unan|damit|pusa|ama|sayaw|kaibigan|araw|papel|
    magsasaka|unggoy|kalabaw|anak|bundok|ilog|kanin|itlog|sibuyas|mangga|pinto|manok|baboy|paaralan|
    bangka|lola|daan|tubig|kumot|payong|hangin|buwan|pagong|bayan|tulay|guro|bola|paruparo|sapatos|dagat|
    simbahan|doktor|sabaw|aklat|tinapay|asukal|kapatid|damo|laro|kandila|lapis|sulat|ulan|bawang|langgam|
    orasan|silya|asin|bahay|saging|isda`),
  ja: list(`
    いしゃ|ぞう|すいか|りんご|つくえ|とけい|うま|はこ|とり|まつり|がっこう|つき|なつ|くつ|なし|ぶどう|あさひ|うし|ゆき|うみ|くま|うた|しお|たまご|くり|こま|かわ|みち|ふゆ|
    てがみ|ねこ|とうふ|えき|かぜ|あめ|はし|たぬき|きつね|いす|かさ|じてんしゃ|まど|にわ|いちご|くも|たいこ|ふね|えんぴつ|おにぎり|すし|おかし|でんしゃ|いるか|うさぎ|しま|せんせい|
    もり|さとう|おもちゃ|にじ|たこ|かめ|おちゃ|こおり|おどり|ともだち|ぼうし|かがみ|まち|いと|あき|やま|かぞく|ゆうひ|さかな|ひこうき|はな|そば|もも|くるま|ひつじ|いえ|ほし`),
  id: list(`
    hutan|boneka|roti|jalan|pintu|minuman|cerita|kereta|nanas|bulan|api|pasar|kelapa|sapi|kakek|bambu|
    keluarga|desa|susu|ayam|jendela|sepeda|pesta|gula|semangka|kepala|mainan|lampu|ibu|buku|kertas|bunga|
    makanan|sepatu|mahkota|padi|meja|kuda|angin|cermin|jembatan|guru|kota|teman|nenek|topi|kursi|awan|
    mangga|kapal|taman|hujan|bola|garam|kura|ikan|gitar|bantal|kakak|nasi`),
  vi: list(`
    cánh đồng|thầy giáo|con cá|lớp học|cửa hàng|lễ hội|cái nhà|quần áo|tàu hỏa|pháo hoa|ánh sáng|
    hoa hồng|quả bóng|sinh viên|cái bàn|hoa quả|trẻ em|giấc mơ|trường học|gió mùa|bình minh|xe máy|
    học sinh|trà đá|con gà|anh em|con mèo|ngôi nhà|công viên|mùa thu|chị em|giọng nói|cái áo|bông hoa|
    đá bóng|tàu thủy|máy bay|ông bà|mẹ con|khiêu vũ|cái bát|bữa ăn|cây cầu|trái cây|cơm nước|đàn bầu|
    con chó|giáo viên|con đường|quả cam|bức thư|cái cây|nông dân|phòng khách`),
  
  zh: list(`
    一心一意|齐心协力|鸟语花香|坚定不移|见义勇为|水落石出|五彩缤纷|全力以赴|天衣无缝|风平浪静|大开眼界|再接再厉|顺手牵羊|日新月异|
    水涨船高|聚精会神|小心翼翼|光明正大|风和日丽|自言自语|欢欣鼓舞|一鸣惊人|各式各样|喜气洋洋|同舟共济|百发百中|
    火眼金睛|推陈出新|大同小异|热火朝天|万里长城|心平气和|实事求是|画龙点睛|众志成城|春风化雨|四通八达|
    举一反三|走马观花|勇往直前|栩栩如生|千变万化|翩翩起舞|载歌载舞|谈笑风生|自强不息|集思广益|川流不息|
    大海捞针|同心协力|东张西望|三心二意|锦上添花|多才多艺|夜深人静|乐在其中|吉祥如意|尽心尽力|大吃一惊|
    心想事成|灵机一动|家喻户晓|古色古香|恍然大悟|千家万户|脱颖而出|名胜古迹`),
});
