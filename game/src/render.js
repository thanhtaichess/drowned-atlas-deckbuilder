// render.js — draws every screen as HTML from the run state.
// Pure string building: main.js owns state and input, this file only paints.
// Inline SVG art (no image files, no network) keeps the game self-contained.

import { cardDef, rarityOf } from './cards.js';
import { intentLabel, intentText } from './enemies.js';
import { NODE_INFO, reachableNodes } from './map.js';
import { RELIC_DEFS } from './relics.js';

export function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Stylised sea-clockwork creatures as inline SVG, tinted per enemy.
export function enemyArt(shape, hue) {
  const body = `hsl(${hue} 55% 42%)`, dark = `hsl(${hue} 60% 24%)`, glow = `hsl(${hue} 95% 72%)`;
  const eye = (x, y, r = 7) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff8e2"/><circle cx="${x}" cy="${y}" r="${r * 0.5}" fill="#10222b"/>`;
  const shapes = {
    crab: `<ellipse cx="100" cy="118" rx="58" ry="40" fill="${body}"/><path d="M42 118 L8 84 M158 118 L192 84" stroke="${dark}" stroke-width="15" stroke-linecap="round"/>
      <circle cx="27" cy="76" r="23" fill="${body}"/><circle cx="173" cy="76" r="23" fill="${body}"/>
      <path d="M58 150 L34 182 M84 156 L72 188 M142 150 L166 182 M116 156 L128 188" stroke="${dark}" stroke-width="10" stroke-linecap="round"/>
      ${eye(82, 104)}${eye(118, 104)}<path d="M78 136 Q100 148 122 136" stroke="${dark}" stroke-width="6" fill="none" stroke-linecap="round"/>
      <circle cx="66" cy="92" r="9" fill="${glow}" opacity=".8"/><circle cx="136" cy="88" r="7" fill="${glow}" opacity=".8"/>`,
    jelly: `<path d="M38 104 Q40 34 100 30 Q160 34 162 104 Q130 88 100 104 Q70 88 38 104Z" fill="${body}" opacity=".92"/>
      <circle cx="100" cy="70" r="24" fill="none" stroke="${glow}" stroke-width="7"/><circle cx="100" cy="70" r="6" fill="${glow}"/>
      <path d="M58 108 Q48 150 60 188 M86 112 Q80 154 90 192 M114 112 Q120 154 110 192 M142 108 Q152 150 140 188" stroke="${body}" stroke-width="10" fill="none" stroke-linecap="round"/>
      ${eye(80, 62, 6)}${eye(120, 62, 6)}`,
    eel: `<path d="M24 156 Q70 84 118 128 Q158 164 182 78" stroke="${body}" stroke-width="34" fill="none" stroke-linecap="round"/>
      <circle cx="182" cy="70" r="27" fill="${body}"/>${eye(190, 62)}<path d="M196 84 L210 92 L194 98" fill="#fff8e2"/>
      <path d="M60 118 L44 92 M104 132 L92 104" stroke="${glow}" stroke-width="7" stroke-linecap="round"/>`,
    golem: `<rect x="52" y="62" width="96" height="104" rx="22" fill="${body}"/>
      <rect x="18" y="82" width="34" height="78" rx="16" fill="${dark}"/><rect x="148" y="82" width="34" height="78" rx="16" fill="${dark}"/>
      <circle cx="100" cy="44" r="27" fill="${body}"/>${eye(90, 42, 6)}${eye(110, 42, 6)}
      <rect x="76" y="96" width="48" height="34" rx="8" fill="${dark}"/><circle cx="100" cy="113" r="11" fill="${glow}"/>
      <path d="M62 166 L56 194 M138 166 L144 194" stroke="${dark}" stroke-width="16" stroke-linecap="round"/>`,
    urchin: `<g stroke="${dark}" stroke-width="9" stroke-linecap="round">
      ${Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return `<line x1="${100 + Math.cos(a) * 34}" y1="${108 + Math.sin(a) * 34}" x2="${100 + Math.cos(a) * 78}" y2="${108 + Math.sin(a) * 78}"/>`;
      }).join('')}</g>
      <circle cx="100" cy="108" r="44" fill="${body}"/>${eye(86, 100)}${eye(114, 100)}
      <circle cx="100" cy="128" r="9" fill="${glow}"/>`,
    wraith: `<path d="M62 178 L66 84 Q68 34 100 30 Q132 34 134 84 L138 178 L118 158 L100 180 L82 158Z" fill="${body}" opacity=".94"/>
      <path d="M70 52 Q100 22 130 52 L122 66 Q100 48 78 66Z" fill="${dark}"/>
      ${eye(86, 88, 8)}${eye(114, 88, 8)}<ellipse cx="100" cy="122" rx="11" ry="17" fill="#0a1a22"/>
      <circle cx="100" cy="150" r="8" fill="${glow}"/>`,
    boss: `<circle cx="100" cy="104" r="76" fill="${dark}"/><circle cx="100" cy="104" r="64" fill="${body}"/>
      ${Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return `<line x1="${100 + Math.cos(a) * 50}" y1="${104 + Math.sin(a) * 50}" x2="${100 + Math.cos(a) * 60}" y2="${104 + Math.sin(a) * 60}" stroke="#ffe9b0" stroke-width="5"/>`;
      }).join('')}
      <line x1="100" y1="104" x2="100" y2="58" stroke="#fff3d6" stroke-width="8" stroke-linecap="round"/>
      <line x1="100" y1="104" x2="138" y2="124" stroke="#fff3d6" stroke-width="6" stroke-linecap="round"/>
      ${eye(76, 92, 8)}${eye(124, 92, 8)}
      <path d="M34 160 L10 196 M166 160 L190 196" stroke="${dark}" stroke-width="16" stroke-linecap="round"/>
      <path d="M64 34 Q100 4 136 34 L126 48 Q100 28 74 48Z" fill="#e8b34b"/>`,
  };
  return `<svg viewBox="0 0 200 200" width="100%" height="100%" aria-hidden="true">${shapes[shape] || shapes.crab}</svg>`;
}

