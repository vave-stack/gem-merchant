import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canBuy,
  cardById,
  duelLines,
  prestige,
  price,
  publicDuel,
  type DuelAction,
  type DuelCard,
} from '../lib/duel.ts';
import { duelBot } from '../lib/duel-ai.ts';
import {
  createStoryCampaign,
  fulfillStoryCommission,
  nextStoryChapter,
  retryStoryChapter,
  startStoryChapter,
  storyAct,
  storyAllies,
  storyBot,
  storyChapter,
  storyCommission,
  storyEnding,
  storyObjectives,
  STORY_PLAYER,
  type StoryCampaign,
  type StoryOfferId,
} from '../lib/harbor-story.ts';

function assertInventory(campaign: StoryCampaign) {
  const game = campaign.game!;
  const gems = [...game.board, ...game.bag].reduce<number[]>((counts, gem) => {
    if (gem !== null) counts[gem]++;
    return counts;
  }, Array(7).fill(0));
  for (const player of game.players) player.tokens.forEach((n, gem) => (gems[gem] += n));
  assert.deepEqual(gems, [4, 4, 4, 4, 4, 2, 3]);
  const cards = [
    ...game.decks.flat(),
    ...game.market.flat().filter((id) => id !== null),
    ...game.players.flatMap((player) => [
      ...player.owned.map((card) => card.id),
      ...player.reserved,
    ]),
    ...game.effects.flatMap((effect) => (effect.kind === 'color' ? [effect.id] : [])),
  ];
  assert.equal(cards.length, 67);
  assert.equal(new Set(cards).size, 67);
  assert.equal(game.privilegePool + game.players[0].privileges + game.players[1].privileges, 3);
  assert.deepEqual(
    game.deckCounts,
    game.decks.map((deck) => deck.length),
  );
}

test('opening commitments change the starting gems and preserve shared inventory', () => {
  const campaign = createStoryCampaign('灯塔客', 42);
  const dock = startStoryChapter(campaign, 'dock');
  const court = startStoryChapter(campaign, 'court');
  assert.equal(dock.game!.players[0].tokens[1], 1);
  assert.equal(court.game!.players[0].tokens[0], 1);
  assert.equal(dock.game!.turn, 0);
  assert.equal(campaign.game, null);
  assertInventory(dock);
  assertInventory(court);
  assert.throws(() => fulfillStoryCommission(dock));
  assert.throws(() => nextStoryChapter(dock));
});

test('commission is paid once from actual tokens without spending a turn', () => {
  let campaign = startStoryChapter(createStoryCampaign('灯塔客', 42), 'dock');
  const game = campaign.game!;
  const cell = game.board.indexOf(2);
  campaign = storyAct(campaign, STORY_PLAYER, { type: 'gather', cells: [cell] });
  assert.equal(storyCommission(campaign).available, false);
  while (campaign.game!.turn !== 0) {
    const active = campaign.game!.players[1];
    campaign = storyAct(campaign, active.id, storyBot(campaign));
  }
  assert.equal(storyCommission(campaign).available, true);
  const before = campaign.game!;
  const delivered = fulfillStoryCommission(campaign);
  assert.equal(delivered.game!.turnNumber, before.turnNumber);
  assert.equal(delivered.stats.turns, 1);
  assert.equal(delivered.game!.players[0].tokens[1], 0);
  assert.equal(delivered.game!.players[0].tokens[2], 0);
  assert.equal(delivered.game!.players[0].privileges, 1);
  assert.equal(before.players[0].tokens[2], 1);
  assert.equal(storyCommission(delivered).fulfilled, true);
  assert.throws(() => fulfillStoryCommission(delivered));
  assertInventory(delivered);
});

test('running out of turns closes a chapter and retry returns to the same opening', () => {
  let campaign = startStoryChapter(createStoryCampaign('灯塔客', 123), 'dock');
  const original = campaign.game;
  for (let i = 0; campaign.stage === 'playing' && i < 100; i++) {
    const game = campaign.game!;
    const player = game.players[game.turn];
    const cells = game.phase === 'main' && duelLines(game).find((line) => line.length === 1);
    const action = player.bot
      ? storyBot(campaign)
      : cells
        ? ({ type: 'gather', cells } as const)
        : duelBot(publicDuel(game, player.id));
    campaign = storyAct(campaign, player.id, action);
  }
  assert.equal(campaign.stage, 'lost');
  assert.equal(campaign.stats.turns, storyChapter(campaign).limit);
  assert.equal(campaign.game!.status, 'finished');
  assert.deepEqual(campaign.completed, []);
  const reopened = startStoryChapter(retryStoryChapter(campaign), 'dock');
  assert.deepEqual(reopened.game, original);
});

