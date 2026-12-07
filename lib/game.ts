export const gems = ['翡翠', '蓝宝石', '红宝石', '紫水晶', '琥珀', '金币'];
export const colors = ['#42c6a0', '#66aeef', '#ef7587', '#b399e7', '#e6b563', '#e5d192'];
export const modes = {
  classic: { name: '经典商战', goal: 15, sub: '深思熟虑，步步为营', time: '20–35 分钟' },
  quick: { name: '快速对决', goal: 10, sub: '丰厚起手，极速争冠', time: '10–15 分钟' },
  guild: { name: '商会风云', goal: 18, sub: '把握行情，赢得贵族青睐', time: '25–40 分钟' },
};
export type Mode = keyof typeof modes;
export type Card = { id: number; c: number; t: number; p: number; cost: number[] };
export type Player = {
  id: string;
  name: string;
  g: number[];
  b: number[];
  p: number;
  reserved: Card[];
  ready: boolean;
  bot?: boolean;
};
export type Game = {
  mode: Mode;
  players: Player[];
  bank: number[];
  board?: (number | null)[];
  refilled?: boolean;
  cards: Card[];
  turn: number;
  round: number;
  seq: number;
  status: 'waiting' | 'playing' | 'finished';
  winner: string | null;
  log: string[];
  nobles: { c: number; claimed: string | null }[];
  event: number;
  seed: number;
};
export type Action =
  | { type: 'gather'; cells: number[] }
  | { type: 'refill' }
  | { type: 'take'; ids: number[] }
  | { type: 'buy' | 'reserve'; id: number; cell?: number }
  | { type: 'exchange'; from: number; to: number }
  | { type: 'pass' }
  | { type: 'surrender' };
export function player(id: string, name: string, bot = false): Player {
  return {
    id,
    name,
    g: [0, 0, 0, 0, 0, 0],
    b: [0, 0, 0, 0, 0],
    p: 0,
    reserved: [],
    ready: bot,
    bot,
  };
}
function rand(s: Game) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return s.seed / 4294967296;
}
function card(s: Game, t: number): Card {
  const c = Math.floor(rand(s) * 5),
    cost = [0, 0, 0, 0, 0];
  for (let i = 0; i < [4, 7, 11][t]; i++) cost[Math.floor(rand(s) * 5)]++;
  return {
    id: ++s.seq,
    c,
    t,
    p: t === 0 ? (cost.some((x) => x >= 3) ? 1 : 0) : t === 1 ? 2 : 4,
    cost,
  };
}
export function createGame(mode: Mode, players: Player[], waiting = false): Game {
  const s: Game = {
    mode,
    players,
    bank: [7, 7, 7, 7, 7, 5],
    cards: [],
    turn: 0,
    round: 1,
    seq: 0,
    status: waiting ? 'waiting' : 'playing',
    winner: null,
    log: ['翡翠港商会开市。'],
    nobles: [
      { c: 0, claimed: null },
      { c: 2, claimed: null },
      { c: 4, claimed: null },
    ],
    event: 0,
    seed: Math.floor(Math.random() * 4294967296),
  };
  s.cards = Array.from({ length: 12 }, (_, i) => card(s, 2 - Math.floor(i / 4)));
  if (!waiting) start(s);
  return s;
}
export function start(s: Game) {
  if (s.players.length < 2) throw Error('至少需要两位商人');
  s.status = 'playing';
  if (s.mode === 'quick')
    s.players.forEach((p) => {
      p.g = [1, 1, 1, 1, 1, 0];
      s.bank = s.bank.map((v, i) => v - (i < 5 ? 1 : 0));
    });
  ensureBoard(s);
}

