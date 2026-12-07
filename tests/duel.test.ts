import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDuel,
  makeDuelPlayer,
  duelAct,
  publicDuel,
  isDuelLine,
  givePrivilege,
  DUEL_CARDS,
  cardById,
  bonuses,
  price,
  canBuy,
  prestige,
  crowns,
  colorScores,
  tokenTotal,
  type DuelGame,
  type DuelAction,
} from '../lib/duel.ts';
import { duelBot } from '../lib/duel-ai.ts';
const fresh = () => createDuel([makeDuelPlayer('a', '甲'), makeDuelPlayer('b', '乙')], false, 417);
const act = (s: DuelGame, a: DuelAction) => duelAct(s, s.players[s.turn].id, a);
function rig(id: number) {
  const s = fresh(),
    p = s.players[s.turn];
  s.market[cardById(id).tier][0] = id;
  p.tokens = [...cardById(id).cost, 0];
  return s;
}
function conservation(s: DuelGame) {
  const coins = Array(7).fill(0);
  s.board.forEach((c) => {
    if (c !== null) coins[c]++;
  });
  s.bag.forEach((c) => coins[c]++);
  s.players.forEach((p) => p.tokens.forEach((n, c) => (coins[c] += n)));
  assert.deepEqual(coins, [4, 4, 4, 4, 4, 2, 3]);
  assert.equal(s.privilegePool + s.players.reduce((n, p) => n + p.privileges, 0), 3);
  const cards = [
    ...s.decks.flat(),
    ...s.market.flat().filter((c): c is number => c !== null),
    ...s.players.flatMap((p) => [...p.reserved, ...p.owned.map((o) => o.id)]),
    ...s.effects.filter((e) => e.kind === 'color').map((e) => (e.kind === 'color' ? e.id : 0)),
  ];
  assert.equal(cards.length, 67);
  assert.equal(new Set(cards).size, 67);
  assert.deepEqual(
    s.deckCounts,
    s.decks.map((d) => d.length),
  );
}
test('fixed base inventory and finite 5/4/3 market', () => {
  const s = fresh();
  assert.deepEqual(
    [0, 1, 2].map((t) => DUEL_CARDS.filter((c) => c.tier === t).length),
    [30, 24, 13],
  );
  assert.deepEqual(
    s.market.map((x) => x.length),
    [5, 4, 3],
  );
  assert.deepEqual(s.deckCounts, [25, 20, 10]);
  assert.equal(s.players[1 - s.turn].privileges, 1);
  conservation(s);
});
test('straight contiguous line validation includes diagonal, forbids gaps/gold/wrapping', () => {
  const b = Array(25).fill(0);
  for (const cells of [[0], [0, 1, 2], [0, 5, 10], [4, 8, 12], [12, 6, 0]])
    assert.ok(isDuelLine(b, cells));
  for (const cells of [[], [0, 0], [4, 5], [0, 2], [0, 1, 6], [0, 1, 2, 3]])
    assert.ok(!isDuelLine(b, cells));
  b[1] = null;
  assert.ok(!isDuelLine(b, [0, 1, 2]));
  b[1] = 6;
  assert.ok(!isDuelLine(b, [1]));
});
test('opponent gains privilege for triple color or two pearls, pool transfers rather than creates', () => {
  for (const colors of [
    [2, 2, 2],
    [5, 5, 0],
  ]) {
    const s = fresh();
    s.board.splice(0, 3, ...colors);
    const other = 1 - s.turn,
      old = s.players[other].privileges;
    const n = act(s, { type: 'gather', cells: [0, 1, 2] });
    assert.equal(n.players[other].privileges, old + 1);
  }
  const s = fresh();
  s.privilegePool = 0;
  s.players[0].privileges = 3;
  s.players[1].privileges = 0;
  givePrivilege(s, 1);
  assert.deepEqual(
    s.players.map((p) => p.privileges),
    [2, 1],
  );
  givePrivilege(s, 1);
  givePrivilege(s, 1);
  givePrivilege(s, 1);
  assert.deepEqual(
    s.players.map((p) => p.privileges),
    [0, 3],
  );
});
test('privilege then refill then main action; no privileges after refill', () => {
  let s = fresh();
  s.players[s.turn].privileges = 1;
  const cell = s.board.findIndex((c) => c !== 6);
  s = act(s, { type: 'privilege', cell });
  assert.equal(s.phase, 'main');
  s.bag = [0];
  s = act(s, { type: 'refill' });
  assert.equal(s.refilled, true);
  s.players[s.turn].privileges = 1;
  assert.throws(
    () => act(s, { type: 'privilege', cell: s.board.findIndex((c) => c !== 6) }),
    /补充棋盘后/,
  );
  assert.throws(() => act(s, { type: 'refill' }));
});
test('gold forces reserve, finite blind draw, three card cap, hidden opponent hand', () => {
  let s = fresh();
  const seat = s.turn,
    pid = s.players[seat].id,
    other = s.players[1 - seat].id;
  const n = s.deckCounts[2];
  s = act(s, { type: 'gold', cell: s.board.indexOf(6) });
  assert.equal(s.phase, 'reserve');
  assert.throws(() => act(s, { type: 'gather', cells: [0] }));
  s = act(s, { type: 'reserve', tier: 2 });
  assert.equal(s.deckCounts[2], n - 1);
  assert.equal(s.players[seat].reserved.length, 1);
  assert.ok(publicDuel(s, pid).players[seat].reserved[0] > 0);
  const v = publicDuel(s, other);
  assert.deepEqual(v.players[seat].reserved, [-1]);
  assert.deepEqual(v.decks, [[], [], []]);
  assert.equal(v.rng, 0);
  s.turn = seat;
  s.players[seat].reserved = [1, 2, 3];
  assert.throws(() => act(s, { type: 'gold', cell: s.board.indexOf(6) }), /三张/);
});
test('discounts exclude pearls and chosen gold payment is conserved', () => {
  const s = rig(3),
    p = s.players[s.turn];
  p.owned = [{ id: 6, color: 1 }];
  assert.deepEqual(price(p, cardById(3)), [0, 1, 2, 0, 0, 1]);
  p.tokens = [0, 1, 2, 0, 0, 1, 1];
  const n = act(s, { type: 'buy', id: 3, payment: [0, 0, 2, 0, 0, 1, 1] });
  assert.equal(n.players[s.turn].tokens[1], 1);
  assert.equal(n.players[s.turn].tokens[6], 0);
  assert.equal(n.turn, s.turn);
  assert.equal(n.phase, 'main');
  assert.throws(() => act(s, { type: 'buy', id: 3, payment: [0, 0, 0, 0, 0, 0, 0] }));
});
test('card effects complete before market refill; absent matching gem skips', () => {
  const s = rig(4),
    seat = s.turn;
  s.board.fill(null);
  s.board[12] = 0;
  let n = act(s, { type: 'buy', id: 4 });
  assert.equal(n.phase, 'gem');
  assert.equal(n.market[0][0], null);
  assert.throws(() => act(n, { type: 'gem', cell: 0 }));
  n = act(n, { type: 'gem', cell: 12 });
  assert.equal(n.players[seat].tokens[0], 1);
  assert.notEqual(n.market[0][0], null);
  s.board.fill(null);
  assert.equal(act(s, { type: 'buy', id: 4 }).phase, 'main');
});
test('wildcards require existing bonus and only inherit that color; combined extra turn preserved', () => {
  const c = DUEL_CARDS.find((c) => c.wild && c.power === 'turn')!,
    s = rig(c.id),
    p = s.players[s.turn];
  assert.equal(canBuy(p, c), false);
  p.owned = [{ id: 1, color: 0 }];
  let n = act(s, { type: 'buy', id: c.id });
  assert.equal(n.phase, 'color');
  assert.throws(() => act(n, { type: 'color', color: 2 }));
  n = act(n, { type: 'color', color: 0 });
  assert.equal(n.turn, s.turn);
  assert.ok(n.players[s.turn].owned.some((o) => o.id === c.id && o.color === 0));
});
test('steal allows pearl, excludes gold, skips when opponent holds only gold', () => {
  const c = DUEL_CARDS.find((c) => c.power === 'steal')!,
    s = rig(c.id);
  s.players[1 - s.turn].tokens = [0, 0, 0, 0, 0, 1, 1];
  let n = act(s, { type: 'buy', id: c.id });
  assert.equal(n.phase, 'steal');
  assert.throws(() => act(n, { type: 'steal', color: 6 }));
  n = act(n, { type: 'steal', color: 5 });
  assert.equal(n.players[s.turn].tokens[5], 1);
  s.players[1 - s.turn].tokens[5] = 0;
  assert.equal(act(s, { type: 'buy', id: c.id }).phase, 'main');
});
test('royals awarded at 3 and 6 crowns, no more than two', () => {
  let s = fresh();
  const ids = DUEL_CARDS.filter((c) => c.crowns > 0).map((c) => c.id);
  s.players[s.turn].owned = ids.slice(0, 3).map((id) => ({ id, color: cardById(id).color ?? -1 }));
  s.board[0] = 0;
  const seat = s.turn;
  s = act(s, { type: 'gather', cells: [0] });
  assert.equal(s.phase, 'royal');
  s = act(s, { type: 'royal', id: 4 });
  assert.deepEqual(s.players[seat].royals, [4]);
  s.turn = seat;
  s.players[seat].owned = ids.slice(0, 6).map((id) => ({ id, color: cardById(id).color ?? -1 }));
  s.board[0] = 0;
  s = act(s, { type: 'gather', cells: [0] });
  assert.equal(s.phase, 'royal');
  s = act(s, { type: 'royal', id: 3 });
  assert.equal(s.players[seat].royals.length, 2);
});
test('discard to ten is mandatory before extra turn; gold counts toward limit', () => {
  const s = rig(3),
    p = s.players[s.turn];
  p.tokens = [4, 2, 2, 3, 0, 1, 3];
  let n = act(s, { type: 'buy', id: 3 });
  assert.equal(n.phase, 'main');
  p.tokens[0] = 5;
  n = act(s, { type: 'buy', id: 3 });
  assert.equal(n.phase, 'discard');
  assert.throws(() => act(n, { type: 'discard', tokens: Array(7).fill(0) }));
  n = act(n, { type: 'discard', tokens: [0, 0, 0, 0, 0, 0, 1] });
  assert.equal(tokenTotal(n.players[s.turn]), 10);
  assert.equal(n.turn, s.turn);
});
test('gray prestige never contributes to a color route and exhausted decks leave gaps', () => {
  const c = DUEL_CARDS.find((c) => c.color === null && !c.wild && c.points > 0)!,
    s = rig(c.id);
  s.decks = [[], [], []];
  s.deckCounts = [0, 0, 0];
  const n = act(s, { type: 'buy', id: c.id }),
    p = n.players[s.turn];
  assert.ok(prestige(p) > 0);
  assert.deepEqual(colorScores(p), [0, 0, 0, 0, 0]);
  assert.deepEqual(bonuses(p), [0, 0, 0, 0, 0]);
  assert.equal(n.market[c.tier][0], null);
});
test('all three win routes resolve at end of turn', () => {
  for (const route of ['total', 'color', 'crowns']) {
    const s = fresh(),
      p = s.players[s.turn];
    if (route === 'total')
      p.owned = DUEL_CARDS.filter((c) => c.points >= 4)
        .slice(0, 6)
        .map((c) => ({ id: c.id, color: c.color ?? -1 }));
    if (route === 'color')
      p.owned = DUEL_CARDS.filter((c) => c.color === 0 && c.points > 0).map((c) => ({
        id: c.id,
        color: 0,
      }));
    if (route === 'crowns')
      p.owned = DUEL_CARDS.filter((c) => c.crowns > 0)
        .slice(0, 10)
        .map((c) => ({ id: c.id, color: c.color ?? -1 }));
    p.royals = [1, 2];
    s.board[0] = 0;
    const n = act(s, { type: 'gather', cells: [0] });
    assert.equal(n.status, 'finished', route);
    assert.equal(n.winner, p.id);
    if (route === 'crowns') assert.ok(crowns(p) >= 10);
  }
});
test('illegal or out-of-turn actions do not mutate input', () => {
  const s = fresh(),
    before = structuredClone(s);
  assert.throws(() => duelAct(s, s.players[1 - s.turn].id, { type: 'refill' }));
  assert.throws(() => act(s, { type: 'buy', id: 999 }));
  assert.deepEqual(s, before);
});
test('200 seeded full bot games conserve every token, card and privilege', () => {
  let max = 0;
  for (let seed = 1; seed <= 200; seed++) {
    let s = createDuel([makeDuelPlayer('a', '甲'), makeDuelPlayer('b', '乙')], false, seed),
      moves = 0;
    while (s.status === 'playing' && moves < 1500) {
      conservation(s);
      const a = duelBot(publicDuel(s, s.players[s.turn].id));
      try {
        s = act(s, a);
      } catch (e) {
        throw Error(`seed ${seed}, move ${moves}, ${JSON.stringify(a)}: ${e}`);
      }
      moves++;
    }
    conservation(s);
    assert.equal(s.status, 'finished', `seed ${seed}, ${moves} actions`);
    max = Math.max(max, moves);
  }
  console.log(`200 full games completed; longest ${max} actions`);
});
