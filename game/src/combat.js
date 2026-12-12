// combat.js — turn-based card combat, pure logic with no DOM.
// The UI and the headless simulation tests both drive these functions.
// Every action appends human-readable events; render.js turns them into
// floating damage numbers, the log line and sound cues.

import { cardDef } from './cards.js';
import { ENEMY_DEFS } from './enemies.js';

export function createCombat(run, enemyIds, kind) {
  const rng = run.rng;
  const depthScale = 1 + run.row * 0.045;
  const enemies = enemyIds.map((id, i) => {
    const def = ENEMY_DEFS[id];
    const hp = Math.round(rng.int(def.hp[0], def.hp[1]) * (def.boss || def.elite ? 1 : depthScale));
    return {
      uid: `${id}-${i}`, defId: id, name: def.name, hue: def.hue, shape: def.shape,
      hp, maxHp: hp, block: 0, strength: 0,
      vulnerable: 0, weak: 0, poison: run.relics.includes('venom_vial') ? 3 : 0,
      patternIndex: rng.int(0, def.pattern.length - 1), intent: null, enraged: false,
    };
  });
  const combat = {
    kind, enemies, turn: 0, over: false, won: false,
    drawPile: rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discardPile: [], exhaustPile: [],
    playerBlock: run.relics.includes('pearl_shell') ? 8 : 0,
    energy: 0, maxEnergy: 3,
    strength: run.relics.includes('ember_anchor') ? 1 : 0,
    plating: 0, beam: 0, drawPerTurn: 0,
    playerVulnerable: 0, playerWeak: 0, playerPoison: 0,
    events: [], cardsPlayed: 0,
  };
  for (const enemy of enemies) rollIntent(combat, enemy);
  startPlayerTurn(run, combat, true);
  return combat;
}

export function rollIntent(combat, enemy) {
  const def = ENEMY_DEFS[enemy.defId];
  const pattern = enemy.enraged && def.enragePattern ? def.enragePattern : def.pattern;
  enemy.intent = pattern[enemy.patternIndex % pattern.length];
  enemy.patternIndex += 1;
}

export function startPlayerTurn(run, combat, first = false) {
  combat.turn += 1;
  if (!first) combat.playerBlock = 0;
  if (combat.plating) combat.playerBlock += combat.plating;
  combat.energy = combat.maxEnergy + (first && run.relics.includes('storm_battery') ? 1 : 0);
  if (combat.beam) {
    for (const enemy of livingEnemies(combat)) damageEnemy(run, combat, enemy, combat.beam, 'Lighthouse Beam');
  }
  if (checkCombatEnd(run, combat)) return;
  let draw = 5 + combat.drawPerTurn;
  if (first && run.relics.includes('tide_compass')) draw += 1;
  drawCards(run, combat, draw);
  pushEvent(combat, { kind: 'turn', text: `Turn ${combat.turn} — your move.` });
}