// Bank counts include tokens on the board; the remainder is the return bag.
export const spiral = [
  12, 13, 18, 17, 16, 11, 6, 7, 8, 9, 14, 19, 24, 23, 22, 21, 20, 15, 10, 5, 0, 1, 2, 3, 4,
];
export function boardFor(s: Game): (number | null)[] {
  if (s.board) return s.board;
  const copy = structuredClone(s);
  ensureBoard(copy);
  return copy.board!;
}
export function bagCounts(s: Game) {
  const counts = [...s.bank];
  for (const c of s.board || []) if (c !== null) counts[c]--;
  return counts;
}
function fillBoard(s: Game) {
  const bag = bagCounts(s).flatMap((n, c) => Array(Math.max(0, n)).fill(c) as number[]);
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(rand(s) * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  for (const i of spiral) if (s.board![i] === null && bag.length) s.board![i] = bag.pop()!;
}
export function ensureBoard(s: Game) {
  if (s.board) return;
  s.board = Array(25).fill(null);
  fillBoard(s);
  s.refilled = false;
}
export function isBoardLine(board: (number | null)[], cells: number[]) {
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
        board[i] === 5,
    )
  )
    return false;
  const sorted = [...cells].sort((a, b) => a - b);
  if (sorted.length === 1) return true;
  const dr = Math.floor(sorted[1] / 5) - Math.floor(sorted[0] / 5),
    dc = (sorted[1] % 5) - (sorted[0] % 5);
  return (
    Math.abs(dr) <= 1 &&
    Math.abs(dc) <= 1 &&
    (dr !== 0 || dc !== 0) &&
    sorted.every(
      (v, i) =>
        Math.floor(v / 5) === Math.floor(sorted[0] / 5) + i * dr &&
        v % 5 === (sorted[0] % 5) + i * dc,
    )
  );
}
export function legalBoardLines(s: Game) {
  const board = boardFor(s),
    lines: number[][] = [];
  for (let i = 0; i < 25; i++)
    for (const [dr, dc] of [
      [0, 1],
      [1, 0],
      [1, 1],
      [1, -1],
    ]) {
      const cells: number[] = [];
      for (let n = 0; n < 3; n++) {
        const r = Math.floor(i / 5) + n * dr,
          c = (i % 5) + n * dc;
        if (r < 0 || r > 4 || c < 0 || c > 4) break;
        cells.push(r * 5 + c);
        if (!isBoardLine(board, cells)) break;
        lines.push([...cells]);
      }
    }
  return lines;
}
export function canRefill(s: Game) {
  return (
    !s.refilled &&
    boardFor(s).includes(null) &&
    bagCounts({ ...s, board: boardFor(s) }).some((n) => n > 0)
  );
}

