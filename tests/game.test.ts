import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, player, act, botAction, affordable, modes, type Mode } from '../lib/game.ts';
const fresh = (mode: Mode = 'classic') => createGame(mode, [player('a', 'A'), player('b', 'B')]);
test('turn, inventory and action validation preserve original state', () => {
  const s = fresh();
  s.board = Array.from({ length: 25 }, (_, i) => i % 5);
  assert.throws(() => act(s, 'b', { type: 'pass' }));
  assert.throws(() => act(s, 'a', { type: 'take', ids: [0, 0, 0] }));
  assert.throws(() => act(s, 'a', { type: 'take', ids: [5] }));
  assert.deepEqual(s.players[0].g, [0, 0, 0, 0, 0, 0]);
  const n = act(s, 'a', { type: 'gather', cells: [0, 1, 2] });
  assert.equal(n.turn, 1);
  assert.equal(n.bank[0], 6);
  assert.equal(s.bank[0], 7);
  s.players[0].g = [7, 2, 0, 0, 0, 0];
  assert.throws(() => act(s, 'a', { type: 'gather', cells: [0, 1] }));
});
test('reserve grants gold, capped at 3; purchase pays gold after discount', () => {
  let s = fresh();
  s.board![0] = 5;
  const c = s.cards[8];
  s = act(s, 'a', { type: 'reserve', id: c.id });
  assert.equal(s.players[0].reserved[0].id, c.id);
  assert.equal(s.players[0].g[5], 1);
  assert.equal(s.bank[5], 4);
  s.turn = 0;
  s.players[0].b = [9, 9, 9, 9, 9];
  s = act(s, 'a', { type: 'buy', id: c.id });
  assert.equal(s.players[0].reserved.length, 0);
  assert.equal(s.players[0].b[c.c], 10);
  let t = fresh();
  t.cards[0].cost = [2, 0, 0, 0, 0];
  t.players[0].g = [1, 0, 0, 0, 0, 1];
  t = act(t, 'a', { type: 'buy', id: t.cards[0].id });
  assert.deepEqual(t.players[0].g, [0, 0, 0, 0, 0, 0]);
});
test('modes and market cycle', () => {
  assert.deepEqual(fresh('quick').players[0].g, [1, 1, 1, 1, 1, 0]);
  let s = fresh('guild');
  for (let i = 0; i < 6; i++) s = act(s, s.players[s.turn].id, { type: 'pass' });
  assert.equal(s.round, 4);
  assert.equal(s.event, 1);
});
test('nobles claimed once and win ends play', () => {
  let s = fresh();
  s.players[0].b = [3, 3, 9, 9, 9];
  s.players[0].p = 14;
  s = act(s, 'a', { type: 'buy', id: s.cards[8].id });
  assert.equal(s.nobles[0].claimed, 'a');
  assert.equal(s.status, 'finished');
  assert.equal(s.winner, 'a');
  assert.throws(() => act(s, 'b', { type: 'pass' }));
});
test('simulated complete games conserve tokens with 2–4 players', () => {
  for (const mode of Object.keys(modes) as Mode[])
    for (let count = 2; count <= 4; count++)
      for (let seed = 1; seed <= 8; seed++) {
        let s = createGame(
          mode,
          Array.from({ length: count }, (_, i) => player(String(i), 'Bot', true)),
        );
        s.seed = seed;
        let moves = 0;
        while (s.status === 'playing' && moves < 1200) {
          const a = botAction(s);
          s = act(s, s.players[s.turn].id, a);
          for (let i = 0; i < 6; i++) {
            assert.equal(s.bank[i] + s.players.reduce((n, p) => n + p.g[i], 0), i === 5 ? 5 : 7);
            assert.ok(s.bank[i] >= 0);
          }
          s.players.forEach((p) => {
            assert.ok(p.g.every((n) => n >= 0));
            assert.ok(p.g.reduce((a, b) => a + b, 0) <= 10);
            assert.ok(p.reserved.length <= 3);
          });
          moves++;
        }
        assert.equal(s.status, 'finished', `${mode}/${count}/${seed} stalled`);
        assert.ok(s.players.find((p) => p.id === s.winner)!.p >= modes[mode].goal);
      }
});
