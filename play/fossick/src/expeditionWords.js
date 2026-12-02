



const words = (title, finds, shelf, sub, none, sell, buy, one, many, coin1, coinN, owned, left, sure, full, hintStick, hintFuse, kept, hintNear, names, notes) => Object.freeze({
  shop: Object.freeze({ title, finds, shelf, sub, none, sell, buy, held: [one, many], coins: [coin1, coinN], owned, left, sure, full, hintStick, hintFuse, kept, hintNear }),
  tools: Object.freeze(names), toolNotes: Object.freeze(notes),
});

export const EXPEDITION_WORDS = Object.freeze({
  es: words('El comerciante', 'Tus hallazgos', 'Herramientas', 'Cada tesoro que liberas es tuyo, para guardarlo o venderlo.', 'Todavía no hay nada que vender. Libera un tesoro y aparecerá aquí.',
    'Vender por {n}', 'Comprar por {n}', '{n} guardado', '{n} guardados', '{n} moneda', '{n} monedas', 'Ya es tuyo', '{n} de {total}', 'Es el único que tienes. Pulsa otra vez para venderlo.', 'No puedes llevar más cartuchos.',
    'Los cubos marcados saltarán. Toca otra vez para encender la mecha.', 'La mecha arde. Pulsa Dinamita para apagarla.', '{name} está entre tus hallazgos', 'Demasiado cerca del tesoro para un cartucho. Usa el pico.',
    { chisel: 'Cincel ancho', saw: 'Sierra', drill: 'Taladro', hammer: 'Maza', dynamite: 'Dinamita' },
    { chisel: 'Cuatro cubos en cuadrado', saw: 'Cinco cubos en línea', drill: 'Cuatro de fondo, y se detiene en el tesoro', hammer: 'Nueve cubos, y sacude el bloque', dynamite: 'Abre camino hacia lo profundo' }),
  pt: words('O negociante', 'Seus achados', 'Ferramentas', 'Cada tesouro que você liberta é seu, para guardar ou vender.', 'Nada para vender ainda. Liberte um tesouro e ele aparece aqui.',
    'Vender por {n}', 'Comprar por {n}', '{n} guardado', '{n} guardados', '{n} moeda', '{n} moedas', 'Já é seu', '{n} de {total}', 'É o único que você tem. Aperte de novo para vender.', 'Você não consegue levar mais bananas.',
    'Os cubos marcados vão voar. Toque de novo para acender o pavio.', 'O pavio está aceso. Aperte Dinamite para apagar.', '{name} está entre seus achados', 'Perto demais do tesouro para uma banana. Use a picareta.',
    { chisel: 'Cinzel largo', saw: 'Serra', drill: 'Broca', hammer: 'Marrão', dynamite: 'Dinamite' },
    { chisel: 'Quatro cubos em quadrado', saw: 'Cinco cubos em linha', drill: 'Quatro de fundo, e para no tesouro', hammer: 'Nove cubos, e sacode o bloco', dynamite: 'Abre caminho até o fundo' }),
  tl: words('Ang mamimili', 'Mga nahanap mo', 'Mga kasangkapan', 'Sa iyo ang bawat kayamanang napalaya mo, itago o ibenta.', 'Wala pang maibebenta. Magpalaya ng kayamanan at lalabas ito rito.',
    'Ibenta sa {n}', 'Bilhin sa {n}', '{n} hawak', '{n} hawak', '{n} barya', '{n} barya', 'Sa iyo na', '{n} sa {total}', 'Iisa na lang iyan. Pindutin ulit para ibenta.', 'Hindi mo na kayang magdala ng higit pa.',
    'Mawawala ang mga may markang kubo. Pindutin ulit para sindihan ang mitsa.', 'May sindi ang mitsa. Pindutin ang Dinamita para patayin.', 'Nasa mga nahanap mo na ang {name}', 'Masyadong malapit sa kayamanan para sa dinamita. Gamitin ang piko.',
    { chisel: 'Malapad na pait', saw: 'Lagari', drill: 'Barena', hammer: 'Maso ng minero', dynamite: 'Dinamita' },
    { chisel: 'Apat na kubo, parisukat', saw: 'Limang kubo, isang hanay', drill: 'Apat ang lalim, hihinto sa kayamanan', hammer: 'Siyam na kubo, inaalog ang bloke', dynamite: 'Daan papunta sa kailaliman' }),
  ja: words('買い取り屋', '見つけたもの', '道具', '掘り出した宝物はあなたのもの。取っておいても、売ってもかまいません。', 'まだ売るものがありません。宝物を掘り出すとここに並びます。',
    '{n}で売る', '{n}で買う', '{n}個', '{n}個', '{n}コイン', '{n}コイン', '持っています', '{n}/{total}', '最後の一つです。売るならもう一度押してください。', 'これ以上は持てません。',
    '印のついたキューブが飛びます。もう一度タップで点火。', '導火線に火がつきました。ダイナマイトを押すと消えます。', '{name}が手元に加わりました', '宝物に近すぎて使えません。つるはしで掘りましょう。',
    { chisel: '幅広のみ', saw: 'のこぎり', drill: 'ドリル', hammer: '大槌', dynamite: 'ダイナマイト' },
    { chisel: '四角く4個', saw: '一列に5個', drill: '奥へ4個、宝物で止まる', hammer: '9個まとめて、強く揺れる', dynamite: '奥深くへ道をあける' }),
  ko: words('매입상', '찾은 것들', '도구', '꺼낸 보물은 모두 당신 것입니다. 간직하거나 팔 수 있어요.', '아직 팔 것이 없어요. 보물을 꺼내면 여기에 놓입니다.',
    '{n}에 팔기', '{n}에 사기', '{n}개', '{n}개', '동전 {n}개', '동전 {n}개', '이미 있어요', '{n}/{total}', '하나뿐이에요. 팔려면 한 번 더 누르세요.', '더는 들 수 없어요.',
    '표시된 큐브가 날아갑니다. 한 번 더 누르면 불을 붙입니다.', '도화선이 타고 있어요. 다이너마이트를 누르면 꺼집니다.', '{name}, 찾은 것에 추가', '보물과 너무 가까워 쓸 수 없어요. 곡괭이를 쓰세요.',
    { chisel: '넓은 끌', saw: '톱', drill: '드릴', hammer: '큰 망치', dynamite: '다이너마이트' },
    { chisel: '네모로 네 개', saw: '한 줄로 다섯 개', drill: '안으로 네 개, 보물에서 멈춤', hammer: '아홉 개, 크게 흔들림', dynamite: '깊은 곳까지 길을 냄' }),
  id: words('Pedagang', 'Temuanmu', 'Alat', 'Setiap harta yang kamu bebaskan milikmu, untuk disimpan atau dijual.', 'Belum ada yang bisa dijual. Bebaskan harta dan ia muncul di sini.',
    'Jual seharga {n}', 'Beli seharga {n}', '{n} disimpan', '{n} disimpan', '{n} koin', '{n} koin', 'Milikmu', '{n} dari {total}', 'Itu satu-satunya. Tekan lagi untuk menjualnya.', 'Kamu tidak bisa membawa lebih banyak.',
    'Kubus bertanda akan terlempar. Ketuk lagi untuk menyalakan sumbu.', 'Sumbu menyala. Tekan Dinamit untuk memadamkannya.', '{name} masuk ke temuanmu', 'Terlalu dekat dengan harta untuk dinamit. Pakai beliung.',
    { chisel: 'Pahat lebar', saw: 'Gergaji', drill: 'Bor', hammer: 'Palu besar', dynamite: 'Dinamit' },
    { chisel: 'Empat kubus persegi', saw: 'Lima kubus sebaris', drill: 'Empat ke dalam, berhenti di harta', hammer: 'Sembilan kubus, balok terguncang', dynamite: 'Membuka jalan ke dalam' }),
  vi: words('Người mua', 'Những thứ bạn tìm được', 'Dụng cụ', 'Báu vật bạn giải thoát là của bạn, giữ lại hay bán đều được.', 'Chưa có gì để bán. Giải thoát một báu vật và nó sẽ ở đây.',
    'Bán {n}', 'Mua {n}', '{n} cái', '{n} cái', '{n} xu', '{n} xu', 'Đã có', '{n}/{total}', 'Chỉ còn một cái. Nhấn lần nữa để bán.', 'Bạn không mang thêm được nữa.',
    'Các khối được đánh dấu sẽ văng ra. Chạm lần nữa để châm ngòi.', 'Ngòi đang cháy. Nhấn Thuốc nổ để dập.', '{name} đã vào bộ sưu tập của bạn', 'Quá gần báu vật để dùng thuốc nổ. Hãy dùng cuốc.',
    { chisel: 'Đục rộng', saw: 'Cưa', drill: 'Khoan', hammer: 'Búa tạ', dynamite: 'Thuốc nổ' },
    { chisel: 'Bốn khối vuông', saw: 'Năm khối một hàng', drill: 'Sâu bốn khối, dừng ở báu vật', hammer: 'Chín khối, rung cả tảng', dynamite: 'Mở đường vào sâu' }),
});
