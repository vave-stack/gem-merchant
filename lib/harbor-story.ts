import {
  canBuy,
  cardById,
  createDuel,
  duelAct,
  givePrivilege,
  makeDuelPlayer,
  prestige,
  publicDuel,
  type DuelAction,
  type DuelCard,
  type DuelGame,
} from './duel.ts';
import { duelBot } from './duel-ai.ts';

export const STORY_SAVE_KEY = 'harbor-story-v1';
export const STORY_PLAYER = 'human';
export const STORY_RIVAL = 'other';
export type StoryOfferId = 'dock' | 'court';
export type StoryChapterIndex = 0 | 1 | 2;
export type StoryStage = 'briefing' | 'playing' | 'won' | 'lost' | 'ending';
export type StoryOffer = {
  id: StoryOfferId;
  title: string;
  speaker: string;
  portrait: number;
  line: string;
  objective: string;
  perk: string;
  cost: readonly number[];
  openingGem: number;
  result: string;
};

export type StoryChapter = {
  id: 'auction' | 'customs' | 'lighthouse';
  title: string;
  location: string;
  subtitle: string;
  intro: string;
  opponent: { name: string; portrait: number; line: string };
  offers: readonly StoryOffer[];
  clue: string;
  reveal: string;
  limit: number;
  rivalPrestige: number;
  target: number;
  market: readonly number[];
};

