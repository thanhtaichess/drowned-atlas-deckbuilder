// main.js — glue: owns the run + UI state, routes input actions to the
// pure logic modules, turns combat events into floaters/sounds/log lines,
// and stages honest mid-run states for screenshots (?shot=cover|map|reward|boss).

import { createRun, enterNode, rollFightReward, takeRewardCard, buyShopCard,
  buyShopRelic, removeCardAt, restHeal, restUpgrade, applyEventChoice, grantRelic } from './run.js';
import { createCombat, playCard, endTurn, drainEvents, livingEnemies } from './combat.js';
import { cardDef, makeCard } from './cards.js';
import { bindInput } from './input.js';
import { playSound, setMuted } from './audio.js';
import * as view from './render.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);

const ui = {
  screen: 'title', // 'title' | 'game'
  seedInput: params.get('seed') || 'atlas-1',
  selectedHand: null, overlay: null, restMode: 'menu', shopRemoveMode: false,
  log: [], floaters: [], shakeUid: null, muted: false,
};
let run = null;
let floaterSeq = 0;

function render() {
  let html = '';
  if (ui.screen === 'title' || !run) {
    html = view.titleHtml(ui);
  } else {
    html = view.topBarHtml(run, ui);
    if (run.result) html += view.endHtml(run);
    else if (run.screen === 'map') html += view.mapHtml(run);
    else if (run.screen === 'combat') html += view.combatHtml(run, ui);
    else if (run.screen === 'reward') html += view.rewardHtml(run);
    else if (run.screen === 'shop') html += view.shopHtml(run, ui);
    else if (run.screen === 'rest') html += view.restHtml(run, ui);
    else if (run.screen === 'event') html += view.eventHtml(run);
  }
  html += view.overlayHtml(run || { deck: [], map: null }, ui);
  root.innerHTML = html;
}

function startRun(seedText) {
  run = createRun(seedText || 'atlas-1');
  ui.screen = 'game';
  ui.selectedHand = null; ui.overlay = null; ui.log = ['The water is rising. Climb.'];
  ui.restMode = 'menu'; ui.shopRemoveMode = false;
  render();
}

function absorbCombatEvents() {
  if (!run?.combat) return;
  for (const event of drainEvents(run.combat)) {
    ui.log.push(event.text);
    if (event.kind === 'damage' && event.amount > 0) {
      addFloater(event.target, `-${event.amount}`, 'dmg'); playSound('hit');
      ui.shakeUid = event.target;
    } else if (event.kind === 'hurt' && event.amount > 0) {
      addFloater('player', `-${event.amount}`, 'hurt'); playSound('hurt');
    } else if (event.kind === 'heal' && event.amount > 0) {
      addFloater('player', `+${event.amount} ♥`, 'heal'); playSound('heal');
    } else if (event.kind === 'block' && event.amount > 0) {
      addFloater(event.target, `⛨ ${event.amount}`, 'block'); playSound('block');
    } else if (event.kind === 'play') playSound('play');
    else if (event.kind === 'enrage') playSound('enrage');
  }
  setTimeout(() => { ui.shakeUid = null; }, 380);
}

function addFloater(target, text, cls) {
  let x = 30, y = 58;
  if (target !== 'player' && run?.combat) {
    const alive = livingEnemies(run.combat);
    const index = Math.max(0, alive.findIndex((e) => e.uid === target));
    x = alive.length === 1 ? 58 : 46 + index * 24;
    y = 30;
  }
  const id = ++floaterSeq;
  ui.floaters.push({ id, x: x + (id % 3) * 2, y, text, cls });
  setTimeout(() => { ui.floaters = ui.floaters.filter((f) => f.id !== id); render(); }, 1200);
}

function afterCombatAction() {
  absorbCombatEvents();
  ui.selectedHand = null;
  const combat = run.combat;
  if (combat?.over) {
    run.stats.cardsPlayed += combat.cardsPlayed;
    if (!combat.won) {
      run.result = 'defeat';
      playSound('defeat');
    } else if (combat.kind === 'boss') {
      run.stats.fightsWon += 1;
      run.result = 'victory';
      playSound('victory');
    } else {
      run.stats.fightsWon += 1;
      if (combat.kind === 'elite') run.stats.elitesWon += 1;
      playSound('gold');
      rollFightReward(run, combat.kind);
    }
  }
  render();
}

function clickCard(index) {
  if (!run || run.screen !== 'combat' || ui.overlay) return;
  const combat = run.combat;
  const card = combat.hand[index];
  if (!card) return;
  const def = cardDef(card);
  if (def.cost > combat.energy) { ui.log.push(`Not enough Energy for ${def.name}.`); render(); return; }
  if (def.target === 'enemy') {
    ui.selectedHand = ui.selectedHand === index ? null : index;
    playSound('select');
    render();
    return;
  }
  if (playCard(run, combat, index, null)) afterCombatAction();
}

