// Tidebound Reliquary — card, enemy, relic and map data plus the pure rules
// the browser UI and the Node tests share. Everything here is deterministic
// for a given seed so a run can be replayed and tested headlessly.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const shuffle = (rng, list) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
export const pick = (rng, list) => list[Math.floor(rng() * list.length)];

// Card fields: cost (Breath), kind, target ('one' | 'all' | 'self'), and the
// effect numbers the UI resolves. `plus` is the upgraded version's overrides.
export const CARDS = {
  jab:      { name: 'Harpoon Jab',    cost: 1, kind: 'attack', target: 'one',  icon: 'harpoon', rarity: 'starter', dmg: 6,  text: 'Deal 6 damage.', plus: { dmg: 9, text: 'Deal 9 damage.' } },
  shell:    { name: 'Shell Guard',    cost: 1, kind: 'skill',  target: 'self', icon: 'shell',   rarity: 'starter', block: 5, text: 'Gain 5 Shell.', plus: { block: 8, text: 'Gain 8 Shell.' } },
  riptide:  { name: 'Riptide',        cost: 1, kind: 'attack', target: 'one',  icon: 'wave',    rarity: 'starter', dmg: 8, draw: 1, text: 'Deal 8 damage. Draw 1 card.', plus: { dmg: 11, text: 'Deal 11 damage. Draw 1 card.' } },
  lantern:  { name: 'Lantern Flare',  cost: 0, kind: 'skill',  target: 'one',  icon: 'lantern', rarity: 'starter', weak: 1, vuln: 1, text: 'Apply 1 Weak and 1 Exposed.', plus: { weak: 2, vuln: 2, text: 'Apply 2 Weak and 2 Exposed.' } },
  brine:    { name: 'Brine Rot',      cost: 1, kind: 'skill',  target: 'one',  icon: 'brine',   rarity: 'common',  rot: 4, text: 'Apply 4 Rot. Rot deals damage each turn, then fades by 1.', plus: { rot: 6, text: 'Apply 6 Rot.' } },
  twin:     { name: 'Twin Currents',  cost: 1, kind: 'attack', target: 'one',  icon: 'twin',    rarity: 'common',  dmg: 4, hits: 2, text: 'Deal 4 damage twice.', plus: { dmg: 6, text: 'Deal 6 damage twice.' } },
  undertow: { name: 'Undertow',       cost: 2, kind: 'attack', target: 'all',  icon: 'undertow',rarity: 'common',  dmg: 7, weak: 1, text: 'Deal 7 damage to ALL enemies. Apply 1 Weak to all.', plus: { dmg: 10, text: 'Deal 10 damage to ALL enemies. Apply 1 Weak to all.' } },
  reef:     { name: 'Reef Wall',      cost: 2, kind: 'skill',  target: 'self', icon: 'reef',    rarity: 'common',  block: 11, text: 'Gain 11 Shell.', plus: { block: 15, text: 'Gain 15 Shell.' } },
  breath:   { name: 'Second Breath',  cost: 0, kind: 'skill',  target: 'self', icon: 'breath',  rarity: 'common',  energy: 1, exhaust: true, text: 'Gain 1 Breath. Exhaust.', plus: { energy: 2, text: 'Gain 2 Breath. Exhaust.' } },
  gaff:     { name: 'Salvage Gaff',   cost: 1, kind: 'attack', target: 'one',  icon: 'gaff',    rarity: 'common',  dmg: 5, gold: 6, text: 'Deal 5 damage. Gain 6 pearls.', plus: { dmg: 8, gold: 10, text: 'Deal 8 damage. Gain 10 pearls.' } },
  pressure: { name: 'Crushing Pressure', cost: 2, kind: 'attack', target: 'one', icon: 'pressure', rarity: 'uncommon', dmg: 14, text: 'Deal 14 damage.', plus: { dmg: 19, text: 'Deal 19 damage.' } },
  ink:      { name: 'Ink Veil',       cost: 1, kind: 'skill',  target: 'self', icon: 'ink',     rarity: 'uncommon', block: 4, weakAll: 1, text: 'Gain 4 Shell. Apply 1 Weak to ALL enemies.', plus: { block: 7, text: 'Gain 7 Shell. Apply 1 Weak to ALL enemies.' } },
  lure:     { name: 'Angler Lure',    cost: 1, kind: 'power',  target: 'self', icon: 'lure',    rarity: 'uncommon', strength: 2, text: 'Gain 2 Might. Attacks deal +2 damage.', plus: { strength: 3, text: 'Gain 3 Might.' } },
  tidecall: { name: 'Tidecall',       cost: 1, kind: 'skill',  target: 'self', icon: 'tide',    rarity: 'uncommon', draw: 3, text: 'Draw 3 cards.', plus: { cost: 0, draw: 4, text: 'Draw 4 cards.' } },
  barnacle: { name: 'Barnacle Heart', cost: 1, kind: 'power',  target: 'self', icon: 'heart',   rarity: 'uncommon', plating: 3, text: 'Gain 3 Plating. Start each turn with 3 Shell.', plus: { plating: 5, text: 'Gain 5 Plating.' } },
  maelstrom:{ name: 'Maelstrom',      cost: 3, kind: 'attack', target: 'all',  icon: 'maelstrom', rarity: 'rare', dmg: 13, draw: 1, text: 'Deal 13 damage to ALL enemies. Draw 1 card.', plus: { dmg: 18, text: 'Deal 18 damage to ALL enemies. Draw 1 card.' } },
  reliquary:{ name: 'Open the Reliquary', cost: 2, kind: 'power', target: 'self', icon: 'relic', rarity: 'rare', strength: 2, plating: 2, draw: 1, text: 'Gain 2 Might and 2 Plating. Draw 1 card.', plus: { strength: 3, plating: 3, text: 'Gain 3 Might and 3 Plating. Draw 1 card.' } },
  drown:    { name: 'Drown the Bell', cost: 2, kind: 'attack', target: 'one',  icon: 'bell',    rarity: 'rare', dmg: 10, rot: 5, text: 'Deal 10 damage. Apply 5 Rot.', plus: { dmg: 14, rot: 7, text: 'Deal 14 damage. Apply 7 Rot.' } },
  pearlskin:{ name: 'Pearlskin',      cost: 1, kind: 'skill',  target: 'self', icon: 'pearl',   rarity: 'rare', block: 6, heal: 4, exhaust: true, text: 'Gain 6 Shell. Heal 4 HP. Exhaust.', plus: { block: 9, heal: 7, text: 'Gain 9 Shell. Heal 7 HP. Exhaust.' } },
  echo:     { name: 'Echoing Depth',  cost: 0, kind: 'attack', target: 'one',  icon: 'echo',    rarity: 'rare', dmg: 3, hits: 3, text: 'Deal 3 damage 3 times.', plus: { dmg: 4, text: 'Deal 4 damage 3 times.' } },
};