export const STORY_CHAPTERS: readonly StoryChapter[] = [
  {
    id: 'auction',
    title: '熄灯后的拍卖',
    location: '夜市拍卖厅',
    subtitle: '追查信标的第一枚铜环',
    intro:
      '雾潮前夜，指引船队回港的信标被人拆走。拍卖师刚把它的铜环挂上柜台，竞价牌就落到了维多利亚手里。你要先做出两笔珠宝交易，才有资格查验拍品账簿。',
    opponent: {
      name: '维多利亚',
      portrait: 1,
      line: '我也在查这批货。再过几手，卖家就会把账簿带走。',
    },
    offers: [
      {
        id: 'dock',
        title: '借一条夜航线',
        speaker: '马泰奥',
        portrait: 2,
        line: '给我两颗玻璃色的探灯石。我认识装货的伙计，他会把卸货地告诉我。',
        objective: '交付 1 蓝宝石、1 翡翠',
        perk: '开局获得 1 蓝宝石，合作成果会换来船队的后续支援。',
        cost: [0, 1, 1, 0, 0, 0],
        openingGem: 1,
        result: '马泰奥把卸货人的名字写在账簿夹层。他说，码头还有不少人愿意帮忙。',
      },
      {
        id: 'court',
        title: '请一封查验令',
        speaker: '伊莎贝拉',
        portrait: 5,
        line: '按行会规矩，封签要嵌两颗石头。把印料给我，我亲自去查卖家。',
        objective: '交付 1 钻石、1 红宝石',
        perk: '开局获得 1 钻石，合作成果会换来议事厅的后续支援。',
        cost: [1, 0, 0, 1, 0, 0],
        openingGem: 0,
        result: '伊莎贝拉把查验令盖在拍卖账簿上。卸货人的签名终于可以公开取证。',
      },
    ],
    clue: '盖着盐仓印的账页',
    reveal:
      '铜环昨晚从盐仓转出，买家只留了灯塔管事的印记。维多利亚翻过自己的竞价牌，上面也是同一枚印章。',
    limit: 8,
    rivalPrestige: 8,
    target: 2,
    market: [2, 7, 12, 17, 22],
  },
  {
    id: 'customs',
    title: '盐仓的第二本账',
    location: '旧关税库',
    subtitle: '找出谁下达了拆灯的命令',
    intro:
      '账页指向封存的关税库。鉴宝师莱拉代管失物，手上有两本账，一本记载拆灯，一本记载给沉船家属的赔款。你得在查封前赢得库房工匠的信任。',
    opponent: {
      name: '莱拉',
      portrait: 3,
      line: '我会把库房交给能照顾这群人的商人。嘴上答应可不算交易。',
    },
    offers: [
      {
        id: 'dock',
        title: '请修船匠作证',
        speaker: '马泰奥',
        portrait: 2,
        line: '把这两颗补偿金送到师傅家。真正拆灯的人，我会让他自己来告诉你。',
        objective: '交付 1 红宝石、1 缟玛瑙',
        perk: '开局获得 1 缟玛瑙和蓝宝石永久折扣。',
        cost: [0, 0, 0, 1, 1, 0],
        openingGem: 4,
        result: '修船匠交出自己的工票。他奉命取走烧裂的灯芯，第二天却有人把替换品也运走了。',
      },
      {
        id: 'court',
        title: '解封赔款清单',
        speaker: '伊莎贝拉',
        portrait: 5,
        line: '我可以为库房作保。拿两颗刻印石来，账页会在巡官到场前抄送给每一家人。',
        objective: '交付 1 蓝宝石、1 翡翠',
        perk: '开局获得 1 翡翠和钻石永久折扣。',
        cost: [0, 1, 1, 0, 0, 0],
        openingGem: 2,
        result: '抄件发到了沉船家属手里。你从对账日期看出，替换灯芯在拆灯前就被挪用了。',
      },
    ],
    clue: '灯芯的维修工票',
    reveal:
      '拆走破损灯芯是为了防火。把备件卖掉的人想让夜航船队接受他开出的高价引水费。你得带着证据和新灯芯赶上最后一班摆渡。',
    limit: 12,
    rivalPrestige: 7,
    target: 3,
    market: [5, 10, 12, 20, 25],
  },
  {
    id: 'lighthouse',
    title: '潮汐之钟',
    location: '翡翠港灯塔',
    subtitle: '在船队进入雾区前点亮信标',
    intro:
      '大雾已经卷过外港。公爵守在塔门等管事报价。你带着账簿和工匠留下的珍珠赶到，只差一枚能把船引回来的新灯芯。',
    opponent: {
      name: '埃德蒙',
      portrait: 4,
      line: '外海还有三条船。我会给先备好灯芯的人开门，无论他手里拿着什么印。',
    },
    offers: [
      {
        id: 'dock',
        title: '把钥匙交给守夜人',
        speaker: '马泰奥',
        portrait: 2,
        line: '船队可以凑齐灯油。给我两颗磨镜用的石料，日后轮到谁值夜，就由船队自己排班。',
        objective: '交付 1 翡翠、1 钻石',
        perk: '开局获得 1 翡翠和蓝宝石永久折扣。',
        cost: [1, 0, 1, 0, 0, 0],
        openingGem: 2,
        result: '马泰奥把轮班册挂上了塔门。第一班守夜的，是当初送你上岸的老舵手。',
      },
      {
        id: 'court',
        title: '立下公开的航灯契约',
        speaker: '伊莎贝拉',
        portrait: 5,
        line: '我能保住买灯油的预算。给工匠备好固定灯架的石料，灯塔今后要公开每笔支出。',
        objective: '交付 1 红宝石、1 蓝宝石',
        perk: '开局获得 1 红宝石和钻石永久折扣。',
        cost: [0, 1, 0, 1, 0, 0],
        openingGem: 3,
        result: '新账簿放在塔门口，所有人都能抄走一份。管事卖掉备件的那笔钱是第一页。',
      },
    ],
    clue: '重新点亮的信标',
    reveal:
      '灯罩慢慢转动，第一道光掠过防波堤。外海传来六声钟响，三条船都听见了。公爵让人开门，你提着账簿走下塔阶。',
    limit: 15,
    rivalPrestige: 8,
    target: 4,
    market: [5, 10, 15, 20, 25],
  },
];

