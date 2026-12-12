// Original CSS/SVG art and synthesised sound for Tidebound Reliquary.
// No image or audio files: every guardian is drawn from shapes below and
// every sound is a few WebAudio oscillators.

export const CARD_ICONS = {
  harpoon: '🔱', shell: '🐚', wave: '🌊', lantern: '🏮', brine: '🧪', twin: '🌀',
  undertow: '🌪️', reef: '🪸', breath: '🫧', gaff: '🪝', pressure: '⬇️', ink: '🦑',
  lure: '💡', tide: '🌙', heart: '🫀', maelstrom: '🕳️', relic: '🗝️', bell: '🔔',
  pearl: '🦪', echo: '📡',
};
export const RELIC_ICONS = { conch: '🐚', anchor: '⚓', compass: '🧭', gill: '🪶', lens: '🔍', key: '🗝️' };
export const NODE_ICONS = {
  battle: '⚔️', elite: '👑', rest: '🫧', shop: '🛒', event: '❓', treasure: '💎', boss: '🔔',
};
export const NODE_NAMES = {
  battle: 'Guardian', elite: 'Elite', rest: 'Air pocket', shop: 'Salvage', event: 'Mystery', treasure: 'Relic', boss: 'The Curator',
};

// One guardian portrait per shape, drawn as layered SVG silhouettes with a
// glowing eye or lantern so the intent badge is not the only readable cue.
export function enemyArt(shape, hue) {
  const eye = `<circle cx="100" cy="86" r="9" fill="#fff7d6"/><circle cx="100" cy="86" r="4" fill="#12222e"/>`;
  const bodies = {
    crab: `<path d="M38 128 Q100 62 162 128 L150 152 Q100 128 50 152 Z" fill="${hue}"/>
      <circle cx="30" cy="104" r="24" fill="${hue}"/><circle cx="170" cy="104" r="24" fill="${hue}"/>
      <path d="M52 150 l-24 20 M78 156 l-12 22 M148 150 l24 20 M122 156 l12 22" stroke="${hue}" stroke-width="9" stroke-linecap="round"/>
      <rect x="76" y="66" width="48" height="34" rx="8" fill="#8a5a1d"/><circle cx="100" cy="83" r="10" fill="#ffd97a"/>${eye}`,
    eel: `<path d="M28 150 Q70 70 118 118 Q158 156 176 66" fill="none" stroke="${hue}" stroke-width="30" stroke-linecap="round"/>
      <circle cx="176" cy="60" r="17" fill="${hue}"/><circle cx="182" cy="54" r="6" fill="#fff7d6"/>
      <path d="M52 118 q14 10 6 26 M92 104 q16 12 8 28" stroke="#0b3b4a" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    jelly: `<path d="M42 104 Q46 38 100 34 Q154 38 158 104 Q128 88 100 104 Q72 88 42 104 Z" fill="${hue}" opacity=".92"/>
      <path d="M58 108 q-8 34 4 58 M84 112 q-6 36 2 62 M112 112 q6 36 -2 62 M140 108 q8 34 -4 58"
        stroke="${hue}" stroke-width="8" fill="none" stroke-linecap="round" opacity=".75"/>
      <circle cx="82" cy="74" r="7" fill="#fff7d6"/><circle cx="118" cy="74" r="7" fill="#fff7d6"/>`,
    urchin: `<circle cx="100" cy="104" r="46" fill="${hue}"/>
      ${Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return `<line x1="${100 + Math.cos(a) * 40}" y1="${104 + Math.sin(a) * 40}" x2="${100 + Math.cos(a) * 76}" y2="${104 + Math.sin(a) * 76}" stroke="${hue}" stroke-width="7" stroke-linecap="round"/>`;
      }).join('')}${eye}`,
    angler: `<ellipse cx="98" cy="116" rx="66" ry="46" fill="${hue}"/>
      <path d="M150 104 L196 78 L188 132 Z" fill="${hue}"/>
      <path d="M84 76 Q96 34 132 30" fill="none" stroke="${hue}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="138" cy="30" r="13" fill="#fff3b0"/><circle cx="138" cy="30" r="24" fill="#ffe9a8" opacity=".28"/>
      <path d="M44 126 q20 14 42 4 l-8 14 -10 -10 -9 11 -8 -12 Z" fill="#fff7d6"/>${eye}`,
    knight: `<path d="M62 176 L70 96 Q100 78 130 96 L138 176 Z" fill="${hue}"/>
      <path d="M68 92 Q66 38 100 34 Q134 38 132 92 L118 104 L82 104 Z" fill="#c9d9ea"/>
      <rect x="82" y="70" width="36" height="8" rx="4" fill="#12222e"/>
      <path d="M100 34 q4 -22 24 -26 q-4 18 -16 28" fill="#ff8a7a"/>
      <path d="M138 118 L178 52 L186 44 L184 66 L150 128 Z" fill="#e8f2fb"/>
      <path d="M132 112 l22 14" stroke="#ffd97a" stroke-width="7" stroke-linecap="round"/>
      <circle cx="100" cy="128" r="14" fill="#ffd97a"/>`,
    leviathan: `<path d="M16 138 Q60 66 128 84 Q178 96 188 52 L198 116 Q160 168 84 166 Q34 164 16 138 Z" fill="${hue}"/>
      <path d="M52 92 q12 -26 34 -30 M96 84 q16 -22 38 -22" stroke="${hue}" stroke-width="10" fill="none" stroke-linecap="round"/>
      <path d="M150 128 q18 8 34 -2 l-6 16 -11 -9 -9 11 -8 -13 Z" fill="#fff7d6"/>
      <circle cx="158" cy="102" r="8" fill="#fff7d6"/><circle cx="158" cy="102" r="3.5" fill="#12222e"/>`,
    curator: `<path d="M52 184 L62 96 Q100 72 138 96 L148 184 Z" fill="#274b63"/>
      <path d="M64 96 Q60 30 100 26 Q140 30 136 96 L120 112 L80 112 Z" fill="${hue}"/>
      <circle cx="84" cy="70" r="7" fill="#12222e"/><circle cx="116" cy="70" r="7" fill="#12222e"/>
      <path d="M84 92 q16 10 32 0" stroke="#12222e" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M100 26 q2 -18 18 -24" stroke="${hue}" stroke-width="6" fill="none"/>
      <circle cx="122" cy="4" r="7" fill="#fff3b0"/>
      <rect x="78" y="126" width="44" height="34" rx="5" fill="#8a5a1d"/><circle cx="100" cy="143" r="9" fill="#ffd97a"/>
      <path d="M58 116 q-30 16 -34 48 M142 116 q30 16 34 48" stroke="#274b63" stroke-width="15" fill="none" stroke-linecap="round"/>`,
  };
  return `<svg viewBox="0 0 200 196" width="196" height="192" role="img" aria-label="${shape} guardian">${bodies[shape] || bodies.crab}</svg>`;
}

// Tiny synth: a low sine thump for hits, a bright blip for cards, a bell for
// the boss. Created lazily on the first user gesture; M mutes it.
let ctx = null;
export let muted = false;
export function toggleMute() { muted = !muted; return muted; }
function tone(freq, dur = 0.16, type = 'sine', gain = 0.12, slide = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch { /* sound is decoration; never break the game for it */ }
}
export const sfx = {
  card: () => tone(660, 0.12, 'triangle', 0.08, 220),
  hit: () => tone(150, 0.2, 'sine', 0.18, -70),
  hurt: () => tone(110, 0.26, 'sawtooth', 0.07, -40),
  block: () => tone(320, 0.14, 'triangle', 0.1, -60),
  coin: () => { tone(990, 0.1, 'triangle', 0.09); setTimeout(() => tone(1320, 0.16, 'triangle', 0.09), 70); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.1), i * 130)),
  bell: () => tone(196, 0.9, 'sine', 0.16, -12),
};
