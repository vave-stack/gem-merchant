'use client';
import type { ReactNode, CSSProperties } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { boardFor, bagCounts, canRefill, isBoardLine, gems, colors, type Game } from '../lib/game';
type Props = {
  game: Game;
  active: boolean;
  selected: number[];
  gold: number | null;
  held: number;
  onSelect: (i: number) => void;
  onClear: () => void;
  onTake: () => void;
  onRefill: () => void;
  renderGem: (i: number) => ReactNode;
};
export function GemBoard({
  game,
  active,
  selected,
  gold,
  held,
  onSelect,
  onClear,
  onTake,
  onRefill,
  renderGem,
}: Props) {
  const board = boardFor(game),
    bag = bagCounts({ ...game, board }),
    valid = isBoardLine(board, selected),
    canTake = active && valid && held + selected.length <= 10;
  const ordered = [...selected].sort((a, b) => a - b),
    first = ordered[0],
    last = ordered[ordered.length - 1];
  return (
    <div className="gem-bank">
      <div className="gem-bank-title">
        <h2>宝石棋盘</h2>
        <span>横 · 竖 · 斜，连续拿取</span>
      </div>
      <div className="gem-bank-body">
        <div className="gem-board" role="group" aria-label="5乘5宝石棋盘">
          {selected.length > 1 && valid && (
            <svg className="gem-line" viewBox="0 0 100 100" aria-hidden="true">
              <line
                x1={10 + (first % 5) * 20}
                y1={10 + Math.floor(first / 5) * 20}
                x2={10 + (last % 5) * 20}
                y2={10 + Math.floor(last / 5) * 20}
              />
            </svg>
          )}
          {board.map((c, i) => {
            const chosen = selected.includes(i) || gold === i;
            const next =
              active &&
              c !== null &&
              c !== 5 &&
              selected.length > 0 &&
              !chosen &&
              selected.length < 3 &&
              isBoardLine(board, [...selected, i]);
            return (
              <button
                key={i}
                className={
                  'gem-cell ' +
                  (c === null ? 'empty ' : '') +
                  (chosen ? 'picked ' : '') +
                  (next ? 'possible ' : '') +
                  (c === 5 ? 'gold' : '')
                }
                style={{ '--gem': c === null ? '#66756a' : colors[c] } as CSSProperties}
                aria-label={`第${Math.floor(i / 5) + 1}行第${(i % 5) + 1}列：${c === null ? '空位' : gems[c]}`}
                aria-pressed={chosen}
                disabled={!active || c === null}
                onClick={() => onSelect(i)}
                title={c === null ? '空位' : c === 5 ? '选取金币后，点击市场卡牌预留' : gems[c]}
              >
                {c !== null ? renderGem(c) : <span className="empty-mark">·</span>}
                {chosen && (
                  <span className="gem-picked">
                    <Check size={10} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="gem-board-controls">
          <p className="gem-board-help">
            拿取 1–3 颗相邻宝石；
            <br />
            不能跨过空格或金币
          </p>
          <div className="gem-selection" aria-live="polite">
            {gold !== null ? (
              '已选金币：点击市场卡牌预留'
            ) : selected.length ? (
              <>
                {selected.map((i) => (
                  <span key={i}>{renderGem(board[i]!)}</span>
                ))}
                <b>{selected.length} / 3</b>
              </>
            ) : (
              '点击棋盘开始选取'
            )}
          </div>
          <div className="gem-board-actions">
            <button className="primary" disabled={!canTake} onClick={onTake}>
              收取宝石{selected.length > 0 ? ` ×${selected.length}` : ''}
            </button>
            <button
              className="secondary"
              disabled={!selected.length && gold === null}
              onClick={onClear}
            >
              清空
            </button>
          </div>
          <div className="gem-refill">
            <button disabled={!active || !canRefill(game)} onClick={onRefill}>
              <RotateCcw size={14} />
              补充棋盘
            </button>
            <small>袋中 {bag.reduce((a, b) => a + b, 0)} 颗 · 每回合一次</small>
          </div>
          <p className="gem-board-note">金币用于预留卡牌。补充不结束回合；支付的宝石返回袋中。</p>
        </div>
      </div>
    </div>
  );
}
