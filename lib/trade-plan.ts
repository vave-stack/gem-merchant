import {
  bonuses,
  canBuy,
  duelLines,
  price,
  tokenTotal,
  type DuelCard,
  type DuelGame,
  type DuelPlayer,
} from './duel.ts';

const stones = [
  ['晨霜', '潮影', '苔光', '余烬', '墨夜'],
  ['白鹭', '星潮', '月桂', '绯帆', '夜鸦'],
  ['极昼', '深海', '翠庭', '赤曜', '长夜'],
];
export function jewelTitle(card: DuelCard) {
  if (card.wild) return ['流光石', '幻彩徽记', '虹光之心'][card.tier];
  if (card.color === null) return '王室典藏';
  const name = stones[card.tier][card.color];
  return (
    name +
    (card.tier === 0
      ? '原石'
      : card.tier === 1
        ? '胸针'
        : ['王冠', '项链', '冠冕', '吊坠', '权杖'][card.color])
  );
}

export function tradePlan(game: DuelGame, player: DuelPlayer, card: DuelCard) {
  const gaps = price(player, card).map((cost, color) => Math.max(0, cost - player.tokens[color]));
  const missing = Math.max(0, gaps.reduce((sum, n) => sum + n, 0) - player.tokens[6]);
  const needsBonus = card.wild && !bonuses(player).some(Boolean);
  const ready = canBuy(player, card);
  let line: number[] = [];
  let best = 0;
  // A suggested line remains a preview. Favor useful colors without penalties or excess tokens.
  if (missing > 0 && !needsBonus) {
    for (const cells of duelLines(game)) {
      const counts: number[] = Array(6).fill(0);
      for (const i of cells) counts[game.board[i]!]++;
      const useful = Math.min(
        missing,
        counts.reduce((sum, n, i) => sum + Math.min(n, gaps[i]), 0),
      );
      if (!useful) continue;
      const awardsPrivilege = counts[5] === 2 || counts.includes(3);
      const overflow = Math.max(0, tokenTotal(player) + cells.length - 10);
      const score = useful * 100 - Number(awardsPrivilege) * 8 - overflow * 5 + cells.length;
      if (score > best) {
        best = score;
        line = cells;
      }
    }
  }
  return { gaps, missing, ready, needsBonus, line };
}
