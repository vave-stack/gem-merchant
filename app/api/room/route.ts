import { env } from 'cloudflare:workers';
import { act, createGame, modes, player, start, type Game, type Mode } from '../../../lib/game';
export const dynamic = 'force-dynamic';
type RecordState = { game: Game; keys: Record<string, string>; capacity: number };
const db = () => (env as unknown as { DB: D1Database }).DB;
const response = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
async function hash(t: string) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))),
  )
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('');
}
function clean(s: RecordState) {
  return { game: s.game, capacity: s.capacity };
}
export async function POST(req: Request) {
  try {
    if (req.headers.get('origin') && req.headers.get('origin') !== new URL(req.url).origin)
      return response({ error: '请求来源无效' }, 403);
    const b = (await req.json()) as any;
    if (JSON.stringify(b).length > 4096) return response({ error: '请求过大' }, 400);
    const token = req.headers.get('authorization')?.replace(/^Bearer /, '') || '';
    if (!/^[a-f0-9-]{36,64}$/i.test(token)) return response({ error: '缺少玩家凭证' }, 401);
    const key = await hash(token),
      name =
        String(b.name || '旅行商人')
          .trim()
          .slice(0, 16) || '旅行商人';
    if (b.op === 'create') {
      if (!Object.hasOwn(modes, b.mode) || ![2, 3, 4].includes(b.capacity))
        throw Error('请选择有效规则和人数');
      const id = crypto.randomUUID().replaceAll('-', '').slice(0, 10).toUpperCase(),
        pid = crypto.randomUUID(),
        s: RecordState = {
          game: createGame(b.mode as Mode, [player(pid, name)], true),
          keys: { [pid]: key },
          capacity: b.capacity,
        };
      await db()
        .prepare('INSERT INTO rooms (id,state,revision,expires) VALUES (?,?,0,?)')
        .bind(id, JSON.stringify(s), Date.now() + 86400000)
        .run();
      return response({ id, pid, revision: 0, ...clean(s) });
    }
    const id = String(b.id || '').toUpperCase();
    const row = await db()
      .prepare('SELECT state,revision,expires FROM rooms WHERE id=?')
      .bind(id)
      .first<{ state: string; revision: number; expires: number }>();
    if (!row || row.expires < Date.now())
      return response({ error: '房间不存在或已超过 24 小时有效期' }, 404);
    const s: RecordState = JSON.parse(row.state);
    if ((s as unknown as { kind?: string }).kind === 'duel-v1')
      return response({ error: '请使用标准对决房间入口' }, 400);
    let pid = Object.keys(s.keys).find((p) => s.keys[p] === key);
    if (b.op === 'join' && !pid) {
      if (s.game.status !== 'waiting') throw Error('对局已开始，无法加入');
      if (s.game.players.length >= s.capacity) throw Error('房间已满');
      pid = crypto.randomUUID();
      s.keys[pid] = key;
      s.game.players.push(player(pid, name));
    } else {
      if (!pid) return response({ error: '请先加入房间' }, 403);
      if (b.op === 'get' || b.op === 'join')
        return response({ id, pid, revision: row.revision, ...clean(s) });
      if (b.revision !== row.revision)
        return response({ error: '房间已更新，请重试', conflict: true }, 409);
      if (b.op === 'ready') {
        if (s.game.status !== 'waiting') throw Error('对局已开始');
        s.game.players.find((p) => p.id === pid)!.ready = !!b.ready;
      } else if (b.op === 'start') {
        if (s.game.players[0].id !== pid) throw Error('只有房主可以开始');
        if (
          s.game.status !== 'waiting' ||
          s.game.players.length < 2 ||
          s.game.players.some((p) => !p.ready)
        )
          throw Error('至少两人，且所有人准备后才能开始');
        start(s.game);
      } else if (b.op === 'act') {
        s.game = act(s.game, pid, b.action);
      } else if (b.op === 'leave') {
        if (s.game.status !== 'waiting') throw Error('对局中请使用认输');
        s.game.players = s.game.players.filter((p) => p.id !== pid);
        delete s.keys[pid];
      } else throw Error('未知操作');
    }
    const result = await db()
      .prepare('UPDATE rooms SET state=?,revision=revision+1 WHERE id=? AND revision=?')
      .bind(JSON.stringify(s), id, row.revision)
      .run();
    if (!result.meta.changes)
      return response({ error: '其他玩家刚刚更新房间，请重试', conflict: true }, 409);
    return response({ id, pid, revision: row.revision + 1, ...clean(s) });
  } catch (e) {
    return response({ error: e instanceof Error ? e.message : '房间服务暂时不可用' }, 400);
  }
}
