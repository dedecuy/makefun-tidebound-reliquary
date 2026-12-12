// Tidebound Reliquary — a complete roguelike deckbuilder in the browser.
// Descend a branching map of drowned chambers, fight guardians whose next
// move is shown as an intent, draft cards and relics, and ring the boss's
// bell. Keyboard: 1-9 play/select a card, E end turn, Esc cancel, M mute.
import {
  CARDS, STARTER_DECK, RELICS, mulberry32, shuffle, pick, cardDef, makeCard,
  buildMap, encounterFor, spawnEnemy, attackDamage, applyDamage, rewardChoices,
} from './data.js';
import { CARD_ICONS, RELIC_ICONS, NODE_ICONS, NODE_NAMES, enemyArt, sfx, toggleMute } from './art.js';

const $ = (sel) => document.querySelector(sel);
const stage = $('#stage');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);
const shot = params.get('shot');
let rng = mulberry32(seed);

// Ambient bubbles and light rays behind every screen.
{
  const sea = $('#sea');
  for (let i = 0; i < 26; i++) {
    const b = document.createElement('div');
    b.className = 'bubble';
    const size = 4 + rng() * 16;
    b.style.cssText = `left:${rng() * 100}%;bottom:-30px;width:${size}px;height:${size}px;animation-duration:${9 + rng() * 14}s;animation-delay:-${rng() * 16}s`;
    sea.appendChild(b);
  }
  for (const left of [12, 38, 66]) {
    const r = document.createElement('div');
    r.className = 'ray';
    r.style.left = `${left}%`;
    sea.appendChild(r);
  }
}

const S = {
  screen: 'title', hp: 72, maxHp: 72, gold: 55, deck: [], relics: [],
  map: null, at: null, depth: 0, battlesWon: 0, cardsPlayed: 0,
  battle: null, pendingReward: null, best: Number(localStorage.getItem('tidebound-best') || 0),
};
const hasRelic = (id) => S.relics.some((r) => r.id === id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('on'), 2600);
}

function syncTop() {
  $('#hpfill').style.width = `${Math.max(0, (S.hp / S.maxHp) * 100)}%`;
  $('#hptext').textContent = `${Math.max(0, S.hp)}/${S.maxHp}`;
  $('#goldtext').textContent = S.gold;
  $('#decktext').textContent = S.deck.length;
  $('#depthtext').textContent = S.at ? `Chamber ${S.depth + 1} of 9` : 'Surface';
  $('#relics').innerHTML = S.relics
    .map((r) => `<span class="relic" title="${esc(r.name)} — ${esc(r.text)}">${RELIC_ICONS[r.icon]}</span>`).join('');
}

function cardHtml(inst, extra = '') {
  const d = cardDef(inst);
  return `<div class="card ${d.rarity} ${extra}" data-uid="${inst.uid}" title="${esc(d.name)}">
    <span class="cost">${d.cost}</span>
    <div class="cname">${esc(d.name)}</div>
    <div class="art">${CARD_ICONS[d.icon]}</div>
    <div class="kind">${d.kind} · ${d.rarity}</div>
    <div class="ctext">${esc(d.text)}${d.exhaust ? '' : ''}</div>
  </div>`;
}

// ---------------------------------------------------------------- title ---
function showTitle() {
  S.screen = 'title';
  syncTop();
  stage.innerHTML = `<section class="screen on">
    <div style="font-size:74px">🔔</div>
    <h1 class="title">TIDEBOUND<br>RELIQUARY</h1>
    <p class="subtitle">A roguelike deckbuilder beneath the waves. Draft a deck of harpoons,
      shells and tide-magic, read each guardian's intent, and descend nine chambers
      to ring the Drowned Curator's bell — or drown trying.</p>
    <button class="bigbtn" id="start">🤿 Begin the descent</button>
    <div class="howto">
      <div><h3>🂠 BUILD A DECK</h3><p>Start with 10 cards. Win battles to draft 1 of 3 new cards, upgrade at air pockets, and collect relics.</p></div>
      <div><h3>👁️ READ INTENTS</h3><p>Every guardian shows its next move. Spend your 3 Breath wisely: strike, raise Shell, or set up Rot and Might.</p></div>
      <div><h3>🗺️ CHOOSE THE ROUTE</h3><p>Branching chambers hide elites, salvage shops, mysteries and air. The boss waits in the ninth.</p></div>
    </div>
    <p class="keys">Seed <b>${seed}</b>${S.best ? ` · Best descent: <b>${S.best} chambers</b>` : ''} · Keys <b>1–9</b> cards · <b>E</b> end turn · <b>M</b> mute</p>
  </section>`;
  $('#start').onclick = () => { sfx.bell(); startRun(); };
}

