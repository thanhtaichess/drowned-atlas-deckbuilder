// map.js — the branching climb up the drowned tower.
// 11 rows of rooms plus the boss. Each node links to 1-2 nodes in the next
// row; the player picks a path, so every seed is a different route-planning
// problem: elites for relics, shops to spend gold, rests before the boss.

export const NODE_INFO = {
  battle: { icon: '⚔', label: 'Battle' },
  elite:  { icon: '♞', label: 'Elite' },
  rest:   { icon: '✚', label: 'Rest' },
  shop:   { icon: '◍', label: 'Shop' },
  event:  { icon: '?', label: 'Event' },
  boss:   { icon: '♜', label: 'BOSS' },
};

export const MAP_ROWS = 11; // rows 0..10, then boss at row 11

export function generateMap(rng) {
  const rows = [];
  for (let row = 0; row < MAP_ROWS; row++) {
    const width = row === 0 ? 3 : rng.int(3, 4);
    const nodes = [];
    for (let col = 0; col < width; col++) {
      nodes.push({ id: `${row}-${col}`, row, col, type: nodeTypeFor(rng, row), next: [], visited: false });
    }
    rows.push(nodes);
  }
  rows.push([{ id: 'boss', row: MAP_ROWS, col: 1, type: 'boss', next: [], visited: false }]);

  // Link each node forward to the nearest columns of the next row.
  for (let row = 0; row < rows.length - 1; row++) {
    const here = rows[row];
    const nextRow = rows[row + 1];
    for (const node of here) {
      const x = here.length === 1 ? 0.5 : node.col / (here.length - 1);
      const sorted = nextRow.slice().sort((a, b) => {
        const ax = nextRow.length === 1 ? 0.5 : a.col / (nextRow.length - 1);
        const bx = nextRow.length === 1 ? 0.5 : b.col / (nextRow.length - 1);
        return Math.abs(ax - x) - Math.abs(bx - x);
      });
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    // Guarantee every next-row node is reachable from somewhere.
    for (const target of nextRow) {
      if (!here.some((n) => n.next.includes(target.id))) {
        rng.pick(here).next.push(target.id);
      }
    }
  }
  const byId = {};
  for (const row of rows) for (const node of row) byId[node.id] = node;
  return { rows, byId };
}

function nodeTypeFor(rng, row) {
  if (row === 0) return 'battle';
  if (row === MAP_ROWS - 1) return rng.chance(0.6) ? 'rest' : 'shop'; // breather before the boss
  if (row === 5) return rng.pick(['rest', 'shop', 'event', 'battle']); // mid-tower breather row
  const roll = rng.next();
  if (row >= 3 && roll < 0.16) return 'elite';
  if (roll < 0.30) return 'event';
  if (roll < 0.42) return 'shop';
  if (roll < 0.54) return 'rest';
  return 'battle';
}

export function reachableNodes(map, currentId) {
  if (!currentId) return map.rows[0];
  return map.byId[currentId].next.map((id) => map.byId[id]);
}
