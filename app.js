// 対馬 「TSUSHIMA」 — Zen Multi-Agent Text Adventure

// --- GAME STATE ---
const state = {
  location: "golden_forest",
  locations: {
    golden_forest: { name: "黄金の森 &bull; Golden Forest", npcs: ["yuna"] },
    komoda_shrine: { name: "小茂田の神社 &bull; Komoda Shrine", npcs: ["masako"] },
    bamboo_grove: { name: "静寂の竹林 &bull; Silent Bamboo Grove", npcs: ["ishikawa"] },
    suribachi_camp: { name: "蒙古の兵営 &bull; Mongol War Camp", npcs: ["mongols"] }
  },
  bonds: { yuna: 30 }
};

// --- GENTLE LEAVES & WIND CANVAS ---
const canvas = document.getElementById('windCanvas');
const ctx = canvas.getContext('2d');
let leaves = [];

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

class Leaf {
  constructor() {
    this.reset();
  }
  reset() {
    this.x = Math.random() * (canvas.width + 100) - 50;
    this.y = -20 - Math.random() * 80;
    this.size = 8 + Math.random() * 10;
    this.speedX = 0.8 + Math.random() * 1.6;
    this.speedY = 0.6 + Math.random() * 1.2;
    this.rot = Math.random() * Math.PI * 2;
    this.rotSpeed = (Math.random() - 0.5) * 0.03;
    this.opacity = 0.3 + Math.random() * 0.4;
    const colors = ['#c53030', '#9b2c2c', '#c05621', '#d69e2e'];
    this.color = colors[Math.floor(Math.random() * colors.length)];
  }
  update() {
    this.x += this.speedX;
    this.y += this.speedY;
    this.rot += this.rotSpeed;
    if (this.y > canvas.height + 20 || this.x > canvas.width + 50) this.reset();
  }
  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.globalAlpha = this.opacity;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.moveTo(0, -this.size);
    ctx.lineTo(this.size * 0.4, 0);
    ctx.lineTo(0, this.size);
    ctx.lineTo(-this.size * 0.4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

for (let i = 0; i < 30; i++) {
  const l = new Leaf();
  l.y = Math.random() * canvas.height;
  leaves.push(l);
}

function animate() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let l of leaves) {
    l.update();
    l.draw();
  }
  requestAnimationFrame(animate);
}
animate();

// --- MINIMAL WIND SOUND (WEB AUDIO) ---
let audioCtx = null;
let soundOn = false;

function toggleAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  soundOn = !soundOn;
  const btn = document.getElementById('audioBtn');
  if (soundOn) {
    btn.classList.add('active');
    playFluteTone();
  } else {
    btn.classList.remove('active');
  }
}

function playFluteTone() {
  if (!audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(329.63, audioCtx.currentTime); // E4
    gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, audioCtx.currentTime + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 2.5);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 2.5);
  } catch (e) {}
}