function startRun() {
  rng = mulberry32(seed);
  S.hp = S.maxHp = 72;
  S.gold = 55;
  S.deck = STARTER_DECK.map((id) => makeCard(id));
  S.relics = [];
  S.map = buildMap(rng);
  S.at = null;
  S.depth = 0;
  S.battlesWon = 0;
  S.cardsPlayed = 0;
  showMap('The reliquary doors grind open. Choose your first chamber.');
}

// ------------------------------------------------------------------ map ---
function reachable() {
  if (!S.at) return S.map.rows[0].map((n) => n.id);
  return S.map.byId[S.at].next;
}

function showMap(note = '') {
  S.screen = 'map';
  syncTop();
  const open = new Set(reachable());
  const pos = (n) => {
    const row = S.map.rows[n.row] || [n];
    const x = n.kind === 'boss' ? 50 : 14 + (n.col / Math.max(1, row.length - 1)) * 72;
    const y = 92 - (n.row / 8) * 84;
    return { x, y };
  };
  const nodes = [...S.map.rows.flat(), S.map.boss];
  const lines = nodes.flatMap((n) => n.next.map((id) => {
    const a = pos(n); const b = pos(S.map.byId[id]);
    const lit = S.at === n.id || (n.done && S.map.byId[id].done);
    return `<line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%" stroke="${lit ? '#ffd97a' : 'rgba(140,220,205,.35)'}" stroke-width="${lit ? 3.5 : 2}" stroke-dasharray="7 6"/>`;
  })).join('');
  stage.innerHTML = `<section class="screen on" style="justify-content:flex-start">
    <div class="screenhead"><h2>🗺️ The Descent</h2>
      <p>${esc(note || 'Choose a glowing chamber. Deeper chambers hold stronger guardians — and better salvage.')}</p></div>
    <div id="mapwrap">
      <svg id="mapsvg">${lines}</svg>
      ${nodes.map((n) => {
        const p = pos(n);
        const cls = ['node', n.kind, n.done ? 'done' : '', S.at === n.id ? 'here' : '', open.has(n.id) ? 'open' : ''].join(' ');
        return `<div class="${cls}" data-node="${n.id}" style="left:${p.x}%;top:${p.y}%" title="${NODE_NAMES[n.kind]}">${n.done ? '✓' : NODE_ICONS[n.kind]}<small>${NODE_NAMES[n.kind]}</small></div>`;
      }).join('')}
    </div>
  </section>`;
  stage.querySelectorAll('.node.open').forEach((el) => {
    el.onclick = () => enterNode(S.map.byId[el.dataset.node]);
  });
}

function enterNode(node) {
  S.at = node.id;
  S.depth = node.row;
  node.done = true;
  sfx.card();
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') startBattle(node.kind);
  else if (node.kind === 'rest') showRest();
  else if (node.kind === 'shop') showShop();
  else if (node.kind === 'treasure') showTreasure();
  else showEvent();
}

// --------------------------------------------------------------- battle ---
function startBattle(kind) {
  const ids = encounterFor(rng, kind, S.depth);
  S.battle = {
    kind, turn: 0, energy: 3, maxEnergy: 3, block: hasRelic('anchor') ? 6 : 0,
    strength: 0, plating: 0, weak: 0, firstAttack: true,
    drawPile: shuffle(rng, S.deck), hand: [], discard: [], exhaust: [],
    enemies: ids.map((id) => spawnEnemy(rng, id, S.depth)),
    selected: null, busy: false, log: kind === 'boss'
      ? 'The Drowned Curator rises, bell in hand. "Every relic returns to me."'
      : 'Guardians stir in the dark water. Their intents are shown above them.',
  };
  if (kind === 'boss') sfx.bell();
  beginTurn(true);
}

