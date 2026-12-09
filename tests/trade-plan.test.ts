import test from 'node:test';
import assert from 'node:assert/strict';
import { cardById, createDuel, isDuelLine, makeDuelPlayer } from '../lib/duel.ts';
import { tradePlan } from '../lib/trade-plan.ts';
const fresh = () => createDuel([makeDuelPlayer('a', '甲'), makeDuelPlayer('b', '乙')], false, 417);

test('pinned plan accounts for purchased discounts and gold, without changing the table', () => {
  const game = fresh(),
    player = game.players[0];
  player.owned.push({ id: 1, color: 0 });
  player.tokens = [1, 0, 0, 0, 0, 0, 1];
  const card = { ...cardById(1), cost: [2, 2, 0, 0, 0, 0] };
  const before = structuredClone(game);
  const plan = tradePlan(game, player, card);
  assert.deepEqual(plan.gaps, [0, 2, 0, 0, 0, 0]);
  assert.equal(plan.missing, 1);
  assert.ok(isDuelLine(game.board, plan.line));
  assert.ok(plan.line.some((i) => game.board[i] === 1));
  assert.deepEqual(game, before);
  player.tokens[1]++;
  const paid = tradePlan(game, player, card);
  assert.ok(paid.ready);
  assert.deepEqual(paid.line, []);
});
test('a preview avoids awarding a privilege when the same procurement is available elsewhere', () => {
  const game = fresh();
  game.board.fill(null);
  game.board[0] = game.board[1] = game.board[2] = 1;
  game.board[21] = 1;
  game.board[22] = 1;
  game.board[23] = 2;
  const plan = tradePlan(game, game.players[0], { ...cardById(1), cost: [0, 2, 0, 0, 0, 0] });
  assert.ok(isDuelLine(game.board, plan.line));
  assert.equal(plan.line.filter((i) => game.board[i] === 1).length, 2);
  assert.equal(plan.line.length, 3);
  const wild = tradePlan(game, game.players[0], { ...cardById(1), wild: true });
  assert.ok(wild.needsBonus);
  assert.deepEqual(wild.line, []);
});
