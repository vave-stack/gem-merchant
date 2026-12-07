'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  Gem,
  Crown,
  Swords,
  Users,
  ArrowRight,
  Copy,
  Check,
  Volume2,
  VolumeX,
  BookOpen,
  X,
  Zap,
  Landmark,
  ChevronLeft,
  RefreshCw,
  LogOut,
  Shield,
  Coins,
  Sparkles,
} from 'lucide-react';
import {
  act,
  affordable,
  botAction,
  colors,
  cost,
  createGame,
  gems,
  modes,
  player,
  total,
  type Action,
  type Card,
  type Game,
  type Mode,
  type Player,
} from '../lib/game';
import { GemBoard } from '../components/gem-board';
import { boardFor, isBoardLine } from '../lib/game';
import { merchants, nobles as court, getCharacterLine, getMerchantTitle } from '../lib/characters';
type Room = {
  id: string;
  pid: string;
  revision: number;
  game: Game;
  capacity: number;
};
function roomInviteUrl(id: string) {
  const query = new URLSearchParams({ room: id });
  return new URL(`?${query}`, location.href).href;
}
const tint = (i: number) => ({ '--gem': colors[i] }) as CSSProperties;
function Jewel({ i = 0, large = false }: { i?: number; large?: boolean }) {
  return (
    <span className={'jewel ' + (large ? 'large' : '')} style={tint(i)}>
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <path d="M20 9 60 9 77 31 40 75 3 31Z" fill="currentColor" />
        <path d="m20 9 9 22H3Zm40 0-9 22h26ZM29 31l11 44L3 31Z" fill="#ffffff" opacity=".28" />
        <path d="m29 31 11 44 11-44Zm-9-22 20 0-11 22Z" fill="#fff" opacity=".13" />
        <path d="M40 9 60 9 51 31H29Z" fill="#fff" opacity=".45" />
        <path d="m51 31-11 44 37-44Z" fill="#001b30" opacity=".25" />
      </svg>
    </span>
  );
}
function Portrait({ index, className = '' }: { index: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={'portrait ' + className}
      style={{
        backgroundImage: "url('./art/characters.webp')",
        backgroundSize: '400% 200%',
        backgroundPosition: ((index % 4) * 100) / 3 + '% ' + (index < 4 ? '0%' : '100%'),
      }}
    />
  );
}
export default function Home() {
  const [game, setGame] = useState<Game | null>(null),
    [room, setRoom] = useState<Room | null>(null),
    [screen, setScreen] = useState<'lobby' | 'game' | 'room'>('lobby'),
    [mode, setMode] = useState<Mode>('classic'),
    [opponent, setOpponent] = useState<'bot' | 'local' | 'online'>('bot'),
    [name, setName] = useState('旅行商人'),
    [capacity, setCapacity] = useState(2),
    [code, setCode] = useState(''),
    [selection, setSelection] = useState<number[]>([]),
    [detail, setDetail] = useState<Card | null>(null),
    [modal, setModal] = useState<'rules' | 'exchange' | 'exit' | null>(null),
    [from, setFrom] = useState(0),
    [to, setTo] = useState(1),
    [busy, setBusy] = useState(false),
    [toast, setToast] = useState(''),
    [connection, setConnection] = useState(true),
    [muted, setMuted] = useState(true),
    [resume, setResume] = useState(false),
    [handoff, setHandoff] = useState(false);
  const token = useRef(''),
    roomRef = useRef<Room | null>(null),
    audio = useRef<AudioContext | null>(null),
    pending = useRef(false);
  const [profile, setProfile] = useState<number | null>(null),
    [catCount, setCatCount] = useState(0),
    [burst, setBurst] = useState<{
      title: string;
      body: string;
      scored: boolean;
    } | null>(null);
  const [boardTab, setBoardTab] = useState<'table' | 'gems' | 'players' | 'court'>('table');
  const [goldCell, setGoldCell] = useState<number | null>(null);
  const previousGame = useRef<Game | null>(null);
  useEffect(() => {
    if (screen !== 'game' || !game) {
      previousGame.current = null;
      return;
    }
    const before = previousGame.current;
    previousGame.current = game;
    if (!before || before.players.length !== game.players.length) return;
    const changed = game.players.find((p) => {
      const old = before.players.find((o) => o.id === p.id);
      return (
        old &&
        (p.p > old.p ||
          p.b.reduce((a, b) => a + b, 0) > old.b.reduce((a, b) => a + b, 0) ||
          p.reserved.length > old.reserved.length)
      );
    });
    if (!changed) return;
    const old = before.players.find((p) => p.id === changed.id)!;
    const gain = changed.p - old.p;
    const bought = changed.b.reduce((a, b) => a + b, 0) > old.b.reduce((a, b) => a + b, 0);
    setBurst({
      title: gain > 0 ? '声望 +' + gain : bought ? '成交！' : '落槌，留给你了',
      body:
        changed.name +
        (gain > 0 ? '的名声传遍了翡翠港' : bought ? '的商会又添一座产业' : '预留了一张心仪的卡牌'),
      scored: gain > 0,
    });
  }, [game, screen]);
  useEffect(() => {
    if (!burst) return;
    const t = setTimeout(() => setBurst(null), 2800);
    return () => clearTimeout(t);
  }, [burst]);
  useEffect(() => {
    function close(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setProfile(null);
        setDetail(null);
        setModal(null);
      }
    }
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, []);
  const notify = (t: string) => setToast(t);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(''), 4000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  function sound() {
    if (muted) return;
    try {
      audio.current ??= new AudioContext();
      const a = audio.current,
        o = a.createOscillator(),
        v = a.createGain();
      o.connect(v);
      v.connect(a.destination);
      o.frequency.setValueAtTime(660, a.currentTime);
      o.frequency.exponentialRampToValueAtTime(990, a.currentTime + 0.12);
      v.gain.setValueAtTime(0.08, a.currentTime);
      v.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.25);
      o.start();
      o.stop(a.currentTime + 0.25);
    } catch {}
  }
  useEffect(() => {
    try {
      token.current = localStorage.getItem('gm-token') || crypto.randomUUID();
      localStorage.setItem('gm-token', token.current);
      setName(localStorage.getItem('gm-name') || '旅行商人');
      setResume(!!localStorage.getItem('gm-save-v2'));
      const invite = new URLSearchParams(location.search).get('room');
      if (invite) {
        setCode(invite.toUpperCase());
        setOpponent('online');
      } else {
        const last = localStorage.getItem('gm-room');
        if (last) {
          setCode(last);
          setOpponent('online');
        }
      }
    } catch {
      token.current = crypto.randomUUID();
    }
  }, []);
  function accept(r: Room) {
    if (roomRef.current?.id === r.id && roomRef.current.revision > r.revision) return;
    roomRef.current = r;
    setRoom(r);
    setGame(r.game);
    setScreen(r.game.status === 'waiting' ? 'room' : 'game');
    setConnection(true);
    try {
      localStorage.setItem('gm-room', r.id);
    } catch {}
  }
  async function request(body: Record<string, unknown>) {
    const res = await fetch('./api/room', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token.current },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(12000),
    });
    const r = (await res.json()) as Room & {
      error?: string;
    };
    if (!res.ok) throw Error(r.error || '连接失败');
    return r as Room;
  }
  async function roomCall(op: string, extra: Record<string, unknown> = {}) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      const r = await request({
        op,
        id: roomRef.current?.id || code,
        revision: roomRef.current?.revision,
        name,
        mode,
        capacity,
        ...extra,
      });
      accept(r);
      sound();
    } catch (e) {
      notify(e instanceof Error ? e.message : '连接失败，请重试');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!room?.id) return;
    let disposed = false,
      running = false;
    const tick = async () => {
      if (running || pending.current) return;
      running = true;
      try {
        const r = await request({ op: 'get', id: room.id });
        if (!disposed) accept(r);
      } catch {
        if (!disposed) setConnection(false);
      } finally {
        running = false;
      }
    };
    const timer = setInterval(tick, 2000);
    return () => {
      disposed = true;
      clearInterval(timer);
    };
  }, [room?.id]);
  useEffect(() => {
    if (game && !room && screen === 'game') {
      try {
        localStorage.setItem('gm-save-v2', JSON.stringify({ game, opponent }));
        setResume(true);
      } catch {}
    }
  }, [game, room, screen, opponent]);
  useEffect(() => {
    if (
      !game ||
      room ||
      screen !== 'game' ||
      game.status !== 'playing' ||
      !game.players[game.turn].bot
    )
      return;
    const t = setTimeout(() => {
      try {
        setGame(act(game, game.players[game.turn].id, botAction(game)));
      } catch (e) {
        notify(String(e));
      }
    }, 850);
    return () => clearTimeout(t);
  }, [game, room, screen]);
  const me =
    game?.players.find(
      (p) => p.id === (room?.pid || (opponent === 'local' ? game.players[game.turn].id : 'you')),
    ) || game?.players[0];
  useEffect(() => {
    setSelection([]);
    setGoldCell(null);
  }, [game?.turn, game?.round, screen]);
  const myTurn =
    !!game &&
    game.status === 'playing' &&
    game.players[game.turn].id === me?.id &&
    !me?.bot &&
    !busy &&
    !handoff;
  function begin() {
    setBoardTab('table');
    try {
      localStorage.setItem('gm-name', name);
    } catch {}
    if (opponent === 'online') {
      roomCall('create');
      return;
    }
    setRoom(null);
    roomRef.current = null;
    setGame(
      createGame(mode, [
        player('you', name || '旅行商人'),
        player('other', opponent === 'bot' ? '维多利亚 · 商会代理' : '商人二', opponent === 'bot'),
      ]),
    );
    setSelection([]);
    setHandoff(false);
    setScreen('game');
    sound();
  }
  function load() {
    setBoardTab('table');
    try {
      const save = JSON.parse(localStorage.getItem('gm-save-v2') || '');
      setGame(save.game);
      setOpponent(save.opponent);
      setScreen('game');
      setRoom(null);
      roomRef.current = null;
    } catch {
      notify('存档无法读取，请开始新对局');
    }
  }
  async function move(a: Action) {
    if (!myTurn) return;
    try {
      if (room) await roomCall('act', { action: a });
      else if (game) {
        const next = act(game, me!.id, a);
        setGame(next);
        if (opponent === 'local' && next.status === 'playing') setHandoff(true);
        sound();
      }
      setSelection([]);
      setGoldCell(null);
      setDetail(null);
      setModal(null);
    } catch (e) {
      notify(e instanceof Error ? e.message : '操作失败');
    }
  }
  function choose(i: number) {
    if (!myTurn || !game) return;
    const board = boardFor(game);
    if (board[i] === null) return;
    if (board[i] === 5) {
      setSelection([]);
      setGoldCell(goldCell === i ? null : i);
      notify('已选择金币，请点击一张市场卡牌并预留');
      return;
    }
    setGoldCell(null);
    if (selection.includes(i)) {
      const next = selection.filter((x) => x !== i);
      setSelection(next.length && !isBoardLine(board, next) ? [] : next);
      return;
    }
    const next = [...selection, i];
    if (!isBoardLine(board, next)) {
      notify('请沿连续横线、竖线或斜线选取，最多三颗');
      return;
    }
    if (total(me!) + next.length > 10) {
      notify('宝石袋上限为 10，请先购买或交换');
      return;
    }
    setSelection(next);
    sound();
  }
  async function copy() {
    const url = roomInviteUrl(room!.id);
    try {
      await navigator.clipboard.writeText(url);
      notify('邀请链接已复制，发送给朋友即可加入');
    } catch {
      notify('请复制下方显示的邀请链接');
    }
  }
  async function leave() {
    if (room && game?.status === 'waiting') {
      try {
        await request({ op: 'leave', id: room.id, revision: room.revision });
      } catch (e) {
        notify(String(e));
        return;
      }
    }
    setRoom(null);
    roomRef.current = null;
    setScreen('lobby');
    setModal(null);
    setDetail(null);
    setHandoff(false);
    try {
      localStorage.removeItem('gm-room');
      history.replaceState(null, '', '/');
    } catch {}
  }
  const cardView = (c: Card) => {
    const canBuy = !!game && !!me && game.status === 'playing' && affordable(game, me, c);
    return (
      <button
        key={c.id}
        className={'trade-card ' + (canBuy ? 'can-buy' : '')}
        onClick={() => setDetail(c)}
        style={tint(c.c)}
        aria-label={
          gems[c.c] +
          ['矿场', '工坊', '宫殿'][c.t] +
          '，' +
          c.p +
          '声望，' +
          (canBuy ? (myTurn ? '可购买' : '费用足够') : '查看费用')
        }
      >
        <div className="card-statbar">
          <span className="card-prestige" title="声望">
            <Crown size={13} />
            <b>{c.p}</b>
          </span>
          <span className="card-bonus" title={gems[c.c] + '永久折扣 +1'}>
            <Jewel i={c.c} />
            <b>{gems[c.c]}</b>
          </span>
        </div>
        <div
          className="card-scene"
          style={{
            backgroundImage: "url('./art/locations.webp')",
            backgroundSize: '300% auto',
            backgroundPosition: c.t * 50 + '% 45%',
          }}
        >
          {canBuy && (
            <span className="buy-ribbon">
              <Check size={12} />
              {myTurn ? '可购买' : '费用足够'}
            </span>
          )}
        </div>
        <div className="card-info">
          <span>
            {['雾谷', '月湾', '赤沙', '星岭', '金河'][c.c]}
            {['矿场', '工坊', '宫殿'][c.t]}
          </span>
          <div className="costs">
            {c.cost.map(
              (n, i) =>
                n > 0 && (
                  <span key={i} aria-label={gems[i] + ' ' + n} title={gems[i]} style={tint(i)}>
                    {n}
                  </span>
                ),
            )}
          </div>
        </div>
      </button>
    );
  };
  return (
    <div className={'app ' + (screen === 'game' ? 'in-game' : '')}>
      <header className="topbar">
        <button className="brand" onClick={() => screen !== 'lobby' && setModal('exit')}>
          <span className="brand-icon">
            <Gem size={24} />
          </span>
          <span>
            宝石商人<small>THE GEM MERCHANT</small>
          </span>
        </button>
        <nav>
          <span className="season">翡翠港 · 商会纪元</span>
          <button
            className="icon-button"
            onClick={() => setMuted(!muted)}
            aria-label={muted ? '开启音效' : '关闭音效'}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          <button className="help-button" aria-label="玩法指南" onClick={() => setModal('rules')}>
            <BookOpen size={17} />
            <span>玩法指南</span>
          </button>
        </nav>
      </header>
      {screen === 'lobby' ? (
        <main className="lobby">
          <div className="hero">
            <div className="hero-copy">
              <div className="eyebrow">
                <span /> 策略 · 财富 · 荣耀
              </div>
              <h1>
                每一颗宝石，
                <br />
                都是帝国的起点。
              </h1>
              <p>
                从翡翠港的一间小工坊出发。投资矿场、争取贵族，
                <br className="desktop" />
                在与朋友的博弈中，成为最负盛名的宝石商人。
              </p>
              <div className="hero-tags">
                <span>
                  <Users size={14} /> 2–4 人联机
                </span>
                <span>
                  <Shield size={14} /> 回合制策略
                </span>
                <span>
                  <Sparkles size={14} /> 三种规则
                </span>
              </div>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="orbit o1" />
              <div className="orbit o2" />
              <div className="art-diamond d1">
                <Jewel i={0} large />
              </div>
              <div className="art-diamond d2">
                <Jewel i={4} large />
              </div>
              <div className="art-diamond d3">
                <Jewel i={1} large />
              </div>
              <div className="art-label">
                EMERALD HARBOR <span>EST. 1482</span>
              </div>
              <span className="spark sp1">✧</span>
              <span className="spark sp2">✦</span>
            </div>
          </div>
          <section className="lobby-content">
            <div className="section-heading">
              <div>
                <span className="eyebrow">CHOOSE YOUR JOURNEY</span>
                <h2>开启你的商人之旅</h2>
              </div>
              {resume && (
                <button className="text-button" onClick={load}>
                  <RefreshCw size={15} />
                  继续单机存档
                </button>
              )}
            </div>
            <div className="mode-grid">
              {(Object.keys(modes) as Mode[]).map((m, i) => (
                <button
                  key={m}
                  className={'mode-card ' + (mode === m ? 'chosen' : '')}
                  onClick={() => setMode(m)}
                >
                  <span className="mode-number">0{i + 1}</span>
                  <span className="mode-icon">
                    {i === 0 ? <Landmark /> : i === 1 ? <Zap /> : <Crown />}
                  </span>
                  <h3>{modes[m].name}</h3>
                  <p>{modes[m].sub}</p>
                  <div className="mode-bottom">
                    <span>
                      {modes[m].goal} 声望 · {modes[m].time}
                    </span>
                    <span className="radio">{mode === m && <Check size={13} />}</span>
                  </div>
                </button>
              ))}
            </div>
            <div className="play-config">
              <div className="config-main">
                <div className="tabs">
                  {(
                    [
                      ['bot', '电脑对战'],
                      ['online', '好友房间'],
                      ['local', '同屏对弈'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => setOpponent(key)}
                      className={opponent === key ? 'active' : ''}
                    >
                      {key === 'bot' ? <Swords size={16} /> : <Users size={16} />} {label}
                    </button>
                  ))}
                </div>
                <div className="config-fields">
                  <label>
                    商人昵称
                    <input
                      maxLength={16}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="输入你的昵称"
                    />
                  </label>
                  {opponent === 'online' ? (
                    <label>
                      房间人数
                      <select value={capacity} onChange={(e) => setCapacity(+e.target.value)}>
                        <option value={2}>2 人</option>
                        <option value={3}>3 人</option>
                        <option value={4}>4 人</option>
                      </select>
                    </label>
                  ) : (
                    <p className="config-note">
                      {opponent === 'bot'
                        ? '与商会代理切磋策略，随时保存进度。'
                        : '与朋友共用一台设备，轮流操作。'}
                    </p>
                  )}
                  <button className="primary start" disabled={busy} onClick={begin}>
                    {busy ? '正在连接…' : opponent === 'online' ? '创建好友房间' : '开始对局'}
                    <ArrowRight size={18} />
                  </button>
                </div>
              </div>
              {opponent === 'online' && (
                <div className="join-block">
                  <h3>已有邀请？</h3>
                  <p>输入房间码，和朋友会合。</p>
                  <div>
                    <input
                      aria-label="房间码"
                      placeholder="10 位房间码"
                      value={code}
                      maxLength={10}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                    />
                    <button disabled={busy || code.length !== 10} onClick={() => roomCall('join')}>
                      加入
                    </button>
                  </div>
                </div>
              )}
            </div>
            <div className="lobby-foot">
              <span>✧ 无需下载 · 自动保存单机进度</span>
              <span>你的下一笔交易，改变一切。</span>
            </div>
          </section>
        </main>
      ) : screen === 'room' && room && game ? (
        <main className="waiting">
          <button className="text-button" onClick={leave}>
            <ChevronLeft size={16} />
            离开房间
          </button>
          <div className="waiting-title">
            <span className="eyebrow">PRIVATE TABLE</span>
            <h1>朋友就位，好戏开场。</h1>
            <p>
              {modes[game.mode].name} · {modes[game.mode].goal} 声望 · 最多 {room.capacity} 人
            </p>
          </div>
          <div className="invite-box">
            <div>
              <span className="eyebrow">房间码</span>
              <strong>{room.id}</strong>
            </div>
            <button className="primary" onClick={copy}>
              <Copy size={16} />
              复制邀请链接
            </button>
            <input
              aria-label="邀请链接"
              readOnly
              value={typeof location !== 'undefined' ? roomInviteUrl(room.id) : ''}
            />
          </div>
          <div className="seats">
            {Array.from({ length: room.capacity }, (_, i) => {
              const p = game.players[i];
              return (
                <div className={'seat ' + (p ? 'occupied' : '')} key={i}>
                  <div className="avatar">{p ? <Gem /> : <Users />}</div>
                  <h3>{p ? p.name : '等待商人加入'}</h3>
                  <span>
                    {p ? (i === 0 ? '房主 · ' : '') + (p.ready ? '已准备' : '尚未准备') : '空席'}
                  </span>
                  {p?.ready && <Check className="seat-check" />}
                </div>
              );
            })}
          </div>
          <div className="waiting-actions">
            <button
              className="secondary"
              disabled={busy}
              onClick={() => roomCall('ready', { ready: !me?.ready })}
            >
              {me?.ready ? '取消准备' : '我已准备'}
            </button>
            {game.players[0].id === room.pid && (
              <button
                className="primary"
                disabled={busy || game.players.length < 2 || game.players.some((p) => !p.ready)}
                onClick={() => roomCall('start')}
              >
                开始对局
                <ArrowRight size={17} />
              </button>
            )}
          </div>
          <p className="subtle centered">
            {connection ? '房间实时同步中 · 所有人准备后，由房主开局' : '连接中断，正在重试…'} ·
            房间有效期 24 小时
          </p>
        </main>
      ) : game && me ? (
        <main className={'table-page board-view-' + boardTab}>
          <div className="table-heading">
            <button className="text-button" onClick={() => setModal('exit')}>
              <ChevronLeft size={15} />
              游戏大厅
            </button>
            <div>
              <span className="mode-badge">{modes[game.mode].name}</span>
              <span className="subtle">
                第 {game.round} 回合 · {modes[game.mode].goal} 声望获胜
              </span>
            </div>
            <span className={'connection ' + (!connection ? 'offline' : '')}>
              {room
                ? connection
                  ? '● 联机已连接'
                  : '● 正在重连'
                : '● ' + (opponent === 'bot' ? '电脑对战' : '同屏对弈')}
            </span>
          </div>
          <div className="table-flavor">
            <div>
              <span className="eyebrow">EMERALD HARBOR · THE MERCHANTS' TABLE</span>
              <h1>翡翠港的午后商局</h1>
              <p>贵族已入席，下一笔传奇交易正等着你。</p>
            </div>
            <div className="table-seal">
              <Crown size={22} />
              <span>
                商会
                <br />
                特许
              </span>
            </div>
          </div>
          <div className="board-tabs" aria-label="对弈面板">
            <button aria-pressed={boardTab === 'table'} onClick={() => setBoardTab('table')}>
              牌桌
            </button>
            <button aria-pressed={boardTab === 'gems'} onClick={() => setBoardTab('gems')}>
              选宝石
            </button>
            <button aria-pressed={boardTab === 'players'} onClick={() => setBoardTab('players')}>
              商会 · {game.players.length}
            </button>
            <button aria-pressed={boardTab === 'court'} onClick={() => setBoardTab('court')}>
              贵族 / 预留
            </button>
          </div>
          <div className="mobile-summary">
            <span className="summary-score">
              <Crown size={13} />
              {me.p}/{modes[game.mode].goal}
            </span>
            <div>
              {me.g.map((n, i) => (
                <span key={i} title={gems[i]}>
                  <Jewel i={i} />
                  <b>{n}</b>
                </span>
              ))}
            </div>
            <small>宝石 {total(me)}/10</small>
          </div>
          <div className="mobile-discounts">
            <span>永久折扣</span>
            {me.b.map((n, i) => (
              <span key={i} title={gems[i] + '永久折扣'}>
                <Jewel i={i} />
                <b>{n}</b>
              </span>
            ))}
          </div>
          <div className="game-layout">
            <aside className="players-panel">
              <span className="eyebrow">MERCHANT GUILDS</span>
              <h2>商会席位</h2>
              {game.players.map((p, i) => (
                <div
                  className={
                    'player-panel ' +
                    (game.turn === i && game.status === 'playing' ? 'current' : '')
                  }
                  key={p.id}
                >
                  <button
                    className="merchant-identity"
                    onClick={() => setProfile(i % 4)}
                    aria-label={'认识' + merchants[i % 4].name}
                  >
                    <Portrait index={i % 4} />
                    <span className="merchant-intro">
                      <small>{merchants[i % 4].title}</small>
                      <strong>{merchants[i % 4].name}</strong>
                      <em>点击认识这位商人</em>
                    </span>
                  </button>
                  <div className="player-top">
                    <span className="seat-number">0{i + 1}</span>
                    <div>
                      <strong>{p.name}</strong>
                      <small>{p.id === me.id ? '你的商会' : p.bot ? '电脑商人' : '对手商会'}</small>
                    </div>
                    <span className="player-points">
                      {p.p}
                      <Crown size={12} />
                    </span>
                  </div>
                  <div className="merchant-rank">
                    <Crown size={11} />
                    {getMerchantTitle(p)}
                  </div>
                  <p className="character-line">“{getCharacterLine(game, i)}”</p>
                  <div className="score-track">
                    <i
                      style={{ width: Math.min(100, (p.p / modes[game.mode].goal) * 100) + '%' }}
                    />
                  </div>
                  <div className="mini-wallet">
                    {p.g.map((n, j) => (
                      <span key={j} title={gems[j]}>
                        <Jewel i={j} />
                        {n}
                      </span>
                    ))}
                  </div>
                  <div className="bonuses">
                    {p.b.map((n, j) => (
                      <span key={j} style={tint(j)} title={gems[j] + '永久折扣'}>
                        {n}
                      </span>
                    ))}
                    <small>永久折扣</small>
                  </div>
                  <div className="player-meta">
                    预留 {p.reserved.length}/3{' '}
                    <span>
                      {game.turn === i && game.status === 'playing'
                        ? '正在行动'
                        : '宝石 ' + total(p) + '/10'}
                    </span>
                  </div>
                </div>
              ))}
              {room && (
                <button className="text-button" onClick={copy}>
                  <Copy size={14} />
                  复制房间邀请
                </button>
              )}
              <details className="log">
                <summary>交易记录</summary>
                {game.log.slice(0, 5).map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </details>
            </aside>
            <section className="market-panel">
              <div className={'turn-banner ' + (myTurn ? 'your-turn' : '')}>
                <span className="turn-orb" />
                <div>
                  <strong>
                    {game.status === 'finished'
                      ? '对局结束'
                      : myTurn
                        ? '轮到你了，商人。'
                        : game.players[game.turn].name + ' 正在思考…'}
                  </strong>
                  <small>
                    {myTurn
                      ? '从棋盘连续选宝石，或点击卡牌购买 / 预留。'
                      : '观察市场，准备你的下一步。'}
                  </small>
                </div>
                <span className="turn-mark">
                  {game.status === 'finished' ? <Crown /> : <Swords />}
                </span>
              </div>
              {game.mode === 'guild' && (
                <div className="event-bar">
                  <Sparkles size={15} />
                  商会行情：{gems[game.event]}费用额外减 1 <span>每 3 回合轮换</span>
                </div>
              )}
              <div className="market-label">
                <h2>矿场交易所</h2>
                <span>亮绿边框 = 费用足够 · 顶栏为声望 / 折扣</span>
              </div>
              <div className="market-cards">
                {[2, 1, 0].map((t) => (
                  <div className="market-row" key={t}>
                    <div className={'deck-back deck-' + t} aria-hidden="true">
                      <Gem size={21} />
                      <strong>{['I', 'II', 'III'][t]}</strong>
                      <span>{['矿场', '工坊', '宫殿'][t]}</span>
                    </div>
                    <div className="card-grid">
                      {game.cards.filter((c) => c.t === t).map(cardView)}
                    </div>
                  </div>
                ))}
              </div>
              <GemBoard
                game={game}
                active={myTurn}
                selected={selection}
                gold={goldCell}
                held={total(me)}
                onSelect={choose}
                onClear={() => {
                  setSelection([]);
                  setGoldCell(null);
                }}
                onTake={() => move({ type: 'gather', cells: selection })}
                onRefill={() => move({ type: 'refill' })}
                renderGem={(i) => <Jewel i={i} />}
              />
            </section>
            <aside className="right-panel">
              <div className="nobles-panel">
                <div className="panel-title">
                  <Crown size={18} />
                  <h2>贵族赞助</h2>
                </div>
                <p className="subtle">购买后满足折扣条件，自动获得 3 声望。</p>
                {game.nobles.map((n, i) => (
                  <button
                    key={i}
                    onClick={() => setProfile(i + 4)}
                    aria-label={'拜访' + court[i].name}
                    className={'noble ' + (n.claimed ? 'claimed' : '')}
                  >
                    <Portrait index={i + 4} />
                    <div className="noble-copy">
                      <strong>{court[i].title}</strong>
                      <small>
                        {n.claimed
                          ? '已赞助 ' +
                            (game.players.find((p) => p.id === n.claimed)?.name || '商会')
                          : court[i].name}
                      </small>
                      <div className="noble-cost">
                        {[n.c, (n.c + 1) % 5].map((j) => (
                          <span key={j} style={tint(j)}>
                            {Math.min(me.b[j], 3)}/3 <Jewel i={j} />
                          </span>
                        ))}
                      </div>
                    </div>
                    <span className="noble-points">{n.claimed ? '✓' : '+3'}</span>
                  </button>
                ))}
              </div>
              <div className="reserve-panel">
                <div className="panel-title">
                  <Shield size={18} />
                  <h2>我的预留</h2>
                  <span>{me.reserved.length}/3</span>
                </div>
                {me.reserved.length ? (
                  me.reserved.map((c) => (
                    <button
                      className={
                        'reserve-card ' +
                        (game.status === 'playing' && affordable(game, me, c) ? 'can-buy' : '')
                      }
                      key={c.id}
                      onClick={() => setDetail(c)}
                    >
                      <Jewel i={c.c} />
                      <span>
                        {gems[c.c]}
                        {['矿场', '工坊', '宫殿'][c.t]}
                        <small>
                          {affordable(game, me, c)
                            ? myTurn
                              ? '✓ 可以购买'
                              : '费用足够'
                            : '点击查看费用'}
                        </small>
                      </span>
                      <b>{c.p} ♧</b>
                    </button>
                  ))
                ) : (
                  <div className="empty-reserve">
                    <Shield size={28} />
                    <p>把心仪的矿场留给自己</p>
                    <small>预留卡牌可获得一枚万能金币</small>
                  </div>
                )}
              </div>
              <div className="tools-panel">
                <button disabled={!myTurn} onClick={() => setModal('exchange')}>
                  <RefreshCw size={16} />
                  宝石交换 <span>2 换 1</span>
                </button>
                <button disabled={!myTurn} onClick={() => move({ type: 'pass' })}>
                  <ArrowRight size={16} />
                  休整一回合
                </button>
              </div>
              <div className="court-companion">
                <button
                  onClick={() => {
                    setCatCount((v) => v + 1);
                    sound();
                  }}
                  aria-label="逗逗商会猫"
                >
                  <Portrait index={7} />
                  <div>
                    <strong>商会猫 · 小金币</strong>
                    <small>点我，听听港口小道消息</small>
                  </div>
                  <span>✧</span>
                </button>
                <p className="cat-line" aria-live="polite">
                  {
                    [
                      '喵，这些闪亮的石头可以拿来玩么？',
                      '袋子满啦？两颗同色宝石可以换棋盘上一颗新颜色。',
                      '我替你盯着贵族。两种折扣各三点，他们就会来！',
                      '先拿低价矿场攒折扣，宫殿也会变得亲切。',
                      '棋盘上有金币才能预留卡牌。我喜欢金币！',
                      '本猫宣布：这张桌子上最有身价的，是我。',
                    ][catCount % 6]
                  }
                </p>
              </div>
            </aside>
          </div>
        </main>
      ) : null}
      {profile !== null && (
        <div className="overlay" onClick={() => setProfile(null)}>
          <section
            className="dialog character-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="人物图鉴"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="close" onClick={() => setProfile(null)} aria-label="关闭人物图鉴">
              <X />
            </button>
            <Portrait index={profile} className="profile-portrait" />
            <span className="eyebrow">
              {profile < 4 ? 'MERCHANT CHRONICLES' : 'THE NOBLE COURT'}
            </span>
            <h2>{(profile < 4 ? merchants[profile] : court[profile - 4]).name}</h2>
            <div className="profile-title">
              {(profile < 4 ? merchants[profile] : court[profile - 4]).title}
            </div>
            <blockquote>
              “{(profile < 4 ? merchants[profile] : court[profile - 4]).quote}”
            </blockquote>
            <p>{(profile < 4 ? merchants[profile] : court[profile - 4]).bio}</p>
            <div className="profile-facts">
              <span>{(profile < 4 ? merchants[profile] : court[profile - 4]).personality}</span>
              <small>
                {profile < 4
                  ? '人物为故事装扮，不提供额外属性'
                  : game?.nobles[profile - 4]?.claimed
                    ? '已经找到了心仪的商会'
                    : '购买后满足牌面两种折扣各 3 点，即可获得 3 声望'}
              </small>
            </div>
            <button className="primary full" onClick={() => setProfile(null)}>
              回到商局
            </button>
          </section>
        </div>
      )}
      {burst && screen === 'game' && (
        <div className={'trade-burst ' + (burst.scored ? 'scored' : '')} role="status">
          <Sparkles />
          <div>
            <b>{burst.title}</b>
            <span>{burst.body}</span>
          </div>
          <span className="burst-stars" aria-hidden="true">
            ✧ ✦ ✧
          </span>
        </div>
      )}
      {detail && game && me && (
        <div className="overlay" onClick={() => setDetail(null)}>
          <section
            className="dialog card-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="卡牌详情"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="close" onClick={() => setDetail(null)} aria-label="关闭">
              <X />
            </button>
            <div
              className="detail-gem detail-location"
              style={{
                ...tint(detail.c),
                backgroundImage: "url('./art/locations.webp')",
                backgroundSize: '300% auto',
                backgroundPosition: detail.t * 50 + '% 45%',
              }}
            >
              <Jewel i={detail.c} large />
            </div>
            <span className="eyebrow">{['矿场', '工坊', '宫殿'][detail.t]} · 永久折扣</span>
            <h2>
              {gems[detail.c]}
              {['矿场', '工坊', '宫殿'][detail.t]}
            </h2>
            <p>
              获得 <b>{detail.p} 声望</b>，此后购买卡牌的{gems[detail.c]}费用减 1。
            </p>
            <div className="payment">
              <span>折扣后费用</span>
              <div>
                {cost(game, me, detail).map(
                  (n, i) =>
                    n > 0 && (
                      <span key={i}>
                        <Jewel i={i} />
                        {n}
                      </span>
                    ),
                )}
                {cost(game, me, detail).every((n) => n === 0) && <b>免费</b>}
              </div>
            </div>
            <p className="subtle">金币自动补足缺少的宝石。你有 {me.g[5]} 枚金币。</p>
            <div className="dialog-actions">
              <button
                className="primary"
                disabled={!myTurn || !affordable(game, me, detail)}
                onClick={() => move({ type: 'buy', id: detail.id })}
              >
                {affordable(game, me, detail) ? '购买卡牌' : '宝石不足'}
              </button>
              {game.cards.some((c) => c.id === detail.id) && (
                <button
                  className="secondary"
                  disabled={
                    !myTurn ||
                    me.reserved.length >= 3 ||
                    total(me) >= 10 ||
                    !boardFor(game).includes(5)
                  }
                  onClick={() =>
                    move({ type: 'reserve', id: detail.id, cell: goldCell ?? undefined })
                  }
                >
                  预留卡牌
                </button>
              )}
            </div>
          </section>
        </div>
      )}
      {modal && (
        <div className="overlay" onClick={() => setModal(null)}>
          <section
            className="dialog"
            role="dialog"
            aria-modal="true"
            aria-label={modal === 'rules' ? '玩法指南' : modal === 'exit' ? '返回大厅' : '宝石交换'}
            onClick={(e) => e.stopPropagation()}
          >
            <button className="close" onClick={() => setModal(null)} aria-label="关闭">
              <X />
            </button>
            {modal === 'rules' ? (
              <>
                <span className="eyebrow">HOW TO PLAY</span>
                <h2>财富来自远见。</h2>
                <div className="rules">
                  <p>
                    <b>01 · 每回合一个行动</b>从 5×5 棋盘拿取连续横线、竖线或斜线上的 1–3
                    颗宝石，不能跨过空格或金币；拿取会留下空位。也可购买、预留、交换或休整。
                  </p>
                  <p>
                    <b>02 · 建立你的引擎</b>
                    每张矿场提供对应颜色的永久折扣。费用不足时，金币自动补足。宝石持有上限 10 颗。
                  </p>
                  <p>
                    <b>03 · 抢占先机</b>
                    最多预留三张卡牌；需从棋盘拿取一枚金币，宝石袋也需有空位。可先点选金币，再点卡牌预留。交换用两颗同色换棋盘上一颗其他颜色。
                  </p>
                  <p>
                    <b>04 · 贵族与胜利</b>购买后，满足两种折扣各 3 点可领取对应贵族的 3
                    声望，每次最多一位。率先达到目标声望立即获胜。
                  </p>
                  <p>
                    <b>棋盘补充</b>
                    每回合可补充一次，不占用行动；袋内宝石随机填入空格，购买支付的宝石返回袋中。这是结合现有商会模式的棋盘采集改版，未引入对决版的珍珠、特权和皇冠。
                  </p>
                  <p>
                    <b>三种规则</b>经典：15 声望；快速：10 声望、开局各色宝石一颗；风云：18
                    声望，每三回合轮换一种额外减 1 的宝石行情。
                  </p>
                  <p>
                    <b>好友房间</b>创建房间后复制邀请链接。2–4
                    位玩家全部准备，由房主开始。刷新可重连；请保留当前浏览器存储。房间 24 小时有效。
                  </p>
                </div>
                <button className="primary full" onClick={() => setModal(null)}>
                  准备好经商了
                </button>
              </>
            ) : modal === 'exchange' ? (
              <>
                <RefreshCw className="dialog-emblem" />
                <h2>宝石交换</h2>
                <p>用两颗同色宝石，换取棋盘上另一种宝石。占用一个回合。</p>
                <div className="exchange-fields">
                  <label>
                    交出 2 颗
                    <select value={from} onChange={(e) => setFrom(+e.target.value)}>
                      {gems.slice(0, 5).map((g, i) => (
                        <option key={g} value={i}>
                          {g}（持有 {me?.g[i]}）
                        </option>
                      ))}
                    </select>
                  </label>
                  <ArrowRight />
                  <label>
                    获得 1 颗
                    <select value={to} onChange={(e) => setTo(+e.target.value)}>
                      {gems.slice(0, 5).map((g, i) => (
                        <option key={g} value={i}>
                          {g}（棋盘 {game ? boardFor(game).filter((c) => c === i).length : 0}）
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <button
                  className="primary full"
                  disabled={
                    !myTurn ||
                    from === to ||
                    !me ||
                    me.g[from] < 2 ||
                    !game ||
                    !boardFor(game).includes(to)
                  }
                  onClick={() => move({ type: 'exchange', from, to })}
                >
                  确认交换
                </button>
              </>
            ) : (
              <>
                <LogOut className="dialog-emblem" />
                <h2>返回游戏大厅？</h2>
                <p>
                  {room
                    ? '房间和对局会保留，可用房间码重新进入。对局期间离开不会跳过你的回合。'
                    : '单机对局已自动保存，下次可继续。'}
                </p>
                <div className="dialog-actions">
                  <button className="secondary" onClick={() => setModal(null)}>
                    继续游戏
                  </button>
                  <button className="primary" onClick={leave}>
                    返回大厅
                  </button>
                </div>
                {room && myTurn && (
                  <button
                    className="text-button danger"
                    onClick={() => move({ type: 'surrender' })}
                  >
                    认输并结束本局（领先对手获胜）
                  </button>
                )}
              </>
            )}
          </section>
        </div>
      )}
      {handoff && game && (
        <div className="overlay">
          <section className="dialog centered">
            <Users className="dialog-emblem" />
            <h2>请交给 {game.players[game.turn].name}</h2>
            <p>下一位商人，轮到你规划帝国的未来。</p>
            <button className="primary full" onClick={() => setHandoff(false)}>
              我已就位
            </button>
          </section>
        </div>
      )}
      {game?.status === 'finished' && screen === 'game' && !modal && (
        <div className="overlay result-overlay">
          <section className="dialog result">
            <div className="victory-crown">
              <Portrait
                index={
                  Math.max(
                    0,
                    game.players.findIndex((p) => p.id === game.winner),
                  ) % 4
                }
              />
              <Crown size={32} />
            </div>
            <span className="eyebrow">THE MERCHANT'S LEGACY</span>
            <h1>{game.winner === me?.id ? '商会桂冠，属于你。' : '传奇商人，胜负已定。'}</h1>
            <p>{game.players.find((p) => p.id === game.winner)?.name} 赢得了本局</p>
            <div className="standings">
              {game.players
                .slice()
                .sort((a, b) => b.p - a.p)
                .map((p, i) => (
                  <div key={p.id}>
                    <span>0{i + 1}</span>
                    <strong>{p.name}</strong>
                    <b>{p.p} 声望</b>
                  </div>
                ))}
            </div>
            <button className="primary full" onClick={leave}>
              返回大厅 · 再来一局
            </button>
          </section>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
      <footer className="footer">
        宝石商人 <span>·</span> 翡翠港商会 <span>✦</span> 每一步，皆有价值。
      </footer>
    </div>
  );
}