// --- DYNAMIC MULTI-AGENT ACTION RESOLUTION ---
function handlePlayerAction(raw) {
  const input = raw.trim();
  if (!input) return;
  const lower = input.toLowerCase();

  // Print player's action
  appendEntry('player-action', `❯ ${input}`);

  // Anti-cheat check
  const exploits = ['nuke', 'gun', 'laser', 'invincible', 'god mode', 'kill all', 'teleport'];
  for (let exp of exploits) {
    if (lower.includes(exp)) {
      appendEntry('narrative', `*The Guiding Wind stills to absolute quiet. In Tsushima, steel, discipline, and the ancestors govern this soil. Impossible conjurations such as "${exp}" vanish before the truth of the katana.*`);
      return;
    }
  }

  // Spatial Travel
  if (lower.includes('shrine') && (lower.includes('ride') || lower.includes('go') || lower.includes('travel'))) {
    state.location = 'komoda_shrine';
    document.getElementById('currentLoc').innerHTML = state.locations[state.location].name;
    playFluteTone();
    appendEntry('narrative', `*You whistle for your steed and ride across the mist-shrouded foothills. The golden leaves give way to weathered stone steps and towering vermilion gates.*\n\n**You arrive at Komoda Shrine (小茂田の神社).** Rain ribbons flutter against ancient cedar trunks. Lady Masako stands near the stone lanterns in quiet vigil.`, `Location shift: Komoda Shrine.`);
    return;
  }
  if (lower.includes('bamboo') && (lower.includes('ride') || lower.includes('go') || lower.includes('travel'))) {
    state.location = 'bamboo_grove';
    document.getElementById('currentLoc').innerHTML = state.locations[state.location].name;
    playFluteTone();
    appendEntry('narrative', `*You ride along the mountain stream where emerald bamboo rises into dense mist.*\n\n**You arrive at the Silent Bamboo Grove (静寂の竹林).** Stalks creak softly in the wind. A training stand rests beside the running water.`, `Location shift: Silent Bamboo Grove.`);
    return;
  }
  if (lower.includes('forest') && (lower.includes('ride') || lower.includes('go') || lower.includes('travel'))) {
    state.location = 'golden_forest';
    document.getElementById('currentLoc').innerHTML = state.locations[state.location].name;
    playFluteTone();
    appendEntry('narrative', `*You turn your horse toward the glowing canopy of crimson maples and golden ginkgo trees.*\n\n**You return to the Golden Forest (黄金の森).** The reflection pool ripples softly under the dusk breeze.`, `Location shift: Golden Forest.`);
    return;
  }

  // Conversation with Yuna
  if (lower.includes('yuna') || (state.location === 'golden_forest' && (lower.includes('ask') || lower.includes('talk') || lower.includes('speak') || lower.includes('brother') || lower.includes('sake')))) {
    state.bonds.yuna += 5;
    let reply = `*Yuna pauses, looking up through the drifting crimson leaves with watchful, steady eyes.* "Jin. Every breath we draw here is contested by the Mongols. Keep your blade close... Whatever storms await, we face them together."`;
    if (lower.includes('brother') || lower.includes('taka')) {
      reply = `*Yuna's jaw tightens with fierce loyalty.* "Taka is all I have left, Jin. When we pull him from Azamo Bay, he will forge steel worthy of Clan Sakai. Promise me you won't let them take him."`;
    } else if (lower.includes('sake') || lower.includes('drink')) {
      reply = `*Yuna offers a faint, rare smile, extending a bamboo flask.* "Drink, samurai. Cold nights on Tsushima are kinder when the sake burns your chest."`;
    }
    appendEntry('character-dialogue', reply, `Yuna &bull; Devotion ${state.bonds.yuna}/100`, 'Yuna (The Thief)');
    return;
  }

  // Blade / Combat
  if (lower.includes('draw') || lower.includes('katana') || lower.includes('strike') || lower.includes('slash') || lower.includes('attack') || lower.includes('blade')) {
    playFluteTone();
    appendEntry('narrative', `*You tighten your grip upon the tsuka hilt. In one clean, unbroken motion, you draw the Sakai Storm Katana—steel flashes like lightning through the falling leaves, cleaving the dusk breeze in two before returning to the scabbard with a sharp click.*`, `Blade drawn with absolute focus. Senses sharpened.`);
    return;
  }

  // Flute / Wind
  if (lower.includes('flute') || lower.includes('shakuhachi') || lower.includes('wind') || lower.includes('play')) {
    playFluteTone();
    appendEntry('narrative', `*You bring the cedar shakuhachi to your lips. A long, resonant note pierces the autumn quiet. The trees answer—a cold gale surges through the canopy, carrying rivers of red leaves toward the northern mountain.*`, `The Guiding Wind answers your song.`);
    return;
  }

  // Haiku / Meditation
  if (lower.includes('haiku') || lower.includes('meditate') || lower.includes('reflect') || lower.includes('write')) {
    appendEntry('narrative', `*You kneel in silent contemplation as leaves gather upon the water's surface:*\n\n*A leaf falls in silence,*\n*Carried upon the cold gale,*\n*The blade does not waver.*\n\n*Your mind empties; your resolve hardens like mountain stone.*`, `Spirit calmed. Resolve restored.`);
    return;
  }

  // Tea / Rest
  if (lower.includes('tea') || lower.includes('drink') || lower.includes('rest') || lower.includes('sleep')) {
    appendEntry('narrative', `*You pause beneath the broad cedar branches, sipping hot camellia tea from an earthen cup. The warmth spreads to your fingertips, soothing the fatigue of battle and the damp chill of the mountain.*`, `Vitality restored.`);
    return;
  }

  // Default Poetic Narrative Response
  appendEntry('narrative', `*You commit your will to the path: "${input}". Stepping softly over the moss and scattered leaves, you listen to the breath of Tsushima. The Guiding Wind rustles the branches above, guiding your steps forward.*`, `Action recorded into the island's chronicle.`);
}

function appendEntry(type, text, outcome = null, speaker = null) {
  const container = document.getElementById('chronicle');
  const div = document.createElement('div');
  div.className = `zen-entry ${type}`;

  let html = '';
  if (speaker) {
    html += `<span class="char-speaker-tag">${speaker}</span>`;
  }
  html += `<div>${formatText(text)}</div>`;
  if (outcome) {
    html += `<div class="zen-outcome-tag">${outcome}</div>`;
  }

  div.innerHTML = html;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function formatText(str) {
  return str.replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
}

// --- INIT ---
document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('actionInput');
  const btn = document.getElementById('sendBtn');

  function submit() {
    const val = input.value;
    input.value = '';
    handlePlayerAction(val);
  }

  btn.addEventListener('click', submit);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
  });

  document.getElementById('audioBtn').addEventListener('click', toggleAudio);

  // Opening
  appendEntry('narrative', `*Autumn dusk deepens over Tsushima. A cold mountain wind descends from Mount Jogaku, scattering scarlet maple leaves across the mossy lantern path.*\n\n*You are Jin Sakai. Behind you, the Golden Forest shimmers in dying amber light. Yuna rests near the pool, watching the mist with quiet eyes.*\n\n**Declare your intent.**`);
});
