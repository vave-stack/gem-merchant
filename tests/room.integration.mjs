import { legalBoardLines } from '../lib/game.ts';
import assert from 'node:assert/strict';
const base = process.env.TEST_ORIGIN || 'http://127.0.0.1:5173';
const tokens = Array.from({ length: 5 }, () => crypto.randomUUID());
async function call(i, body, expected = 200) {
  const r = await fetch(base + '/api/room', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tokens[i] },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  assert.equal(r.status, expected, JSON.stringify(data));
  return data;
}
let r = await call(0, { op: 'create', name: '联机测试甲', mode: 'quick', capacity: 4 });
const id = r.id;
await call(1, { op: 'get', id }, 403);
for (let i = 1; i < 4; i++) r = await call(i, { op: 'join', id, name: '测试商人' + i });
await call(4, { op: 'join', id, name: '第五人' }, 400);
for (let i = 0; i < 4; i++)
  r = await call(i, { op: 'ready', id, revision: r.revision, ready: true });
await call(1, { op: 'start', id, revision: r.revision }, 400);
r = await call(0, { op: 'start', id, revision: r.revision });
assert.equal(r.game.status, 'playing');
assert.equal(r.game.players.length, 4);
await call(1, { op: 'act', id, revision: r.revision, action: { type: 'take', ids: [0] } }, 400);
const old = r.revision;
r = await call(0, {
  op: 'act',
  id,
  revision: r.revision,
  action: {
    type: 'gather',
    cells: legalBoardLines(r.game).find((x) => x.length === 3) || legalBoardLines(r.game)[0],
  },
});
assert.equal(r.game.turn, 1);
await call(0, { op: 'act', id, revision: old, action: { type: 'take', ids: [0] } }, 409);
let reconnect = await call(0, { op: 'join', id });
assert.equal(reconnect.pid, r.game.players[0].id);
assert.equal(reconnect.revision, r.revision);
assert.ok(!('keys' in reconnect));
const body = { op: 'act', id, revision: r.revision, action: { type: 'pass' } };
const concurrent = await Promise.all(
  [0, 1].map(() =>
    fetch(base + '/api/room', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tokens[1] },
      body: JSON.stringify(body),
    }),
  ),
);
assert.deepEqual(concurrent.map((x) => x.status).sort(), [200, 409]);
r = await call(2, { op: 'get', id });
assert.equal(r.game.turn, 2);
console.log(
  'PASS: four-player create/join/capacity/readiness/start/turn enforcement/reconnect/CAS conflict; room ' +
    id,
);