export type StoryCampaign = {
  version: 1;
  name: string;
  seed: number;
  chapter: StoryChapterIndex;
  stage: StoryStage;
  game: DuelGame | null;
  offer: StoryOfferId | null;
  completed: StoryOfferId[];
  stats: { turns: number; commissioned: boolean };
};

export const storyChapter = (campaign: StoryCampaign) => STORY_CHAPTERS[campaign.chapter];
export const storyOffer = (campaign: StoryCampaign) =>
  storyChapter(campaign).offers.find((offer) => offer.id === campaign.offer) ?? null;

export function createStoryCampaign(
  name: string,
  seed = Math.floor(Math.random() * 0xffffffff),
): StoryCampaign {
  return {
    version: 1,
    name: name.trim().slice(0, 16) || '旅行商人',
    seed: seed >>> 0,
    chapter: 0,
    stage: 'briefing',
    game: null,
    offer: null,
    completed: [],
    stats: { turns: 0, commissioned: false },
  };
}

function transferOpeningGem(game: DuelGame, seat: number, gem: number) {
  const cell = game.board.indexOf(gem);
  if (cell === -1) throw Error('战役缺少开局宝石');
  game.board[cell] = null;
  game.players[seat].tokens[gem]++;
}

function arrangeMarket(game: DuelGame, tier: number, preferred: readonly number[]) {
  preferred.forEach((id, slot) => {
    const marketSlot = game.market[tier].indexOf(id);
    const displaced = game.market[tier][slot]!;
    game.market[tier][slot] = id;
    if (marketSlot >= 0) game.market[tier][marketSlot] = displaced;
    else game.decks[tier][game.decks[tier].indexOf(id)] = displaced;
  });
}

function openWorkshop(game: DuelGame, cardId: number) {
  const { tier, color } = cardById(cardId);
  const deck = game.decks[tier];
  const slot = game.market[tier].indexOf(cardId);
  if (slot < 0) deck.splice(deck.indexOf(cardId), 1);
  else game.market[tier][slot] = deck.pop()!;
  game.deckCounts[tier] = deck.length;
  game.players[0].owned.push({ id: cardId, color: color! });
}

export function storyAllies(campaign: StoryCampaign) {
  return {
    dock: campaign.completed.filter((offer) => offer === 'dock').length,
    court: campaign.completed.filter((offer) => offer === 'court').length,
  };
}

export function startStoryChapter(campaign: StoryCampaign, offerId: StoryOfferId): StoryCampaign {
  if (campaign.stage !== 'briefing') throw Error('请先结束当前章节');
  const chapter = storyChapter(campaign);
  const offer = chapter.offers.find((offer) => offer.id === offerId);
  if (!offer) throw Error('请选择一份委托');
  const seed = (campaign.seed ^ Math.imul(campaign.chapter + 1, 0x9e3779b9)) >>> 0;
  const game = createDuel(
    [
      makeDuelPlayer(STORY_PLAYER, campaign.name),
      makeDuelPlayer(STORY_RIVAL, chapter.opponent.name, true),
    ],
    false,
    seed,
  );
  game.turn = 0;
  game.players[0].privileges = 0;
  game.players[1].privileges = 1;
  game.log = [`${campaign.name}取得先手。${chapter.opponent.name}获得一枚特权。`];
  arrangeMarket(game, 0, chapter.market);
  transferOpeningGem(game, 0, offer.openingGem);
  game.log.unshift(`${offer.speaker}为你的委托备好了一颗开局宝石。`);
  const allies = storyAllies(campaign);
  if (allies.dock) {
    transferOpeningGem(game, 0, 1);
    game.log.unshift('夜航船队送来一颗蓝宝石。');
  }
  if (allies.court) {
    givePrivilege(game, 0);
    game.log.unshift('议事厅为你保留了一枚特权。');
  }
  if (campaign.chapter > 0) {
    openWorkshop(game, offer.id === 'dock' ? 6 : 1);
    game.log.unshift(`${offer.speaker}介绍你接手一间工坊，开局已有一项永久折扣。`);
  }
  if (campaign.chapter === 2) {
    arrangeMarket(game, 1, [101, 105, 109, 117]);
    transferOpeningGem(game, 0, 5);
    transferOpeningGem(game, 1, 3);
    game.log.unshift('灯塔工匠为你留了一颗珍珠，埃德蒙获得了一颗红宝石。');
  }
  return { ...campaign, game, offer: offerId, stage: 'playing' };
}