export function playerArt() {
  return `<svg viewBox="0 0 200 200" width="100%" height="100%" aria-hidden="true">
    <path d="M58 188 L66 96 Q68 52 100 48 Q132 52 134 96 L142 188Z" fill="#14586e"/>
    <circle cx="100" cy="62" r="30" fill="#e8c39a"/>
    <path d="M62 54 Q100 14 138 54 L132 64 Q100 40 68 64Z" fill="#e8b34b"/>
    <circle cx="89" cy="62" r="4.5" fill="#10222b"/><circle cx="111" cy="62" r="4.5" fill="#10222b"/>
    <path d="M88 80 Q100 88 112 80" stroke="#10222b" stroke-width="4" fill="none" stroke-linecap="round"/>
    <rect x="146" y="104" width="30" height="42" rx="7" fill="#3a2c10" stroke="#e8b34b" stroke-width="4"/>
    <circle cx="161" cy="125" r="11" fill="#ffe9b0"/>
    <path d="M134 112 L148 118" stroke="#14586e" stroke-width="13" stroke-linecap="round"/>
    <rect x="76" y="118" width="48" height="36" rx="5" fill="#f3e5c3" transform="rotate(-6 100 136)"/>
    <path d="M84 132 Q100 122 116 134" stroke="#b97f22" stroke-width="4" fill="none"/></svg>`;
}

export function cardHtml(card, attrs = '', extraClass = '', style = '', keyHint = '') {
  const def = cardDef(card);
  return `<div class="card ${rarityOf(card.id)} ${extraClass}" style="--hue:${def.hue};${style}" ${attrs}
    title="${esc(def.name)} — ${esc(def.text)}">
    <div class="cost">${def.cost}</div>
    <div class="cname">${esc(def.name)}</div>
    <div class="ctype">${def.type}</div>
    <div class="cicon">${def.icon}</div>
    <div class="ctext">${esc(def.text)}</div>
    ${keyHint ? `<span class="ckey">${keyHint}</span>` : ''}
  </div>`;
}

