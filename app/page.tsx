'use client';
import { useEffect, useState } from 'react';
import DuelApp from '../components/duel-game';
import LegacyGame from '../components/legacy-game';
export default function Home() {
  const [legacy, setLegacy] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    if (q.has('room') || q.get('mode') === 'legacy') setLegacy(true);
  }, []);
  return legacy ? (
    <>
      <button
        style={{
          position: 'fixed',
          bottom: 8,
          right: 8,
          zIndex: 40,
          fontSize: 12,
          padding: '6px 12px',
          background: '#183728',
        }}
        onClick={() => {
          const u = new URL(location.href);
          u.searchParams.delete('room');
          u.searchParams.delete('mode');
          history.replaceState(null, '', u);
          setLegacy(false);
        }}
      >
        标准双人对决
      </button>
      <LegacyGame />
    </>
  ) : (
    <DuelApp
      onLegacy={() => {
        const u = new URL(location.href);
        u.searchParams.set('mode', 'legacy');
        u.searchParams.delete('duel');
        history.replaceState(null, '', u);
        setLegacy(true);
      }}
    />
  );
}