function drawCards(n) {
  const b = S.battle;
  for (let i = 0; i < n; i++) {
    if (!b.drawPile.length) {
      if (!b.discard.length) return;
      b.drawPile = shuffle(rng, b.discard);
      b.discard = [];
    }
    if (b.hand.length < 10) b.hand.push(b.drawPile.pop());
  }
}

function beginTurn(first = false) {
  const b = S.battle;
  b.turn++;
  b.energy = b.maxEnergy + (first && hasRelic('key') ? 1 : 0);
  b.block = first ? b.block : b.plating;
  if (b.weak > 0 && !first) b.weak--;
  drawCards(5 + (first && hasRelic('conch') ? 1 : 0));
  b.selected = null;
  showBattle();
}

function intentOf(e) {
  return e.cycle[e.step % e.cycle.length];
}
function intentText(e) {
  const it = intentOf(e);
  if (it.kind === 'attack') {
    const per = attackDamage(it.n, e, { vuln: 0 });
    return { text: `⚔️ Attacks for ${per}${it.hits ? ` ×${it.hits}` : ''}`, calm: false };
  }
  if (it.kind === 'block') return { text: `🛡️ Gains ${it.n} Shell`, calm: true };
  if (it.kind === 'buff') return { text: `💪 Gains ${it.n} Might`, calm: true };
  return { text: '🌫️ Saps your strength (Weak)', calm: true };
}

function chipsFor(e) {
  const chips = [];
  if (e.block) chips.push(`<span class="chip shell">🛡️ ${e.block} Shell</span>`);
  if (e.strength) chips.push(`<span class="chip might">💪 ${e.strength} Might</span>`);
  if (e.weak) chips.push(`<span class="chip bad">🌫️ ${e.weak} Weak</span>`);
  if (e.vuln) chips.push(`<span class="chip bad">🎯 ${e.vuln} Exposed</span>`);
  if (e.rot) chips.push(`<span class="chip bad">🧪 ${e.rot} Rot</span>`);
  return chips.join('');
}

function showBattle() {
  S.screen = 'battle';
  syncTop();
  const b = S.battle;
  const sel = b.hand.find((c) => c.uid === b.selected);
  const targeting = sel && cardDef(sel).target === 'one';
  const diverChips = [
    b.block ? `<span class="chip shell">🛡️ ${b.block} Shell</span>` : '',
    b.strength ? `<span class="chip might">💪 ${b.strength} Might</span>` : '',
    b.plating ? `<span class="chip shell">🪨 ${b.plating} Plating</span>` : '',
    b.weak ? `<span class="chip bad">🌫️ ${b.weak} Weak</span>` : '',
  ].join('');
  stage.innerHTML = `<section class="screen on" id="battle">
    <div id="arena">
      <div id="diver">
        <div class="figure">🤿</div>
        <div class="nameplate">The Relic Diver</div>
        <div class="hpbar platebar"><i style="width:${(S.hp / S.maxHp) * 100}%"></i></div>
        <div class="nameplate" style="font-size:15px">❤️ ${Math.max(0, S.hp)}/${S.maxHp}</div>
        <div class="chips">${diverChips}</div>
      </div>
      <div id="enemies">
        ${b.enemies.map((e, i) => {
          const it = intentText(e);
          return `<div class="enemy ${e.alive ? '' : 'dead'} ${targeting && e.alive ? 'targetable' : ''}" data-enemy="${i}">
            ${e.alive ? `<span class="intent ${it.calm ? 'calm' : ''}">${it.text}</span>` : '<span class="intent calm">💀 Defeated</span>'}
            <div class="figure">${enemyArt(e.shape, e.hue)}</div>
            <div class="nameplate">${esc(e.name)}</div>
            <div class="hpbar platebar"><i style="width:${(e.hp / e.maxHp) * 100}%"></i></div>
            <div class="nameplate" style="font-size:15px">❤️ ${e.hp}/${e.maxHp}</div>
            <div class="chips">${chipsFor(e)}</div>
          </div>`;
        }).join('')}
      </div>
    </div>
    <div id="log">${esc(b.log)}${targeting ? ' — choose a guardian.' : ''}</div>
    <div id="handbar">
      <div id="piles">
        <div class="pile">Draw pile<b>🂠 ${b.drawPile.length}</b></div>
        <div class="pile">Discard<b>🗑️ ${b.discard.length}</b></div>
      </div>
      <div id="energy">
        <div id="orbs">${Array.from({ length: Math.max(b.maxEnergy, b.energy) }, (_, i) =>
          `<span class="orb ${i < b.energy ? '' : 'spent'}"></span>`).join('')}</div>
        <div class="lbl">BREATH ${b.energy}/${b.maxEnergy}</div>
      </div>
      <div id="hand">${b.hand.map((inst) => {
        const d = cardDef(inst);
        return cardHtml(inst, `${b.selected === inst.uid ? 'selected' : ''} ${d.cost > b.energy ? 'unaffordable' : ''}`);
      }).join('')}</div>
      <button id="endturn" ${b.busy ? 'disabled' : ''}>End turn ⏭️<br><small>Turn ${b.turn}</small></button>
    </div>
  </section>`;
  stage.querySelectorAll('#hand .card').forEach((el) => {
    el.onclick = () => clickCard(el.dataset.uid);
  });
  stage.querySelectorAll('.enemy.targetable').forEach((el) => {
    el.onclick = () => playSelected(Number(el.dataset.enemy));
  });
  $('#endturn').onclick = endTurn;
}

