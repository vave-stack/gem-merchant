import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, player } from '../lib/game.ts';
import { getCharacterLine, getMerchantTitle, merchants, nobles } from '../lib/characters.ts';

test('portraits and voices match the seven atlas characters', () => {
  assert.deepEqual(
    merchants.map((character) => character.portrait),
    [0, 1, 2, 3],
  );
  assert.deepEqual(
    nobles.map((character) => character.portrait),
    [4, 5, 6],
  );
  assert.equal(merchants[1].name, '维多利亚');
});

test('dialogue handles waiting, empty logs and finished games without mutation', () => {
  const game = createGame('classic', [player('a', '旅行商人'), player('b', '维多利亚')], true);
  assert.equal(getCharacterLine(game, 1), merchants[1].quote);
  game.status = 'playing';
  game.log = [];
  const before = structuredClone(game);
  const line = getCharacterLine(game, 1);
  assert.ok(line.length > 0);
  assert.equal(getCharacterLine(game, 1), line);
  assert.deepEqual(game, before);
  game.status = 'finished';
  game.winner = 'b';
  assert.match(getCharacterLine(game, 1), /胜负/);
  assert.ok(getCharacterLine(game, 9).length > 0);
});

test('cosmetic titles reflect progress without modifying player scores', () => {
  const merchant = player('a', 'A');
  assert.equal(getMerchantTitle(merchant), '旅行商人');
  merchant.b[0] = 1;
  assert.equal(getMerchantTitle(merchant), '新晋店主');
  merchant.b[0] = 3;
  assert.equal(getMerchantTitle(merchant), '工坊掌柜');
  merchant.p = 15;
  assert.equal(getMerchantTitle(merchant), '传奇宝石商');
  assert.equal(merchant.p, 15);
});