function objectivePlayerMove(campaign: StoryCampaign): DuelAction {
  const game = campaign.game!;
  const player = game.players[0];
  const defaultMove = () => duelBot(publicDuel(game, STORY_PLAYER));
  if (game.phase !== 'main') return defaultMove();
  const lines = duelLines(game);
  const unmet = (cost: readonly number[]) => cost.map((n, i) => Math.max(n - player.tokens[i], 0));
  const countUseful = (cells: number[], need: number[]) => {
    const remaining = need.slice();
    return cells.reduce((n, i) => n + Number(remaining[game.board[i]!]-- > 0), 0);
  };
  const plannedLine = (need: number[]) =>
    [...lines].sort(
      (a, b) => countUseful(b, need) - countUseful(a, need) || b.length - a.length,
    )[0];
  const gatherFor = (need: number[]): DuelAction | null => {
    const cell = game.board.findIndex((color) => color !== null && need[color] > 0);
    if (cell >= 0 && player.privileges > 0 && !game.refilled) return { type: 'privilege', cell };
    const cells = plannedLine(need);
    if (cells && countUseful(cells, need) > 0) return { type: 'gather', cells };
    return null;
  };
  if (!campaign.stats.commissioned) {
    const action = gatherFor(unmet(storyCommission(campaign).cost));
    if (action) return action;
    if (game.bag.length && !game.refilled) return { type: 'refill' };
  }
  const cards = [...game.market.flat(), ...player.reserved]
    .filter((id): id is number => id !== null)
    .map(cardById)
    .filter((card) => !card.wild || player.owned.length > 0);
  const needAdvanced =
    campaign.chapter === 2 && !player.owned.some(({ id }) => cardById(id).tier >= 1);
  const value = (card: DuelCard) =>
    (campaign.chapter === 0 ? 1 : card.points * 2) +
    card.bonus * 0.7 +
    card.crowns * 0.5 +
    Number(needAdvanced && card.tier >= 1) * 2 +
    Number(card.power === 'turn') * 1.2;
  const buy = cards.filter((card) => canBuy(player, card)).sort((a, b) => value(b) - value(a))[0];
  if (buy) return { type: 'buy', id: buy.id };
  const priority = (card: DuelCard) => {
    const need = unmet(price(player, card));
    const cells = plannedLine(need);
    return (
      value(card) * 0.85 -
      need.reduce((sum, n) => sum + n, 0) +
      (cells ? countUseful(cells, need) : 0)
    );
  };
  const target = cards.sort((a, b) => priority(b) - priority(a))[0];
  return (target && gatherFor(unmet(price(player, target)))) || defaultMove();
}

function playChapter(campaign: StoryCampaign, id: StoryOfferId): StoryCampaign {
  let current = startStoryChapter(campaign, id);
  for (let turn = 0; current.stage === 'playing' && turn < 200; turn++) {
    if (storyCommission(current).available) current = fulfillStoryCommission(current);
    const game = current.game!;
    const player = game.players[game.turn];
    current = storyAct(
      current,
      player.id,
      player.bot ? storyBot(current) : objectivePlayerMove(current),
    );
    assertInventory(current);
    if (turn === 5) current = JSON.parse(JSON.stringify(current)) as StoryCampaign;
  }
  return current;
}

test('a full campaign can be won with both sponsors and a restored save', () => {
  let campaign = createStoryCampaign('灯塔客', 4);
  const route = ['dock', 'court', 'dock'] as const;
  for (const id of route) {
    campaign = playChapter(campaign, id);
    assert.equal(
      campaign.stage,
      'won',
      `${storyChapter(campaign).title} · ${JSON.stringify(storyObjectives(campaign))} · ${prestige(campaign.game!.players[1])} rival prestige`,
    );
    campaign = nextStoryChapter(campaign);
  }
  assert.deepEqual(campaign.completed, route);
  assert.deepEqual(storyAllies(campaign), { dock: 2, court: 1 });
  assert.equal(storyEnding(campaign)?.title, '双印守灯');
});

test('earlier commitments affect the final opening and the epilogue', () => {
  const briefing = createStoryCampaign('灯塔客', 123);
  const dock = startStoryChapter({ ...briefing, chapter: 2, completed: ['dock', 'dock'] }, 'court');
  const court = startStoryChapter(
    { ...briefing, chapter: 2, completed: ['court', 'court'] },
    'court',
  );
  assert.equal(dock.game!.players[0].tokens[1], 1);
  assert.equal(court.game!.players[0].tokens[1], 0);
  assert.equal(dock.game!.players[0].privileges, 0);
  assert.equal(court.game!.players[0].privileges, 1);
  assertInventory(dock);
  assertInventory(court);
  assert.equal(
    storyEnding({ ...dock, stage: 'ending', completed: ['dock', 'dock', 'dock'] })?.title,
    '守夜人的长明灯',
  );
  assert.equal(
    storyEnding({ ...court, stage: 'ending', completed: ['court', 'court', 'court'] })?.title,
    '开在塔门口的账簿',
  );
});
