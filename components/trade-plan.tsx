import { Bookmark, MapPinned, X } from 'lucide-react';
import { GEM_NAMES, type DuelCard, type DuelGame, type DuelPlayer } from '../lib/duel';
import { jewelTitle, tradePlan } from '../lib/trade-plan';

export default function TradePlan({
  game,
  player,
  card,
  active,
  inspect,
  preview,
  clear,
}: {
  game: DuelGame;
  player: DuelPlayer;
  card: DuelCard;
  active: boolean;
  inspect: () => void;
  preview: (line: number[]) => void;
  clear: () => void;
}) {
  const { gaps, missing, ready, needsBonus, line } = tradePlan(game, player, card);
  const colors = gaps.flatMap((n, i) => (n ? [`${GEM_NAMES[i]}×${n}`] : [])).join('、');
  return (
    <section className="h-plan" aria-label="购牌计划">
      <div className="h-plan-heading">
        <Bookmark size={14} />
        <button onClick={inspect}>{jewelTitle(card)}</button>
        <button aria-label="取消购牌追踪" onClick={clear}>
          <X size={14} />
        </button>
      </div>
      <p>
        {ready
          ? '筹码已齐，可以购买。'
          : needsBonus
            ? '先取得任一种永久折扣，才能购买这张变色牌。'
            : `待凑 ${colors}${player.tokens[6] ? `，可用 ${player.tokens[6]} 黄金抵扣` : ''}。`}
      </p>
      {ready ? (
        <button className="h-plan-action" onClick={inspect}>
          查看购买
        </button>
      ) : active && game.phase === 'main' && line.length > 0 ? (
        <button className="h-plan-action" onClick={() => preview(line)}>
          <MapPinned size={14} /> 预选取法 · 还差 {missing} 颗
        </button>
      ) : null}
    </section>
  );
}
