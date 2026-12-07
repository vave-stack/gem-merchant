import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createGame,
  player,
  act,
  isBoardLine,
  legalBoardLines,
  bagCounts,
  boardFor,
  canRefill,
  botAction,
  modes,
  type Mode,
} from '../lib/game.ts';
const fresh = () => createGame('classic', [player('a', 'A'), player('b', 'B')]);
test('straight lines accept horizontal, vertical, both diagonals in any order', () => {
  const b = Array(25).fill(0);
  for (const cells of [[0], [0, 1], [2, 0, 1], [0, 5, 10], [0, 6, 12], [4, 8, 12]])
    assert.ok(isBoardLine(b, cells));
  for (const cells of [[4, 5], [0, 2], [0, 1, 6], [0, 0], [0, 1, 2, 3], [-1], [25], [1.5], []])
    assert.equal(isBoardLine(b, cells), false);
  b[1] = null;
  assert.equal(isBoardLine(b, [0, 1, 2]), false);
  b[1] = 5;
  assert.equal(isBoardLine(b, [0, 1, 2]), false);
});
test('gather removes exact positions and advances turn; invalid action leaves input unchanged', () => {
  const s = fresh();
  s.board = Array.from({ length: 25 }, (_, i) => i % 5);
  const before = structuredClone(s);
  const n = act(s, 'a', { type: 'gather', cells: [0, 6, 12] });
  assert.equal(n.turn, 1);
  for (const i of [0, 6, 12]) assert.equal(n.board![i], null);
  assert.deepEqual(n.players[0].g, [1, 1, 1, 0, 0, 0]);
  assert.deepEqual(s, before);
  assert.throws(() => act(s, 'a', { type: 'gather', cells: [4, 5] }));
  assert.throws(() => act(s, 'a', { type: 'take', ids: [0, 1, 2] }));
});
test('refill fills only empty cells, once per turn, keeps turn and conserves stock', () => {
  let s = fresh();
  const line = legalBoardLines(s)[0];
  s = act(s, 'a', { type: 'gather', cells: line });
  const before = [...s.board!];
  const bank = [...s.bank];
  s = act(s, 'b', { type: 'refill' });
  assert.equal(s.turn, 1);
  assert.equal(s.refilled, true);
  before.forEach((c, i) => {
    if (c !== null) assert.equal(s.board![i], c);
  });
  assert.deepEqual(s.bank, bank);
  assert.throws(() => act(s, 'b', { type: 'refill' }));
  s = act(s, 'b', { type: 'pass' });
  assert.equal(s.refilled, false);
});
test('reserve requires a board gold and uses chosen position; legacy saves migrate deterministically', () => {
  const s = fresh();
  s.board![0] = 5;
  s.board![1] = 5;
  const n = act(s, 'a', { type: 'reserve', id: s.cards[0].id, cell: 1 });
  assert.equal(n.board![1], null);
  assert.equal(n.board![0], 5);
  assert.equal(n.players[0].g[5], 1);
  s.board = s.board!.map((c) => (c === 5 ? null : c));
  assert.throws(() => act(s, 'a', { type: 'reserve', id: s.cards[0].id }));
  delete s.board;
  const a = boardFor(s);
  assert.deepEqual(a, boardFor(s));
  assert.deepEqual(act(s, 'a', { type: 'pass' }).board, a);
});
test('board AI completes games for all modes and player counts with token conservation', () => {
  for (const mode of Object.keys(modes) as Mode[])
    for (let count = 2; count <= 4; count++) {
      let s = createGame(
        mode,
        Array.from({ length: count }, (_, i) => player(String(i), 'Bot', true)),
      );
      for (let step = 0; s.status === 'playing' && step < 1800; step++) {
        const action = botAction(s);
        if (action.type === 'gather') assert.ok(isBoardLine(s.board!, action.cells));
        s = act(s, s.players[s.turn].id, action);
        const bag = bagCounts(s);
        for (let c = 0; c < 6; c++) {
          assert.ok(bag[c] >= 0);
          assert.equal(s.bank[c] + s.players.reduce((n, p) => n + p.g[c], 0), c === 5 ? 5 : 7);
        }
        s.players.forEach((p) => assert.ok(p.g.reduce((a, b) => a + b, 0) <= 10));
      }
      assert.equal(s.status, 'finished', mode + '/' + count);
    }
});
