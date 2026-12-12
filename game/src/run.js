// run.js — one climb up the tower: deck, gold, relics, map position, and
// what each room gives you (rewards, shop stock, rest, events). Pure logic;
// main.js decides which screen to show for the room the player entered.

import { createRng } from './rng.js';
import { STARTER_DECK, REWARD_POOL, makeCard, shopPrice } from './cards.js';
import { generateMap } from './map.js';
import { rollEncounter } from './enemies.js';
import { unownedRelics } from './relics.js';

export function createRun(seedText) {
  const rng = createRng(seedText);
  return {
    seedText, rng,
    hp: 72, maxHp: 72, gold: 60,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [], secondHeartUsed: false,
    map: generateMap(rng),
    currentNodeId: null, row: -1,
    screen: 'map', combat: null, reward: null, shop: null, event: null,
    stats: { fightsWon: 0, elitesWon: 0, cardsPlayed: 0, damageTaken: 0, goldEarned: 0, roomsVisited: 0 },
    result: null, // 'victory' | 'defeat'
  };
}

export function enterNode(run, node) {
  run.currentNodeId = node.id;
  run.row = node.row;
  node.visited = true;
  run.stats.roomsVisited += 1;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    run.screen = 'combat';
    return { combatEnemies: rollEncounter(run.rng, node.row, node.type), kind: node.type };
  }
  if (node.type === 'shop') { run.shop = rollShop(run); run.screen = 'shop'; }
  else if (node.type === 'rest') run.screen = 'rest';
  else if (node.type === 'event') { run.event = rollEvent(run); run.screen = 'event'; }
  return {};
}

// After a won fight: gold, a choice of 3 cards, a relic from elites.
export function rollFightReward(run, kind) {
  let gold = kind === 'elite' ? run.rng.int(35, 50) : kind === 'boss' ? 0 : run.rng.int(16, 30);
  if (run.relics.includes('gilded_chart')) gold = Math.round(gold * 1.4);
  run.gold += gold;
  run.stats.goldEarned += gold;
  if (run.relics.includes('medic_kelp')) run.hp = Math.min(run.maxHp, run.hp + 5);
  const relic = kind === 'elite' ? grantRandomRelic(run) : null;
  run.reward = {
    gold, relic,
    cards: run.rng.sample(REWARD_POOL, 3).map((id) => makeCard(id)),
  };
  run.screen = 'reward';
  return run.reward;
}

export function takeRewardCard(run, index) {
  if (index >= 0 && run.reward?.cards[index]) run.deck.push(run.reward.cards[index]);
  run.reward = null;
  run.screen = 'map';
}

export function grantRelic(run, id) {
  if (!id || run.relics.includes(id)) return null;
  run.relics.push(id);
  if (id === 'brass_lung') { run.maxHp += 12; run.hp += 12; }
  return id;
}

export function grantRandomRelic(run) {
  const pool = unownedRelics(run.relics);
  return pool.length ? grantRelic(run, run.rng.pick(pool)) : null;
}

export function rollShop(run) {
  const cards = run.rng.sample(REWARD_POOL, 4).map((id) => ({
    card: makeCard(id), price: shopPrice(id, run.rng), sold: false,
  }));
  const relicPool = unownedRelics(run.relics);
  return {
    cards,
    relic: relicPool.length ? { id: run.rng.pick(relicPool), price: run.rng.int(130, 170), sold: false } : null,
    removalPrice: 60, removalUsed: false,
  };
}

export function buyShopCard(run, index) {
  const item = run.shop?.cards[index];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  run.deck.push(item.card);
  return true;
}

export function buyShopRelic(run) {
  const item = run.shop?.relic;
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  grantRelic(run, item.id);
  return true;
}

export function removeCardAt(run, deckIndex) {
  if (deckIndex < 0 || deckIndex >= run.deck.length) return false;
  run.deck.splice(deckIndex, 1);
  return true;
}

export function restHeal(run) {
  const healed = Math.min(Math.round(run.maxHp * 0.3), run.maxHp - run.hp);
  run.hp += healed;
  run.screen = 'map';
  return healed;
}

export function restUpgrade(run, deckIndex) {
  const card = run.deck[deckIndex];
  if (!card || card.upgraded) return false;
  card.upgraded = true;
  run.screen = 'map';
  return true;
}

