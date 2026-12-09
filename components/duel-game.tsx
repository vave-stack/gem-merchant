'use client';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  Gem,
  Crown,
  Star,
  ScrollText,
  RotateCcw,
  Hand,
  Plus,
  Check,
  X,
  BookOpen,
  Copy,
  Users,
  Swords,
  Volume2,
  VolumeX,
  ChevronLeft,
  Shield,
  Eye,
  Trophy,
  Anchor,
} from 'lucide-react';
import {
  createDuel,
  makeDuelPlayer,
  duelAct,
  publicDuel,
  cardById,
  price,
  canBuy,
  defaultPayment,
  bonuses,
  prestige,
  crowns,
  colorScores,
  tokenTotal,
  isDuelLine,
  phaseHint,
  GEM_NAMES,
  GEM_COLORS,
  ROYALS,
  type DuelGame,
  type DuelPlayer,
  type DuelAction,
  type DuelCard,
} from '../lib/duel';
import { duelBot } from '../lib/duel-ai';
import { jewelTitle } from '../lib/trade-plan';
import TradePlan from './trade-plan';
import { Bookmark } from 'lucide-react';
import {
  createStoryCampaign,
  fulfillStoryCommission,
  nextStoryChapter,
  retryStoryChapter,
  startStoryChapter,
  storyAct,
  storyBot,
  storyChapter,
  storyCommission,
  storyOffer,
  STORY_SAVE_KEY,
  type StoryCampaign,
  type StoryOfferId,
} from '../lib/harbor-story';
import {
  StoryChapterScreen,
  StoryCommission,
  StoryDuelHud,
  StoryJournal,
  StoryOutcome,
} from './harbor-story';
type Room = { id: string; pid: string; revision: number; game: DuelGame };
export type DuelEntry = 'story' | 'bot' | 'local' | 'online' | 'rules';
const shortPower = { turn: '再动', gem: '同色', privilege: '特权', steal: '夺取' };
const powerNames = { turn: '再行动', gem: '同色宝石', privilege: '获得特权', steal: '拿取对手' };
const powerText = {
  turn: '本回合结束后，再进行一个完整回合。',
  gem: '从棋盘拿取一颗与此牌颜色相同的宝石；没有则略过。',
  privilege: '获得一枚特权；公共区没有时，从对手处取得。',
  steal: '从对手处拿取一颗宝石或珍珠，不能拿黄金。',
};
const tint = (i: number) => ({ '--duel-gem': GEM_COLORS[i] }) as CSSProperties;
function Jewel({ color, n }: { color: number; n?: number }) {
  return (
    <span className={'d-jewel c' + color} style={tint(color)} title={GEM_NAMES[color]}>
      {color === 5 ? (
        <span className="d-pearl" />
      ) : color === 6 ? (
        <span className="d-coin">✦</span>
      ) : (
        <i className="h-facet" aria-hidden="true" />
      )}
      {n !== undefined && <b>{n}</b>}
    </span>
  );
}
function Portrait({ i }: { i: number }) {
  return (
    <span
      className="d-portrait"
      style={{
        backgroundImage: "url('./art/characters.webp')",
        backgroundSize: '400% 200%',
        backgroundPosition: `${((i % 4) * 100) / 3}% ${i < 4 ? 0 : 100}%`,
      }}
    />
  );
}
function PowerIcon({ power }: { power: DuelCard['power'] }) {
  return power === 'turn' ? (
    <RotateCcw size={14} />
  ) : power === 'privilege' ? (
    <ScrollText size={14} />
  ) : power === 'steal' ? (
    <Hand size={14} />
  ) : (
    <Plus size={14} />
  );
}
function Modal({
  title,
  children,
  onClose,
  locked = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  locked?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      className="d-dialog"
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        if (!locked) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !locked) onClose();
      }}
    >
      <section>
        <div className="d-dialog-head">
          <h2>{title}</h2>
          {!locked && (
            <button onClick={onClose} aria-label="关闭">
              <X size={20} />
            </button>
          )}
        </div>
        {children}
      </section>
    </dialog>
  );
}
function Card({
  id,
  me,
  onClick,
  inspectOnly = false,
  tracked = false,
}: {
  id: number;
  me: DuelPlayer;
  onClick: () => void;
  inspectOnly?: boolean;
  tracked?: boolean;
}) {
  const c = cardById(id),
    buy = canBuy(me, c),
    due = price(me, c);
  return (
    <button
      className={'d-card ' + (buy && !inspectOnly ? 'afford ' : '') + (tracked ? 'tracked' : '')}
      onClick={onClick}
      aria-label={`${jewelTitle(c)}，${c.wild ? '变色' : c.color === null ? '珍藏' : GEM_NAMES[c.color]}，${c.tier + 1}级，${c.points}声望，${c.crowns}皇冠${buy ? '，可购买' : ''}${tracked ? '，追踪中' : ''}`}
    >
      <div className="d-card-stats">
        <span className="d-prestige">
          <Star size={13} />
          <b>{c.points}</b>
        </span>
        {c.crowns > 0 && (
          <span className="d-card-crowns">
            <Crown size={14} />
            {c.crowns}
          </span>
        )}
        <span className="d-card-bonus">
          {c.wild ? (
            <span className="d-wild">✦</span>
          ) : c.color !== null ? (
            <Jewel color={c.color} />
          ) : (
            <Shield size={18} />
          )}
          <b className={c.bonus === 1 ? 'd-single-bonus' : ''}>{c.bonus ? `+${c.bonus}` : ''}</b>
        </span>
      </div>
      <div
        className="d-card-art"
        style={{
          backgroundImage:
            c.color !== null
              ? `url('/art/jewels/t${c.tier + 1}-c${c.color}.webp')`
              : `url('/art/harbor-ch${c.tier + 1}.webp')`,
          backgroundPosition: 'center',
          backgroundSize: c.color !== null ? 'contain' : 'cover',
        }}
      >
        <span className="d-card-name">{jewelTitle(c)}</span>
        {tracked && (
          <span className="h-pin-marker" aria-hidden="true">
            <Bookmark size={12} />
          </span>
        )}
        {buy && !inspectOnly && (
          <span className="d-afford">
            <Check size={12} />
            可购
          </span>
        )}
      </div>
      <div className="d-card-bottom">
        <div
          className="d-card-power"
          title={
            c.power
              ? powerText[c.power]
              : c.wild
                ? '复制已有折扣的颜色'
                : c.color === null
                  ? '只计总声望'
                  : '永久折扣'
          }
        >
          {c.power ? (
            <>
              <PowerIcon power={c.power} />
              <span className="d-power-long">{powerNames[c.power]}</span>
              <span className="d-power-short">{shortPower[c.power]}</span>
            </>
          ) : (
            <>
              <span className="d-power-long">
                {c.wild
                  ? '复制已有颜色'
                  : c.color === null
                    ? '总声望'
                    : c.crowns
                      ? '皇冠收藏'
                      : '永久折扣'}
              </span>
              <span className="d-power-short">
                {c.wild ? '变色' : c.color === null ? '声望' : c.crowns ? '皇冠' : '折扣'}
              </span>
            </>
          )}
        </div>
        <div className="d-costs" aria-label="印刷费用">
          {c.cost.map(
            (n, i) =>
              n > 0 && (
                <span
                  key={i}
                  className={due[i] === 0 ? 'discounted' : ''}
                  title={`${GEM_NAMES[i]}：原价 ${n}，你需 ${due[i]}`}
                >
                  <Jewel color={i} />
                  <b>{n}</b>
                </span>
              ),
          )}
        </div>
      </div>
    </button>
  );
}
function Stats({
  p,
  index,
  storyMatch = false,
  current,
  onCards,
}: {
  p: DuelPlayer;
  index: number;
  storyMatch?: boolean;
  current: boolean;
  onCards: () => void;
}) {
  const b = bonuses(p),
    scores = colorScores(p);
  return (
    <section className={'d-player ' + (current ? 'current' : '')}>
      <header>
        <Portrait i={index} />
        <div>
          <strong>{p.name}</strong>
          <small>{current ? '正在行动' : p.bot ? '电脑商人' : '珠宝商人'}</small>
        </div>
        <span className="d-privilege" title="持有特权">
          <ScrollText size={16} />
          {p.privileges}
        </span>
      </header>
      <div className="d-victory-tracks">
        <span title={storyMatch ? '总声望' : '20 声望获胜'}>
          <Star size={15} />
          <b>{prestige(p)}</b>
          <small>{storyMatch ? '声望' : '/20'}</small>
        </span>
        <span title={storyMatch ? '皇冠' : '10 皇冠获胜'}>
          <Crown size={15} />
          <b>{crowns(p)}</b>
          <small>{storyMatch ? '皇冠' : '/10'}</small>
        </span>
        {!storyMatch && (
          <span title="同一颜色的卡牌累计 10 声望获胜">
            <Gem size={15} />
            <b>{Math.max(...scores)}</b>
            <small>/10</small>
          </span>
        )}
      </div>
      <div className="d-wallet">
        {p.tokens.map((n, i) => (
          <span key={i} title={`${GEM_NAMES[i]} ${n}颗`}>
            <Jewel color={i} />
            <b>{n}</b>
          </span>
        ))}
      </div>
      <div className="d-bonuses">
        <small>折扣</small>
        {b.map((n, i) => (
          <span key={i} style={tint(i)} title={`${GEM_NAMES[i]}永久折扣 ${n}`}>
            {n}
          </span>
        ))}
      </div>
      <footer>
        <span>
          筹码 {tokenTotal(p)}/10 · 预留 {p.reserved.length}/3
        </span>
        <button onClick={onCards}>
          <Eye size={13} />
          产业 {p.owned.length}
        </button>
      </footer>
    </section>
  );
}
export default function DuelApp({
  onLegacy,
  onHarbor,
  entry = 'bot',
}: {
  onLegacy: () => void;
  onHarbor?: () => void;
  entry?: DuelEntry;
}) {
  const isStory = entry === 'story';
  const [trackedByPlayer, setTrackedByPlayer] = useState<Record<string, number | null>>({});
  const [story, setStory] = useState<StoryCampaign | null>(null);
  const [showStoryMatch, setShowStoryMatch] = useState(false);
  const [duelGame, setGame] = useState<DuelGame | null>(null),
    [room, setRoom] = useState<Room | null>(null),
    [name, setName] = useState('旅行商人'),
    [kind, setKind] = useState<'bot' | 'local' | 'online'>(
      entry === 'local' || entry === 'online' ? entry : 'bot',
    ),
    [code, setCode] = useState(''),
    [resume, setResume] = useState(false),
    [busy, setBusy] = useState(false),
    [online, setOnline] = useState(true),
    [toast, setToast] = useState(''),
    [tab, setTab] = useState<'market' | 'board' | 'players'>('market'),
    [modal, setModal] = useState<
      'rules' | 'exit' | 'reserves' | 'refill' | 'surrender' | 'journal' | 'commission' | null
    >(entry === 'rules' ? 'rules' : null),
    [detail, setDetail] = useState<number | null>(null),
    [inventory, setInventory] = useState<number | null>(null),
    [selected, setSelected] = useState<number[]>([]),
    [usePrivilege, setUsePrivilege] = useState(false),
    [drop, setDrop] = useState<number[]>(Array(7).fill(0)),
    [payment, setPayment] = useState<number[] | null>(null),
    [handoff, setHandoff] = useState(false),
    [soundOn, setSoundOn] = useState(false);
  const game = isStory ? (showStoryMatch ? (story?.game ?? null) : null) : duelGame;
  const commission = story && isStory ? storyCommission(story) : null;
  const token = useRef(''),
    roomRef = useRef<Room | null>(null),
    pending = useRef(false),
    audio = useRef<AudioContext | null>(null);
  const me =
    game?.players.find(
      (p) => p.id === (room?.pid || (kind === 'local' ? game.players[game.turn]?.id : 'human')),
    ) || game?.players[0];
  const active =
    !!game &&
    game.status === 'playing' &&
    game.players[game.turn]?.id === me?.id &&
    !me?.bot &&
    !busy &&
    !handoff;
  const notify = (s: string) => setToast(s);
  function chime() {
    if (!soundOn) return;
    try {
      audio.current ??= new AudioContext();
      const a = audio.current,
        o = a.createOscillator(),
        g = a.createGain();
      o.connect(g);
      g.connect(a.destination);
      o.frequency.setValueAtTime(650, a.currentTime);
      o.frequency.exponentialRampToValueAtTime(920, a.currentTime + 0.12);
      g.gain.setValueAtTime(0.05, a.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.2);
      o.start();
      o.stop(a.currentTime + 0.2);
    } catch {}
  }
  useEffect(() => {
    if (isStory) {
      let playerName = '旅行商人';
      try {
        playerName = localStorage.getItem('duel-name') || playerName;
        const saved = JSON.parse(
          localStorage.getItem(STORY_SAVE_KEY) || 'null',
        ) as StoryCampaign | null;
        if (
          saved?.version === 1 &&
          [0, 1, 2].includes(saved.chapter) &&
          ['briefing', 'playing', 'won', 'lost', 'ending'].includes(saved.stage) &&
          Array.isArray(saved.completed) &&
          typeof saved.stats?.turns === 'number' &&
          (saved.stage === 'briefing' || saved.game?.version === 1)
        ) {
          setStory(saved);
          return;
        }
      } catch {}
      setStory(createStoryCampaign(playerName));
      return;
    }
    try {
      token.current = localStorage.getItem('duel-token') || crypto.randomUUID();
      localStorage.setItem('duel-token', token.current);
      setName(localStorage.getItem('duel-name') || '旅行商人');
      setResume(!!localStorage.getItem('duel-save-v1'));
      const invite = new URLSearchParams(location.search).get('duel');
      if (invite) {
        setCode(invite.toUpperCase());
        setKind('online');
      } else {
        const last = localStorage.getItem('duel-room');
        if (last) setCode(last);
      }
    } catch {
      token.current = crypto.randomUUID();
    }
  }, [isStory]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (!isStory && game && !room) {
      try {
        localStorage.setItem('duel-save-v1', JSON.stringify({ game, kind }));
        setResume(true);
      } catch {}
    }
  }, [game, room, kind, isStory]);
  useEffect(() => {
    setSelected([]);
    setUsePrivilege(false);
    setDrop(Array(7).fill(0));
    setDetail(null);
    setPayment(null);
    if (game?.phase === 'reserve') setTab('market');
    if (game?.phase === 'gem') setTab('board');
  }, [game?.phase, game?.turnNumber]);
  function accept(r: Room) {
    if (roomRef.current?.id === r.id && roomRef.current.revision > r.revision) return;
    roomRef.current = r;
    setRoom(r);
    setGame(r.game);
    setOnline(true);
    try {
      localStorage.setItem('duel-room', r.id);
    } catch {}
  }
  async function request(body: Record<string, unknown>) {
    const res = await fetch('./api/duel-room', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token.current },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(12000),
    });
    const data = (await res.json()) as Room & { error?: string };
    if (!res.ok) throw Error(data.error || '连接失败');
    return data;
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
        ...extra,
      });
      accept(r);
      return r;
    } catch (e) {
      notify(e instanceof Error ? e.message : '连接失败');
      return null;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!room?.id) return;
    let closed = false,
      running = false;
    const tick = async () => {
      if (running || pending.current) return;
      running = true;
      try {
        const r = await request({ op: 'get', id: room.id });
        if (!closed) accept(r);
      } catch {
        if (!closed) setOnline(false);
      } finally {
        running = false;
      }
    };
    const t = setInterval(tick, 1800);
    return () => {
      closed = true;
      clearInterval(t);
    };
  }, [room?.id]);
  useEffect(() => {
    if (!game || room || game.status !== 'playing' || !game.players[game.turn].bot) return;
    const t = setTimeout(() => {
      try {
        const playerId = game.players[game.turn].id;
        if (isStory && story) saveStory(storyAct(story, playerId, storyBot(story)));
        else setGame(duelAct(game, playerId, duelBot(publicDuel(game, playerId))));
      } catch (e) {
        notify(String(e));
      }
    }, 650);
    return () => clearTimeout(t);
  }, [game, room, isStory, story]);
  function saveStory(next: StoryCampaign) {
    setStory(next);
    try {
      localStorage.setItem(STORY_SAVE_KEY, JSON.stringify(next));
    } catch {}
  }
  function beginStory(offer: StoryOfferId) {
    if (!story) return;
    try {
      saveStory(startStoryChapter(story, offer));
      setShowStoryMatch(true);
      setTab('board');
    } catch (error) {
      notify(error instanceof Error ? error.message : '无法开始章节');
    }
  }
  function deliverStoryCommission() {
    if (!story) return;
    try {
      saveStory(fulfillStoryCommission(story));
      setSelected([]);
      setUsePrivilege(false);
      setModal(null);
      chime();
      notify('交付成功 · 已得特权');
    } catch (error) {
      notify(error instanceof Error ? error.message : '无法交付委托');
    }
  }
  function continueStory() {
    if (!story) return;
    saveStory(story.stage === 'won' ? nextStoryChapter(story) : retryStoryChapter(story));
    setShowStoryMatch(false);
    setModal(null);
    setInventory(null);
    setDetail(null);
  }
  async function move(action: DuelAction) {
    if (!active || !game || !me) return;
    try {
      if (room) {
        const next = await roomCall('act', { action });
        if (!next) return;
      } else if (isStory && story) {
        saveStory(storyAct(story, me.id, action));
      } else {
        const next = duelAct(game, me.id, action);
        setGame(next);
        if (kind === 'local' && next.status === 'playing' && next.turn !== game.turn)
          setHandoff(true);
      }
      setSelected([]);
      setUsePrivilege(false);
      setDetail(null);
      setModal(null);
      setPayment(null);
      chime();
    } catch (e) {
      notify(e instanceof Error ? e.message : '操作失败');
    }
  }
  function begin() {
    try {
      localStorage.setItem('duel-name', name);
    } catch {}
    if (kind === 'online') {
      roomCall('create');
      return;
    }
    roomRef.current = null;
    setRoom(null);
    setGame(
      createDuel([
        makeDuelPlayer('human', name),
        makeDuelPlayer('other', kind === 'bot' ? '维多利亚' : '商人二', kind === 'bot'),
      ]),
    );
    setSelected([]);
    setTab('market');
    setHandoff(false);
  }
  function load() {
    try {
      const save = JSON.parse(localStorage.getItem('duel-save-v1') || '');
      if (save.game.version !== 1) throw Error();
      setKind(save.kind);
      setGame(save.game);
      setTab('market');
      setRoom(null);
      roomRef.current = null;
    } catch {
      notify('存档不可用，请开始新对局');
    }
  }
  function leave() {
    if (isStory) {
      setShowStoryMatch(false);
      setModal(null);
      setDetail(null);
      setInventory(null);
      return;
    }
    if (room) setCode(room.id);
    setGame(null);
    setRoom(null);
    roomRef.current = null;
    setModal(null);
    setDetail(null);
    setHandoff(false);
    const url = new URL(location.href);
    url.searchParams.delete('duel');
    history.replaceState(null, '', url);
  }
  const invite = () => {
    const url = new URL(location.href);
    url.searchParams.delete('room');
    url.searchParams.delete('mode');
    url.searchParams.set('duel', room!.id);
    return url.href;
  };
  async function copy() {
    try {
      await navigator.clipboard.writeText(invite());
      notify('邀请链接已复制，可发送给朋友');
    } catch {
      notify('请复制房间里显示的邀请链接');
    }
  }
  function chooseCell(i: number) {
    if (!active || !game) return;
    const c = game.board[i];
    if (c === null) return;
    if (game.phase === 'gem') {
      move({ type: 'gem', cell: i });
      return;
    }
    if (game.phase !== 'main') return;
    if (usePrivilege) {
      move({ type: 'privilege', cell: i });
      return;
    }
    if (c === 6) {
      move({ type: 'gold', cell: i });
      return;
    }
    if (selected.includes(i)) {
      const next = selected.filter((x) => x !== i);
      setSelected(next.length && !isDuelLine(game.board, next) ? [] : next);
      return;
    }
    const next = [...selected, i];
    if (!isDuelLine(game.board, next)) {
      notify('沿横、竖或斜线连续选择，最多三颗，不能跨空格或黄金');
      return;
    }
    setSelected(next);
    chime();
  }
  function inspect(id: number) {
    setDetail(id);
    setPayment(me ? defaultPayment(me, cardById(id)) : null);
  }
  function swapPayment(i: number, useGold: boolean) {
    if (!payment || !me) return;
    const p = [...payment];
    if (useGold && p[i] > 0 && p[6] < me.tokens[6]) {
      p[i]--;
      p[6]++;
    } else if (
      !useGold &&
      p[6] > 0 &&
      p[i] < price(me, cardById(detail!))[i] &&
      p[i] < me.tokens[i]
    ) {
      p[i]++;
      p[6]--;
    }
    setPayment(p);
  }
  const ownPhase = active && game && ['color', 'steal', 'royal', 'discard'].includes(game.phase);
  const trackedId = me ? trackedByPlayer[me.id] : null;
  const target =
    game &&
    me &&
    trackedId != null &&
    (game.market.flat().includes(trackedId) || me.reserved.includes(trackedId))
      ? cardById(trackedId)
      : null;
  const playing = game?.status === 'playing';
  useEffect(() => {
    if (!playing) setTrackedByPlayer({});
  }, [playing]);
  return (
    <div className="duel-app">
      <header className="d-header">
        <button className="d-brand" onClick={() => (game ? setModal('exit') : onHarbor?.())}>
          <Gem size={25} />
          <span>
            宝石商人<small>翡翠港 · {isStory ? '失踪的信标' : '标准双人对决'}</small>
          </span>
        </button>
        <nav>
          <button
            onClick={() => setSoundOn((v) => !v)}
            aria-label={soundOn ? '关闭音效' : '开启音效'}
          >
            {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button aria-label="规则" onClick={() => setModal('rules')}>
            <BookOpen size={17} />
            <span>规则</span>
          </button>
          {(game || onHarbor) && (
            <button
              aria-label={game ? (isStory ? '战役地图' : '大厅') : '返回翡翠港'}
              onClick={() => (game ? setModal('exit') : onHarbor?.())}
            >
              {game ? <ChevronLeft size={17} /> : <Anchor size={17} />}
              <span>{game ? (isStory ? '地图' : '大厅') : '翡翠港'}</span>
            </button>
          )}
        </nav>
      </header>
      {isStory && !game ? (
        story && (
          <StoryChapterScreen
            key={`${story.seed}:${story.chapter}:${story.stage}`}
            campaign={story}
            onBegin={beginStory}
            onResume={() => {
              setTab(story.game?.phase === 'reserve' ? 'market' : 'board');
              setShowStoryMatch(true);
            }}
            onRestart={() => saveStory(createStoryCampaign(story.name))}
          />
        )
      ) : !game ? (
        <main className="d-lobby">
          <div className="d-lobby-hero">
            <div className="d-kicker">翡翠港商会 · 双人牌桌</div>
            <h1>{kind === 'online' ? '好友牌桌' : kind === 'local' ? '同屏对弈' : '标准对决'}</h1>
            <p>
              先买下矿石，攒出折扣；或拿走那颗黄金，把心仪的珠宝留给自己。率先达成下列任一目标，即可获胜。
            </p>
            <div className="d-goals">
              <span>
                <Star />
                20 声望
              </span>
              <span>
                <Crown />
                10 皇冠
              </span>
              <span>
                <Gem />
                10 单色声望
              </span>
            </div>
          </div>
          <section className="d-lobby-config">
            <div className="d-config-top">
              <h2>开启一场对决</h2>
              <span>2 人 · 约 30 分钟</span>
            </div>
            <div className="d-mode-tabs">
              {(
                [
                  ['bot', '电脑对战'],
                  ['online', '邀请好友'],
                  ['local', '同屏对弈'],
                ] as const
              ).map(([k, label]) => (
                <button key={k} className={kind === k ? 'active' : ''} onClick={() => setKind(k)}>
                  {k === 'bot' ? <Swords size={18} /> : <Users size={18} />}
                  {label}
                </button>
              ))}
            </div>
            <label className="d-field">
              你的商人昵称
              <input
                value={name}
                maxLength={16}
                onChange={(e) => setName(e.target.value)}
                placeholder="输入昵称"
              />
            </label>
            <p className="d-config-help">
              {kind === 'bot'
                ? '与维多利亚切磋策略；中途退出会自动保存进度。'
                : kind === 'online'
                  ? '创建私人对局房间，通过链接邀请一位朋友。'
                  : '两人共用一台设备，回合交接时隐藏预留手牌。'}
            </p>
            <button className="d-primary d-wide" disabled={busy} onClick={begin}>
              {busy ? '正在连接…' : kind === 'online' ? '创建好友房间' : '开始标准对决'}
            </button>
            {resume && (
              <button className="d-secondary d-wide" onClick={load}>
                继续单机存档
              </button>
            )}
            {kind === 'online' && (
              <div className="d-join">
                <label htmlFor="duel-code">已有邀请？输入房间码</label>
                <div>
                  <input
                    id="duel-code"
                    value={code}
                    maxLength={10}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="10 位房间码"
                  />
                  <button disabled={busy || code.length !== 10} onClick={() => roomCall('join')}>
                    加入
                  </button>
                </div>
              </div>
            )}
            <div className="d-rules-summary">
              67 张固定卡牌 · 5×5 宝石棋盘 · 珍珠与特权
              <br />
              Ⅰ级 30 / Ⅱ级 24 / Ⅲ级 13，洗牌后有限抽取
            </div>
          </section>
          <button className="d-legacy" onClick={onLegacy}>
            旧版商会玩法 · 2–4 人自定义规则
          </button>
        </main>
      ) : game.status === 'waiting' ? (
        <main className="d-waiting">
          <span className="d-kicker">好友对决 · 等待入席</span>
          <h1>一桌宝石，两位商人。</h1>
          <p>双方准备后，由房主开始。房间保留 24 小时。</p>
          <div className="d-invite">
            <strong>{room?.id}</strong>
            <button className="d-primary" onClick={copy}>
              <Copy size={16} />
              复制邀请链接
            </button>
            <input readOnly aria-label="邀请链接" value={room ? invite() : ''} />
          </div>
          <div className="d-seats">
            {[0, 1].map((i) => (
              <div key={i}>
                <Portrait i={i} />
                <h3>{game.players[i]?.name || '等待朋友加入'}</h3>
                <span>
                  {game.players[i] ? (game.players[i].ready ? '已准备' : '未准备') : '空席'}
                </span>
              </div>
            ))}
          </div>
          <div className="d-wait-actions">
            <button
              className="d-secondary"
              disabled={busy}
              onClick={() => roomCall('ready', { ready: !me?.ready })}
            >
              {me?.ready ? '取消准备' : '我已准备'}
            </button>
            {me?.id === game.players[0]?.id && (
              <button
                className="d-primary"
                disabled={busy || game.players.length !== 2 || game.players.some((p) => !p.ready)}
                onClick={() => roomCall('start')}
              >
                开始对决
              </button>
            )}
          </div>
          <p role="status">{online ? '房间已连接' : '连接中断，正在重试…'}</p>
        </main>
      ) : (
        me && (
          <main className={`d-table view-${tab}${isStory ? ' d-story-table' : ''}`}>
            {isStory && story && (
              <StoryDuelHud
                campaign={story}
                onJournal={() => setModal('journal')}
                onCommission={() => setModal('commission')}
              />
            )}
            <div className="d-turnbar">
              <div>
                <span className={'d-turn-light ' + (active ? 'mine' : '')} />
                <strong>
                  {game.status === 'finished'
                    ? '对局结束'
                    : handoff
                      ? '请交接设备'
                      : active
                        ? '轮到你了'
                        : `${game.players[game.turn].name}正在行动`}
                </strong>
                <span className="d-turn-hint">{phaseHint(game)}</span>
              </div>
              <span className="d-round">
                第 {game.turnNumber} 手{' '}
                {room ? (online ? '· 联机已连接' : '· 正在重连') : '· 自动保存'}
              </span>
            </div>
            <div className="d-mobile-nav">
              {(
                [
                  ['market', '市场'],
                  ['board', '宝石棋盘'],
                  ['players', '商会'],
                ] as const
              ).map(([k, label]) => (
                <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>
                  {label}
                  {k === 'board' && active && game.phase === 'gem' ? ' ●' : ''}
                </button>
              ))}
              <button onClick={() => setModal('reserves')}>预留 {me.reserved.length}/3</button>
            </div>
            <div className="d-mobile-wallet">
              <span>
                <Star size={13} />
                {prestige(me)}
              </span>
              <span>
                <Crown size={13} />
                {crowns(me)}
              </span>
              {me.tokens.map((n, i) => (
                <span key={i}>
                  <Jewel color={i} />
                  {n}
                </span>
              ))}
              <small>{tokenTotal(me)}/10</small>
            </div>
            <div className="d-play-grid">
              <aside className="d-players">
                {game.players.map((p, i) => (
                  <Stats
                    key={p.id}
                    p={p}
                    index={i === 1 && isStory && story ? storyChapter(story).opponent.portrait : i}
                    storyMatch={isStory}
                    current={game.turn === i}
                    onCards={() => setInventory(i)}
                  />
                ))}
                <button className="d-reserve-button" onClick={() => setModal('reserves')}>
                  <Shield size={16} />
                  我的预留<span>{me.reserved.length}/3</span>
                </button>
                {room && (
                  <button className="d-link" onClick={copy}>
                    <Copy size={14} />
                    复制房间邀请
                  </button>
                )}
                <details className="d-log">
                  <summary>交易记录</summary>
                  {game.log.slice(0, 12).map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </details>
                <div className="d-cat">
                  <Portrait i={7} />
                  <p>
                    {game.phase === 'discard'
                      ? '袋子装满啦，留下对下一张牌有用的宝石。'
                      : game.phase === 'reserve'
                        ? '我喜欢黄金，你来挑一张值得收藏的珠宝。'
                        : isStory
                          ? '拿取宝石前，记得看看委托还缺什么。'
                          : '别只盯着总声望，同色 10 分也能摘得桂冠。'}
                  </p>
                </div>
              </aside>
              <section className="d-market">
                <div className="d-section-heading">
                  <h2>珠宝市场</h2>
                  <span>亮绿边框可购买 · 点击查看实际费用</span>
                </div>
                <div className="d-market-rows">
                  {[2, 1, 0].map((t) => (
                    <div className={'d-market-row level-' + t} key={t}>
                      <button
                        className="d-deck"
                        disabled={!active || game.phase !== 'reserve' || game.deckCounts[t] === 0}
                        onClick={() => move({ type: 'reserve', tier: t })}
                        aria-label={`盲留${t + 1}级牌，牌库剩余${game.deckCounts[t]}张`}
                        title="拿取黄金后，可以从非空牌库盲留一张"
                      >
                        <Gem size={18} />
                        <b>{['Ⅰ', 'Ⅱ', 'Ⅲ'][t]}</b>
                        <span>{game.deckCounts[t]} 张</span>
                      </button>
                      <div
                        className="d-card-row"
                        style={{ '--card-count': 5 - t } as CSSProperties}
                      >
                        {game.market[t].map((id, i) =>
                          id === null ? (
                            <div className="d-card-empty" key={'empty' + i}>
                              {game.deckCounts[t] ? '回合末补牌' : '牌库已空'}
                            </div>
                          ) : (
                            <Card
                              key={id}
                              id={id}
                              me={me}
                              tracked={target?.id === id}
                              onClick={() => inspect(id)}
                            />
                          ),
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="d-royal-strip">
                  <div>
                    <Crown size={17} />
                    <strong>王室支持</strong>
                    <small>3 / 6 皇冠各领一位</small>
                  </div>
                  {ROYALS.map((r) => (
                    <button
                      key={r.id}
                      className={!game.royals.includes(r.id) ? 'claimed' : ''}
                      onClick={() =>
                        notify(
                          `${r.name}：${r.points}声望${r.power ? '，' + powerText[r.power] : ''}${game.royals.includes(r.id) ? '' : '（已被领取）'}`,
                        )
                      }
                    >
                      <Portrait i={r.portrait} />
                      <span>
                        {r.points}
                        <Star size={11} />
                      </span>
                      {r.power && <PowerIcon power={r.power} />}
                    </button>
                  ))}
                </div>
              </section>
              <aside className="d-board-panel">
                {target && !handoff && (
                  <TradePlan
                    game={game}
                    player={me}
                    card={target}
                    active={active}
                    inspect={() => inspect(target.id)}
                    clear={() => setTrackedByPlayer((pins) => ({ ...pins, [me.id]: null }))}
                    preview={(line) => {
                      setUsePrivilege(false);
                      setSelected(line);
                      setTab('board');
                    }}
                  />
                )}
                <div className="d-section-heading">
                  <h2>宝石棋盘</h2>
                  <span>袋中 {game.bag.length} 颗</span>
                </div>
                <div className="d-privilege-supply">
                  <ScrollText size={16} />
                  <span>公共特权</span>
                  <b>{game.privilegePool}/3</b>
                  <button
                    disabled={
                      !active || game.phase !== 'main' || game.refilled || me.privileges < 1
                    }
                    className={usePrivilege ? 'active' : ''}
                    onClick={() => {
                      setUsePrivilege((v) => !v);
                      setSelected([]);
                    }}
                  >
                    {usePrivilege ? '取消特权' : `使用特权 (${me.privileges})`}
                  </button>
                </div>
                <div className="d-board" role="group" aria-label="5乘5宝石棋盘">
                  {game.board.map((c, i) => {
                    const chosen = selected.includes(i),
                      effect = game.effects[0];
                    const eligible =
                      active &&
                      c !== null &&
                      (game.phase === 'gem'
                        ? effect?.kind === 'gem' && effect.color === c
                        : game.phase === 'main' &&
                          (usePrivilege ? c !== 6 : c !== 6 || me.reserved.length < 3));
                    const next =
                      eligible &&
                      c !== 6 &&
                      selected.length > 0 &&
                      !chosen &&
                      isDuelLine(game.board, [...selected, i]);
                    const neededForStory =
                      c !== null &&
                      commission &&
                      !commission.fulfilled &&
                      (commission.cost[c] ?? 0) > me.tokens[c];
                    return (
                      <button
                        key={i}
                        className={
                          'd-token ' +
                          (c === null ? 'empty ' : '') +
                          (chosen ? 'selected ' : '') +
                          (next ? 'next ' : '') +
                          (c === 6 ? 'gold ' : '') +
                          (neededForStory ? 'story-needed ' : '')
                        }
                        style={c !== null ? tint(c) : undefined}
                        disabled={!eligible}
                        aria-label={`第${Math.floor(i / 5) + 1}行第${(i % 5) + 1}列：${c === null ? '空位' : GEM_NAMES[c]}${neededForStory ? '（委托所需）' : ''}`}
                        aria-pressed={chosen}
                        onClick={() => chooseCell(i)}
                      >
                        {c === null ? <span className="d-board-dot">·</span> : <Jewel color={c} />}
                        {neededForStory && (
                          <span className="story-token-flag" aria-hidden="true">
                            ◆
                          </span>
                        )}
                        {chosen && (
                          <span className="d-token-check">
                            <Check size={13} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <p className={'d-board-help ' + (usePrivilege ? 'highlight' : '')}>
                  {game.phase === 'gem'
                    ? '卡牌奖励：点击对应颜色的宝石。'
                    : usePrivilege
                      ? '特权选取：点击任意一颗非黄金筹码。'
                      : '沿横、竖或斜线，拿取连续的 1–3 颗。'}
                </p>
                <div className="d-selection">
                  {selected.length ? (
                    selected.map((i) => <Jewel key={i} color={game.board[i]!} />)
                  ) : (
                    <span>点击黄金可预留卡牌</span>
                  )}
                  <b>{selected.length}/3</b>
                </div>
                <div className={'d-board-buttons' + (selected.length ? ' has-selection' : '')}>
                  <button
                    className="d-primary"
                    disabled={!active || game.phase !== 'main' || !isDuelLine(game.board, selected)}
                    onClick={() => move({ type: 'gather', cells: selected })}
                  >
                    收取{selected.length ? ` ${selected.length} 颗` : '宝石'}
                  </button>
                  <button
                    className="d-secondary"
                    disabled={!selected.length}
                    onClick={() => setSelected([])}
                  >
                    清空
                  </button>
                </div>
                <button
                  className="d-refill"
                  disabled={
                    !active || game.phase !== 'main' || game.refilled || game.bag.length === 0
                  }
                  onClick={() => setModal('refill')}
                >
                  <RotateCcw size={15} />
                  补充棋盘<span>对手获得 1 特权</span>
                </button>
                <div className="d-board-foot">
                  {commission && !commission.fulfilled
                    ? '◆ 标出了委托还需要的宝石。'
                    : '拿三颗同色或两颗珍珠，也会给对手特权。'}
                </div>
              </aside>
            </div>
          </main>
        )
      )}
      {detail !== null && game && me && !ownPhase && (
        <Modal
          title="珠宝交易"
          onClose={() => {
            setDetail(null);
            setPayment(null);
          }}
        >
          <div className="d-detail-card">
            <Card id={detail} me={me} inspectOnly onClick={() => {}} />
            <div>
              <h3>{jewelTitle(cardById(detail))}</h3>
              <p>
                {cardById(detail).points} 声望 · {cardById(detail).crowns} 皇冠 ·{' '}
                {cardById(detail).bonus} 永久折扣
              </p>
              {cardById(detail).wild && <p>选择一种已有折扣的颜色，此牌的分数也计入该颜色。</p>}
              {cardById(detail).power && <p>{powerText[cardById(detail).power!]}</p>}
            </div>
          </div>
          <div className="d-payment">
            <h3>你的实际费用</h3>
            <div>
              {price(me, cardById(detail)).map(
                (n, i) =>
                  n > 0 && (
                    <span key={i}>
                      <Jewel color={i} />
                      {n}
                    </span>
                  ),
              )}
              {price(me, cardById(detail)).every((n) => n === 0) && <b>免费</b>}
            </div>
            <small>已扣除永久折扣；珍珠不能享受折扣。</small>
          </div>
          {canBuy(me, cardById(detail)) && payment && (
            <details className="d-payment-adjust">
              <summary>支付组合 · 黄金 {payment[6]} 颗（可调整）</summary>
              {price(me, cardById(detail)).map(
                (n, i) =>
                  n > 0 && (
                    <div key={i}>
                      <Jewel color={i} />
                      <span>支付 {payment[i]} 颗</span>
                      <button
                        disabled={payment[i] === 0 || payment[6] >= me.tokens[6]}
                        onClick={() => swapPayment(i, true)}
                      >
                        改用黄金
                      </button>
                      <button
                        disabled={payment[i] >= n || payment[i] >= me.tokens[i] || payment[6] === 0}
                        onClick={() => swapPayment(i, false)}
                      >
                        用回宝石
                      </button>
                    </div>
                  ),
              )}
            </details>
          )}
          <div className="d-modal-actions">
            {game.phase === 'reserve' && game.market.flat().includes(detail) ? (
              <button
                className="d-primary"
                disabled={!active}
                onClick={() => move({ type: 'reserve', id: detail })}
              >
                预留这张牌
              </button>
            ) : (
              <button
                className="d-primary"
                disabled={!active || game.phase !== 'main' || !canBuy(me, cardById(detail))}
                onClick={() => move({ type: 'buy', id: detail, payment: payment ?? undefined })}
              >
                {canBuy(me, cardById(detail)) ? '确认购买' : '暂不可购买'}
              </button>
            )}
            <button
              className="d-secondary"
              onClick={() => {
                setDetail(null);
                setPayment(null);
              }}
            >
              返回牌桌
            </button>
          </div>
          {game.phase === 'main' &&
            (game.market.flat().includes(detail) || me.reserved.includes(detail)) && (
              <button
                className="h-track-action"
                onClick={() => {
                  const pin = target?.id === detail ? null : detail;
                  setTrackedByPlayer((pins) => ({ ...pins, [me.id]: pin }));
                  setDetail(null);
                  setPayment(null);
                  if (pin !== null) setTab('board');
                }}
              >
                <Bookmark size={15} />
                {target?.id === detail ? '取消追踪' : '追踪这张牌 · 查看取法'}
              </button>
            )}
        </Modal>
      )}
      {inventory !== null && game && me && (
        <Modal title={`${game.players[inventory].name}的产业`} onClose={() => setInventory(null)}>
          <div className="d-inventory-scores">
            {colorScores(game.players[inventory]).map((n, i) => (
              <span key={i}>
                <Jewel color={i} />
                {n}/10
              </span>
            ))}
          </div>
          <p>上方为各色声望；灰色无折扣的珍藏牌只计总声望。</p>
          <div className="d-inventory-grid">
            {game.players[inventory].owned.map((o) => (
              <div key={o.id}>
                <Card id={o.id} me={me} inspectOnly onClick={() => {}} />
                {cardById(o.id).wild && <small>归入 {GEM_NAMES[o.color]}</small>}
              </div>
            ))}
          </div>
          {!game.players[inventory].owned.length && <p>尚未购入珠宝卡。</p>}
        </Modal>
      )}
      {ownPhase && game && me && (
        <Modal title={phaseHint(game)} locked onClose={() => {}}>
          {game.phase === 'color' ? (
            <div className="d-effect-options">
              {bonuses(me).map(
                (n, i) =>
                  n > 0 && (
                    <button key={i} onClick={() => move({ type: 'color', color: i })}>
                      <Jewel color={i} />
                      {GEM_NAMES[i]}
                    </button>
                  ),
              )}
            </div>
          ) : game.phase === 'steal' ? (
            <div className="d-effect-options">
              {game.players[1 - game.turn].tokens.slice(0, 6).map(
                (n, i) =>
                  n > 0 && (
                    <button key={i} onClick={() => move({ type: 'steal', color: i })}>
                      <Jewel color={i} />
                      {GEM_NAMES[i]} ×{n}
                    </button>
                  ),
              )}
            </div>
          ) : game.phase === 'royal' ? (
            <div className="d-royal-options">
              {game.royals.map((id) => {
                const r = ROYALS.find((x) => x.id === id)!;
                return (
                  <button key={id} onClick={() => move({ type: 'royal', id })}>
                    <Portrait i={r.portrait} />
                    <strong>
                      {r.name} · {r.points} 声望
                    </strong>
                    <span>{r.power ? powerText[r.power] : '专注声望，没有额外能力。'}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              <p>选好退回的筹码，再确认结束回合。黄金也可以退回。</p>
              <div className="d-discard">
                {me.tokens.map(
                  (n, i) =>
                    n > 0 && (
                      <div key={i}>
                        <Jewel color={i} />
                        <span>
                          {GEM_NAMES[i]} · 持有 {n}
                        </span>
                        <button
                          disabled={!drop[i]}
                          aria-label={`少退一颗${GEM_NAMES[i]}`}
                          onClick={() => setDrop((v) => v.map((x, j) => (j === i ? x - 1 : x)))}
                        >
                          −
                        </button>
                        <b>{drop[i]}</b>
                        <button
                          disabled={
                            drop[i] >= n || drop.reduce((a, b) => a + b, 0) >= tokenTotal(me) - 10
                          }
                          aria-label={`退回一颗${GEM_NAMES[i]}`}
                          onClick={() => setDrop((v) => v.map((x, j) => (j === i ? x + 1 : x)))}
                        >
                          +
                        </button>
                      </div>
                    ),
                )}
              </div>
              <button
                className="d-primary d-wide"
                disabled={drop.reduce((a, b) => a + b, 0) !== tokenTotal(me) - 10}
                onClick={() => move({ type: 'discard', tokens: drop })}
              >
                确认退回 {drop.reduce((a, b) => a + b, 0)} 颗
              </button>
            </>
          )}
        </Modal>
      )}
      {modal && !detail && !ownPhase && (
        <Modal
          title={
            {
              rules: '标准对决 · 玩法指南',
              exit: isStory ? '离开当前交易？' : '返回大厅？',
              reserves: '我的秘密预留',
              refill: '补充宝石棋盘',
              surrender: '确认认输？',
              journal: '委托手记',
              commission: '交付石料',
            }[modal]
          }
          onClose={() => setModal(null)}
        >
          {modal === 'journal' && story ? (
            <StoryJournal campaign={story} />
          ) : modal === 'commission' && story ? (
            <StoryCommission campaign={story} onDeliver={deliverStoryCommission} />
          ) : modal === 'rules' ? (
            <Rules />
          ) : modal === 'reserves' && me && game ? (
            <>
              <p>只有你能查看自己的预留牌。最多保留三张；购买后才生效。</p>
              <div className="d-reserve-grid">
                {me.reserved
                  .filter((id) => id > 0)
                  .map((id) => (
                    <Card
                      key={id}
                      id={id}
                      me={me}
                      onClick={() => {
                        setModal(null);
                        inspect(id);
                      }}
                    />
                  ))}
              </div>
              {!me.reserved.length && <p>在棋盘拿一枚黄金，即可预留市场卡或盲留牌库顶卡。</p>}
            </>
          ) : modal === 'refill' ? (
            <>
              <p>
                将袋内筹码按螺旋顺序随机填入棋盘空位。对手获得一枚特权，你仍需完成本回合的主要行动。
              </p>
              <p>补充后不能再使用特权；如需使用，请先取消并使用特权。</p>
              <div className="d-modal-actions">
                <button className="d-secondary" onClick={() => setModal(null)}>
                  取消
                </button>
                <button className="d-primary" onClick={() => move({ type: 'refill' })}>
                  确认补充
                </button>
              </div>
            </>
          ) : modal === 'surrender' ? (
            <>
              <p>认输后本局结束，对手获胜。</p>
              <div className="d-modal-actions">
                <button className="d-secondary" onClick={() => setModal(null)}>
                  继续对局
                </button>
                <button className="d-primary" onClick={() => move({ type: 'surrender' })}>
                  确认认输
                </button>
              </div>
            </>
          ) : (
            <>
              <p>
                {isStory
                  ? '本章进度已保存。返回地图后，可以继续当前交易。'
                  : room
                    ? '房间会保留，可凭房间码重连。离开不会跳过你的回合。'
                    : '单机进度已自动保存，可从大厅继续。'}
              </p>
              <div className="d-modal-actions">
                <button className="d-secondary" onClick={() => setModal(null)}>
                  继续游戏
                </button>
                <button className="d-primary" onClick={leave}>
                  {isStory ? '返回战役地图' : '返回大厅'}
                </button>
              </div>
              {active && (
                <button className="d-danger" onClick={() => setModal('surrender')}>
                  认输并结束本局
                </button>
              )}
            </>
          )}
        </Modal>
      )}
      {handoff && game && (
        <Modal title={`请交给 ${game.players[game.turn].name}`} locked onClose={() => {}}>
          <p>预留牌已隐藏。下一位商人准备好后，点击下方按钮。</p>
          <button className="d-primary d-wide" onClick={() => setHandoff(false)}>
            我已就位
          </button>
        </Modal>
      )}
      {game?.status === 'finished' && story && isStory && !modal && (
        <Modal title={story.stage === 'won' ? '委托达成' : '交易落幕'} locked onClose={() => {}}>
          <StoryOutcome
            chapter={story.chapter}
            title={story.stage === 'won' ? storyChapter(story).clue : storyChapter(story).title}
            text={
              story.stage === 'won'
                ? storyChapter(story).reveal
                : (game.winReason ?? '这一次没能完成委托。')
            }
            detail={
              story.stage === 'won' ? storyOffer(story)?.result : '重试可以重新选择本章的委托。'
            }
            portrait={storyOffer(story)?.portrait ?? storyChapter(story).opponent.portrait}
            failed={story.stage === 'lost'}
            nextLabel={
              story.stage === 'lost' ? '重试本章' : story.chapter === 2 ? '查看结局' : '前往下一章'
            }
            onNext={continueStory}
            onLeave={leave}
          />
        </Modal>
      )}
      {game?.status === 'finished' && !isStory && !modal && (
        <Modal
          title={game.winner === me?.id ? '商会桂冠，属于你。' : '对局已结束'}
          locked
          onClose={() => {}}
        >
          <div className="d-result">
            <Trophy size={48} />
            <h3>{game.players.find((p) => p.id === game.winner)?.name}获胜</h3>
            <p>{game.winReason}</p>
            {game.players.map((p) => (
              <div key={p.id}>
                <strong>{p.name}</strong>
                <span>
                  {prestige(p)} 声望 · {crowns(p)} 皇冠
                </span>
              </div>
            ))}
          </div>
          <div className="d-modal-actions">
            <button className="d-secondary" onClick={leave}>
              返回大厅
            </button>
            {!room ? (
              <button className="d-primary" onClick={begin}>
                再来一局
              </button>
            ) : me?.id === game.players[0].id ? (
              <button className="d-primary" disabled={busy} onClick={() => roomCall('rematch')}>
                再来一局
              </button>
            ) : (
              <span>等待房主开启下一局</span>
            )}
          </div>
        </Modal>
      )}
      {toast && (
        <div className="d-toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
function Rules() {
  return (
    <div className="d-rules">
      <p>标准模式按《璀璨宝石：对决》基础版规则实现，仅限两人；旧版商会自定义玩法单独保留。</p>
      <h3>牌库与摆放</h3>
      <p>
        Ⅰ级 30 张，展示 5 张；Ⅱ级 24 张，展示 4 张；Ⅲ级 13 张，展示 3
        张。三叠分别洗牌，回合结束补充空位，牌库耗尽后不再补牌。使用固定 67
        张卡牌的费用、分数和能力。
      </p>
      <h3>棋盘与筹码</h3>
      <p>
        五色宝石各 4 颗、珍珠 2 颗、黄金 3 颗，共 25
        颗。棋盘每格一颗。黄金可以代替任意宝石或珍珠支付，珍珠没有永久折扣。
      </p>
      <h3>每回合的顺序</h3>
      <ol>
        <li>可先花费特权，每枚拿一颗任意非黄金筹码。</li>
        <li>可补充棋盘，按螺旋顺序填入袋内筹码，对手获得一枚特权。补充后不能再用特权。</li>
        <li>完成一个主要行动：拿宝石、拿黄金并预留，或购买一张卡。</li>
        <li>结算能力、王室奖励，退回超过 10 颗的筹码，再检查胜利。</li>
      </ol>
      <h3>三个主要行动</h3>
      <p>
        <b>拿取：</b>沿连续横、竖、斜线拿 1–3
        颗宝石或珍珠，不能跨空格或黄金。三颗同色或两颗珍珠会给对手一枚特权。
      </p>
      <p>
        <b>预留：</b>
        先拿棋盘上一颗黄金，再选市场卡或盲留非空牌库顶卡。最多三张，预留内容对手不可见。
      </p>
      <p>
        <b>购买：</b>
        扣除已有永久折扣后支付。默认优先花对应宝石、黄金补缺；也可在支付组合中自行改用黄金。支付的筹码回到袋中。
      </p>
      <h3>卡牌能力与王室</h3>
      <p>
        再行动、获得特权、拿同色棋盘宝石、拿对手一颗非黄金筹码，以及复制已有折扣颜色的变色牌。变色牌必须已有至少一种折扣才能买。累计
        3 和 6 皇冠时，各选择一张王室牌并结算其能力。
      </p>
      <p>特权总共只有三枚；公共区没有时从对手处取得，已持有全部三枚则不再增加。</p>
      <h3>三条胜利路线</h3>
      <p>
        回合末达到任一条件立即获胜：总声望 ≥20，皇冠 ≥10，或同一种颜色卡牌的声望
        ≥10。无折扣的灰色珍藏牌、王室牌只计总声望。获得额外回合前也须先退回超额筹码和检查胜利。
      </p>
      <h3>资料与规则口径</h3>
      <p>
        卡牌数值经固定牌表核对，人物与插画为本项目自己的视觉呈现。市场补牌时机采用 BGA
        适配项目记录的出版方确认口径：回合结束后补牌。
      </p>
      <a
        href="https://cdn.1j1ju.com/medias/d5/20/a3-splendor-duel-rulebook.pdf"
        target="_blank"
        rel="noreferrer"
      >
        查看原版说明书
      </a>
      <a
        href="https://github.com/thoun/splendorduel#rules-confirmed-by-the-publisher"
        target="_blank"
        rel="noreferrer"
      >
        查看补充规则与牌表来源
      </a>
    </div>
  );
}
