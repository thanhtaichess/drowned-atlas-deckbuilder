// cards.js — the card pool of the Drowned Atlas.
// Every card is data: combat.js reads these fields, render.js prints them.
// Fields: cost, type (attack/skill/power), target (enemy/all/none), dmg, hits,
// block, draw, energy, vulnerable, weak, poison, strength, heal, exhaust,
// retain, selfDamage, blockPerCard (block for each card in hand), dmgPerPoison.

export const CARD_DEFS = {
  // --- starter deck ---
  brass_slash:   { name: 'Brass Slash', cost: 1, type: 'attack', target: 'enemy', dmg: 6, icon: '⚔', hue: 18, text: 'Deal 6 damage.' },
  tide_guard:    { name: 'Tide Guard', cost: 1, type: 'skill', target: 'none', block: 5, icon: '⛨', hue: 205, text: 'Gain 5 Block.' },
  lantern_flare: { name: 'Lantern Flare', cost: 1, type: 'attack', target: 'all', dmg: 4, icon: '✦', hue: 45, text: 'Deal 4 damage to ALL enemies.' },
  // --- attacks ---
  harpoon:       { name: 'Harpoon Line', cost: 1, type: 'attack', target: 'enemy', dmg: 8, icon: '➶', hue: 350, text: 'Deal 8 damage.' },
  twin_hooks:    { name: 'Twin Hooks', cost: 1, type: 'attack', target: 'enemy', dmg: 4, hits: 2, icon: '⚓', hue: 200, text: 'Deal 4 damage twice.' },
  anchor_drop:   { name: 'Anchor Drop', cost: 2, type: 'attack', target: 'enemy', dmg: 16, icon: '⚓', hue: 230, text: 'Deal 16 damage.' },
  rip_current:   { name: 'Rip Current', cost: 2, type: 'attack', target: 'all', dmg: 9, icon: '≋', hue: 190, text: 'Deal 9 damage to ALL enemies.' },
  ink_burst:     { name: 'Ink Burst', cost: 1, type: 'attack', target: 'enemy', dmg: 5, weak: 2, icon: '●', hue: 270, text: 'Deal 5 damage. Apply 2 Weak.' },
  coral_spike:   { name: 'Coral Spike', cost: 1, type: 'attack', target: 'enemy', dmg: 7, vulnerable: 1, icon: '♆', hue: 330, text: 'Deal 7 damage. Apply 1 Vulnerable.' },
  pressure_wave: { name: 'Pressure Wave', cost: 2, type: 'attack', target: 'all', dmg: 7, vulnerable: 1, icon: '◎', hue: 215, text: 'Deal 7 damage and 1 Vulnerable to ALL enemies.' },
  eel_lash:      { name: 'Eel Lash', cost: 0, type: 'attack', target: 'enemy', dmg: 4, icon: 'ϟ', hue: 55, text: 'Deal 4 damage.' },
  dredge_hook:   { name: 'Dredge Hook', cost: 1, type: 'attack', target: 'enemy', dmg: 9, draw: 1, icon: '⌒', hue: 160, text: 'Deal 9 damage. Draw 1 card.' },
  venom_chart:   { name: 'Venom Chart', cost: 1, type: 'attack', target: 'enemy', dmg: 3, poison: 4, icon: '☠', hue: 110, text: 'Deal 3 damage. Apply 4 Poison.' },
  abyss_bite:    { name: 'Abyss Bite', cost: 2, type: 'attack', target: 'enemy', dmg: 10, dmgPerPoison: 2, icon: '♞', hue: 260, text: 'Deal 10 damage, +2 for each Poison on the target.' },
  wrecking_ball: { name: 'Wrecking Ball', cost: 3, type: 'attack', target: 'enemy', dmg: 26, exhaust: true, icon: '⬤', hue: 25, text: 'Deal 26 damage. Exhaust.' },
  storm_sails:   { name: 'Storm Sails', cost: 1, type: 'attack', target: 'enemy', dmg: 5, hits: 3, icon: '≋', hue: 175, text: 'Deal 5 damage 3 times.' },
  // --- skills ---
  bulwark:       { name: 'Iron Bulwark', cost: 2, type: 'skill', target: 'none', block: 14, icon: '⛨', hue: 220, text: 'Gain 14 Block.' },
  reef_wall:     { name: 'Reef Wall', cost: 1, type: 'skill', target: 'none', blockPerCard: 2, icon: '▦', hue: 150, text: 'Gain 2 Block for each card in your hand.' },
  chart_course:  { name: 'Chart a Course', cost: 1, type: 'skill', target: 'none', draw: 2, icon: '✎', hue: 40, text: 'Draw 2 cards.' },
  deep_breath:   { name: 'Deep Breath', cost: 0, type: 'skill', target: 'none', energy: 1, exhaust: true, icon: '○', hue: 185, text: 'Gain 1 Energy. Exhaust.' },
  salvage:       { name: 'Salvage Dive', cost: 1, type: 'skill', target: 'none', draw: 2, block: 4, icon: '⚙', hue: 35, text: 'Gain 4 Block. Draw 2 cards.' },
  fog_bank:      { name: 'Fog Bank', cost: 1, type: 'skill', target: 'all', weak: 2, icon: '☁', hue: 240, text: 'Apply 2 Weak to ALL enemies.' },
  exposed_reef:  { name: 'Exposed Reef', cost: 1, type: 'skill', target: 'enemy', vulnerable: 3, icon: '♆', hue: 320, text: 'Apply 3 Vulnerable.' },
  toxic_tide:    { name: 'Toxic Tide', cost: 2, type: 'skill', target: 'all', poison: 5, icon: '☠', hue: 100, text: 'Apply 5 Poison to ALL enemies.' },
  second_wind:   { name: 'Second Wind', cost: 1, type: 'skill', target: 'none', heal: 6, exhaust: true, icon: '✚', hue: 130, text: 'Heal 6 HP. Exhaust.' },
  hold_fast:     { name: 'Hold Fast', cost: 1, type: 'skill', target: 'none', block: 8, retain: true, icon: '⚓', hue: 210, text: 'Gain 8 Block. Retain.' },
  glass_compass: { name: 'Glass Compass', cost: 0, type: 'skill', target: 'none', draw: 1, retain: true, icon: '◎', hue: 170, text: 'Draw 1 card. Retain.' },
  blood_tithe:   { name: 'Blood Tithe', cost: 0, type: 'skill', target: 'none', selfDamage: 3, energy: 2, draw: 1, exhaust: true, icon: '♥', hue: 345, text: 'Lose 3 HP. Gain 2 Energy. Draw 1. Exhaust.' },
  // --- powers (stay in play for the rest of the fight) ---
  furnace_heart: { name: 'Furnace Heart', cost: 1, type: 'power', target: 'none', strength: 2, icon: '♨', hue: 15, text: 'Gain 2 Strength.' },
  barnacle_skin: { name: 'Barnacle Skin', cost: 1, type: 'power', target: 'none', plating: 3, icon: '▦', hue: 90, text: 'Gain 3 Plating (Block every turn).' },
  lighthouse:    { name: 'Lighthouse Beam', cost: 2, type: 'power', target: 'none', beam: 4, icon: '✦', hue: 50, text: 'At the start of your turn, deal 4 damage to ALL enemies.' },
  undertow:      { name: 'Undertow', cost: 1, type: 'power', target: 'none', drawPerTurn: 1, icon: '≋', hue: 195, text: 'Draw 1 extra card each turn.' },
};