// --- events: a small story with two or three real choices ---
const EVENTS = [
  {
    id: 'drowned_library', title: 'The Drowned Library',
    text: 'Charts drift in green water. One page still glows with a route you have never sailed.',
    choices: [
      { label: 'Study the glowing chart', detail: 'Add a random rare card to your deck', apply: 'rareCard' },
      { label: 'Salvage the brass fittings', detail: 'Gain 55 gold', apply: 'gold55' },
      { label: 'Leave it to the tide', detail: 'Heal 8 HP', apply: 'heal8' },
    ],
  },
  {
    id: 'hungry_reef', title: 'The Hungry Reef',
    text: 'A reef of clockwork coral opens like a mouth. Something valuable glints inside.',
    choices: [
      { label: 'Reach in', detail: 'Lose 8 HP, gain a relic', apply: 'hurtRelic' },
      { label: 'Feed it a card', detail: 'Remove a random card, gain 40 gold', apply: 'feedCard' },
      { label: 'Swim on', detail: 'Nothing happens', apply: 'nothing' },
    ],
  },
  {
    id: 'flooded_shrine', title: 'Shrine of the Ninth Bell',
    text: 'A bell tolls under water. The sound steadies your hands — or shakes them loose.',
    choices: [
      { label: 'Ring it yourself', detail: 'Upgrade a random card', apply: 'upgradeRandom' },
      { label: 'Rest in the bell shadow', detail: 'Heal 14 HP', apply: 'heal14' },
      { label: 'Pry out the clapper', detail: 'Gain 70 gold, lose 6 HP', apply: 'goldHurt' },
    ],
  },
  {
    id: 'mirror_pool', title: 'The Mirror Pool',
    text: 'Your reflection is holding a deck you do not recognise. It offers a trade.',
    choices: [
      { label: 'Trade reflections', detail: 'Replace a random card with a random new one', apply: 'swapCard' },
      { label: 'Drink from the pool', detail: '+6 Max HP', apply: 'maxHp6' },
      { label: 'Break the surface', detail: 'Gain 35 gold', apply: 'gold35' },
    ],
  },
];

export function rollEvent(run) {
  const event = run.rng.pick(EVENTS);
  return { ...event, resolved: null };
}

export function applyEventChoice(run, choiceIndex) {
  const choice = run.event?.choices[choiceIndex];
  if (!choice || run.event.resolved) return '';
  let message = '';
  switch (choice.apply) {
    case 'rareCard': {
      const rares = REWARD_POOL.filter((id) => ['wrecking_ball', 'lighthouse', 'furnace_heart', 'undertow', 'barnacle_skin'].includes(id));
      const id = run.rng.pick(rares);
      run.deck.push(makeCard(id));
      message = 'The chart settles into your deck.';
      break;
    }
    case 'gold55': run.gold += 55; message = '+55 gold.'; break;
    case 'gold35': run.gold += 35; message = '+35 gold.'; break;
    case 'heal8': run.hp = Math.min(run.maxHp, run.hp + 8); message = 'You heal 8 HP.'; break;
    case 'heal14': run.hp = Math.min(run.maxHp, run.hp + 14); message = 'You heal 14 HP.'; break;
    case 'hurtRelic':
      run.hp -= 8;
      message = grantRandomRelic(run) ? 'It bites. But the glint was a relic.' : 'It bites. The glint was only glass.';
      break;
    case 'feedCard': {
      const i = run.rng.int(0, run.deck.length - 1);
      run.deck.splice(i, 1);
      run.gold += 40;
      message = 'The reef chews thoughtfully. +40 gold.';
      break;
    }
    case 'upgradeRandom': {
      const candidates = run.deck.filter((c) => !c.upgraded);
      if (candidates.length) run.rng.pick(candidates).upgraded = true;
      message = 'One of your cards rings clearer now.';
      break;
    }
    case 'goldHurt': run.gold += 70; run.hp -= 6; message = '+70 gold, −6 HP.'; break;
    case 'swapCard': {
      const i = run.rng.int(0, run.deck.length - 1);
      run.deck[i] = makeCard(run.rng.pick(REWARD_POOL));
      message = 'Your reflection winks.';
      break;
    }
    case 'maxHp6': run.maxHp += 6; run.hp += 6; message = '+6 Max HP.'; break;
    default: message = 'You swim on.';
  }
  run.event.resolved = message;
  if (run.hp <= 0) {
    if (run.relics.includes('second_heart') && !run.secondHeartUsed) {
      run.secondHeartUsed = true; run.hp = 1;
    } else run.result = 'defeat';
  }
  return message;
}
