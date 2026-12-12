// Headless checks for Tidebound Reliquary's pure rules (game/src/data.js).
// Run: node tests/test-game.mjs
import assert from 'node:assert';
import {
  CARDS, STARTER_DECK, ENEMIES, mulberry32, shuffle, cardDef, makeCard,
  buildMap, encounterFor, spawnEnemy, attackDamage, applyDamage, rewardChoices,
} from '../game/src/data.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

// Every card is complete and its upgrade differs.
for (const [id, c] of Object.entries(CARDS)) {
  ok(c.name && c.text && c.icon && c.cost >= 0 && c.cost <= 3, `${id} complete`);
  ok(['attack', 'skill', 'power'].includes(c.kind), `${id} kind`);
  ok(['one', 'all', 'self'].includes(c.target), `${id} target`);
  const up = cardDef(makeCard(id, true));
  ok(up.name.endsWith('+') && up.text !== c.text, `${id} upgrade`);
}
ok(STARTER_DECK.length === 10, 'starter deck is 10 cards');
ok(STARTER_DECK.every((id) => CARDS[id]), 'starter cards exist');

// Maps: 8 rows + boss, fully reachable, every route ends at the boss.
for (let seed = 1; seed <= 60; seed++) {
  const map = buildMap(mulberry32(seed));
  ok(map.rows.length === 8, 'eight rows');
  const seen = new Set(map.rows[0].map((n) => n.id));
  for (const row of map.rows) for (const n of row) {
    ok(n.next.length >= 1, `${n.id} leads onward`);
    for (const id of n.next) { ok(map.byId[id], `${id} exists`); seen.add(id); }
  }
  ok(seen.size === Object.keys(map.byId).length, `seed ${seed}: all chambers reachable`);
  ok(map.rows[7].every((n) => n.next[0] === 'boss'), 'last row leads to boss');
  ok(map.rows[0].every((n) => n.kind === 'battle'), 'first row is battles');
}

// Encounters and spawning scale with depth and stay in range.
for (let seed = 1; seed <= 40; seed++) {
  const rng = mulberry32(seed * 7);
  ok(encounterFor(rng, 'boss', 8)[0] === 'curator', 'boss encounter');
  ok(encounterFor(rng, 'elite', 4).every((id) => ENEMIES[id].elite), 'elite encounter');
  const e = spawnEnemy(rng, 'crab', 0);
  ok(e.hp >= 24 && e.hp <= 30 && e.alive, 'crab hp in range');
  ok(spawnEnemy(mulberry32(seed), 'crab', 6).hp > spawnEnemy(mulberry32(seed), 'crab', 0).hp, 'depth scales hp');
}

// Damage maths: Might, Weak, Exposed, Shell absorption, death.
ok(attackDamage(6, { strength: 2, weak: 0 }, { vuln: 0 }) === 8, 'might adds');
ok(attackDamage(8, { strength: 0, weak: 1 }, { vuln: 0 }) === 6, 'weak cuts 25%');
ok(attackDamage(8, { strength: 0, weak: 0 }, { vuln: 1 }) === 12, 'exposed adds 50%');
const target = { hp: 20, block: 5, alive: true };
ok(applyDamage(target, 8).dealt === 3 && target.hp === 17 && target.block === 0, 'shell absorbs first');
ok(applyDamage(target, 99).dealt === 99 && target.hp === 0 && !target.alive, 'lethal damage kills');

// Rewards never repeat within a draft and never offer starter cards.
for (let seed = 1; seed <= 40; seed++) {
  const choices = rewardChoices(mulberry32(seed), 4);
  ok(new Set(choices).size === 4, 'draft choices distinct');
  ok(choices.every((id) => CARDS[id].rarity !== 'starter'), 'no starters in draft');
}

// A full greedy simulation: starter deck + drafts must be able to win
// ordinary battles, so the run is beatable rather than decorative.
function simulateBattle(seed, depth) {
  const rng = mulberry32(seed);
  const deck = [...STARTER_DECK, 'twin', 'brine', 'reef', 'pressure'].map((id) => makeCard(id));
  let hp = 72;
  const enemies = encounterFor(rng, 'battle', depth).map((id) => spawnEnemy(rng, id, depth));
  let draw = shuffle(rng, deck); let discard = [];
  for (let turn = 0; turn < 30 && enemies.some((e) => e.alive) && hp > 0; turn++) {
    let energy = 3; let block = 0; const hand = [];
    for (let i = 0; i < 5; i++) {
      if (!draw.length) { draw = shuffle(rng, discard); discard = []; }
      if (draw.length) hand.push(draw.pop());
    }
    for (const inst of hand) {
      const d = cardDef(inst);
      if (d.cost > energy) { discard.push(inst); continue; }
      energy -= d.cost; discard.push(inst);
      const foes = enemies.filter((e) => e.alive);
      if (!foes.length) break;
      if (d.dmg) for (let h = 0; h < (d.hits || 1); h++) applyDamage(foes[0], attackDamage(d.dmg, { strength: 0, weak: 0 }, foes[0]));
      if (d.block) block += d.block;
      if (d.rot) foes[0].rot += d.rot;
      if (d.weak) foes[0].weak += d.weak;
      if (d.vuln) foes[0].vuln += d.vuln;
    }
    for (const e of enemies) {
      if (!e.alive) continue;
      if (e.rot) { applyDamage(e, e.rot); e.rot--; }
      if (!e.alive) continue;
      const it = e.cycle[e.step++ % e.cycle.length];
      if (it.kind === 'attack') {
        for (let h = 0; h < (it.hits || 1); h++) {
          const amount = attackDamage(it.n, e, { vuln: 0 });
          const absorbed = Math.min(block, amount);
          block -= absorbed; hp -= amount - absorbed;
        }
      } else if (it.kind === 'block') e.block += it.n;
      else if (it.kind === 'buff') e.strength += it.n;
      if (e.weak) e.weak--;
      if (e.vuln) e.vuln--;
    }
  }
  return { won: enemies.every((e) => !e.alive), hp };
}
let wins = 0;
for (let seed = 1; seed <= 60; seed++) if (simulateBattle(seed, 2).won) wins++;
ok(wins >= 45, `greedy deck wins most mid battles (${wins}/60)`);

console.log(`all ${checks} checks passed; greedy sim won ${wins}/60 battles`);