function floater(anchorSel, text, cls = '') {
  const host = stage.querySelector(anchorSel);
  if (!host) return;
  const f = document.createElement('div');
  f.className = `floater ${cls}`;
  f.textContent = text;
  host.appendChild(f);
  setTimeout(() => f.remove(), 1100);
}

function clickCard(uid) {
  const b = S.battle;
  if (!b || b.busy) return;
  const inst = b.hand.find((c) => c.uid === uid);
  const d = cardDef(inst);
  if (d.cost > b.energy) { toast('Not enough Breath for that card.'); return; }
  if (d.target === 'one') {
    b.selected = b.selected === uid ? null : uid;
    sfx.card();
    showBattle();
  } else {
    b.selected = uid;
    playSelected(null);
  }
}

function hitEnemy(e, base, idx) {
  const b = S.battle;
  let amount = attackDamage(base, { strength: b.strength, weak: b.weak }, e);
  if (b.firstAttack && hasRelic('lens')) amount += 4;
  b.firstAttack = false;
  const { dealt, absorbed } = applyDamage(e, amount);
  floater(`[data-enemy="${idx}"]`, dealt ? `-${dealt}` : '🛡️', dealt ? '' : 'good');
  if (absorbed && dealt) floater(`[data-enemy="${idx}"]`, `🛡️${absorbed}`, 'good');
  const el = stage.querySelector(`[data-enemy="${idx}"]`);
  if (el) { el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 400); }
  sfx.hit();
  return dealt;
}

function playSelected(targetIdx) {
  const b = S.battle;
  const inst = b.hand.find((c) => c.uid === b.selected);
  if (!inst) return;
  const d = cardDef(inst);
  b.energy -= d.cost;
  b.hand = b.hand.filter((c) => c.uid !== inst.uid);
  (d.exhaust ? b.exhaust : b.discard).push(inst);
  b.selected = null;
  S.cardsPlayed++;
  sfx.card();
  const alive = b.enemies.map((e, i) => [e, i]).filter(([e]) => e.alive);
  const targets = d.target === 'all' ? alive : d.target === 'one' ? [[b.enemies[targetIdx], targetIdx]] : [];
  if (d.dmg) for (const [e, i] of targets) for (let h = 0; h < (d.hits || 1); h++) if (e.alive) hitEnemy(e, d.dmg, i);
  for (const [e] of targets) {
    if (d.weak) e.weak += d.weak;
    if (d.vuln) e.vuln += d.vuln;
    if (d.rot) e.rot += d.rot;
  }
  if (d.weakAll) for (const [e] of alive) e.weak += d.weakAll;
  if (d.block) { b.block += d.block; floater('#diver', `+${d.block} 🛡️`, 'good'); sfx.block(); }
  if (d.strength) b.strength += d.strength;
  if (d.plating) b.plating += d.plating;
  if (d.energy) b.energy += d.energy;
  if (d.heal) { S.hp = Math.min(S.maxHp, S.hp + d.heal); floater('#diver', `+${d.heal} ❤️`, 'good'); }
  if (d.gold) { S.gold += d.gold; floater('#diver', `+${d.gold} 🪙`, 'gold'); sfx.coin(); }
  if (d.draw) drawCards(d.draw);
  b.log = `You play ${d.name}.`;
  if (b.enemies.every((e) => !e.alive)) return winBattle();
  showBattle();
}

