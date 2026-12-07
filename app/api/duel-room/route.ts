import { env } from 'cloudflare:workers';
import {
  createDuel,
  startDuel,
  makeDuelPlayer,
  duelAct,
  publicDuel,
  type DuelGame,
  type DuelAction,
} from '../../../lib/duel';
export const dynamic = 'force-dynamic';
type RoomState = { kind: 'duel-v1'; game: DuelGame; keys: Record<string, string> };
const db = () => (env as unknown as { DB: D1Database }).DB;
const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const digest = async (s: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))))
    .map((n) => n.toString(16).padStart(2, '0'))
    .join('');
export async function POST(req: Request) {
  try {
    if (req.headers.get('origin') && req.headers.get('origin') !== new URL(req.url).origin)
      return reply({ error: '请求来源无效' }, 403);
    const raw = await req.text();
    if (raw.length > 4096) return reply({ error: '请求过大' }, 400);
    const b = JSON.parse(raw) as {
      op: string;
      id?: string;
      name?: string;
      revision?: number;
      ready?: boolean;
      action?: DuelAction;
    };
    const token = req.headers.get('authorization')?.replace(/^Bearer /, '') || '';
    if (!/^[a-f0-9-]{36,64}$/i.test(token))
      return reply({ error: '缺少玩家凭证，请刷新重试' }, 401);
    const key = await digest(token),
      name =
        String(b.name || '旅行商人')
          .trim()
          .slice(0, 16) || '旅行商人';
    if (b.op === 'create') {
      const id = 'D' + crypto.randomUUID().replaceAll('-', '').slice(0, 9).toUpperCase(),
        pid = crypto.randomUUID();
      const state: RoomState = {
        kind: 'duel-v1',
        game: createDuel([makeDuelPlayer(pid, name)], true),
        keys: { [pid]: key },
      };
      await db()
        .prepare('INSERT INTO rooms (id,state,revision,expires) VALUES (?,?,0,?)')
        .bind(id, JSON.stringify(state), Date.now() + 86400000)
        .run();
      return reply({ id, pid, revision: 0, game: publicDuel(state.game, pid) });
    }
    const id = String(b.id || '').toUpperCase();
    if (!/^D[A-F0-9]{9}$/.test(id)) throw Error('请输入 10 位标准对决房间码');
    const row = await db()
      .prepare('SELECT state,revision,expires FROM rooms WHERE id=?')
      .bind(id)
      .first<{ state: string; revision: number; expires: number }>();
    if (!row || row.expires < Date.now())
      return reply({ error: '房间不存在或已超过 24 小时有效期' }, 404);
    const state = JSON.parse(row.state) as RoomState;
    if (state.kind !== 'duel-v1') throw Error('该房间属于旧版商会玩法');
    let pid = Object.keys(state.keys).find((p) => state.keys[p] === key);
    if (b.op === 'join' && !pid) {
      if (state.game.status !== 'waiting') throw Error('对局已开始');
      if (state.game.players.length >= 2) throw Error('标准对决房间已满');
      pid = crypto.randomUUID();
      state.keys[pid] = key;
      state.game.players.push(makeDuelPlayer(pid, name));
    } else {
      if (!pid) return reply({ error: '请先加入房间' }, 403);
      if (b.op === 'get' || b.op === 'join')
        return reply({ id, pid, revision: row.revision, game: publicDuel(state.game, pid) });
      if (b.revision !== row.revision)
        return reply({ error: '棋局已更新，请重试', conflict: true }, 409);
      if (b.op === 'ready') {
        if (state.game.status !== 'waiting') throw Error('对局已经开始');
        state.game.players.find((p) => p.id === pid)!.ready = !!b.ready;
      } else if (b.op === 'start') {
        if (state.game.players[0].id !== pid) throw Error('只有房主可以开始');
        if (state.game.players.length !== 2 || state.game.players.some((p) => !p.ready))
          throw Error('需要两人全部准备');
        startDuel(state.game);
      } else if (b.op === 'rematch') {
        if (state.game.status !== 'finished' || state.game.players[0].id !== pid)
          throw Error('对局结束后由房主开启下一局');
        state.game = createDuel(
          state.game.players.map((p) => makeDuelPlayer(p.id, p.name)),
          true,
        );
      } else if (b.op === 'act') {
        if (!b.action) throw Error('缺少行动');
        state.game = duelAct(state.game, pid, b.action);
      } else if (b.op === 'leave') {
        if (state.game.status !== 'waiting') throw Error('对局中请使用认输或返回大厅');
        state.game.players = state.game.players.filter((p) => p.id !== pid);
        delete state.keys[pid];
      } else throw Error('未知操作');
    }
    const result = await db()
      .prepare('UPDATE rooms SET state=?,revision=revision+1 WHERE id=? AND revision=?')
      .bind(JSON.stringify(state), id, row.revision)
      .run();
    if (!result.meta.changes)
      return reply({ error: '另一位玩家刚刚更新了房间，请重试', conflict: true }, 409);
    return reply({ id, pid, revision: row.revision + 1, game: publicDuel(state.game, pid!) });
  } catch (e) {
    return reply({ error: e instanceof Error ? e.message : '房间服务暂时不可用' }, 400);
  }
}
