import { DUEL_CARDS, ROYALS, type DuelCard, type Power } from './duel-cards.ts';
export { DUEL_CARDS, ROYALS };
export type { DuelCard };
export const GEM_NAMES = ['钻石', '蓝宝石', '翡翠', '红宝石', '缟玛瑙', '珍珠', '黄金'];
export const GEM_COLORS = [
  '#e8edf0',
  '#68baff',
  '#53d5a7',
  '#ff8190',
  '#9b98b5',
  '#ffd5ed',
  '#f3c56a',
];
export const SPIRAL = [
  12, 17, 16, 11, 6, 7, 8, 13, 18, 23, 22, 21, 20, 15, 10, 5, 0, 1, 2, 3, 4, 9, 14, 19, 24,
];
export type DuelPlayer = {
  id: string;
  name: string;
  bot?: boolean;
  ready: boolean;
  tokens: number[];
  owned: { id: number; color: number }[];
  reserved: number[];
  royals: number[];
  privileges: number;
};
export type Effect =
  | { kind: 'color'; id: number }
  | { kind: 'gem'; color: number }
  | { kind: 'steal' }
  | { kind: 'royal' };
export type Phase =
  | 'main'
  | 'reserve'
  | 'color'
  | 'gem'
  | 'steal'
  | 'royal'
  | 'discard'
  | 'finished';
export type DuelGame = {
  version: 1;
  status: 'waiting' | 'playing' | 'finished';
  players: DuelPlayer[];
  turn: number;
  turnNumber: number;
  board: (number | null)[];
  bag: number[];
  decks: number[][];
  deckCounts: number[];
  market: (number | null)[][];
  royals: number[];
  privilegePool: number;
  phase: Phase;
  effects: Effect[];
  refilled: boolean;
  extraTurn: boolean;
  rng: number;
  log: string[];
  winner: string | null;
  winReason: string | null;
};
export type DuelAction =
  | { type: 'gather'; cells: number[] }
  | { type: 'privilege'; cell: number }
  | { type: 'refill' }
  | { type: 'gold'; cell: number }
  | { type: 'reserve'; id?: number; tier?: number }
  | { type: 'buy'; id: number; payment?: number[] }
  | { type: 'color'; color: number }
  | { type: 'gem'; cell: number }
  | { type: 'steal'; color: number }
  | { type: 'royal'; id: number }
  | { type: 'discard'; tokens: number[] }
  | { type: 'surrender' };