function endTurn() {
  const b = S.battle;
  if (!b || b.busy) return;
  b.busy = true;
  b.selected = null;
  b.discard.push(...b.hand);
  b.hand = [];
  showBattle();
  let delay = 350;
  const step = (fn) => { setTimeout(fn, delay); delay += 620; };
  // Rot ticks before guardians act.
  b.enemies.forEach((e, i) => {
    if (e.alive && e.rot > 0) step(() => {
      const { dealt } = applyDamage(e, e.rot);
      e.rot = Math.max(0, e.rot - 1);
      b.log = `Brine Rot eats at ${e.name} for ${dealt}.`;
      showBattle();
      floater(`[data-enemy="${i}"]`, `🧪-${dealt}`);
    });
  });
  b.enemies.forEach((e) => {
    step(() => {
      if (!e.alive || S.hp <= 0) return;
      const it = intentOf(e);
      e.step++;
      if (it.kind === 'attack') {
        let total = 0;
        for (let h = 0; h < (it.hits || 1); h++) {
          const amount = attackDamage(it.n, e, { vuln: 0 });
          const absorbed = Math.min(b.block, amount);
          b.block -= absorbed;
          total += amount - absorbed;
        }
        S.hp -= total;
        b.log = total ? `${e.name} hits you for ${total}.` : `${e.name}'s attack breaks on your Shell.`;
        sfx.hurt();
        showBattle();
        floater('#diver', total ? `-${total}` : '🛡️', total ? '' : 'good');
      } else if (it.kind === 'block') {
        e.block += it.n;
        b.log = `${e.name} raises ${it.n} Shell.`;
        showBattle();
      } else if (it.kind === 'buff') {
        e.strength += it.n;
        b.log = `${e.name} gathers Might (+${it.n}).`;
        showBattle();
      } else {
        b.weak += it.n;
        b.log = `${e.name} clouds the water. You are Weak for ${it.n} turn${it.n > 1 ? 's' : ''}.`;
        showBattle();
      }
      if (e.weak > 0) e.weak--;
      if (e.vuln > 0) e.vuln--;
    });
  });
  step(() => {
    b.busy = false;
    if (S.hp <= 0) return gameOver(false);
    if (b.enemies.every((e) => !e.alive)) return winBattle();
    beginTurn();
  });
}

function gainRelic() {
  const pool = RELICS.filter((r) => !hasRelic(r.id));
  if (!pool.length) { S.gold += 40; return null; }
  const relic = pick(rng, pool);
  S.relics.push(relic);
  if (relic.id === 'compass') S.gold += 25;
  return relic;
}

function winBattle() {
  const b = S.battle;
  S.battlesWon++;
  if (hasRelic('gill')) S.hp = Math.min(S.maxHp, S.hp + 3);
  const gold = b.kind === 'boss' ? 0 : b.kind === 'elite' ? 38 + Math.floor(rng() * 18) : 16 + Math.floor(rng() * 14);
  S.gold += gold;
  sfx.coin();
  if (b.kind === 'boss') return gameOver(true);
  const relic = b.kind === 'elite' ? gainRelic() : null;
  S.pendingReward = { gold, relic };
  showReward();
}

function showReward() {
  S.screen = 'reward';
  syncTop();
  const { gold, relic } = S.pendingReward;
  const choices = rewardChoices(rng, hasRelic('compass') ? 4 : 3).map((id) => makeCard(id));
  stage.innerHTML = `<section class="screen on">
    <div class="screenhead"><h2>🏆 Chamber cleared!</h2>
      <p>You salvage <b style="color:var(--gold)">${gold} pearls</b>${relic ? ` and the relic <b style="color:var(--gold)">${RELIC_ICONS[relic.icon]} ${esc(relic.name)}</b> — ${esc(relic.text)}` : ''}.
      Draft one card into your deck, or swim on.</p></div>
    <div class="choices">${choices.map((c) => cardHtml(c)).join('')}</div>
    <button class="ghostbtn" id="skip">Skip — keep the deck lean</button>
  </section>`;
  stage.querySelectorAll('.choices .card').forEach((el, i) => {
    el.onclick = () => {
      S.deck.push(choices[i]);
      toast(`${cardDef(choices[i]).name} added to your deck (${S.deck.length} cards).`);
      sfx.card();
      showMap('The water clears. Choose the next chamber.');
    };
  });
  $('#skip').onclick = () => showMap('You leave the salvage behind and swim deeper.');
}

