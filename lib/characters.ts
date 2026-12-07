import { gems, modes, type Game, type Player } from './game.ts';

export type Character = {
  name: string;
  title: string;
  personality: string;
  bio: string;
  quote: string;
  /** Cell index in the shared 4-column × 2-row character atlas. */
  portrait: number;
};

export const merchants: readonly Character[] = [
  {
    name: '洛伦佐',
    title: '翡翠港的新星',
    personality: '热情 · 敢于冒险',
    bio: '从码头学徒起家的年轻商人。随身带着一本空白账簿，打算把自己的名字写进商会史。',
    quote: '我的第一座宫殿，就从这颗宝石开始。',
    portrait: 0,
  },
  {
    name: '维多利亚',
    title: '蔷薇商会掌柜',
    personality: '沉着 · 精于布局',
    bio: '常在午茶还没凉时谈妥一笔大生意。她总能记住每块宝石的价格，也记得每位对手的习惯。',
    quote: '别急，好生意值得多看一眼。',
    portrait: 1,
  },
  {
    name: '马泰奥',
    title: '蓝帆商队领队',
    personality: '爽朗 · 老练务实',
    bio: '走过三座海港的老商旅。收藏航海图、冷笑话，以及别人没注意到的好矿场。',
    quote: '风向会变，装满的货舱总不会错。',
    portrait: 2,
  },
  {
    name: '莱拉',
    title: '金砂集市鉴宝师',
    personality: '机敏 · 爱开玩笑',
    bio: '能从一盘原石里挑出最亮的那颗。她说自己的秘诀是眼力，集市上的人却更佩服她的耐心。',
    quote: '这颗归我。放心，我会给它一个好价钱。',
    portrait: 3,
  },
];

export const nobles: readonly Character[] = [
  {
    name: '埃德蒙',
    title: '翡翠公爵',
    personality: '严谨 · 欣赏远见',
    bio: '翡翠港的老赞助人。比起一时的奢华，他更看重能长期经营的商会。',
    quote: '让我看到你的根基，声望自然会来。',
    portrait: 4,
  },
  {
    name: '伊莎贝拉',
    title: '蔷薇女爵',
    personality: '优雅 · 眼光独到',
    bio: '为晚宴寻找独一无二的珠宝，也为有胆识的商人送上第一封推荐信。',
    quote: '好珠宝让人回头，好商人让人记住。',
    portrait: 5,
  },
  {
    name: '奥雷利奥',
    title: '琥珀侯爵',
    personality: '风趣 · 偏爱匠心',
    bio: '热衷钟表、琥珀和意想不到的交易。常说自己只来看看，却总是最后离开拍卖厅。',
    quote: '我只来看看……除非你有值得赞助的工坊。',
    portrait: 6,
  },
];

type Scene =
  | 'opening'
  | 'turn'
  | 'waiting'
  | 'buy'
  | 'reserve'
  | 'take'
  | 'exchange'
  | 'rest'
  | 'noble'
  | 'full'
  | 'close'
  | 'win'
  | 'lose';