function statusChips(enemy) {
  const chips = [];
  if (enemy.block > 0) chips.push(`<span class="chip block">⛨ Block ${enemy.block}</span>`);
  if (enemy.strength > 0) chips.push(`<span class="chip str">▲ STR +${enemy.strength}</span>`);
  if (enemy.poison > 0) chips.push(`<span class="chip poison">☠ Poison ${enemy.poison}</span>`);
  if (enemy.vulnerable > 0) chips.push(`<span class="chip vuln">Vulnerable ${enemy.vulnerable}</span>`);
  if (enemy.weak > 0) chips.push(`<span class="chip weak">Weak ${enemy.weak}</span>`);
  if (enemy.enraged) chips.push('<span class="chip str">ENRAGED</span>');
  return chips.join('');
}

export function topBarHtml(run, ui) {
  const relics = run.relics.map((id) =>
    `<div class="relic" title="${esc(RELIC_DEFS[id].name)}: ${esc(RELIC_DEFS[id].text)}">${RELIC_DEFS[id].icon}</div>`).join('');
  return `<div class="topbar">
    <div class="logo">DROWNED ATLAS<small>SEED ${esc(run.seedText)}</small></div>
    <div class="stat"><span class="lbl">♥ HEALTH</span>${run.hp} / ${run.maxHp}
      <div class="hpbar"><div style="width:${Math.max(0, (run.hp / run.maxHp) * 100)}%"></div></div></div>
    <div class="stat"><span class="lbl">◍ GOLD</span>${run.gold}</div>
    <div class="stat"><span class="lbl">♜ FLOOR</span>${Math.max(0, run.row + 1)} / 12</div>
    <div class="stat"><span class="lbl">▦ DECK</span>${run.deck.length} cards</div>
    <div class="relics">${relics}</div>
    <button class="topbtn" data-action="overlay" data-value="map">Map (M)</button>
    <button class="topbtn" data-action="overlay" data-value="deck">Deck (D)</button>
    <button class="topbtn" data-action="mute">${ui.muted ? '♪ Sound off' : '♫ Sound on'}</button>
    <button class="topbtn" data-action="overlay" data-value="help">? Help</button>
  </div>`;
}

export function minimapHtml(run) {
  const rows = run.map.rows.slice().reverse().map((row) =>
    `<div class="mrow">${row.map((node) => {
      const cls = ['mnode', node.type, node.visited ? 'visited' : '', node.id === run.currentNodeId ? 'current' : ''].join(' ');
      return `<div class="${cls}" title="${NODE_INFO[node.type].label}">${NODE_INFO[node.type].icon}</div>`;
    }).join('')}</div>`).join('');
  return `<div class="minimap"><h3>MAP</h3>${rows}
    <div class="mfoot">♜ boss at the top<br>you are the gold ring</div></div>`;
}

export function titleHtml(ui) {
  return `<div class="screen"><div class="center-col">
    <div style="font-size:54px">⚓ ✦ ♜</div>
    <h1 class="title">DROWNED ATLAS</h1>
    <p class="subtitle">A roguelike deckbuilder. You are the last cartographer of a flooded clocktower:
      climb 12 floors of branching rooms, draft a deck from 30 cards, read every enemy's intent,
      and dethrone the Drowned Hourkeeper. Every seed is a different climb.</p>
    <button class="bigbtn" data-action="new-run">▶ Start the climb</button>
    <div class="seedrow"><label>Seed</label><input id="seed-input" value="${esc(ui.seedInput)}" maxlength="24">
      <button class="ghostbtn" data-action="random-seed">Random seed</button></div>
    <button class="ghostbtn" data-action="overlay" data-value="help">How to play</button>
    <p class="subtitle" style="font-size:15px">Mouse: click a card, then a target · Keys: 1–9 play card · E / Space end turn · M map · D deck</p>
  </div></div>`;
}