// ---------------------------------------------------- rest/shop/etc. -----
function showRest() {
  S.screen = 'rest';
  syncTop();
  const heal = Math.floor(S.maxHp * 0.3);
  stage.innerHTML = `<section class="screen on">
    <div class="screenhead"><h2>🫧 Air Pocket</h2><p>A trapped dome of air, warm and quiet. Rest, or hone a card on the coral.</p></div>
    <div class="panel">
      <button class="optbtn" id="heal">😴 Rest — heal ${heal} HP (now ${S.hp}/${S.maxHp})</button>
      <button class="optbtn" id="smith">🔨 Hone — upgrade a card in your deck</button>
    </div>
  </section>`;
  $('#heal').onclick = () => {
    S.hp = Math.min(S.maxHp, S.hp + heal);
    toast(`You surface breathing easier. HP ${S.hp}/${S.maxHp}.`);
    showMap('Refreshed, you slip back under.');
  };
  $('#smith').onclick = () => pickDeckCard('Choose a card to upgrade', (inst) => {
    inst.plus = true;
    toast(`${cardDef(inst).name} honed on the coral.`);
    showMap('The honed card gleams. Choose the next chamber.');
  }, (inst) => !inst.plus);
}

function pickDeckCard(title, onPick, filter = () => true, back = null) {
  S.screen = 'pick';
  syncTop();
  const cards = S.deck.filter(filter);
  stage.innerHTML = `<section class="screen on" style="justify-content:flex-start">
    <div class="screenhead"><h2>${esc(title)}</h2><p>Your deck holds ${S.deck.length} cards.</p></div>
    <div class="deckgrid">${cards.map((c) => cardHtml(c)).join('') || '<p>No eligible cards.</p>'}</div>
    ${back ? '<button class="ghostbtn" id="back">← Back</button>' : ''}
  </section>`;
  stage.querySelectorAll('.deckgrid .card').forEach((el, i) => {
    el.onclick = () => onPick(cards[i]);
  });
  if (back) $('#back').onclick = back;
}

function showShop() {
  S.screen = 'shop';
  syncTop();
  const stock = rewardChoices(rng, 3).map((id) => ({
    inst: makeCard(id),
    price: CARDS[id].rarity === 'rare' ? 120 : CARDS[id].rarity === 'uncommon' ? 75 : 45,
  }));
  const render = () => {
    syncTop();
    stage.innerHTML = `<section class="screen on">
      <div class="screenhead"><h2>🛒 Salvage Stall</h2>
        <p>An old turtle trades in drowned things. You carry <b style="color:var(--gold)">${S.gold} pearls</b>.</p></div>
      <div class="shoprow">${stock.map((s, i) => `<div>${cardHtml(s.inst, s.sold ? 'unaffordable' : '')}
        <div class="price">${s.sold ? 'Sold' : `🪙 ${s.price} pearls`}</div></div>`).join('')}
      </div>
      <div class="panel" style="margin-top:18px">
        <button class="optbtn" id="remove" ${S.gold < 60 ? 'disabled' : ''}>✂️ The turtle eats a card from your deck — 60 pearls</button>
        <button class="optbtn" id="leave">🤿 Swim on</button>
      </div>
    </section>`;
    stage.querySelectorAll('.shoprow .card').forEach((el, i) => {
      el.onclick = () => {
        const s = stock[i];
        if (s.sold) return;
        if (S.gold < s.price) { toast('Not enough pearls.'); return; }
        S.gold -= s.price;
        s.sold = true;
        S.deck.push(s.inst);
        sfx.coin();
        toast(`${cardDef(s.inst).name} joins your deck.`);
        render();
      };
    });
    $('#remove').onclick = () => pickDeckCard('Choose a card for the turtle to eat', (inst) => {
      S.gold -= 60;
      S.deck = S.deck.filter((c) => c.uid !== inst.uid);
      toast(`${cardDef(inst).name} is gone. The turtle burps approvingly.`);
      render();
    }, () => true, render);
    $('#leave').onclick = () => showMap('The turtle waves a flipper. Deeper, then.');
  };
  render();
}