export const STARTER_DECK = ['jab', 'jab', 'jab', 'jab', 'shell', 'shell', 'shell', 'shell', 'riptide', 'lantern'];
export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');

export function cardDef(instance) {
  const base = CARDS[instance.id];
  return instance.plus ? { ...base, ...base.plus, name: `${base.name}+` } : base;
}
export const makeCard = (id, plus = false) => ({ uid: `${id}-${Math.random().toString(36).slice(2, 8)}`, id, plus });

// Enemy intent cycles: each step is what the guardian will do next turn.
export const ENEMIES = {
  crab:    { name: 'Gilded Hermit',   hp: [24, 30], shape: 'crab',    hue: '#e8a04c', cycle: [{ kind: 'attack', n: 7 }, { kind: 'block', n: 8 }, { kind: 'attack', n: 9 }] },
  eel:     { name: 'Lantern Eel',     hp: [20, 26], shape: 'eel',     hue: '#57d9c5', cycle: [{ kind: 'attack', n: 5, hits: 2 }, { kind: 'debuff', n: 1 }, { kind: 'attack', n: 11 }] },
  jelly:   { name: 'Choir Jelly',     hp: [18, 24], shape: 'jelly',   hue: '#c792ea', cycle: [{ kind: 'buff', n: 2 }, { kind: 'attack', n: 6 }, { kind: 'attack', n: 8 }] },
  urchin:  { name: 'Spire Urchin',    hp: [30, 38], shape: 'urchin',  hue: '#8fa3bf', cycle: [{ kind: 'block', n: 10 }, { kind: 'attack', n: 10 }, { kind: 'attack', n: 6, hits: 2 }] },
  angler:  { name: 'Relic Angler',    hp: [34, 42], shape: 'angler',  hue: '#f2d16b', cycle: [{ kind: 'attack', n: 12 }, { kind: 'debuff', n: 1 }, { kind: 'attack', n: 8, hits: 2 }, { kind: 'block', n: 12 }] },
  knight:  { name: 'Drowned Knight',  hp: [44, 54], shape: 'knight',  hue: '#7fb2e5', elite: true, cycle: [{ kind: 'attack', n: 14 }, { kind: 'block', n: 14 }, { kind: 'attack', n: 9, hits: 2 }, { kind: 'buff', n: 3 }] },
  leviathan:{ name: 'Vault Leviathan', hp: [58, 70], shape: 'leviathan', hue: '#5ad08a', elite: true, cycle: [{ kind: 'attack', n: 16 }, { kind: 'attack', n: 10, hits: 2 }, { kind: 'block', n: 16 }, { kind: 'attack', n: 20 }] },
  curator: { name: 'The Drowned Curator', hp: [118, 118], shape: 'curator', hue: '#ffd97a', boss: true,
             cycle: [{ kind: 'attack', n: 13, hits: 2 }, { kind: 'buff', n: 3 }, { kind: 'attack', n: 22 }, { kind: 'block', n: 20 }, { kind: 'debuff', n: 2 }, { kind: 'attack', n: 16, hits: 2 }] },
};