export const STARTER_DECK = [
  'brass_slash', 'brass_slash', 'brass_slash', 'brass_slash', 'brass_slash',
  'tide_guard', 'tide_guard', 'tide_guard', 'tide_guard',
  'lantern_flare',
];

export const REWARD_POOL = Object.keys(CARD_DEFS).filter((id) => !STARTER_DECK.includes(id));

// A card instance in a deck: { id, upgraded }. Upgraded cards get +50% numbers.
export function makeCard(id, upgraded = false) { return { id, upgraded }; }

export function cardDef(card) {
  const base = CARD_DEFS[card.id];
  if (!card.upgraded) return base;
  const up = { ...base, name: base.name + '+' };
  for (const key of ['dmg', 'block', 'poison', 'heal', 'plating', 'beam']) {
    if (up[key]) up[key] = Math.round(up[key] * 1.5);
  }
  if (up.draw) up.draw += 1;
  if (up.vulnerable) up.vulnerable += 1;
  if (up.weak) up.weak += 1;
  if (up.strength) up.strength += 1;
  up.text = describeCard(up);
  return up;
}

export function describeCard(def) {
  const parts = [];
  if (def.dmg) parts.push(`Deal ${def.dmg} damage${def.hits > 1 ? ` ${def.hits} times` : ''}${def.target === 'all' ? ' to ALL enemies' : ''}.`);
  if (def.dmgPerPoison) parts.push(`+${def.dmgPerPoison} per Poison on target.`);
  if (def.block) parts.push(`Gain ${def.block} Block.`);
  if (def.blockPerCard) parts.push(`Gain ${def.blockPerCard} Block per card in hand.`);
  if (def.vulnerable) parts.push(`Apply ${def.vulnerable} Vulnerable${def.target === 'all' ? ' to ALL' : ''}.`);
  if (def.weak) parts.push(`Apply ${def.weak} Weak${def.target === 'all' ? ' to ALL' : ''}.`);
  if (def.poison) parts.push(`Apply ${def.poison} Poison${def.target === 'all' ? ' to ALL' : ''}.`);
  if (def.strength) parts.push(`Gain ${def.strength} Strength.`);
  if (def.plating) parts.push(`Gain ${def.plating} Plating.`);
  if (def.beam) parts.push(`Turn start: ${def.beam} damage to ALL enemies.`);
  if (def.drawPerTurn) parts.push(`Draw ${def.drawPerTurn} extra card each turn.`);
  if (def.energy) parts.push(`Gain ${def.energy} Energy.`);
  if (def.draw) parts.push(`Draw ${def.draw} card${def.draw > 1 ? 's' : ''}.`);
  if (def.heal) parts.push(`Heal ${def.heal} HP.`);
  if (def.selfDamage) parts.push(`Lose ${def.selfDamage} HP.`);
  if (def.retain) parts.push('Retain.');
  if (def.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

export function rarityOf(id) {
  const def = CARD_DEFS[id];
  if (def.type === 'power' || def.cost >= 3) return 'rare';
  if (def.cost === 2 || def.exhaust) return 'uncommon';
  return 'common';
}

export function shopPrice(id, rng) {
  const base = { common: 45, uncommon: 70, rare: 110 }[rarityOf(id)];
  return base + rng.int(-8, 12);
}