function showTreasure() {
  S.screen = 'treasure';
  const relic = gainRelic();
  syncTop();
  sfx.coin();
  stage.innerHTML = `<section class="screen on">
    <div style="font-size:84px">💎</div>
    <div class="screenhead"><h2>A Sealed Relic</h2>
      <p>${relic ? `Inside the coral chest: <b style="color:var(--gold)">${RELIC_ICONS[relic.icon]} ${esc(relic.name)}</b> — ${esc(relic.text)}`
                 : 'The chest holds 40 pearls, which you pocket.'}</p></div>
    <button class="bigbtn" id="go">Take it and descend</button>
  </section>`;
  $('#go').onclick = () => showMap('Relic in hand, the current pulls you down.');
}

function showEvent() {
  S.screen = 'event';
  syncTop();
  const events = [
    {
      icon: '🐙', title: 'The Cartographer Octopus',
      text: 'An octopus in spectacles inks a chart of chambers you have not seen. "Knowledge," it bubbles, "or strength. Choose."',
      options: [
        { label: '📜 Study the chart — upgrade a random card', run: () => {
            const plain = S.deck.filter((c) => !c.plus);
            if (plain.length) pick(rng, plain).plus = true;
            return 'A card sharpens itself in your memory.';
          } },
        { label: '💪 Wrestle it — gain 8 max HP, lose 6 HP', run: () => {
            S.maxHp += 8; S.hp = Math.max(1, S.hp - 6);
            return 'You win, barely. The octopus applauds with all eight arms.';
          } },
      ],
    },
    {
      icon: '🦪', title: 'A Bed of Giant Oysters',
      text: 'Pearls gleam inside shells the size of shields. Something in the dark is watching you count them.',
      options: [
        { label: '🪙 Pry them open — gain 70 pearls, lose 8 HP', run: () => {
            S.gold += 70; S.hp = Math.max(1, S.hp - 8);
            return 'Rich, and bleeding a little. The watcher approves.';
          } },
        { label: '🫧 Leave them — heal 10 HP in the calm', run: () => {
            S.hp = Math.min(S.maxHp, S.hp + 10);
            return 'The calm water knits your wounds.';
          } },
      ],
    },
    {
      icon: '🕯️', title: 'Shrine of the First Diver',
      text: 'A candle burns impossibly under water. Offerings of cards past ring the altar.',
      options: [
        { label: '🔥 Offer a card — remove it, gain a relic', run: () => {
            pickDeckCard('Choose a card to offer', (inst) => {
              S.deck = S.deck.filter((c) => c.uid !== inst.uid);
              const relic = gainRelic();
              toast(relic ? `The shrine returns ${relic.name}.` : 'The shrine returns 40 pearls.');
              showMap('The candle bows as you leave.');
            });
            return null;
          } },
        { label: '🙏 Pray — heal 14 HP', run: () => {
            S.hp = Math.min(S.maxHp, S.hp + 14);
            return 'Warmth spreads through your suit.';
          } },
      ],
    },
  ];
  const ev = pick(rng, events);
  stage.innerHTML = `<section class="screen on">
    <div style="font-size:80px">${ev.icon}</div>
    <div class="screenhead"><h2>${esc(ev.title)}</h2><p style="max-width:620px">${esc(ev.text)}</p></div>
    <div class="panel">${ev.options.map((o, i) => `<button class="optbtn" data-opt="${i}">${esc(o.label)}</button>`).join('')}</div>
  </section>`;
  stage.querySelectorAll('[data-opt]').forEach((el) => {
    el.onclick = () => {
      const note = ev.options[Number(el.dataset.opt)].run();
      if (note) { toast(note); showMap(note); }
    };
  });
}