export function mapHtml(run) {
  const reachable = new Set(reachableNodes(run.map, run.currentNodeId).map((n) => n.id));
  const pos = (node) => {
    const row = run.map.rows[node.row];
    const x = row.length === 1 ? 50 : 14 + (node.col / (row.length - 1)) * 72;
    const y = 94 - (node.row / 11) * 88;
    return { x, y };
  };
  let lines = '';
  for (const row of run.map.rows) for (const node of row) {
    for (const nextId of node.next) {
      const a = pos(node), b = pos(run.map.byId[nextId]);
      const hot = reachable.has(nextId) && node.id === run.currentNodeId;
      lines += `<line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%" stroke="${hot ? '#5ee08a' : 'rgba(140,210,195,.35)'}" stroke-width="${hot ? 3.5 : 2}" stroke-dasharray="5 5"/>`;
    }
  }
  const nodes = run.map.rows.flat().map((node) => {
    const p = pos(node);
    const cls = ['mapnode', node.type, node.visited ? 'visited' : '',
      node.id === run.currentNodeId ? 'current' : '', reachable.has(node.id) ? 'reachable' : ''].join(' ');
    const action = reachable.has(node.id) ? `data-action="enter-node" data-value="${node.id}"` : '';
    return `<div class="${cls}" style="left:${p.x}%;top:${p.y}%" ${action} title="${NODE_INFO[node.type].label}">
      ${NODE_INFO[node.type].icon}<span class="nlabel">${NODE_INFO[node.type].label.toUpperCase()}</span></div>`;
  }).join('');
  return `<div class="screen" style="flex-direction:column">
    <div class="maphead"><h2>Choose your route up the tower</h2>
      <p>Glowing rooms are reachable. Elites ♞ drop relics — rests ✚ and shops ◍ keep you alive.</p></div>
    <div class="mapwrap"><svg>${lines}</svg>${nodes}</div>
    <div class="legend">${Object.values(NODE_INFO).map((n) => `<span>${n.icon} ${n.label}</span>`).join('')}</div>
  </div>`;
}

