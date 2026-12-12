// relics.js — passive treasures from elites, events and the shop.
// combat.js and run.js check these ids at the moment they matter.

export const RELIC_DEFS = {
  brass_lung:    { name: 'Brass Lung', icon: '◎', text: '+12 Max HP, heal 12.' },
  tide_compass:  { name: 'Tide Compass', icon: '✦', text: 'Draw 1 extra card on turn 1 of each fight.' },
  ember_anchor:  { name: 'Ember Anchor', icon: '⚓', text: 'Start each fight with 1 Strength.' },
  pearl_shell:   { name: 'Pearl Shell', icon: '◍', text: 'Start each fight with 8 Block.' },
  gilded_chart:  { name: 'Gilded Chart', icon: '✎', text: 'Gain 40% more gold from fights.' },
  medic_kelp:    { name: 'Medic Kelp', icon: '✚', text: 'Heal 5 HP after each fight.' },
  storm_battery: { name: 'Storm Battery', icon: 'ϟ', text: '+1 Energy on turn 1 of each fight.' },
  venom_vial:    { name: 'Venom Vial', icon: '☠', text: 'Enemies start each fight with 3 Poison.' },
  iron_ribcage:  { name: 'Iron Ribcage', icon: '▦', text: 'Take 1 less damage from every attack hit.' },
  second_heart:  { name: 'Second Heart', icon: '♥', text: 'Once per run, survive lethal damage at 1 HP.' },
};

export function unownedRelics(owned) {
  return Object.keys(RELIC_DEFS).filter((id) => !owned.includes(id));
}
