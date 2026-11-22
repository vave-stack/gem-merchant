/**
 * Factual base-game attributes transcribed from thoun's Splendor Duel BGA adaptation:
 * https://github.com/thoun/splendorduel/blob/main/modules/php/Game.php
 * Extracted 2026-11-22 from the constructor CARDS and ROYAL_CARDS data only.
 * No game-engine code, card artwork, or expansion data is included.
 * Colors: white, blue, green, red, black, pearl; gold is never a printed cost.
 * Tiers are zero-based. IDs preserve the source ordinal as tier * 100 + ordinal.
 * Wildcard placement is represented separately from its additional printed power.
 * Royal names and portrait indices are presentation labels, not source card names.
 */
export type Power = 'turn' | 'gem' | 'privilege' | 'steal' | null;

export interface DuelCard {
  id: number;
  tier: number;
  color: number | null;
  bonus: number;
  points: number;
  crowns: number;
  power: Power;
  wild: boolean;
  cost: number[];
}

export const DUEL_CARDS: DuelCard[] = [
  {"id": 1,"tier": 0,"color": 0,"bonus": 1,"points": 0,"crowns": 0,"power": null,"wild": false,"cost": [0,1,1,1,1,0]},
  {"id": 2,"tier": 0,"color": 0,"bonus": 1,"points": 0,"crowns": 1,"power": null,"wild": false,"cost": [0,3,0,0,0,0]},
  {"id": 3,"tier": 0,"color": 0,"bonus": 1,"points": 0,"crowns": 0,"power": "turn","wild": false,"cost": [0,2,2,0,0,1]},
  {"id": 4,"tier": 0,"color": 0,"bonus": 1,"points": 0,"crowns": 0,"power": "gem","wild": false,"cost": [0,0,0,2,2,0]},
  {"id": 5,"tier": 0,"color": 0,"bonus": 1,"points": 1,"crowns": 0,"power": null,"wild": false,"cost": [0,0,2,3,0,0]},
  {"id": 6,"tier": 0,"color": 1,"bonus": 1,"points": 0,"crowns": 0,"power": null,"wild": false,"cost": [1,0,1,1,1,0]},
  {"id": 7,"tier": 0,"color": 1,"bonus": 1,"points": 0,"crowns": 1,"power": null,"wild": false,"cost": [0,0,3,0,0,0]},
  {"id": 8,"tier": 0,"color": 1,"bonus": 1,"points": 0,"crowns": 0,"power": "turn","wild": false,"cost": [0,0,2,2,0,1]},
  {"id": 9,"tier": 0,"color": 1,"bonus": 1,"points": 0,"crowns": 0,"power": "gem","wild": false,"cost": [2,0,0,0,2,0]},
  {"id": 10,"tier": 0,"color": 1,"bonus": 1,"points": 1,"crowns": 0,"power": null,"wild": false,"cost": [0,0,0,2,3,0]},
  {"id": 11,"tier": 0,"color": 2,"bonus": 1,"points": 0,"crowns": 0,"power": null,"wild": false,"cost": [1,1,0,1,1,0]},
  {"id": 12,"tier": 0,"color": 2,"bonus": 1,"points": 0,"crowns": 1,"power": null,"wild": false,"cost": [0,0,0,3,0,0]},
  {"id": 13,"tier": 0,"color": 2,"bonus": 1,"points": 0,"crowns": 0,"power": "turn","wild": false,"cost": [0,0,0,2,2,1]},
  {"id": 14,"tier": 0,"color": 2,"bonus": 1,"points": 0,"crowns": 0,"power": "gem","wild": false,"cost": [2,2,0,0,0,0]},
  {"id": 15,"tier": 0,"color": 2,"bonus": 1,"points": 1,"crowns": 0,"power": null,"wild": false,"cost": [3,0,0,0,2,0]},
  {"id": 16,"tier": 0,"color": 4,"bonus": 1,"points": 0,"crowns": 0,"power": null,"wild": false,"cost": [1,1,1,1,0,0]},
  {"id": 17,"tier": 0,"color": 4,"bonus": 1,"points": 0,"crowns": 1,"power": null,"wild": false,"cost": [3,0,0,0,0,0]},
  {"id": 18,"tier": 0,"color": 4,"bonus": 1,"points": 0,"crowns": 0,"power": "turn","wild": false,"cost": [2,2,0,0,0,1]},
  {"id": 19,"tier": 0,"color": 4,"bonus": 1,"points": 0,"crowns": 0,"power": "gem","wild": false,"cost": [0,0,2,2,0,0]},
  {"id": 20,"tier": 0,"color": 4,"bonus": 1,"points": 1,"crowns": 0,"power": null,"wild": false,"cost": [0,2,3,0,0,0]},
  {"id": 21,"tier": 0,"color": 3,"bonus": 1,"points": 0,"crowns": 0,"power": null,"wild": false,"cost": [1,1,1,0,1,0]},
  {"id": 22,"tier": 0,"color": 3,"bonus": 1,"points": 0,"crowns": 1,"power": null,"wild": false,"cost": [0,0,0,0,3,0]},
  {"id": 23,"tier": 0,"color": 3,"bonus": 1,"points": 0,"crowns": 0,"power": "turn","wild": false,"cost": [2,0,0,0,2,1]},
  {"id": 24,"tier": 0,"color": 3,"bonus": 1,"points": 0,"crowns": 0,"power": "gem","wild": false,"cost": [0,2,2,0,0,0]},
  {"id": 25,"tier": 0,"color": 3,"bonus": 1,"points": 1,"crowns": 0,"power": null,"wild": false,"cost": [2,3,0,0,0,0]},
  {"id": 26,"tier": 0,"color": null,"bonus": 1,"points": 1,"crowns": 0,"power": null,"wild": true,"cost": [0,0,0,0,4,1]},
  {"id": 27,"tier": 0,"color": null,"bonus": 1,"points": 0,"crowns": 1,"power": null,"wild": true,"cost": [4,0,0,0,0,1]},
  {"id": 28,"tier": 0,"color": null,"bonus": 0,"points": 3,"crowns": 0,"power": null,"wild": false,"cost": [0,0,0,4,0,1]},
  {"id": 29,"tier": 0,"color": null,"bonus": 1,"points": 1,"crowns": 0,"power": null,"wild": true,"cost": [0,2,0,2,1,1]},
  {"id": 30,"tier": 0,"color": null,"bonus": 1,"points": 1,"crowns": 0,"power": null,"wild": true,"cost": [2,0,2,0,1,1]},
  {"id": 101,"tier": 1,"color": 0,"bonus": 1,"points": 2,"crowns": 1,"power": null,"wild": false,"cost": [0,0,2,2,2,1]},
  {"id": 102,"tier": 1,"color": 0,"bonus": 1,"points": 1,"crowns": 0,"power": "steal","wild": false,"cost": [0,4,0,3,0,0]},
  {"id": 103,"tier": 1,"color": 0,"bonus": 1,"points": 2,"crowns": 0,"power": "privilege","wild": false,"cost": [4,0,0,0,2,1]},
  {"id": 104,"tier": 1,"color": 0,"bonus": 2,"points": 1,"crowns": 0,"power": null,"wild": false,"cost": [0,5,2,0,0,0]},
  {"id": 105,"tier": 1,"color": 1,"bonus": 1,"points": 2,"crowns": 1,"power": null,"wild": false,"cost": [2,0,0,2,2,1]},
  {"id": 106,"tier": 1,"color": 1,"bonus": 1,"points": 1,"crowns": 0,"power": "steal","wild": false,"cost": [0,0,4,0,3,0]},
  {"id": 107,"tier": 1,"color": 1,"bonus": 1,"points": 2,"crowns": 0,"power": "privilege","wild": false,"cost": [2,4,0,0,0,1]},
  {"id": 108,"tier": 1,"color": 1,"bonus": 2,"points": 1,"crowns": 0,"power": null,"wild": false,"cost": [0,0,5,2,0,0]},
  {"id": 109,"tier": 1,"color": 2,"bonus": 1,"points": 2,"crowns": 1,"power": null,"wild": false,"cost": [2,2,0,0,2,1]},
  {"id": 110,"tier": 1,"color": 2,"bonus": 1,"points": 1,"crowns": 0,"power": "steal","wild": false,"cost": [3,0,0,4,0,0]},
  {"id": 111,"tier": 1,"color": 2,"bonus": 1,"points": 2,"crowns": 0,"power": "privilege","wild": false,"cost": [0,2,4,0,0,1]},
  {"id": 112,"tier": 1,"color": 2,"bonus": 2,"points": 1,"crowns": 0,"power": null,"wild": false,"cost": [0,0,0,5,2,0]},
  {"id": 113,"tier": 1,"color": 4,"bonus": 1,"points": 2,"crowns": 1,"power": null,"wild": false,"cost": [0,2,2,2,0,1]},
  {"id": 114,"tier": 1,"color": 4,"bonus": 1,"points": 1,"crowns": 0,"power": "steal","wild": false,"cost": [4,0,3,0,0,0]},
  {"id": 115,"tier": 1,"color": 4,"bonus": 1,"points": 2,"crowns": 0,"power": "privilege","wild": false,"cost": [0,0,0,2,4,1]},
  {"id": 116,"tier": 1,"color": 4,"bonus": 2,"points": 1,"crowns": 0,"power": null,"wild": false,"cost": [5,2,0,0,0,0]},
  {"id": 117,"tier": 1,"color": 3,"bonus": 1,"points": 2,"crowns": 1,"power": null,"wild": false,"cost": [2,2,2,0,0,1]},
  {"id": 118,"tier": 1,"color": 3,"bonus": 1,"points": 1,"crowns": 0,"power": "steal","wild": false,"cost": [0,3,0,0,4,0]},
  {"id": 119,"tier": 1,"color": 3,"bonus": 1,"points": 2,"crowns": 0,"power": "privilege","wild": false,"cost": [0,0,2,4,0,1]},
  {"id": 120,"tier": 1,"color": 3,"bonus": 2,"points": 1,"crowns": 0,"power": null,"wild": false,"cost": [2,0,0,0,5,0]},
  {"id": 121,"tier": 1,"color": null,"bonus": 1,"points": 2,"crowns": 0,"power": null,"wild": true,"cost": [0,0,6,0,0,1]},
  {"id": 122,"tier": 1,"color": null,"bonus": 1,"points": 0,"crowns": 2,"power": null,"wild": true,"cost": [0,0,6,0,0,1]},
  {"id": 123,"tier": 1,"color": null,"bonus": 1,"points": 0,"crowns": 2,"power": null,"wild": true,"cost": [0,6,0,0,0,1]},
  {"id": 124,"tier": 1,"color": null,"bonus": 0,"points": 5,"crowns": 0,"power": null,"wild": false,"cost": [0,6,0,0,0,1]},
  {"id": 201,"tier": 2,"color": 0,"bonus": 1,"points": 3,"crowns": 2,"power": null,"wild": false,"cost": [0,3,0,5,3,1]},
  {"id": 202,"tier": 2,"color": 0,"bonus": 1,"points": 4,"crowns": 0,"power": null,"wild": false,"cost": [6,2,0,0,2,0]},
  {"id": 203,"tier": 2,"color": 1,"bonus": 1,"points": 3,"crowns": 2,"power": null,"wild": false,"cost": [3,0,3,0,5,1]},
  {"id": 204,"tier": 2,"color": 1,"bonus": 1,"points": 4,"crowns": 0,"power": null,"wild": false,"cost": [2,6,2,0,0,0]},
  {"id": 205,"tier": 2,"color": 2,"bonus": 1,"points": 3,"crowns": 2,"power": null,"wild": false,"cost": [5,3,0,3,0,1]},
  {"id": 206,"tier": 2,"color": 2,"bonus": 1,"points": 4,"crowns": 0,"power": null,"wild": false,"cost": [0,2,6,2,0,0]},
  {"id": 207,"tier": 2,"color": 4,"bonus": 1,"points": 3,"crowns": 2,"power": null,"wild": false,"cost": [3,0,5,3,0,1]},
  {"id": 208,"tier": 2,"color": 4,"bonus": 1,"points": 4,"crowns": 0,"power": null,"wild": false,"cost": [2,0,0,2,6,0]},
  {"id": 209,"tier": 2,"color": 3,"bonus": 1,"points": 3,"crowns": 2,"power": null,"wild": false,"cost": [0,5,3,0,3,1]},
  {"id": 210,"tier": 2,"color": 3,"bonus": 1,"points": 4,"crowns": 0,"power": null,"wild": false,"cost": [0,0,2,6,2,0]},
  {"id": 211,"tier": 2,"color": null,"bonus": 1,"points": 3,"crowns": 0,"power": "turn","wild": true,"cost": [0,0,0,8,0,0]},
  {"id": 212,"tier": 2,"color": null,"bonus": 1,"points": 0,"crowns": 3,"power": null,"wild": true,"cost": [0,0,0,0,8,0]},
  {"id": 213,"tier": 2,"color": null,"bonus": 0,"points": 6,"crowns": 0,"power": null,"wild": false,"cost": [8,0,0,0,0,0]},
];

export const ROYALS: { id: number; name: string; points: number; power: Power; portrait: number }[] = [
  { id: 1, name: '王后', points: 2, power: 'steal', portrait: 4 },
  { id: 2, name: '国王', points: 2, power: 'turn', portrait: 5 },
  { id: 3, name: '公爵', points: 2, power: 'privilege', portrait: 6 },
  { id: 4, name: '女爵', points: 3, power: null, portrait: 4 },
];

// Base-game inventory: 30 level-one, 24 level-two, 13 level-three cards.
const expectedTierCounts = [30, 24, 13];
if (DUEL_CARDS.length !== 67 || expectedTierCounts.some((count, tier) =>
  DUEL_CARDS.filter(card => card.tier === tier).length !== count
)) {
  throw new Error('Invalid Splendor Duel base-game card inventory');
}
