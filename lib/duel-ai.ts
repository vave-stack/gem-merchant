import {
  cardById,
  canBuy,
  bonuses,
  price,
  duelLines,
  colorScores,
  crowns,
  tokenTotal,
  ROYALS,
  type DuelGame,
  type DuelAction,
} from './duel.ts';
export function duelBot(s: DuelGame): DuelAction {
  const p = s.players[s.turn],
    q = s.players[1 - s.turn],
    b = bonuses(p),
    scores = colorScores(p);
  const available = [
    ...s.market.flat().filter((id): id is number => id !== null),
    ...p.reserved.filter((id) => id > 0),
  ];
  const value = (id: number) => {
    const c = cardById(id);
    return (
      c.points * 3 +
      c.crowns * (crowns(p) >= 6 ? 3 : 2.5) +
      (c.color === null
        ? 0
        : c.bonus * (2.2 / (1 + b[c.color] * 0.28)) + scores[c.color] * c.points * 0.2) +
      (c.power === 'turn' ? 3 : c.power ? 1.5 : 0)
    );
  };
  const missing = (id: number) => {
    const due = price(p, cardById(id));
    return Math.max(0, due.reduce((n, v, i) => n + Math.max(0, v - p.tokens[i]), 0) - p.tokens[6]);
  };
  const target = [...available].sort((a, b) => missing(a) - missing(b) || value(b) - value(a))[0];
  const need =
    target === undefined
      ? Array(6).fill(1)
      : price(p, cardById(target)).map((n, i) => Math.max(0, n - p.tokens[i]));
  if (s.phase === 'color') {
    const choices = b
      .map((n, i) => ({ n, i }))
      .filter((x) => x.n > 0)
      .sort((a, z) => scores[z.i] * 2 + 1 / (1 + z.n) - (scores[a.i] * 2 + 1 / (1 + a.n)));
    return { type: 'color', color: choices[0].i };
  }
  if (s.phase === 'gem') {
    const effect = s.effects[0];
    return {
      type: 'gem',
      cell: s.board.findIndex((c) => effect.kind === 'gem' && c === effect.color),
    };
  }
  if (s.phase === 'steal') {
    const c = q.tokens
      .slice(0, 6)
      .map((n, i) => ({ n, i, v: need[i] * 3 + (i === 5 ? 2 : 0) }))
      .filter((x) => x.n > 0)
      .sort((a, b) => b.v - a.v)[0];
    return { type: 'steal', color: c.i };
  }
  if (s.phase === 'royal') {
    const id = [...s.royals].sort((a, b) => {
      const v = (id: number) => {
        const r = ROYALS.find((x) => x.id === id)!;
        return r.points * 3 + (r.power === 'turn' ? 3 : r.power ? 1 : 0);
      };
      return v(b) - v(a);
    })[0];
    return { type: 'royal', id };
  }
  if (s.phase === 'reserve') {
    const id = [...available]
      .filter((id) => s.market.flat().includes(id))
      .sort((a, b) => missing(a) - missing(b) || value(b) - value(a))[0];
    return id !== undefined
      ? { type: 'reserve', id }
      : { type: 'reserve', tier: s.deckCounts.findIndex((n) => n > 0) };
  }
  if (s.phase === 'discard') {
    const keep = [...p.tokens],
      discard = Array(7).fill(0),
      due = target === undefined ? Array(6).fill(0) : price(p, cardById(target));
    for (let n = tokenTotal(p) - 10; n > 0; n--) {
      const colors = keep
        .map((count, i) => ({
          count,
          i,
          v: i === 6 ? 100 : (keep[i] <= due[i] ? 20 : 0) + (i === 5 ? 5 : 0) - keep[i] * 0.1,
        }))
        .filter((c) => c.count > 0)
        .sort((a, b) => a.v - b.v);
      const c = colors[0].i;
      keep[c]--;
      discard[c]++;
    }
    return { type: 'discard', tokens: discard };
  }
  const buys = available
    .filter((id) => canBuy(p, cardById(id)))
    .sort((a, b) => value(b) - value(a));
  if (buys.length) return { type: 'buy', id: buys[0] };
  if (!s.refilled && p.privileges > 0) {
    const spot = s.board
      .map((c, i) => ({ c, i }))
      .filter((x) => x.c !== null && x.c !== 6 && need[x.c] > 0)
      .sort((a, b) => need[b.c!] - need[a.c!])[0];
    if (spot) return { type: 'privilege', cell: spot.i };
  }
  const lines = duelLines(s);
  const lineValue = (cells: number[]) => {
    const counts = Array(6).fill(0);
    cells.forEach((i) => counts[s.board[i]!]++);
    const useful = counts.reduce((n, v, c) => n + Math.min(v, need[c]) * 4, 0);
    return useful + cells.length * 0.2 - (counts.some((n) => n === 3) || counts[5] === 2 ? 0.5 : 0);
  };
  lines.sort((a, b) => lineValue(b) - lineValue(a));
  if (!s.refilled && s.bag.length && (!lines.length || lineValue(lines[0]) < 4))
    return { type: 'refill' };
  const gold = s.board.indexOf(6);
  if (
    gold >= 0 &&
    p.reserved.length < 3 &&
    (tokenTotal(p) >= 8 || !lines.length || lineValue(lines[0]) < 4)
  )
    return { type: 'gold', cell: gold };
  if (lines.length) return { type: 'gather', cells: lines[0] };
  if (gold >= 0 && p.reserved.length < 3) return { type: 'gold', cell: gold };
  throw Error('电脑没有合法行动');
}