export function combatHtml(run, ui) {
  const combat = run.combat;
  const selected = ui.selectedHand != null ? combat.hand[ui.selectedHand] : null;
  const needsTarget = selected && cardDef(selected).target === 'enemy';
  const enemies = combat.enemies.filter((e) => e.hp > 0).map((enemy) => `
    <div class="enemy ${enemy.defId === 'hourkeeper' ? 'boss' : ''} ${needsTarget ? 'targetable' : ''} ${ui.shakeUid === enemy.uid ? 'shake' : ''}"
      data-action="target-enemy" data-value="${enemy.uid}">
      <div><span class="intent ${enemy.intent?.kind || ''}" title="${esc(enemy.name)} ${esc(intentText(enemy.intent, enemy.strength))}">${esc(intentLabel(enemy.intent, enemy.strength))}</span></div>
      <div class="art">${enemyArt(enemy.shape, enemy.hue)}</div>
      <div class="ename">${esc(enemy.name)}</div>
      <div class="ehp"><div style="width:${Math.max(0, (enemy.hp / enemy.maxHp) * 100)}%"></div><span>${enemy.hp} / ${enemy.maxHp} HP</span></div>
      <div class="chips">${statusChips(enemy)}</div>
    </div>`).join('');

  const hand = combat.hand.map((card, i) => {
    const def = cardDef(card);
    const cls = [def.cost > combat.energy ? 'unplayable' : '', ui.selectedHand === i ? 'selected' : ''].join(' ');
    return cardHtml(card, `data-action="click-card" data-value="${i}"`, cls, `--i:${i};--n:${combat.hand.length}`, String(i + 1));
  }).join('');

  const playerChips = [
    combat.playerBlock > 0 ? `<span class="chip block">⛨ Block ${combat.playerBlock}</span>` : '',
    combat.strength > 0 ? `<span class="chip str">▲ STR +${combat.strength}</span>` : '',
    combat.plating > 0 ? `<span class="chip block">Plating ${combat.plating}</span>` : '',
    combat.playerPoison > 0 ? `<span class="chip poison">☠ Poison ${combat.playerPoison}</span>` : '',
    combat.playerWeak > 0 ? `<span class="chip weak">Weak ${combat.playerWeak}</span>` : '',
    combat.playerVulnerable > 0 ? `<span class="chip vuln">Vulnerable ${combat.playerVulnerable}</span>` : '',
  ].join('');

  const kindLabel = combat.kind === 'boss' ? '♜ FINAL BOSS' : combat.kind === 'elite' ? '♞ ELITE FIGHT' : `⚔ FLOOR ${run.row + 1} BATTLE`;
  return `<div class="screen">${minimapHtml(run)}
    <div class="arena">
      <div class="logline">${kindLabel} · ${esc(ui.log[ui.log.length - 1] || `Turn ${combat.turn}`)}</div>
      <div class="enemies">${enemies}</div>
      <div class="hintline">${needsTarget ? 'Click an enemy to strike — or click the card again to cancel.'
        : 'Click a card to play it · number keys 1–9 · E / Space ends the turn · intents show what enemies will do'}</div>
      <div class="hud">
        <div class="playerbox"><div class="part">${playerArt()}</div>
          <div class="pname">Cartographer</div>
          <div style="font-weight:800">♥ ${run.hp} / ${run.maxHp}</div>
          <div class="chips">${playerChips}</div></div>
        <div class="energyorb"><div>${combat.energy}/${combat.maxEnergy}<small>ENERGY</small></div></div>
        <div class="pile"><div class="pcard">▦</div><div class="pcount">${combat.drawPile.length}</div><div class="plabel">DRAW PILE</div></div>
        <div class="hand">${hand}</div>
        <div class="pile"><div class="pcard">♻</div><div class="pcount">${combat.discardPile.length}</div><div class="plabel">DISCARD</div></div>
        <button class="endturn" data-action="end-turn">END TURN<small>key E / Space</small></button>
      </div>
    </div>${floatersHtml(ui)}</div>`;
}

function floatersHtml(ui) {
  return ui.floaters.map((f) =>
    `<div class="floater ${f.cls}" style="left:${f.x}%;top:${f.y}%">${esc(f.text)}</div>`).join('');
}

export function rewardHtml(run) {
  const reward = run.reward;
  const relicNote = reward.relic
    ? `<p style="font-size:20px;color:#ffe9b0">Relic claimed: <b>${RELIC_DEFS[reward.relic].icon} ${esc(RELIC_DEFS[reward.relic].name)}</b> — ${esc(RELIC_DEFS[reward.relic].text)}</p>` : '';
  return `<div class="screen"><div class="center-col">
    <h2 style="font-size:44px;color:#fff3d6">Victory! +${reward.gold} gold</h2>
    ${relicNote}
    <p class="subtitle">Choose 1 card to add to your deck (${run.deck.length} cards) — or skip to keep it lean.</p>
    <div class="cardgrid">${reward.cards.map((card, i) => cardHtml(card, `data-action="take-reward" data-value="${i}"`)).join('')}</div>
    <button class="ghostbtn" data-action="take-reward" data-value="-1">Skip — take no card</button>
  </div></div>`;
}

