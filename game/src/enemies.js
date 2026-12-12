// enemies.js — the drowned clockwork fauna and their telegraphed intents.
// Each enemy cycles a pattern of moves; combat.js turns the next move into an
// intent the player can read before ending the turn. Move kinds:
// attack (dmg x hits), defend (block), buff (strength), debuff (weak/vuln on
// the player), poison (poison on the player), summon (boss only).

export const ENEMY_DEFS = {
  barnacle_crab: {
    name: 'Barnacle Crab', hp: [24, 30], hue: 20, shape: 'crab',
    pattern: [
      { kind: 'attack', dmg: 7 },
      { kind: 'defend', block: 8 },
      { kind: 'attack', dmg: 10 },
    ],
  },
  gear_jelly: {
    name: 'Gear Jelly', hp: [20, 26], hue: 280, shape: 'jelly',
    pattern: [
      { kind: 'debuff', weak: 1 },
      { kind: 'attack', dmg: 6, hits: 2 },
      { kind: 'attack', dmg: 9 },
    ],
  },
  rust_eel: {
    name: 'Rust Eel', hp: [26, 34], hue: 45, shape: 'eel',
    pattern: [
      { kind: 'attack', dmg: 8 },
      { kind: 'attack', dmg: 5, hits: 2 },
      { kind: 'buff', strength: 2 },
    ],
  },
  silt_golem: {
    name: 'Silt Golem', hp: [38, 48], hue: 95, shape: 'golem',
    pattern: [
      { kind: 'defend', block: 10 },
      { kind: 'attack', dmg: 13 },
      { kind: 'attack', dmg: 8 },
    ],
  },
  venom_urchin: {
    name: 'Venom Urchin', hp: [22, 28], hue: 120, shape: 'urchin',
    pattern: [
      { kind: 'poison', poison: 3 },
      { kind: 'attack', dmg: 7 },
      { kind: 'poison', poison: 2 },
    ],
  },
  bell_wraith: {
    name: 'Bell Wraith', hp: [30, 38], hue: 230, shape: 'wraith',
    pattern: [
      { kind: 'debuff', vulnerable: 1 },
      { kind: 'attack', dmg: 12 },
      { kind: 'attack', dmg: 7, hits: 2 },
    ],
  },
  // --- elites: bigger, meaner, drop a relic ---
  admiral_crab: {
    name: 'Admiral Crab', hp: [78, 88], hue: 355, shape: 'crab', elite: true,
    pattern: [
      { kind: 'attack', dmg: 12 },
      { kind: 'defend', block: 14 },
      { kind: 'attack', dmg: 8, hits: 2 },
      { kind: 'buff', strength: 2 },
    ],
  },
  choir_of_bells: {
    name: 'Choir of Bells', hp: [70, 80], hue: 265, shape: 'wraith', elite: true,
    pattern: [
      { kind: 'debuff', weak: 2 },
      { kind: 'attack', dmg: 9, hits: 2 },
      { kind: 'attack', dmg: 16 },
      { kind: 'debuff', vulnerable: 2 },
    ],
  },
  // --- the boss at the top of the drowned tower ---
  hourkeeper: {
    name: 'The Drowned Hourkeeper', hp: [155, 165], hue: 200, shape: 'boss', boss: true,
    pattern: [
      { kind: 'attack', dmg: 14 },
      { kind: 'summon' },
      { kind: 'attack', dmg: 8, hits: 2 },
      { kind: 'defend', block: 18 },
      { kind: 'debuff', weak: 1, vulnerable: 1 },
      { kind: 'attack', dmg: 20 },
    ],
    enragePattern: [
      { kind: 'attack', dmg: 10, hits: 2 },
      { kind: 'attack', dmg: 22 },
      { kind: 'buff', strength: 2 },
      { kind: 'attack', dmg: 12, hits: 2 },
    ],
  },
};

export const NORMAL_ENEMIES = ['barnacle_crab', 'gear_jelly', 'rust_eel', 'silt_golem', 'venom_urchin', 'bell_wraith'];
export const ELITE_ENEMIES = ['admiral_crab', 'choir_of_bells'];

// Pick an encounter for a map row: solo early, pairs later, scaled by depth.
export function rollEncounter(rng, row, kind) {
  if (kind === 'boss') return ['hourkeeper'];
  if (kind === 'elite') return [rng.pick(ELITE_ENEMIES)];
  const pool = NORMAL_ENEMIES.slice(0, row < 2 ? 4 : NORMAL_ENEMIES.length);
  if (row <= 1) return [rng.pick(pool)];
  if (row <= 4) return rng.chance(0.55) ? [rng.pick(pool)] : rng.sample(pool, 2);
  return rng.chance(0.75) ? rng.sample(pool, 2) : [rng.pick(pool)];
}

export function intentLabel(move, strength) {
  if (!move) return '';
  switch (move.kind) {
    case 'attack': return `⚔ ${move.dmg + strength}${move.hits > 1 ? '×' + move.hits : ''}`;
    case 'defend': return `⛨ ${move.block}`;
    case 'buff': return `▲ +${move.strength} STR`;
    case 'debuff': return `▼ ${move.weak ? 'Weak ' + move.weak : ''}${move.vulnerable ? ' Vuln ' + move.vulnerable : ''}`.trim();
    case 'poison': return `☠ Poison ${move.poison}`;
    case 'summon': return '✦ Summon';
    default: return move.kind;
  }
}

export function intentText(move, strength) {
  if (!move) return '';
  switch (move.kind) {
    case 'attack': return `will attack for ${move.dmg + strength}${move.hits > 1 ? `, ${move.hits} times` : ''}`;
    case 'defend': return `will gain ${move.block} Block`;
    case 'buff': return `will gain ${move.strength} Strength`;
    case 'debuff': return 'will weaken you';
    case 'poison': return `will poison you (${move.poison})`;
    case 'summon': return 'will summon a Gear Jelly';
    default: return '';
  }
}