const lines: readonly Record<Scene, readonly string[]>[] = [
  {
    opening: ['今天的目标：让账簿多记一座矿场！', '翡翠港，准备迎接一位新商人吧。'],
    turn: [
      '先看宝石，再看机会。我要出手了。',
      '这次，买下一点属于自己的未来。',
      '我的帝国，正在一颗一颗地长大。',
    ],
    waiting: ['让我看看下一座矿场在哪里……', '别小看这本小账簿，迟早会写满的。'],
    buy: ['成交！给我的商会再挂一块招牌。', '又一座！我得把地图画大一点了。'],
    reserve: ['这座先替我留着，我很快回来。', '先盖个印章：未来属于我。'],
    take: ['收好了。每颗宝石都有用武之地。', '听见了吗？这是梦想装进口袋的声音。'],
    exchange: ['换个颜色，说不定就是新机会。'],
    rest: ['休息一回合，眼睛可没离开市场。'],
    noble: ['公爵的推荐信？快放进我的好盒子！', '从码头到贵族厅堂，我做到了。'],
    full: ['口袋快装不下了，该让宝石变成矿场了。'],
    close: ['离桂冠只差最后几步，稳住！'],
    win: ['我的名字，终于写进商会史了！'],
    lose: ['这页记下经验。下一页，继续冒险！'],
  },
  {
    opening: ['茶已经泡好，账也准备算清楚了。', '欢迎入席。愿我们都能做成好生意。'],
    turn: [
      '让我算算……这一笔，很合适。',
      '价格写在牌上，机会藏在顺序里。',
      '先铺好路，再走进宫殿。',
    ],
    waiting: ['不急，我的茶还温着。', '我喜欢看市场，也喜欢看人。'],
    buy: ['成交。这笔投资，我很满意。', '再添一座工坊，生意会自己长起来。'],
    reserve: ['请贴上我的名字，谢谢。', '有些机会，需要先留个座位。'],
    take: ['货已点清，一颗不少。', '先备齐原料，再谈一桩漂亮的生意。'],
    exchange: ['换得刚刚好，省下一次等待。'],
    rest: ['这一回合，我选择看清楚。'],
    noble: ['承蒙赏识。蔷薇商会不会辜负这份信任。'],
    full: ['宝石袋满了，账上该多一份产业了。'],
    close: ['最后几笔账，更要算得仔细。'],
    win: ['账目清楚，胜负也清楚。合作愉快。'],
    lose: ['精彩的一局。下次午茶时，再请教。'],
  },
  {
    opening: ['货船靠岸了，今天做点大生意！', '宝石、好天气，还有值得较量的对手。齐了！'],
    turn: ['风向不错，蓝帆商队准备启航。', '老规矩：先看货，再谈价。', '海上要看风，桌上要看牌。'],
    waiting: ['这点等待，比海上的无风天短多了。', '我见过更凶的浪，不过这桌生意也不简单。'],
    buy: ['拿下！这回不用漂洋过海去找货了。', '好矿场，就像好船，越早有越好。'],
    reserve: ['先系上缆绳，这座矿场跑不了。', '给我留好，商队马上回来提货。'],
    take: ['装货！小心，别让宝石滚进甲板缝里。', '货舱又沉了一点，我喜欢这个声音。'],
    exchange: ['你要的我有，我要的你有。好买卖！'],
    rest: ['收一收帆，等下一阵好风。'],
    noble: ['侯爵来信了？这可比顺风还让人高兴。'],
    full: ['货舱满了！该卸货换座矿场了。'],
    close: ['已经看得见胜利的港口了。'],
    win: ['满载而归！今晚我请大家喝一杯。'],
    lose: ['这趟学到不少。下次再扬帆！'],
  },
  {
    opening: ['眼睛擦亮，好东西可不等人。', '今天的集市很热闹，我已经看中了几件。'],
    turn: [
      '让我瞧瞧，哪颗宝石在对我眨眼？',
      '好眼力，再加一点点耐心。',
      '别看我在笑，我可一直在算。',
    ],
    waiting: ['慢慢挑，我顺便看看你的眼光。', '如果宝石会说话，我猜它们都想跟我走。'],
    buy: ['看吧，我就说它值得这个价。', '成交！这回是眼光赚了钱。'],
    reserve: ['漂亮的东西，要先放进自己的盒子里。', '这张我先订了，免得一会儿舍不得。'],
    take: ['叮、叮、叮。今天听起来很顺利。', '一颗给眼光，一颗给耐心，还有一颗给运气。'],
    exchange: ['两颗换一颗？合适的颜色，值得。'],
    rest: ['眨眨眼，歇一歇。机会还在桌上。'],
    noble: ['贵族也认可我的眼光，看来不是自夸！'],
    full: ['口袋在抗议了，该给宝石找座工坊。'],
    close: ['桂冠很好看，应该会很衬我的头巾。'],
    win: ['我早说过，眼光很重要。还有一点好运气！'],
    lose: ['这次你挑得更准。下次集市见！'],
  },
];

/** Cosmetic progression only: no bonuses or changes to game rules. */
export function getMerchantTitle(player: Player): string {
  if (player.p >= 15) return '传奇宝石商';
  if (player.p >= 10) return '商会领袖';
  if (player.p >= 5) return '珠宝行家';
  if (player.b.reduce((sum, n) => sum + n, 0) >= 3) return '工坊掌柜';
  if (player.b.some((n) => n > 0)) return '新晋店主';
  return '旅行商人';
}

/** Stable cosmetic dialogue: never consumes randomness or mutates the shared game. */
export function getCharacterLine(game: Game, seat: number): string {
  const player = game.players[seat];
  if (!player) return '商会的大门，为每一位有远见的商人敞开。';

  const index = ((seat % merchants.length) + merchants.length) % merchants.length;
  const voice = lines[index];
  let scene: Scene = 'waiting';

  if (game.status === 'waiting') return merchants[index].quote;
  if (game.status === 'finished') {
    scene = game.winner === player.id ? 'win' : 'lose';
  } else if (seat === game.turn) {
    if (player.p >= modes[game.mode].goal - 3) scene = 'close';
    else if (player.g.reduce((sum, n) => sum + n, 0) >= 9) scene = 'full';
    else if (game.round === 1 && player.b.every((n) => n === 0)) scene = 'opening';
    else if (game.mode === 'guild' && game.round % 3 === 1) {
      return `${gems[game.event]}行情正好，这回可以少付一颗。`;
    } else scene = 'turn';
  } else {
    // The most recent action belongs to the previous seat. Names are only used
    // to remove the log prefix, so player-entered words cannot trigger a scene.
    const previousSeat = (game.turn - 1 + game.players.length) % game.players.length;
    if (seat === previousSeat) {
      const latest = game.log[0]?.startsWith('新行情：') ? game.log[1] : game.log[0];
      const prefix = `${player.name} `;
      const action = latest?.startsWith(prefix) ? latest.slice(prefix.length) : '';
      if (action.includes('获得贵族赞助')) scene = 'noble';
      else if (action.startsWith('购入 ')) scene = 'buy';
      else if (action.startsWith('预留了 ')) scene = 'reserve';
      else if (action.startsWith('收取了 ')) scene = 'take';
      else if (action.startsWith('完成了宝石交换')) scene = 'exchange';
      else if (action.startsWith('选择休整')) scene = 'rest';
    }
  }

  const options = voice[scene];
  const variation = game.round + game.seq + seat + player.b.reduce((sum, n) => sum + n, 0);
  return options[variation % options.length];
}