export function shopHtml(run, ui) {
  const shop = run.shop;
  const cards = shop.cards.map((item, i) => `
    <div class="${item.sold ? 'sold' : ''}" style="text-align:center">
      ${cardHtml(item.card, `data-action="buy-card" data-value="${i}"`)}
      <div class="price" style="font-size:20px;margin-top:10px">◍ ${item.price} gold</div>
    </div>`).join('');
  const relic = shop.relic ? `
    <button class="choice ${shop.relic.sold ? 'sold' : ''}" data-action="buy-relic" ${run.gold < shop.relic.price ? 'disabled' : ''}>
      ${RELIC_DEFS[shop.relic.id].icon} ${esc(RELIC_DEFS[shop.relic.id].name)}
      <small>${esc(RELIC_DEFS[shop.relic.id].text)}</small>
      <span class="price">◍ ${shop.relic.price} gold</span></button>` : '';
  const removeArea = ui.shopRemoveMode
    ? `<p class="subtitle">Click a card to remove it from your deck for ${shop.removalPrice} gold.</p>
       <div class="decklist">${run.deck.map((card, i) => miniCardHtml(card, `data-action="remove-card" data-value="${i}"`)).join('')}</div>
       <button class="ghostbtn" data-action="shop-remove-mode" data-value="off">Cancel</button>`
    : `<div class="choicegrid">${relic}
       <button class="choice" data-action="shop-remove-mode" data-value="on" ${shop.removalUsed || run.gold < shop.removalPrice ? 'disabled' : ''}>
         ✂ Remove a card<small>Thin your deck so your best cards come up more often.</small>
         <span class="price">◍ ${shop.removalPrice} gold</span></button></div>`;
  return `<div class="screen"><div class="center-col" style="justify-content:flex-start;padding-top:26px;overflow-y:auto">
    <h2 style="font-size:42px;color:#fff3d6">◍ The Sunken Market</h2>
    <p class="subtitle">You have <b class="price">${run.gold} gold</b>. Click a card to buy it.</p>
    <div class="cardgrid">${cards}</div>
    ${removeArea}
    <button class="bigbtn" data-action="leave-room">Leave the shop →</button>
  </div></div>`;
}

export function miniCardHtml(card, attrs = '') {
  const def = cardDef(card);
  return `<div class="mini" style="--hue:${def.hue}" ${attrs} title="${esc(def.text)}">
    <div class="mcost">⬢ ${def.cost}</div><div class="mname">${def.icon} ${esc(def.name)}</div>
    <div class="mtext">${esc(def.text)}</div></div>`;
}

export function restHtml(run, ui) {
  if (ui.restMode === 'upgrade') {
    return `<div class="screen"><div class="center-col" style="justify-content:flex-start;padding-top:26px">
      <h2 style="font-size:40px;color:#fff3d6">✎ Upgrade a card</h2>
      <p class="subtitle">Upgraded cards gain +50% numbers. Choose one:</p>
      <div class="decklist">${run.deck.map((card, i) => card.upgraded
        ? miniCardHtml(card, 'style="opacity:.4"')
        : miniCardHtml(card, `data-action="rest-upgrade" data-value="${i}"`)).join('')}</div>
      <button class="ghostbtn" data-action="rest-mode" data-value="menu">Back</button>
    </div></div>`;
  }
  return `<div class="screen"><div class="center-col">
    <div style="font-size:64px">✚</div>
    <h2 style="font-size:44px;color:#fff3d6">A dry ledge above the waterline</h2>
    <p class="subtitle">Health ${run.hp} / ${run.maxHp}. Rest, or sharpen your charts?</p>
    <div class="choicegrid">
      <button class="choice" data-action="rest-heal">✚ Rest<small>Heal ${Math.round(run.maxHp * 0.3)} HP (30% of max).</small></button>
      <button class="choice" data-action="rest-mode" data-value="upgrade">✎ Upgrade a card<small>One card gains +50% numbers, forever.</small></button>
    </div>
  </div></div>`;
}