// -------------------------------------------------------------- endings ---
function gameOver(won) {
  S.screen = 'end';
  syncTop();
  const chambers = S.depth + 1;
  if (chambers > S.best) { S.best = chambers; localStorage.setItem('tidebound-best', String(S.best)); }
  if (won) sfx.win(); else sfx.bell();
  stage.innerHTML = `<section class="screen on">
    <div style="font-size:88px">${won ? '🔔' : '💀'}</div>
    <h1 class="title" style="font-size:52px">${won ? 'THE BELL RINGS' : 'THE TIDE KEEPS YOU'}</h1>
    <p class="subtitle">${won
      ? 'The Drowned Curator bows and dissolves into foam. The reliquary is yours — every relic, every pearl, and the way back up.'
      : `Your lantern gutters out in chamber ${chambers}. The reliquary keeps its secrets, and one more diver.`}</p>
    <div class="howto">
      <div><h3>🗺️ DESCENT</h3><p>${chambers} of 9 chambers reached</p></div>
      <div><h3>⚔️ BATTLES WON</h3><p>${S.battlesWon} guardians defeated</p></div>
      <div><h3>🂠 FINAL DECK</h3><p>${S.deck.length} cards · ${S.cardsPlayed} played · ${S.relics.length} relics</p></div>
    </div>
    <button class="bigbtn" id="again">🤿 Dive again (new seed)</button>
    <button class="ghostbtn" id="same">↻ Retry seed ${seed}</button>
  </section>`;
  $('#again').onclick = () => { location.search = `?seed=${Math.floor(Math.random() * 1e9)}`; };
  $('#same').onclick = () => startRun();
}

// ------------------------------------------------------------ chrome -----
$('#deckbtn').onclick = () => {
  if (!S.deck.length) { toast('Your deck forms when the descent begins.'); return; }
  const back = { title: showTitle, map: () => showMap(), battle: showBattle }[S.screen];
  pickDeckCard('Your deck', () => {}, () => true, back || (() => showMap()));
};
$('#mutebtn').onclick = (e) => {
  e.target.textContent = toggleMute() ? '🔇 Muted' : '🔊 Sound';
};
document.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'm') { $('#mutebtn').click(); return; }
  if (S.screen === 'title' && e.key === 'Enter') { startRun(); return; }
  if (S.screen !== 'battle' || !S.battle) return;
  if (e.key.toLowerCase() === 'e') endTurn();
  else if (e.key === 'Escape' && S.battle.selected) { S.battle.selected = null; showBattle(); }
  else if (/^[1-9]$/.test(e.key)) {
    const inst = S.battle.hand[Number(e.key) - 1];
    if (inst) clickCard(inst.uid);
  }
});

// Screenshot staging: ?shot=cover|battle|map|reward|victory&seed=N renders a
// real mid-run state so the entry screenshots show the game itself.
function stageShot() {
  startRun();
  if (shot === 'map') {
    S.at = S.map.rows[1][1].id;
    S.map.rows[0].forEach((n) => { n.done = true; });
    S.map.byId[S.at].done = true;
    S.depth = 1;
    S.hp = 58; S.gold = 96;
    S.relics = [RELICS[1], RELICS[3]];
    S.deck.push(makeCard('maelstrom'), makeCard('lure', true));
    showMap('Chamber 3 glows ahead: an elite guards the salvage route.');
  } else if (shot === 'battle' || shot === 'cover') {
    S.depth = 4;
    S.at = S.map.rows[4][1].id;
    S.hp = 54; S.gold = 121;
    S.relics = [RELICS[0], RELICS[4]];
    S.deck.push(makeCard('maelstrom'), makeCard('brine'), makeCard('lure', true), makeCard('reef'));
    startBattle('elite');
    const b = S.battle;
    b.enemies[0].hp = Math.floor(b.enemies[0].maxHp * 0.62);
    b.enemies[0].rot = 4; b.enemies[0].vuln = 1;
    b.block = 8; b.strength = 2;
    b.hand = [makeCard('maelstrom'), makeCard('twin'), makeCard('shell'), makeCard('brine'), makeCard('breath')];
    b.energy = 3;
    b.log = 'The elite circles, intent raised. Rot is already eating at its shell.';
    showBattle();
  } else if (shot === 'reward') {
    S.depth = 2; S.hp = 63; S.gold = 88;
    S.pendingReward = { gold: 24, relic: RELICS[5] };
    S.relics = [RELICS[5]];
    showReward();
  } else if (shot === 'victory') {
    S.depth = 8; S.battlesWon = 8; S.cardsPlayed = 64; S.hp = 31;
    S.relics = [RELICS[0], RELICS[1], RELICS[4]];
    S.deck.push(makeCard('maelstrom'), makeCard('reliquary', true), makeCard('echo'));
    gameOver(true);
  }
}

if (shot) stageShot();
else showTitle();