export function storyCommission(campaign: StoryCampaign) {
  const offer = storyOffer(campaign);
  const game = campaign.game;
  const fulfilled = campaign.stats.commissioned;
  const onTurn =
    game?.status === 'playing' &&
    game.phase === 'main' &&
    game.players[game.turn].id === STORY_PLAYER;
  const enough = !!game && !!offer && offer.cost.every((n, i) => n <= game.players[0].tokens[i]);
  return {
    cost: offer?.cost ?? [],
    fulfilled,
    available: campaign.stage === 'playing' && onTurn && enough && !fulfilled,
    reason: fulfilled
      ? '委托已交付'
      : !onTurn
        ? '在你的主要行动前交付'
        : enough
          ? '交付后获得一枚特权，仍可执行主要行动'
          : '持有全部指定宝石后即可交付，黄金不能替代',
  };
}

export function fulfillStoryCommission(campaign: StoryCampaign): StoryCampaign {
  const commission = storyCommission(campaign);
  if (!commission.available || !campaign.game) throw Error(commission.reason);
  const game = structuredClone(campaign.game);
  commission.cost.forEach((n, gem) => {
    game.players[0].tokens[gem] -= n;
    for (let i = 0; i < n; i++) game.bag.push(gem);
  });
  givePrivilege(game, 0);
  game.log = [`${storyOffer(campaign)!.speaker}收下了委托的石料。`, ...game.log].slice(0, 50);
  return { ...campaign, game, stats: { ...campaign.stats, commissioned: true } };
}

export function storyObjectives(campaign: StoryCampaign) {
  const player = campaign.game?.players[0];
  const { target } = storyChapter(campaign);
  const objective =
    campaign.chapter === 0
      ? { label: '购买珠宝卡', current: player?.owned.length ?? 0, target }
      : { label: '累计声望', current: player ? prestige(player) : 0, target };
  const commission = {
    label: '交付选定委托',
    current: Number(campaign.stats.commissioned),
    target: 1,
  };
  if (campaign.chapter < 2) return [objective, commission];
  return [
    objective,
    {
      label: '购买Ⅱ级或Ⅲ级珠宝',
      current: player?.owned.filter(({ id }) => cardById(id).tier >= 1).length ?? 0,
      target: 1,
    },
    commission,
  ];
}

function finishChapter(campaign: StoryCampaign, won: boolean, reason: string): StoryCampaign {
  const game = campaign.game!;
  game.status = 'finished';
  game.phase = 'finished';
  game.winner = won ? STORY_PLAYER : STORY_RIVAL;
  game.winReason = reason;
  return {
    ...campaign,
    stage: won ? 'won' : 'lost',
    completed: won ? [...campaign.completed, campaign.offer!] : campaign.completed,
  };
}