export function eventHtml(run) {
  const event = run.event;
  const body = event.resolved
    ? `<p class="subtitle" style="font-size:22px;color:#ffe9b0">${esc(event.resolved)}</p>
       <button class="bigbtn" data-action="leave-room">Climb on →</button>`
    : `<div class="choicegrid">${event.choices.map((choice, i) =>
        `<button class="choice" data-action="event-choice" data-value="${i}">${esc(choice.label)}<small>${esc(choice.detail)}</small></button>`).join('')}</div>`;
  return `<div class="screen"><div class="center-col">
    <div class="panel"><div style="font-size:52px">?</div>
      <h2>${esc(event.title)}</h2><p>${esc(event.text)}</p></div>
    ${body}
  </div></div>`;
}

export function endHtml(run) {
  const won = run.result === 'victory';
  const s = run.stats;
  const boxes = [
    ['Floors climbed', Math.max(0, run.row + 1) + ' / 12'],
    ['Fights won', s.fightsWon], ['Elites slain', s.elitesWon],
    ['Cards played', s.cardsPlayed], ['Damage taken', s.damageTaken],
    ['Gold earned', s.goldEarned], ['Deck size', run.deck.length],
    ['Relics', run.relics.length], ['Seed', run.seedText],
  ].map(([k, v]) => `<div class="statbox"><div class="v">${esc(v)}</div><div class="k">${k.toUpperCase()}</div></div>`).join('');
  return `<div class="screen"><div class="center-col">
    <div style="font-size:64px">${won ? '♜ ✦ ⚓' : '≋ ☠ ≋'}</div>
    <h1 class="title" style="font-size:58px">${won ? 'THE TOWER IS YOURS' : 'THE TIDE TAKES YOU'}</h1>
    <p class="subtitle">${won
      ? 'The Hourkeeper stops. For the first time in a century, the drowned atlas shows dry land — and you drew the map.'
      : 'Your charts drift down into the green dark. Another cartographer will find them. Perhaps it will be you, next run.'}</p>
    <div class="statsgrid">${boxes}</div>
    <div style="display:flex;gap:14px">
      <button class="bigbtn" data-action="new-run">▶ New run</button>
      <button class="ghostbtn" data-action="to-title">Title screen</button>
    </div>
  </div></div>`;
}

export function overlayHtml(run, ui) {
  if (!ui.overlay) return '';
  let inner = '';
  if (ui.overlay === 'deck') {
    inner = `<h2>Your deck — ${run.deck.length} cards</h2>
      <div class="decklist">${run.deck.map((card) => miniCardHtml(card)).join('')}</div>`;
  } else if (ui.overlay === 'map') {
    inner = `<h2>The tower so far</h2><div style="width:min(760px,92vw);height:62vh;position:relative">${mapHtml(run)}</div>`;
  } else if (ui.overlay === 'help') {
    inner = `<h2>How to play</h2><div class="helptext">
      <p><b>Goal:</b> climb 12 floors and defeat the Drowned Hourkeeper ♜.</p>
      <p><b>Map:</b> click a glowing room. ⚔ battle · ♞ elite (drops a relic) · ✚ rest/heal or upgrade ·
        ◍ shop · ? event. Plan your route — you cannot go back down.</p>
      <p><b>Combat:</b> you have <b>3 Energy</b> and draw 5 cards each turn. Click a card to play it;
        attacks ask you to click a target. <b>Block</b> absorbs damage and expires next turn.
        The badge above each enemy is its <b>intent</b> — exactly what it will do after you end your turn.</p>
      <p><b>Statuses:</b> Vulnerable = takes +50% damage · Weak = deals −25% · Poison ticks every turn ·
        Strength adds damage to every hit · Plating gives Block each turn.</p>
      <p><b>Deckbuilding:</b> after each fight pick 1 of 3 cards (or skip). A lean deck of strong cards
        beats a fat deck of weak ones — remove cards at shops, upgrade at rests.</p>
      <p><b>Keys:</b> 1–9 play/select card · E or Space end turn · M map · D deck · Esc close/cancel.</p></div>`;
  }
  return `<div class="overlay">${inner}
    <button class="bigbtn" data-action="overlay" data-value="">Close (Esc)</button></div>`;
}