export const total = (p: Player) => p.g.reduce((a, b) => a + b, 0);
export function cost(s: Game, p: Player, c: Card) {
  return c.cost.map((v, i) =>
    Math.max(0, v - p.b[i] - (s.mode === 'guild' && s.event === i ? 1 : 0)),
  );
}
export function affordable(s: Game, p: Player, c: Card) {
  return cost(s, p, c).reduce((n, v, i) => n + Math.max(0, v - p.g[i]), 0) <= p.g[5];
}
export function act(input: Game, pid: string, a: Action): Game {
  const s = structuredClone(input),
    p = s.players[s.turn];
  if (s.status !== 'playing') throw Error('对局尚未开始或已经结束');
  if (p.id !== pid) throw Error('请等待你的回合');
  ensureBoard(s);
  let msg = '';
  if (a.type === 'refill') {
    if (!canRefill(s)) throw Error('本回合不能补充棋盘，或宝石袋已空');
    fillBoard(s);
    s.refilled = true;
    s.log.unshift(p.name + ' 补充了宝石棋盘');
    s.log = s.log.slice(0, 30);
    return s;
  }
  if (a.type === 'gather') {
    if (!isBoardLine(s.board!, a.cells))
      throw Error('请选择连续横线、竖线或斜线上的 1–3 颗宝石；不能跨空格或金币');
    if (total(p) + a.cells.length > 10) throw Error('宝石袋上限为 10，请先购买或交换');
    const picked = a.cells.map((i) => s.board![i]!);
    for (const i of a.cells) {
      const c = s.board![i]!;
      s.bank[c]--;
      p.g[c]++;
      s.board![i] = null;
    }
    msg = '收取了 ' + picked.map((i) => gems[i]).join('、');
  } else if (a.type === 'take') {
    throw Error('选取规则已更新，请刷新并从棋盘选取宝石');
  } else if (a.type === 'buy' || a.type === 'reserve') {
    let k = s.cards.findIndex((c) => c.id === a.id),
      r = p.reserved.findIndex((c) => c.id === a.id),
      c = k >= 0 ? s.cards[k] : p.reserved[r];
    if (!c) throw Error('这张卡牌已不在市场');
    if (a.type === 'reserve') {
      if (k < 0 || p.reserved.length >= 3) throw Error('最多预留三张市场卡牌');
      const gold = a.cell ?? s.board!.indexOf(5);
      if (!Number.isInteger(gold) || gold < 0 || s.board![gold] !== 5)
        throw Error('棋盘上没有可用金币，不能预留');
      if (total(p) >= 10) throw Error('宝石袋已满，请先购买或交换');
      p.reserved.push(c);
      p.g[5]++;
      s.bank[5]--;
      s.board![gold] = null;
      msg = '预留了 ' + gems[c.c] + '矿场';
    } else {
      if (!affordable(s, p, c)) throw Error('宝石不足');
      cost(s, p, c).forEach((v, i) => {
        const n = Math.min(v, p.g[i]);
        p.g[i] -= n;
        s.bank[i] += n;
        p.g[5] -= v - n;
        s.bank[5] += v - n;
      });
      p.b[c.c]++;
      p.p += c.p;
      if (r >= 0) p.reserved.splice(r, 1);
      msg = '购入 ' + gems[c.c] + '矿场，声望 +' + c.p;
    }
    if (k >= 0) s.cards[k] = card(s, c.t);
  } else if (a.type === 'exchange') {
    if (
      !Number.isInteger(a.from) ||
      !Number.isInteger(a.to) ||
      a.from < 0 ||
      a.from > 4 ||
      a.to < 0 ||
      a.to > 4 ||
      a.from === a.to ||
      p.g[a.from] < 2 ||
      s.bank[a.to] < 1
    )
      throw Error('交换需要两颗同色宝石，换取另一种宝石');
    const spot = s.board!.indexOf(a.to);
    if (spot < 0) throw Error('棋盘上没有这种宝石，请先补充棋盘');
    p.g[a.from] -= 2;
    s.bank[a.from] += 2;
    p.g[a.to]++;
    s.bank[a.to]--;
    s.board![spot] = null;
    msg = '完成了宝石交换';
  } else if (a.type === 'surrender') {
    s.status = 'finished';
    s.winner = s.players.filter((x) => x.id !== pid).sort((a, b) => b.p - a.p)[0].id;
    msg = '退出了本局，领先的对手获胜';
  } else if (a.type === 'pass') {
    msg = '选择休整，跳过回合';
  } else throw Error('无效行动');
  const noble = s.nobles.find((n) => !n.claimed && p.b[n.c] >= 3 && p.b[(n.c + 1) % 5] >= 3);
  if (noble && a.type === 'buy') {
    noble.claimed = pid;
    p.p += 3;
    msg += '，获得贵族赞助 +3';
  }
  s.log.unshift(p.name + ' ' + msg);
  s.log = s.log.slice(0, 30);
  if (p.p >= modes[s.mode].goal) {
    s.status = 'finished';
    s.winner = pid;
  }
  s.refilled = false;
  s.turn = (s.turn + 1) % s.players.length;
  if (s.turn === 0) {
    s.round++;
    if (s.mode === 'guild' && s.round % 3 === 1) {
      s.event = (s.event + 1) % 5;
      s.log.unshift('新行情：' + gems[s.event] + '费用额外减 1');
    }
  }
  return s;
}
export function botAction(s: Game): Action {
  const p = s.players[s.turn],
    all = [...s.cards, ...p.reserved],
    buys = all
      .filter((c) => affordable(s, p, c))
      .sort(
        (a, b) =>
          b.p * 3 +
          2 -
          cost(s, p, b).reduce((a, b) => a + b, 0) * 0.15 -
          (a.p * 3 + 2 - cost(s, p, a).reduce((a, b) => a + b, 0) * 0.15),
      );
  if (buys.length) return { type: 'buy', id: buys[0].id };
  const target = all
    .slice()
    .sort(
      (a, b) =>
        cost(s, p, a).reduce((n, v, i) => n + Math.max(0, v - p.g[i]), 0) -
        cost(s, p, b).reduce((n, v, i) => n + Math.max(0, v - p.g[i]), 0),
    )[0];
  const needed = cost(s, p, target)
    .map((v, i) => ({ i, n: v - p.g[i] }))
    .sort((a, b) => b.n - a.n);
  if (total(p) < 10) {
    const board = boardFor(s);
    const options = legalBoardLines(s).filter((c) => c.length <= 10 - total(p));
    const score = (cells: number[]) => {
      const picked = [0, 0, 0, 0, 0];
      cells.forEach((i) => picked[board[i]!]++);
      return picked.reduce(
        (n, v, c) => n + Math.min(v, Math.max(0, needed.find((x) => x.i === c)!.n)) * 4 + v * 0.1,
        0,
      );
    };
    options.sort((a, b) => score(b) - score(a));
    if (canRefill(s) && (!options.length || options[0].length < 3)) return { type: 'refill' };
    if (options.length) return { type: 'gather', cells: options[0] };
  }
  const from = p.g.findIndex((n, i) => i < 5 && n >= 2 && needed.find((x) => x.i === i)!.n < 0),
    to = needed.find((x) => x.n > 0 && boardFor(s).includes(x.i) && x.i !== from);
  if (from >= 0 && to) return { type: 'exchange', from, to: to.i };
  if (
    p.reserved.length < 3 &&
    total(p) < 10 &&
    boardFor(s).includes(5) &&
    s.cards.some((c) => c.id === target.id)
  )
    return { type: 'reserve', id: target.id };
  const fallback = p.g.findIndex((n, i) => i < 5 && n >= 2);
  const dest = needed.find((x) => x.i !== fallback && boardFor(s).includes(x.i));
  if (fallback >= 0 && dest) return { type: 'exchange', from: fallback, to: dest.i };
  if (canRefill(s)) return { type: 'refill' };
  return { type: 'pass' };
}