export const makeDuelPlayer = (id: string, name: string, bot = false): DuelPlayer => ({
  id,
  name: name.trim().slice(0, 16) || '旅行商人',
  bot,
  ready: bot,
  tokens: Array(7).fill(0),
  owned: [],
  reserved: [],
  royals: [],
  privileges: 0,
});
export const cardById = (id: number): DuelCard => {
  const c = DUEL_CARDS.find((c) => c.id === id);
  if (!c) throw Error('卡牌不存在');
  return c;
};
export const tokenTotal = (p: DuelPlayer) => p.tokens.reduce((a, b) => a + b, 0);
export function bonuses(p: DuelPlayer) {
  const b = Array(5).fill(0);
  p.owned.forEach((o) => {
    if (o.color >= 0) b[o.color] += cardById(o.id).bonus;
  });
  return b as number[];
}
export function prestige(p: DuelPlayer) {
  return (
    p.owned.reduce((n, o) => n + cardById(o.id).points, 0) +
    p.royals.reduce((n, id) => n + ROYALS.find((r) => r.id === id)!.points, 0)
  );
}
export function crowns(p: DuelPlayer) {
  return p.owned.reduce((n, o) => n + cardById(o.id).crowns, 0);
}
export function colorScores(p: DuelPlayer) {
  const a = Array(5).fill(0);
  p.owned.forEach((o) => {
    if (o.color >= 0) a[o.color] += cardById(o.id).points;
  });
  return a as number[];
}
export function price(p: DuelPlayer, c: DuelCard) {
  const b = bonuses(p);
  return c.cost.map((n, i) => Math.max(0, n - (i < 5 ? b[i] : 0)));
}
export function defaultPayment(p: DuelPlayer, c: DuelCard) {
  const due = price(p, c),
    paid = due.map((n, i) => Math.min(n, p.tokens[i]));
  return [...paid, due.reduce((n, v, i) => n + v - paid[i], 0)];
}
export function canBuy(p: DuelPlayer, c: DuelCard) {
  return (!c.wild || bonuses(p).some((n) => n > 0)) && defaultPayment(p, c)[6] <= p.tokens[6];
}
function random(s: DuelGame) {
  s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0;
  return s.rng / 4294967296;
}
function shuffle<T>(s: DuelGame, a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random(s) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function log(s: DuelGame, message: string) {
  s.log.unshift(message);
  s.log = s.log.slice(0, 50);
}
export function createDuel(
  players: DuelPlayer[],
  waiting = false,
  seed = Math.floor(Math.random() * 0xffffffff),
): DuelGame {
  const s: DuelGame = {
    version: 1,
    status: 'waiting',
    players: structuredClone(players),
    turn: 0,
    turnNumber: 1,
    board: Array(25).fill(null),
    bag: [],
    decks: [[], [], []],
    deckCounts: [30, 24, 13],
    market: [Array(5).fill(null), Array(4).fill(null), Array(3).fill(null)],
    royals: ROYALS.map((r) => r.id),
    privilegePool: 3,
    phase: 'main',
    effects: [],
    refilled: false,
    extraTurn: false,
    rng: seed,
    log: [],
    winner: null,
    winReason: null,
  };
  if (!waiting) startDuel(s);
  return s;
}
export function startDuel(s: DuelGame) {
  if (s.status !== 'waiting' || s.players.length !== 2) throw Error('标准对决需要两位玩家');
  s.decks = [0, 1, 2].map((t) =>
    shuffle(
      s,
      DUEL_CARDS.filter((c) => c.tier === t).map((c) => c.id),
    ),
  );
  s.market.forEach((row, t) => row.forEach((_, i) => (row[i] = draw(s, t))));
  s.bag = [...Array.from({ length: 20 }, (_, i) => Math.floor(i / 4)), 5, 5, 6, 6, 6];
  fill(s);
  s.turn = Math.floor(random(s) * 2);
  s.players[1 - s.turn].privileges = 1;
  s.privilegePool = 2;
  s.status = 'playing';
  log(s, `${s.players[s.turn].name}先手，对手获得一枚特权。`);
}
function draw(s: DuelGame, tier: number) {
  const id = s.decks[tier].pop() ?? null;
  s.deckCounts[tier] = s.decks[tier].length;
  return id;
}
function fill(s: DuelGame) {
  shuffle(s, s.bag);
  for (const i of SPIRAL) if (s.board[i] === null && s.bag.length) s.board[i] = s.bag.pop()!;
}
export function isDuelLine(board: (number | null)[], cells: number[]) {
  if (
    !Array.isArray(cells) ||
    cells.length < 1 ||
    cells.length > 3 ||
    new Set(cells).size !== cells.length ||
    cells.some(
      (i) =>
        !Number.isInteger(i) ||
        i < 0 ||
        i >= 25 ||
        board[i] === null ||
        board[i] === undefined ||
        board[i] === 6,
    )
  )
    return false;
  const a = [...cells].sort((a, b) => a - b);
  if (a.length === 1) return true;
  const dr = Math.floor(a[1] / 5) - Math.floor(a[0] / 5),
    dc = (a[1] % 5) - (a[0] % 5);
  return (
    Math.abs(dr) <= 1 &&
    Math.abs(dc) <= 1 &&
    (dr !== 0 || dc !== 0) &&
    a.every(
      (v, i) =>
        Math.floor(v / 5) === Math.floor(a[0] / 5) + dr * i && v % 5 === (a[0] % 5) + dc * i,
    )
  );
}
export function duelLines(s: DuelGame) {
  const lines: number[][] = [];
  for (let i = 0; i < 25; i++)
    for (const [dr, dc] of [
      [0, 1],
      [1, 0],
      [1, 1],
      [1, -1],
    ]) {
      const a: number[] = [];
      for (let n = 0; n < 3; n++) {
        const r = Math.floor(i / 5) + dr * n,
          c = (i % 5) + dc * n;
        if (r < 0 || r > 4 || c < 0 || c > 4) break;
        a.push(r * 5 + c);
        if (!isDuelLine(s.board, a)) break;
        lines.push([...a]);
      }
    }
  return lines;
}
export function givePrivilege(s: DuelGame, seat: number) {
  const p = s.players[seat];
  if (p.privileges === 3) return;
  if (s.privilegePool > 0) s.privilegePool--;
  else {
    const other = s.players[1 - seat];
    if (other.privileges < 1) return;
    other.privileges--;
  }
  p.privileges++;
}
function takeCell(s: DuelGame, p: DuelPlayer, i: number, allowed: (c: number) => boolean) {
  if (!Number.isInteger(i) || i < 0 || i >= 25 || s.board[i] === null || !allowed(s.board[i]!))
    throw Error('这颗宝石不能用于当前动作');
  const c = s.board[i]!;
  p.tokens[c]++;
  s.board[i] = null;
  return c;
}
function removeCard(s: DuelGame, p: DuelPlayer, id: number) {
  const r = p.reserved.indexOf(id);
  if (r >= 0) {
    p.reserved.splice(r, 1);
    return;
  }
  for (let t = 0; t < 3; t++) {
    const i = s.market[t].indexOf(id);
    if (i >= 0) {
      s.market[t][i] = null;
      return;
    }
  }
  throw Error('这张卡已不在市场或你的预留中');
}
function queuePower(s: DuelGame, power: Power, color: number) {
  if (power === 'turn') s.extraTurn = true;
  else if (power === 'privilege') givePrivilege(s, s.turn);
  else if (power === 'gem') s.effects.push({ kind: 'gem', color });
  else if (power === 'steal') s.effects.push({ kind: 'steal' });
}
function royalDue(s: DuelGame) {
  const p = s.players[s.turn];
  return Math.min(2, Math.floor(crowns(p) / 3)) - p.royals.length;
}
function victory(p: DuelPlayer) {
  if (prestige(p) >= 20) return '声望达到 20';
  if (crowns(p) >= 10) return '皇冠达到 10';
  const c = colorScores(p).findIndex((n) => n >= 10);
  return c >= 0 ? `${GEM_NAMES[c]}单色声望达到 10` : null;
}
function endTurn(s: DuelGame) {
  s.market.forEach((row, t) =>
    row.forEach((id, i) => {
      if (id === null) row[i] = draw(s, t);
    }),
  );
  const p = s.players[s.turn],
    reason = victory(p);
  if (reason) {
    s.status = 'finished';
    s.phase = 'finished';
    s.winner = p.id;
    s.winReason = reason;
    log(s, `${p.name}获胜：${reason}。`);
    return;
  }
  if (!s.extraTurn) s.turn = 1 - s.turn;
  else log(s, `${p.name}获得额外回合。`);
  s.extraTurn = false;
  s.refilled = false;
  s.phase = 'main';
  s.turnNumber++;
}
function settle(s: DuelGame) {
  while (s.effects.length) {
    const effect = s.effects[0];
    if (effect.kind === 'gem' && !s.board.includes(effect.color)) {
      s.effects.shift();
      continue;
    }
    if (effect.kind === 'steal' && !s.players[1 - s.turn].tokens.slice(0, 6).some((n) => n > 0)) {
      s.effects.shift();
      continue;
    }
    s.phase = effect.kind;
    return;
  }
  if (royalDue(s) > 0 && s.royals.length) {
    s.effects.push({ kind: 'royal' });
    s.phase = 'royal';
    return;
  }
  if (tokenTotal(s.players[s.turn]) > 10) {
    s.phase = 'discard';
    return;
  }
  endTurn(s);
}
export function duelAct(input: DuelGame, pid: string, a: DuelAction): DuelGame {
  const s = structuredClone(input),
    p = s.players[s.turn];
  if (s.status !== 'playing') throw Error('对局尚未开始或已结束');
  if (!p || p.id !== pid) throw Error('还未轮到你');
  if (!a || typeof a.type !== 'string') throw Error('无效操作');
  if (a.type === 'surrender') {
    s.status = 'finished';
    s.phase = 'finished';
    s.winner = s.players[1 - s.turn].id;
    s.winReason = '对手认输';
    log(s, `${p.name}认输。`);
    return s;
  }
  if (s.phase === 'main') {
    if (a.type === 'privilege') {
      if (s.refilled) throw Error('补充棋盘后不能再使用特权');
      if (p.privileges < 1) throw Error('没有可用特权');
      const c = takeCell(s, p, a.cell, (c) => c !== 6);
      p.privileges--;
      s.privilegePool++;
      log(s, `${p.name}用特权拿取${GEM_NAMES[c]}。`);
      return s;
    }
    if (a.type === 'refill') {
      if (s.refilled || !s.bag.length) throw Error('本回合不能补充棋盘，或袋中没有宝石');
      fill(s);
      s.refilled = true;
      givePrivilege(s, 1 - s.turn);
      log(s, `${p.name}补充棋盘，对手获得一枚特权。`);
      return s;
    }
    if (a.type === 'gather') {
      if (!isDuelLine(s.board, a.cells)) throw Error('请选择连续横、竖或斜线上的 1–3 颗非黄金筹码');
      const picked = a.cells.map((i) => takeCell(s, p, i, (c) => c !== 6));
      if (
        (picked.length === 3 && new Set(picked).size === 1) ||
        picked.filter((c) => c === 5).length === 2
      ) {
        givePrivilege(s, 1 - s.turn);
        log(s, '拿取三颗同色或两颗珍珠，对手获得一枚特权。');
      }
      log(s, `${p.name}拿取${picked.map((c) => GEM_NAMES[c]).join('、')}。`);
      settle(s);
      return s;
    }
    if (a.type === 'gold') {
      if (p.reserved.length >= 3) throw Error('预留已达三张');
      if (!s.market.flat().some((id) => id !== null) && !s.deckCounts.some((n) => n > 0))
        throw Error('没有可预留卡牌');
      takeCell(s, p, a.cell, (c) => c === 6);
      s.phase = 'reserve';
      log(s, `${p.name}拿取黄金，正在选择预留卡牌。`);
      return s;
    }
    if (a.type === 'buy') {
      const c = cardById(a.id);
      if (!s.market.flat().includes(a.id) && !p.reserved.includes(a.id))
        throw Error('不能购买这张卡');
      if (!canBuy(p, c))
        throw Error(
          c.wild && !bonuses(p).some((n) => n > 0) ? '变色卡需要已有一种永久折扣' : '宝石不足',
        );
      const paid = a.payment ?? defaultPayment(p, c),
        due = price(p, c);
      if (
        !Array.isArray(paid) ||
        paid.length !== 7 ||
        paid.some(
          (n, i) => !Number.isInteger(n) || n < 0 || n > p.tokens[i] || (i < 6 && n > due[i]),
        ) ||
        paid[6] !== due.reduce((n, v, i) => n + v - paid[i], 0)
      )
        throw Error('支付组合无效');
      paid.forEach((n, i) => {
        p.tokens[i] -= n;
        s.bag.push(...Array(n).fill(i));
      });
      removeCard(s, p, c.id);
      if (c.wild) s.effects.push({ kind: 'color', id: c.id });
      else {
        p.owned.push({ id: c.id, color: c.color ?? -1 });
        queuePower(s, c.power, c.color ?? -1);
      }
      log(
        s,
        `${p.name}购买了${c.color === null ? (c.wild ? '变色' : '珍藏') : GEM_NAMES[c.color]}珠宝（${c.points}声望）。`,
      );
      settle(s);
      return s;
    }
    throw Error('请选取宝石、拿黄金预留，或购买卡牌');
  }
  if (s.phase === 'reserve' && a.type === 'reserve') {
    let id: number | null = null;
    if (a.tier !== undefined) {
      if (!Number.isInteger(a.tier) || a.tier < 0 || a.tier > 2 || !s.decks[a.tier].length)
        throw Error('这叠牌已抽完');
      id = draw(s, a.tier);
    } else if (Number.isInteger(a.id) && s.market.flat().includes(a.id!)) {
      id = a.id!;
      removeCard(s, p, id);
    } else throw Error('请选择市场卡或非空牌库');
    p.reserved.push(id!);
    log(s, `${p.name}预留了一张${a.tier !== undefined ? '牌库顶' : '市场'}卡。`);
    settle(s);
    return s;
  }
  const effect = s.effects[0];
  if (s.phase === 'color' && a.type === 'color' && effect?.kind === 'color') {
    if (!Number.isInteger(a.color) || a.color < 0 || a.color > 4 || bonuses(p)[a.color] < 1)
      throw Error('只能复制已有折扣的颜色');
    p.owned.push({ id: effect.id, color: a.color });
    s.effects.shift();
    queuePower(s, cardById(effect.id).power, a.color);
    log(s, `${p.name}将变色卡归入${GEM_NAMES[a.color]}。`);
    settle(s);
    return s;
  }
  if (s.phase === 'gem' && a.type === 'gem' && effect?.kind === 'gem') {
    takeCell(s, p, a.cell, (c) => c === effect.color);
    s.effects.shift();
    log(s, `${p.name}通过卡牌能力拿取${GEM_NAMES[effect.color]}。`);
    settle(s);
    return s;
  }
  if (s.phase === 'steal' && a.type === 'steal') {
    const q = s.players[1 - s.turn];
    if (!Number.isInteger(a.color) || a.color < 0 || a.color > 5 || q.tokens[a.color] < 1)
      throw Error('只能拿取对手持有的非黄金筹码');
    q.tokens[a.color]--;
    p.tokens[a.color]++;
    s.effects.shift();
    log(s, `${p.name}从对手处拿取${GEM_NAMES[a.color]}。`);
    settle(s);
    return s;
  }
  if (s.phase === 'royal' && a.type === 'royal') {
    if (!s.royals.includes(a.id)) throw Error('这位王室成员已被领取');
    const royal = ROYALS.find((r) => r.id === a.id)!;
    s.royals = s.royals.filter((id) => id !== a.id);
    p.royals.push(a.id);
    s.effects.shift();
    queuePower(s, royal.power, -1);
    log(s, `${p.name}获得${royal.name}支持，声望 +${royal.points}。`);
    settle(s);
    return s;
  }
  if (s.phase === 'discard' && a.type === 'discard') {
    const n = tokenTotal(p) - 10;
    if (
      !Array.isArray(a.tokens) ||
      a.tokens.length !== 7 ||
      a.tokens.some((x, i) => !Number.isInteger(x) || x < 0 || x > p.tokens[i]) ||
      a.tokens.reduce((a, b) => a + b, 0) !== n
    )
      throw Error(`请选择退回 ${n} 颗筹码`);
    a.tokens.forEach((x, i) => {
      p.tokens[i] -= x;
      s.bag.push(...Array(x).fill(i));
    });
    log(s, `${p.name}退回${n}颗筹码，持有量恢复为 10。`);
    endTurn(s);
    return s;
  }
  throw Error('请先完成当前卡牌效果或回合步骤');
}
export function publicDuel(s: DuelGame, pid: string): DuelGame {
  const view = structuredClone(s);
  view.decks = [[], [], []];
  view.rng = 0;
  view.bag = [...view.bag].sort((a, b) => a - b);
  view.players.forEach((p) => {
    if (p.id !== pid) p.reserved = p.reserved.map(() => -1);
  });
  return view;
}
export const phaseHint = (s: DuelGame) =>
  ({
    main: '收取宝石、购买卡牌，或拿取黄金预留',
    reserve: '已拿取黄金：选择市场卡，或点击牌库盲留',
    color: '为变色卡选择一种已有的永久折扣',
    gem: '卡牌奖励：从棋盘拿一颗对应颜色宝石',
    steal: '卡牌能力：拿取对手一颗宝石或珍珠',
    royal: '皇冠达标：选择一位王室成员',
    discard: `持有超过 10 颗，请退回 ${tokenTotal(s.players[s.turn]) - 10} 颗`,
    finished: '对局结束',
  })[s.phase];