export function storyAct(
  campaign: StoryCampaign,
  playerId: string,
  action: DuelAction,
): StoryCampaign {
  if (campaign.stage !== 'playing' || !campaign.game) throw Error('战役章节尚未开始');
  const game = duelAct(campaign.game, playerId, action);
  const next = { ...campaign, game };
  if (game.turnNumber === campaign.game.turnNumber && game.status !== 'finished') return next;
  const chapter = storyChapter(campaign);
  if (playerId === STORY_PLAYER) {
    next.stats = { ...next.stats, turns: next.stats.turns + 1 };
    if (action.type === 'surrender') return finishChapter(next, false, '你离开了这场交易。');
    if (storyObjectives(next).every(({ current, target }) => current >= target)) {
      return finishChapter(next, true, `找到线索：${chapter.clue}`);
    }
    if (next.stats.turns >= chapter.limit)
      return finishChapter(next, false, '期限已到，委托未能完成。');
    if (game.status === 'finished') {
      // The chapter requires its own objectives. Continue after the standard game's score threshold.
      game.log.shift();
      game.status = 'playing';
      game.winner = null;
      game.winReason = null;
      game.phase = 'main';
      game.turn = game.extraTurn ? 0 : 1;
      game.extraTurn = false;
      game.refilled = false;
      game.turnNumber++;
    }
  } else if (game.status === 'finished' || prestige(game.players[1]) >= chapter.rivalPrestige) {
    return finishChapter(next, false, `${chapter.opponent.name}已抢先谈妥交易。`);
  }
  return next;
}

export function storyBot(campaign: StoryCampaign): DuelAction {
  if (campaign.stage !== 'playing' || !campaign.game || campaign.game.turn !== 1) {
    throw Error('尚未轮到对手');
  }
  const view = publicDuel(campaign.game, STORY_RIVAL);
  const action = duelBot(view);
  if (action.type !== 'buy') return action;
  const rival = view.players[1];
  const affordable = [...view.market.flat(), ...rival.reserved]
    .filter((id): id is number => id !== null)
    .map(cardById)
    .filter((card) => canBuy(rival, card));
  const scoring = (card: DuelCard) => {
    const common = card.points * 3 + card.bonus + Number(card.power === 'turn');
    if (campaign.chapter === 0) return common + card.bonus * 2;
    if (campaign.chapter === 1)
      return common + Number(card.power === 'gem' || card.power === 'privilege') * 2;
    return common + card.crowns * 2;
  };
  affordable.sort((a, b) => scoring(b) - scoring(a));
  return { type: 'buy', id: affordable[0]?.id ?? action.id };
}

export function retryStoryChapter(campaign: StoryCampaign): StoryCampaign {
  if (campaign.stage !== 'lost' && campaign.stage !== 'playing') throw Error('本章不能重开');
  return {
    ...campaign,
    stage: 'briefing',
    game: null,
    offer: null,
    stats: { turns: 0, commissioned: false },
  };
}

export function nextStoryChapter(campaign: StoryCampaign): StoryCampaign {
  if (campaign.stage !== 'won') throw Error('请先完成本章目标');
  if (campaign.chapter === 2) return { ...campaign, stage: 'ending' };
  const chapter = campaign.chapter === 0 ? 1 : 2;
  return {
    ...campaign,
    chapter,
    stage: 'briefing',
    game: null,
    offer: null,
    stats: { turns: 0, commissioned: false },
  };
}

export function storyEnding(campaign: StoryCampaign): { title: string; text: string } | null {
  if (campaign.stage !== 'ending') return null;
  const { dock, court } = storyAllies(campaign);
  if (dock > 0 && court > 0) {
    return {
      title: '双印守灯',
      text: '马泰奥和伊莎贝拉在同一页契约上落印。夜航船队负责轮值，议事厅公开支出。两个月后，外港的渔船也能查到账目，灯塔门前多了一张给晚归船员留的长椅。',
    };
  }
  if (dock === 3) {
    return {
      title: '守夜人的长明灯',
      text: '钥匙在船队值更时轮流交接。每当灯亮，岸边就有人问今天轮到谁。马泰奥把你第一次交付的蓝宝石镶进值更册的铜扣，算是给港口那晚记一笔。',
    };
  }
  return {
    title: '开在塔门口的账簿',
    text: '议事厅从航灯契约里划出常年预算，账本放在灯塔门前。伊莎贝拉邀当年签收赔款的人来审第一笔灯油。你再回港时，银行家正和渔夫一起抄账。',
  };
}