export const RELICS = [
  { id: 'conch',   name: 'Listening Conch', icon: 'conch',   text: 'Draw 1 extra card on the first turn of each battle.' },
  { id: 'anchor',  name: 'Pocket Anchor',   icon: 'anchor',  text: 'Start each battle with 6 Shell.' },
  { id: 'compass', name: 'Brass Compass',   icon: 'compass', text: 'Gain 25 pearls now. Card rewards offer a 4th choice.' },
  { id: 'gill',    name: 'Silver Gill',     icon: 'gill',    text: 'Heal 3 HP after each battle.' },
  { id: 'lens',    name: 'Pressure Lens',   icon: 'lens',    text: 'Your first attack each battle deals +4 damage.' },
  { id: 'key',     name: 'Coral Key',       icon: 'key',     text: 'Gain 1 extra Breath on the first turn of each battle.' },
];

// A run is a branching descent: 8 rows of chambers, then the boss vault.
export const MAP_ROWS = 8;
export function buildMap(rng) {
  const rows = [];
  const kinds = ['battle', 'battle', 'battle', 'event', 'shop', 'rest', 'treasure', 'elite'];
  for (let r = 0; r < MAP_ROWS; r++) {
    const width = r === 0 ? 3 : 3 + Math.floor(rng() * 2);
    const row = [];
    for (let i = 0; i < width; i++) {
      let kind = pick(rng, kinds);
      if (r === 0) kind = 'battle';
      if (r === 3) kind = i === 0 ? 'treasure' : pick(rng, ['battle', 'event', 'shop']);
      if (r === MAP_ROWS - 1) kind = i === 1 ? 'rest' : pick(rng, ['elite', 'battle', 'rest']);
      if (kind === 'elite' && r < 2) kind = 'battle';
      row.push({ id: `r${r}n${i}`, row: r, col: i, kind, next: [], done: false });
    }
    rows.push(row);
  }
  for (let r = 0; r < MAP_ROWS - 1; r++) {
    for (const node of rows[r]) {
      const targets = rows[r + 1].filter((n) => Math.abs(n.col - node.col) <= 1);
      const chosen = shuffle(rng, targets).slice(0, 1 + Math.floor(rng() * Math.min(2, targets.length)));
      node.next = chosen.map((n) => n.id);
    }
    // Every chamber in the next row must be reachable from somewhere.
    for (const n of rows[r + 1]) {
      if (!rows[r].some((p) => p.next.includes(n.id))) {
        const parent = rows[r].reduce((a, b) => (Math.abs(b.col - n.col) < Math.abs(a.col - n.col) ? b : a));
        parent.next.push(n.id);
      }
    }
  }
  const boss = { id: 'boss', row: MAP_ROWS, col: 1, kind: 'boss', next: [], done: false };
  for (const node of rows[MAP_ROWS - 1]) node.next = ['boss'];
  return { rows, boss, byId: Object.fromEntries([...rows.flat(), boss].map((n) => [n.id, n])) };
}

export function encounterFor(rng, kind, depth) {
  if (kind === 'boss') return ['curator'];
  if (kind === 'elite') return [pick(rng, ['knight', 'leviathan'])];
  const early = [['crab'], ['eel'], ['jelly', 'jelly'], ['crab', 'jelly'], ['urchin']];
  const late = [['angler'], ['eel', 'eel'], ['urchin', 'jelly'], ['angler', 'crab'], ['urchin', 'urchin'], ['eel', 'angler']];
  return pick(rng, depth < 3 ? early : late);
}

export function spawnEnemy(rng, id, depth) {
  const def = ENEMIES[id];
  const [lo, hi] = def.hp;
  const hp = Math.round(lo + rng() * (hi - lo) + depth * (def.boss ? 0 : 2));
  return { id, ...def, maxHp: hp, hp, block: 0, weak: 0, vuln: 0, rot: 0, strength: 0, step: Math.floor(rng() * def.cycle.length), alive: true };
}

// Damage maths, shared by UI and tests: Might adds, Weak cuts the attacker,
// Exposed raises what the target takes, Shell absorbs what is left.
export function attackDamage(base, attacker, target) {
  let n = base + (attacker.strength || 0);
  if (attacker.weak > 0) n = Math.floor(n * 0.75);
  if (target.vuln > 0) n = Math.floor(n * 1.5);
  return Math.max(0, n);
}
export function applyDamage(target, amount) {
  const absorbed = Math.min(target.block || 0, amount);
  target.block = (target.block || 0) - absorbed;
  const dealt = amount - absorbed;
  target.hp = Math.max(0, target.hp - dealt);
  if (target.hp === 0) target.alive = false;
  return { absorbed, dealt };
}

export function rewardChoices(rng, count = 3) {
  const weighted = [];
  for (const id of REWARD_POOL) {
    const w = CARDS[id].rarity === 'rare' ? 1 : CARDS[id].rarity === 'uncommon' ? 3 : 6;
    for (let i = 0; i < w; i++) weighted.push(id);
  }
  const out = [];
  while (out.length < count) {
    const id = pick(rng, weighted);
    if (!out.includes(id)) out.push(id);
  }
  return out;
}
