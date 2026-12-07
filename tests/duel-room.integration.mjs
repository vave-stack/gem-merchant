import assert from 'node:assert/strict';
import { duelLines } from '../lib/duel.ts';
const base = process.env.TEST_ORIGIN || 'http://127.0.0.1:5173',
  tokens = Array.from({ length: 3 }, () => crypto.randomUUID());
async function call(i, body, status = 200, route = 'duel-room') {
  const r = await fetch(base + '/api/' + route, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tokens[i] },
    body: JSON.stringify(body),
  });
  const d = await r.json();
  assert.equal(r.status, status, JSON.stringify(d));
  return d;
}
let r = await call(0, { op: 'create', name: '对决测试甲' });
const id = r.id,
  pids = [r.pid];
await call(1, { op: 'get', id }, 403);
r = await call(1, { op: 'join', id, name: '对决测试乙' });
pids.push(r.pid);
await call(2, { op: 'join', id }, 400);
for (let i = 0; i < 2; i++)
  r = await call(i, { op: 'ready', id, revision: r.revision, ready: true });
await call(1, { op: 'start', id, revision: r.revision }, 400);
r = await call(0, { op: 'start', id, revision: r.revision });
assert.equal(r.game.status, 'playing');
assert.deepEqual(r.game.decks, [[], [], []]);
const current = r.game.turn;
await call(1 - current, { op: 'act', id, revision: r.revision, action: { type: 'refill' } }, 400);
const old = r.revision;
r = await call(current, {
  op: 'act',
  id,
  revision: r.revision,
  action: { type: 'gold', cell: r.game.board.indexOf(6) },
});
assert.equal(r.game.phase, 'reserve');
await call(current, { op: 'act', id, revision: old, action: { type: 'reserve', tier: 2 } }, 409);
r = await call(current, {
  op: 'act',
  id,
  revision: r.revision,
  action: { type: 'reserve', tier: 2 },
});
assert.equal(r.game.players[current].reserved.length, 1);
assert.ok(r.game.players[current].reserved[0] > 0);
assert.equal(r.game.deckCounts[2], 9);
const other = await call(1 - current, { op: 'get', id });
assert.deepEqual(other.game.players[current].reserved, [-1]);
assert.ok(!('keys' in other));
assert.equal(other.game.rng, 0);
await call(current, { op: 'get', id }, 400, 'room');
const rejoin = await call(current, { op: 'join', id });
assert.equal(rejoin.pid, pids[current]);
assert.ok(rejoin.game.players[current].reserved[0] > 0);
const seat = r.game.turn,
  action = { type: 'gather', cells: duelLines(r.game).find((x) => x.length === 3) };
const concurrent = await Promise.all(
  [0, 1].map(() =>
    fetch(base + '/api/duel-room', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tokens[seat] },
      body: JSON.stringify({ op: 'act', id, revision: r.revision, action }),
    }),
  ),
);
assert.deepEqual(concurrent.map((x) => x.status).sort(), [200, 409]);
r = await call(0, { op: 'get', id });
r = await call(r.game.turn, { op: 'act', id, revision: r.revision, action: { type: 'surrender' } });
assert.equal(r.game.status, 'finished');
await call(1, { op: 'rematch', id, revision: r.revision }, 400);
r = await call(0, { op: 'rematch', id, revision: r.revision });
assert.equal(r.game.status, 'waiting');
assert.ok(r.game.players.every((p) => !p.ready && p.reserved.length === 0));
console.log(
  'PASS: Duel room create/join/readiness/start/turn validation/reserve privacy/legacy endpoint isolation/reconnect/concurrent CAS/rematch; ' +
    id,
);