export function drawCards(run, combat, count) {
  for (let i = 0; i < count; i++) {
    if (combat.hand.length >= 10) return;
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = run.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      pushEvent(combat, { kind: 'shuffle', text: 'Discard pile shuffled into the deck.' });
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

export function canPlay(combat, handIndex) {
  const card = combat.hand[handIndex];
  return !!card && !combat.over && cardDef(card).cost <= combat.energy;
}

// Play hand[handIndex]; targetUid required for target:'enemy' cards.
export function playCard(run, combat, handIndex, targetUid) {
  const card = combat.hand[handIndex];
  if (!card || !canPlay(combat, handIndex)) return false;
  const def = cardDef(card);
  const targets = def.target === 'all' ? livingEnemies(combat)
    : def.target === 'enemy' ? livingEnemies(combat).filter((e) => e.uid === targetUid)
    : [];
  if (def.target === 'enemy' && targets.length === 0) return false;

  combat.hand.splice(handIndex, 1);
  combat.energy -= def.cost;
  combat.cardsPlayed += 1;
  pushEvent(combat, { kind: 'play', text: `You play ${def.name}.`, card: def.name });

  if (def.selfDamage) hurtPlayer(run, combat, def.selfDamage, def.name, true);
  if (def.block) gainBlock(combat, def.block);
  if (def.blockPerCard) gainBlock(combat, def.blockPerCard * (combat.hand.length + 1));
  if (def.strength) { combat.strength += def.strength; pushEvent(combat, { kind: 'buff', text: `+${def.strength} Strength.` }); }
  if (def.plating) { combat.plating += def.plating; gainBlock(combat, def.plating); }
  if (def.beam) combat.beam += def.beam;
  if (def.drawPerTurn) combat.drawPerTurn += def.drawPerTurn;
  if (def.energy) combat.energy += def.energy;
  if (def.heal) {
    const healed = Math.min(def.heal, run.maxHp - run.hp);
    run.hp += healed;
    pushEvent(combat, { kind: 'heal', amount: healed, text: `You heal ${healed} HP.` });
  }
  for (const enemy of targets) {
    if (def.vulnerable) enemy.vulnerable += def.vulnerable;
    if (def.weak) enemy.weak += def.weak;
    if (def.poison) enemy.poison += def.poison;
    if (def.dmg) {
      let dmg = def.dmg + combat.strength;
      if (def.dmgPerPoison) dmg += def.dmgPerPoison * enemy.poison;
      if (combat.playerWeak > 0) dmg = Math.floor(dmg * 0.75);
      for (let hit = 0; hit < (def.hits || 1); hit++) {
        if (enemy.hp > 0) damageEnemy(run, combat, enemy, dmg, def.name);
      }
    }
  }
  if (def.draw) drawCards(run, combat, def.draw);

  if (def.type === 'power' || def.exhaust) combat.exhaustPile.push(card);
  else combat.discardPile.push(card);
  checkCombatEnd(run, combat);
  return true;
}

export function endTurn(run, combat) {
  if (combat.over) return;
  // Retain cards stay; the rest are discarded.
  combat.discardPile.push(...combat.hand.filter((c) => !cardDef(c).retain));
  combat.hand = combat.hand.filter((c) => cardDef(c).retain);
  if (combat.playerPoison > 0) {
    hurtPlayer(run, combat, combat.playerPoison, 'Poison', true);
    combat.playerPoison = Math.max(0, combat.playerPoison - 1);
    if (checkCombatEnd(run, combat)) return;
  }
  for (const enemy of livingEnemies(combat)) {
    enemy.block = 0;
    if (enemy.poison > 0) {
      damageEnemy(run, combat, enemy, enemy.poison, 'Poison', true);
      enemy.poison = Math.max(0, enemy.poison - 1);
      if (checkCombatEnd(run, combat)) return;
      if (enemy.hp <= 0) continue;
    }
    takeEnemyAction(run, combat, enemy);
    if (checkCombatEnd(run, combat)) return;
  }
  // Statuses tick down at the end of the round.
  for (const enemy of combat.enemies) {
    enemy.vulnerable = Math.max(0, enemy.vulnerable - 1);
    enemy.weak = Math.max(0, enemy.weak - 1);
  }
  combat.playerVulnerable = Math.max(0, combat.playerVulnerable - 1);
  combat.playerWeak = Math.max(0, combat.playerWeak - 1);
  for (const enemy of livingEnemies(combat)) rollIntent(combat, enemy);
  startPlayerTurn(run, combat);
}

function takeEnemyAction(run, combat, enemy) {
  const move = enemy.intent;
  if (!move) return;
  pushEvent(combat, { kind: 'enemy', text: `${enemy.name} acts.` });
  switch (move.kind) {
    case 'attack': {
      let dmg = move.dmg + enemy.strength;
      if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
      for (let hit = 0; hit < (move.hits || 1); hit++) hurtPlayer(run, combat, dmg, enemy.name);
      break;
    }
    case 'defend':
      enemy.block += move.block;
      pushEvent(combat, { kind: 'block', target: enemy.uid, amount: move.block, text: `${enemy.name} gains ${move.block} Block.` });
      break;
    case 'buff':
      enemy.strength += move.strength;
      pushEvent(combat, { kind: 'buff', target: enemy.uid, text: `${enemy.name} gains ${move.strength} Strength.` });
      break;
    case 'debuff':
      if (move.weak) combat.playerWeak += move.weak;
      if (move.vulnerable) combat.playerVulnerable += move.vulnerable;
      pushEvent(combat, { kind: 'debuff', text: `${enemy.name} weakens you.` });
      break;
    case 'poison':
      combat.playerPoison += move.poison;
      pushEvent(combat, { kind: 'debuff', text: `${enemy.name} poisons you (${move.poison}).` });
      break;
    case 'summon': {
      if (livingEnemies(combat).length < 3) {
        const def = ENEMY_DEFS.gear_jelly;
        const hp = run.rng.int(def.hp[0], def.hp[1]);
        const jelly = {
          uid: `gear_jelly-summon-${combat.turn}`, defId: 'gear_jelly', name: def.name,
          hue: def.hue, shape: def.shape, hp, maxHp: hp, block: 0, strength: 0,
          vulnerable: 0, weak: 0, poison: 0, patternIndex: 0, intent: null, enraged: false,
        };
        rollIntent(combat, jelly);
        combat.enemies.push(jelly);
        pushEvent(combat, { kind: 'summon', text: 'The Hourkeeper winds up a Gear Jelly!' });
      }
      break;
    }
  }
}

export function damageEnemy(run, combat, enemy, amount, source, ignoresBlock = false) {
  let dmg = amount;
  if (enemy.vulnerable > 0 && !ignoresBlock) dmg = Math.floor(dmg * 1.5);
  let dealt = dmg;
  if (!ignoresBlock && enemy.block > 0) {
    const absorbed = Math.min(enemy.block, dmg);
    enemy.block -= absorbed;
    dealt = dmg - absorbed;
  }
  enemy.hp -= dealt;
  pushEvent(combat, { kind: 'damage', target: enemy.uid, amount: dealt, text: `${source} hits ${enemy.name} for ${dealt}.` });
  const def = ENEMY_DEFS[enemy.defId];
  if (def.boss && !enemy.enraged && enemy.hp > 0 && enemy.hp <= enemy.maxHp / 2) {
    enemy.enraged = true;
    enemy.patternIndex = 0;
    rollIntent(combat, enemy);
    pushEvent(combat, { kind: 'enrage', text: 'The Hourkeeper cracks — its hands spin faster! (enraged)' });
  }
  if (enemy.hp <= 0) pushEvent(combat, { kind: 'kill', target: enemy.uid, text: `${enemy.name} sinks.` });
}

export function hurtPlayer(run, combat, amount, source, ignoresBlock = false) {
  let dmg = amount;
  if (!ignoresBlock) {
    if (run.relics.includes('iron_ribcage')) dmg = Math.max(0, dmg - 1);
    if (combat.playerVulnerable > 0) dmg = Math.floor(dmg * 1.5);
    const absorbed = Math.min(combat.playerBlock, dmg);
    combat.playerBlock -= absorbed;
    dmg -= absorbed;
  }
  run.hp -= dmg;
  run.stats.damageTaken += dmg;
  pushEvent(combat, { kind: 'hurt', target: 'player', amount: dmg, text: `${source} hits you for ${dmg}.` });
  if (run.hp <= 0 && run.relics.includes('second_heart') && !run.secondHeartUsed) {
    run.secondHeartUsed = true;
    run.hp = 1;
    pushEvent(combat, { kind: 'heal', amount: 1, text: 'Your Second Heart beats — you survive at 1 HP!' });
  }
}

function gainBlock(combat, amount) {
  combat.playerBlock += amount;
  pushEvent(combat, { kind: 'block', target: 'player', amount, text: `You gain ${amount} Block.` });
}

export function livingEnemies(combat) { return combat.enemies.filter((e) => e.hp > 0); }

export function checkCombatEnd(run, combat) {
  if (combat.over) return true;
  if (run.hp <= 0) {
    combat.over = true; combat.won = false;
    pushEvent(combat, { kind: 'defeat', text: 'The tide takes you.' });
    return true;
  }
  if (livingEnemies(combat).length === 0) {
    combat.over = true; combat.won = true;
    pushEvent(combat, { kind: 'victory', text: 'The room is quiet. You climb on.' });
    return true;
  }
  return false;
}

function pushEvent(combat, event) { combat.events.push(event); }

export function drainEvents(combat) {
  const events = combat.events;
  combat.events = [];
  return events;
}
