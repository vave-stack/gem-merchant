'use client';
import { useEffect, useState } from 'react';
import { Anchor, BookOpen, Compass, Gem, Ship, Swords, Users } from 'lucide-react';
import DuelApp from '../components/duel-game';
import LegacyGame from '../components/legacy-game';
import { STORY_SAVE_KEY } from '../lib/harbor-story';

type Destination = 'harbor' | 'story' | 'bot' | 'local' | 'online' | 'rules' | 'legacy';

function destinationFromUrl(): Destination {
  const params = new URLSearchParams(location.search);
  if (params.has('room') || params.get('mode') === 'legacy') return 'legacy';
  if (params.has('duel')) return 'online';
  const mode = params.get('mode');
  return mode === 'story' ||
    mode === 'bot' ||
    mode === 'online' ||
    mode === 'local' ||
    mode === 'rules'
    ? mode
    : 'harbor';
}

const tables = [
  { mode: 'bot', icon: Swords, name: '标准对决', detail: '电脑陪练 · 双人同屏', scene: 'shop' },
  { mode: 'online', icon: Users, name: '好友牌桌', detail: '建立房间 · 链接邀约', scene: 'port' },
  { mode: 'legacy', icon: Ship, name: '自由商会', detail: '2–4 人 · 自定义规则', scene: 'mine' },
] as const;

export default function Home() {
  const [view, setView] = useState<Destination>('harbor');
  const [storyLabel, setStoryLabel] = useState('进入战役');
  useEffect(() => {
    if (view !== 'harbor') return;
    try {
      const save = JSON.parse(localStorage.getItem(STORY_SAVE_KEY) || 'null');
      setStoryLabel(
        save?.version === 1 ? (save.stage === 'ending' ? '回看结局' : '继续战役') : '进入战役',
      );
    } catch {
      setStoryLabel('进入战役');
    }
  }, [view]);
  useEffect(() => {
    const sync = () => setView(destinationFromUrl());
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  function go(next: Destination) {
    const url = new URL(location.href);
    for (const key of ['room', 'duel', 'mode']) url.searchParams.delete(key);
    if (next !== 'harbor') url.searchParams.set('mode', next);
    if (url.href !== location.href) history.pushState(null, '', url);
    setView(next);
    window.scrollTo(0, 0);
  }
  if (view === 'legacy')
    return (
      <>
        <button className="harbor-return" onClick={() => go('harbor')}>
          <Anchor size={15} /> 返回翡翠港
        </button>
        <LegacyGame />
      </>
    );
  if (view !== 'harbor')
    return (
      <DuelApp
        key={view}
        entry={view}
        onLegacy={() => go('legacy')}
        onHarbor={() => go('harbor')}
      />
    );
  return (
    <main className="harbor-home">
      <div className="harbor-cover">
        <div className="harbor-atmosphere" aria-hidden="true" />
        <header className="harbor-mast">
          <div className="harbor-mark">
            <span>
              <Gem size={23} />
            </span>
            <div>
              宝石商人<small>翡翠港商会</small>
            </div>
          </div>
          <button className="harbor-rule" onClick={() => go('rules')}>
            <BookOpen size={16} /> 玩法手册
          </button>
        </header>
        <section className="harbor-hero" aria-labelledby="case-title">
          <div className="harbor-hero-copy">
            <span className="harbor-series">
              <span /> 翡翠港疑案 · 剧情战役
            </span>
            <h1 id="case-title">雾港失灯</h1>
            <p>
              灯塔熄灭的那一夜，它的铜环出现在了拍卖席上。
              <br />
              雾潮将至，三条船还在等光。
            </p>
            <button className="harbor-embark" onClick={() => go('story')}>
              <Compass size={20} /> {storyLabel}
            </button>
          </div>
        </section>
      </div>
      <section className="harbor-tables" aria-labelledby="tables-title">
        <div className="harbor-dock-heading">
          <Anchor size={17} />
          <h2 id="tables-title">商会牌桌</h2>
          <span />
        </div>
        <div className="harbor-table-list">
          {tables.map(({ mode, icon: Icon, name, detail, scene }) => (
            <button
              key={mode}
              className={'harbor-table harbor-table-' + scene}
              onClick={() => go(mode)}
            >
              <span className="harbor-thumb" aria-hidden="true" />
              <span className="harbor-table-copy">
                <strong>{name}</strong>
                <small>{detail}</small>
              </span>
              <Icon className="harbor-table-icon" size={22} strokeWidth={1.4} />
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
