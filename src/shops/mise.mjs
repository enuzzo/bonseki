// Indexed by the persistent, one-based shop type. The same selection
// drives the floor plan, the light sources and all printed matter.
export const letters = [
  [
    "居酒屋 花月",
    "焼鳥 こまち",
    "焼鳥",
    "居酒屋",
    "SUMIBI",
    ["ねぎま", "つくね", "手羽先", "生ビール"],
  ],
  [
    "青空電器",
    "ミライ無線",
    "電器",
    "修理",
    "RADIO",
    ["ケーブル", "電池", "ライト", "ラジオ"],
  ],
  [
    "珈琲 月灯り",
    "純喫茶 なぎ",
    "珈琲",
    "喫茶",
    "KISSA",
    ["珈琲", "紅茶", "トースト", "ミルク"],
  ],
  [
    "雨音レコード",
    "星屑音盤",
    "レコード",
    "音楽",
    "VINYL",
    ["新譜", "中古盤", "ジャズ", "試聴"],
  ],
  [
    "らーめん 潮",
    "中華そば 朔",
    "ラーメン",
    "中華そば",
    "RAMEN",
    ["醤油", "餃子", "味噌", "半炒飯"],
  ],
  [
    "日和カメラ",
    "銀河写真店",
    "写真",
    "カメラ",
    "PHOTO",
    ["フィルム", "現像", "写真", "プリント"],
  ],
  [
    "コンビニ 晴",
    "ミニマート",
    "夜市",
    "食品",
    "OPEN 24H",
    ["お弁当", "飲み物", "おでん", "雑誌"],
  ],
  [
    "ゲーム 彗星",
    "電脳遊戯場",
    "ゲーム",
    "遊戯場",
    "ARCADE",
    ["パズル", "ダンス", "カード", "メダル"],
  ],
];
export const accents = [
  [0xff3d27, 0xff7846],
  [0x37edff, 0x65a1ff],
  [0xffb351, 0xff6945],
  [0xff48b4, 0x72efff],
  [0xff4924, 0xe74146],
  [0xffda90, 0x749fff],
  [0x56ffbc, 0x13bcd9],
  [0xf84abc, 0x6856ff],
];

// The last row of the sign sheet. The arcade's third style uses its
// dedicated claw-machine artwork, so the final cell is for cabinets.
export const extraNames = [
  "酒場 風鈴",
  "電気工房",
  "豆と月",
  "音盤 青雨",
  "麺処 茜",
  "朝日写真館",
  "青葉マート",
];
// One more row for lettering that belongs to no shop: the festival lantern.
export const festival = { cell: 88, words: "桜まつり" };
export const kanbanRows = 12;
// Each family has a daytime enamel and ink, a contrasting trim, then
// the two colours its light deposits on the architecture and pavement.
// Sign and spill come from the same press run, even on a return wall.
export const signInks = [
  [
    ["#be2032", "#ffe9c9", "#ecab54", 0xff4828, 0xff884a],
    ["#fff0c8", "#511d24", "#c31d29", 0xffb35d, 0xff5132],
    ["#3d1c24", "#ffcb81", "#ff3528", 0xff7c4c, 0xff473f],
  ],
  [
    ["#5bdbff", "#081f51", "#1469ca", 0x58ddff, 0x446aff],
    ["#192a72", "#e2f6ff", "#ff5e40", 0x739aff, 0xd65aca],
    ["#9be3ff", "#0f3061", "#2463d7", 0x3fc7ff, 0x3679f6],
  ],
  [
    ["#0b433d", "#ffe1a0", "#e79546", 0xffb15c, 0x4abfa0],
    ["#ffe2ac", "#3b241d", "#bd3521", 0xffc079, 0xff8052],
    ["#6e212c", "#ffe4ac", "#efbd70", 0xff9659, 0xff754e],
  ],
  [
    ["#6e1947", "#ffdaba", "#ff684d", 0xff7650, 0xff458a],
    ["#201535", "#ff60bd", "#85dfff", 0xff5eb5, 0x72dfff],
    ["#321333", "#ff76ce", "#68e5fc", ...accents[3]],
  ],
  [
    ["#ab1223", "#fff0d9", "#f6c355", 0xff4526, 0xff9055],
    ["#e8372a", "#fff1bd", "#fece71", 0xff912d, 0xff4030],
    ["#fff0cd", "#611523", "#d82527", 0xffb054, 0xff4841],
  ],
  [
    ["#ffe6ad", "#141c3b", "#cb392d", 0xffca7a, 0xff6a43],
    ["#132853", "#ffedca", "#f9af33", 0xffca73, 0x689fff],
    ["#ffca69", "#18243d", "#d52929", 0xffbd63, 0xff744b],
  ],
  [
    ["#7deecc", "#072a40", "#0e907a", 0x5cfaba, 0x59dff5],
    ["#095e51", "#fffcdb", "#fdb238", 0x3beaac, 0xffb854],
    ["#70ffcf", "#10324d", "#04978b", 0x54f0c1, 0x359eff],
  ],
  [
    ["#2d0b38", "#ff489f", "#643daa", 0xff44a7, 0x6856ff],
    ["#280d47", "#ba8aff", "#ff4ac2", 0xb36eff, 0xf944af],
  ],
];