const actions = {
  'new-run': () => {
    const input = document.getElementById('seed-input');
    startRun((input?.value || ui.seedInput || 'atlas-1').trim() || 'atlas-1');
    playSound('turn');
  },
  'random-seed': () => {
    ui.seedInput = 'atlas-' + Math.floor(Math.random() * 100000);
    render();
  },
  'to-title': () => { ui.screen = 'title'; render(); },
  'mute': () => { ui.muted = !ui.muted; setMuted(ui.muted); render(); },
  'overlay': (value) => {
    if (value && !run) { ui.overlay = value === 'help' ? 'help' : null; }
    else ui.overlay = ui.overlay === value ? null : (value || null);
    render();
  },
  'escape': () => { ui.overlay = null; ui.selectedHand = null; render(); },
  'confirm': () => {
    if (ui.screen === 'title') actions['new-run']();
    else if (run?.screen === 'combat' && ui.selectedHand != null) {
      const first = livingEnemies(run.combat)[0];
      if (first) actions['target-enemy'](first.uid);
    }
  },
  'enter-node': (nodeId) => {
    const node = run.map.byId[nodeId];
    const entered = enterNode(run, node);
    ui.restMode = 'menu'; ui.shopRemoveMode = false;
    if (entered.combatEnemies) {
      run.combat = createCombat(run, entered.combatEnemies, entered.kind);
      ui.log = [`${node.type === 'boss' ? 'The Drowned Hourkeeper turns to face you.' : 'Something moves in the green water…'}`];
      absorbCombatEvents();
    }
    playSound('turn');
    render();
  },
  'click-card': (value) => clickCard(Number(value)),
  'target-enemy': (uid) => {
    if (ui.selectedHand == null) return;
    if (playCard(run, run.combat, ui.selectedHand, uid)) afterCombatAction();
  },
  'end-turn': () => {
    if (!run || run.screen !== 'combat' || ui.overlay || run.combat.over) return;
    endTurn(run, run.combat);
    playSound('turn');
    afterCombatAction();
  },
  'take-reward': (value) => { takeRewardCard(run, Number(value)); playSound('select'); render(); },
  'buy-card': (value) => { if (buyShopCard(run, Number(value))) playSound('gold'); render(); },
  'buy-relic': () => { if (buyShopRelic(run)) playSound('gold'); render(); },
  'shop-remove-mode': (value) => { ui.shopRemoveMode = value === 'on'; render(); },
  'remove-card': (value) => {
    if (run.gold >= run.shop.removalPrice && removeCardAt(run, Number(value))) {
      run.gold -= run.shop.removalPrice;
      run.shop.removalUsed = true;
      ui.shopRemoveMode = false;
      playSound('gold');
    }
    render();
  },
  'rest-mode': (value) => { ui.restMode = value; render(); },
  'rest-heal': () => { restHeal(run); playSound('heal'); render(); },
  'rest-upgrade': (value) => { if (restUpgrade(run, Number(value))) playSound('victory'); ui.restMode = 'menu'; render(); },
  'event-choice': (value) => { applyEventChoice(run, Number(value)); playSound('select'); render(); },
  'leave-room': () => { run.screen = 'map'; run.shop = null; run.event = null; render(); },
};

bindInput(root, {
  onAction: (action, value) => { if (actions[action]) actions[action](value); },
});

// --- screenshot staging: real mid-run states of this game, by seed ---
function stageShot(shot, seed) {
  startRun(seed);
  // A believable mid-run: some floors climbed, drafted cards, relics, gold.
  for (const id of ['harpoon', 'chart_course', 'coral_spike', 'bulwark', 'venom_chart', 'furnace_heart']) {
    run.deck.push(makeCard(id));
  }
  run.deck[0].upgraded = true;
  grantRelic(run, 'tide_compass');
  grantRelic(run, 'ember_anchor');
  grantRelic(run, 'pearl_shell');
  run.gold = 148;
  run.hp = 54;
  let node = run.map.rows[0][1];
  for (let step = 0; step < 6; step++) {
    node.visited = true;
    run.currentNodeId = node.id;
    run.row = node.row;
    const next = node.next.map((id) => run.map.byId[id]);
    node = next[Math.floor(next.length / 2)];
  }
  run.currentNodeId = node.id;
  run.row = node.row;
  node.visited = true;

  if (shot === 'map') {
    run.screen = 'map';
  } else if (shot === 'reward') {
    run.row = 6;
    rollFightReward(run, 'elite');
  } else if (shot === 'boss') {
    run.row = 11;
    run.currentNodeId = 'boss';
    run.map.byId.boss.visited = true;
    run.hp = 61;
    run.combat = createCombat(run, ['hourkeeper'], 'boss');
    run.screen = 'combat';
    ui.log = ['The Drowned Hourkeeper turns to face you.'];
  } else { // cover: a live fight with hand, energy, intents and the map rail
    run.combat = createCombat(run, ['admiral_crab', 'gear_jelly'], 'elite');
    run.screen = 'combat';
    run.combat.enemies[0].hp = Math.round(run.combat.enemies[0].maxHp * 0.72);
    run.combat.enemies[0].vulnerable = 2;
    run.combat.enemies[0].poison = 4;
    run.combat.enemies[1].weak = 1;
    ui.log = ['Elite fight — read the intents, then spend your Energy.'];
  }
  absorbCombatEvents();
  ui.floaters = [];
  if (shot === 'cover') ui.log = ['Turn 1 — read the intents, then spend your Energy.'];
  if (shot === 'boss') ui.log = ['Turn 1 — the Hourkeeper winds up.'];
  render();
}

const shot = params.get('shot');
if (shot) stageShot(shot, params.get('seed') || 'atlas-7');
else render();
