// 対馬の風 「TSUSHIMA: The Ghost's Chronicle」 — Multi-Agent Samurai RPG Engine

// --- GAME STATE ---
const gameState = {
  player: {
    name: "Jin Sakai",
    rank: "Wandering Samurai",
    level: 1,
    exp: 0,
    nextExp: 100,
    health: 100,
    maxHealth: 100,
    resolve: 3,
    maxResolve: 4,
    location: "golden_forest",
    stance: "Stone Stance (対剣)",
    inventory: [
      { id: "sakai_katana", name: "Sakai Storm Katana", icon: "⚔️", qty: 1, desc: "A folded-steel blade passed through six generations of Clan Sakai." },
      { id: "bamboo_flute", name: "Shakuhachi Flute", icon: "🎋", qty: 1, desc: "A bamboo flute whose melody guides the storm winds across Tsushima." },
      { id: "iron_kunai", name: "Throwing Kunai", icon: "🗡️", qty: 3, desc: "Staggering throwing blades favored in ghost warfare." },
      { id: "tea_pitcher", name: "Camellia Leaf Tea", icon: "🍵", qty: 2, desc: "Fragrant herbal brew that restores spirit resolve." }
    ],
    bonds: {
      yuna: { name: "Yuna (The Thief)", points: 30, title: "Fierce Ally & Shadow", icon: "🦊" },
      masako: { name: "Lady Masako", points: 15, title: "Avenging Clan Matriarch", icon: "🏹" },
      ishikawa: { name: "Sensei Ishikawa", points: 10, title: "Master of the Way of the Bow", icon: "🎯" }
    }
  },
  world: {
    windDirection: "North (北風)",
    timeOfDay: "Dusk (黄昏)",
    turn: 1
  },
  tales: [
    { id: "first_leaf", title: "The Guiding Wind's Whisper", desc: "Compose a haiku under the crimson maple trees in the Golden Forest.", status: "active", rewardExp: 60 },
    { id: "shrine_clearing", title: "Cleansing the Torii Steps", desc: "Inspect the mossy steps of Komoda Shrine for Mongol scouts.", status: "active", rewardExp: 90 }
  ]
};

// --- SPATIAL MAP OF TSUSHIMA (THE WIND CARTOGRAPHER) ---
const TSUSHIMA_LOCATIONS = {
  golden_forest: {
    id: "golden_forest",
    name: "Golden Forest (黄金の森)",
    atmosphere: "Crimson Maples &bull; Autumn Dusk",
    desc: "A vast cathedral of towering golden ginkgo and deep crimson Japanese maples. Scarlet leaves swirl in gusts of sea breeze; a small reflection pool mirrors the twilight sky.",
    connected: ["komoda_shrine", "bamboo_grove"],
    npcs: ["yuna"],
    tactics: [
      "Compose Haiku at Reflection Pool",
      "Play Shakuhachi to Summon Guiding Wind",
      "Speak with Yuna beside the mossy lantern",
      "Ride North to the Silent Bamboo Grove"
    ]
  },
  komoda_shrine: {
    id: "komoda_shrine",
    name: "Komoda Shinto Shrine (小茂田の神社)",
    atmosphere: "Sacred Torii &bull; Mountain Mist",
    desc: "Ancient stone lanterns line moss-clad steps ascending to a vermilion Torii gate. Paper prayer ribbons (Shide) flutter violently in the alpine gust.",
    connected: ["golden_forest", "suribachi_camp"],
    npcs: ["masako"],
    tactics: [
      "Bow and Purify Hands at Chozuya",
      "Scout the trail toward the Mongol Camp",
      "Converse with Lady Masako",
      "Return South to the Golden Forest"
    ]
  },
  bamboo_grove: {
    id: "bamboo_grove",
    name: "Silent Bamboo Grove (静寂の竹林)",
    atmosphere: "Emerald Stems &bull; Drifting Fog",
    desc: "Endless stalks of towering emerald bamboo clatter softly against one another in the mountain draft. A bamboo strike training stand sits silently beside a small brook.",
    connected: ["golden_forest", "suribachi_camp"],
    npcs: ["ishikawa"],
    tactics: [
      "Practice Katana Strikes at Bamboo Stand",
      "Listen for distant Mongol scouts in the mist",
      "Meditate upon Bushido",
      "Return to the Golden Forest"
    ]
  },
  suribachi_camp: {
    id: "suribachi_camp",
    name: "Mongol War Camp (蒙古の兵営)",
    atmosphere: "War Banners &bull; Torchfire",
    desc: "A palisade fort flying horse-tail war banners. Smoke rises from blackened campfires; armored Mongol sentries pace atop wooden watchtowers.",
    connected: ["komoda_shrine", "bamboo_grove"],
    npcs: ["mongol_scout"],
    tactics: [
      "Issue a Standoff Challenge (一騎討ち)",
      "Creep silently across rooftops with Kunai",
      "Observe patrol routes from high reeds",
      "Retreat South toward Komoda Shrine"
    ]
  }
};

// --- GHOST OF TSUSHIMA CANVAS ENGINE (WIND & FALLING LEAVES) ---
const canvas = document.getElementById('windCanvas');
const ctx = canvas.getContext('2d');
let leaves = [];
let windStrength = 1.2;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

class MapleLeaf {
  constructor() {
    this.reset();
  }
  reset() {
    this.x = Math.random() * (canvas.width + 200) - 100;
    this.y = -20 - Math.random() * 100;
    this.size = 10 + Math.random() * 14;
    this.speedX = (1.5 + Math.random() * 2.5) * windStrength;
    this.speedY = 1.0 + Math.random() * 1.8;
    this.rotation = Math.random() * Math.PI * 2;
    this.rotSpeed = (Math.random() - 0.5) * 0.04;
    this.opacity = 0.4 + Math.random() * 0.5;
    // Tsushima autumn color palette: vivid scarlet, burnt orange, golden yellow
    const colors = [
      '#dc2626', '#b91c1c', '#ea580c', '#f59e0b', '#d97706', '#7f1d1d'
    ];
    this.color = colors[Math.floor(Math.random() * colors.length)];
  }
  update() {
    this.x += this.speedX * (windStrength * 0.8);
    this.y += this.speedY;
    this.rotation += this.rotSpeed;
    if (this.y > canvas.height + 20 || this.x > canvas.width + 100) {
      this.reset();
    }
  }
  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    ctx.globalAlpha = this.opacity;
    ctx.fillStyle = this.color;
    
    // Draw stylized Japanese maple leaf polygon (5-pointed silhouette)
    ctx.beginPath();
    ctx.moveTo(0, -this.size);
    ctx.lineTo(this.size * 0.35, -this.size * 0.4);
    ctx.lineTo(this.size * 0.9, -this.size * 0.5);
    ctx.lineTo(this.size * 0.45, 0);
    ctx.lineTo(this.size * 0.7, this.size * 0.6);
    ctx.lineTo(0, this.size * 0.25);
    ctx.lineTo(-this.size * 0.7, this.size * 0.6);
    ctx.lineTo(-this.size * 0.45, 0);
    ctx.lineTo(-this.size * 0.9, -this.size * 0.5);
    ctx.lineTo(-this.size * 0.35, -this.size * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

for (let i = 0; i < 45; i++) {
  const leaf = new MapleLeaf();
  leaf.y = Math.random() * canvas.height;
  leaves.push(leaf);
}

function animateCanvas() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < leaves.length; i++) {
    leaves[i].update();
    leaves[i].draw();
  }
  requestAnimationFrame(animateCanvas);
}
animateCanvas();

function triggerWindGust() {
  windStrength = 3.5;
  setTimeout(() => {
    const fadeInterval = setInterval(() => {
      windStrength = Math.max(1.2, windStrength - 0.1);
      if (windStrength <= 1.2) clearInterval(fadeInterval);
    }, 100);
  }, 1200);
}

// --- PURE WEB AUDIO SYNTHESIZER (ZERO ADS, ZERO NETWORK) ---
let audioCtx = null;
let soundActive = false;
let windNoiseNode = null;

function toggleSoundscape() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  soundActive = !soundActive;
  const btn = document.getElementById('soundscapeBtn');
  const txt = document.getElementById('soundscapeText');

  if (soundActive) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    startWindSynth();
    playShakuhachiTone(329.63, 2.5); // Warm E4 flute note
    btn.classList.add('active');
    txt.textContent = 'Wind: Gusting';
  } else {
    stopWindSynth();
    btn.classList.remove('active');
    txt.textContent = 'Wind: Off';
  }
}

function startWindSynth() {
  if (!audioCtx) return;
  const bufferSize = audioCtx.sampleRate * 2;
  const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const output = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    output[i] = Math.random() * 2 - 1;
  }
  const whiteNoise = audioCtx.createBufferSource();
  whiteNoise.buffer = noiseBuffer;
  whiteNoise.loop = true;

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(320, audioCtx.currentTime);

  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.08, audioCtx.currentTime);

  whiteNoise.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  whiteNoise.start();
  windNoiseNode = { source: whiteNoise, gain: gain };
}

function stopWindSynth() {
  if (windNoiseNode) {
    try {
      windNoiseNode.source.stop();
      windNoiseNode.source.disconnect();
    } catch (e) {}
    windNoiseNode = null;
  }
}

function playShakuhachiTone(freq = 440, duration = 2.0) {
  if (!audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

    gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, audioCtx.currentTime + 0.4);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {}
}

// --- MULTI-AGENT TSUSHIMA COUNCIL ---

// Agent 1: The Bushido & Ghost Arbiter (Anti-Cheat & Rules)
function evaluateArbiter(input) {
  const lower = input.toLowerCase();
  const modernExploits = ['nuke', 'gun', 'laser', 'machine gun', 'teleport', 'invincible', 'god mode', 'car', 'missile', 'cheat', 'kill all'];
  for (const word of modernExploits) {
    if (lower.includes(word)) {
      return {
        blocked: true,
        reason: '*The Bushido Arbiter raises his scarred hand in stern condemnation.* In Tsushima, steel, honor, and nature govern every step. You are Jin Sakai—an exiled samurai bound by the discipline of flesh and katana. Impossible fabrications such as \"' + word + '\" disintegrate before the code of the samurai.'
      };
    }
  }
  return { blocked: false };
}

// Agent 2: The Wind Cartographer (Spatial Proximity)
function evaluateCartographer(input) {
  const lower = input.toLowerCase();
  const currentLoc = TSUSHIMA_LOCATIONS[gameState.player.location];

  const npcLocationMap = {
    'yuna': 'golden_forest',
    'masako': 'komoda_shrine',
    'lady masako': 'komoda_shrine',
    'ishikawa': 'bamboo_grove',
    'sensei': 'bamboo_grove',
    'mongol': 'suribachi_camp',
    'khotun': 'suribachi_camp'
  };

  for (const [npcKey, expectedLoc] of Object.entries(npcLocationMap)) {
    if (lower.includes(npcKey) && gameState.player.location !== expectedLoc) {
      const npcName = npcKey.toUpperCase();
      const locName = TSUSHIMA_LOCATIONS[expectedLoc].name;
      return {
        blocked: true,
        reason: '🧭 *The Wind Cartographer traces your position across Tsushima.* You stand at **' + currentLoc.name + '**. ' + npcName + ' is across the province at **' + locName + '**. The wind carries only silence across that distance; you must ride your steed across the island to face them.'
      };
    }
  }
  return { blocked: false };
}

// Agent 3: Companion Foil (Yuna)
function getYunaReaction(input) {
  const lower = input.toLowerCase();
  if (lower.includes('yuna') || lower.includes('speak') || lower.includes('talk') || lower.includes('ally')) {
    gameState.player.bonds.yuna.points = Math.min(100, gameState.player.bonds.yuna.points + 5);
    return '*Yuna leans back against the mossy lantern, sharpening an iron dagger with steady rhythm. Her gaze meets yours, fierce yet guarded.* \"Jin. The Mongol banners are spreading toward Komoda. If we survive this war, you and I are having warm sake in Tsutsu... Until then, keep that sword arm steady.\" (Bond +5)';
  }
  if (lower.includes('flute') || lower.includes('music') || lower.includes('wind')) {
    gameState.player.bonds.yuna.points = Math.min(100, gameState.player.bonds.yuna.points + 4);
    return '*Yuna pauses, looking up into the swirling canopy of red maples as your melody rings clear.* \"My mother used to say the wind carries the spirits of those we lost. When you play like that, Jin... I almost believe it.\" (Bond +4)';
  }
  return null;
}

// Agent 4: Combat & Trouble Agent
function generateTroubleEncounter() {
  const encounters = [
    {
      title: 'Mongol Scouting Horn',
      text: '🔥 *A guttural brass horn wails through the red maples!* Three Mongol scouts on horseback gallop along the mountain ridge, brandishing curved sabers and watching for samurai survivors.',
      resolveLoss: 1
    },
    {
      title: 'Ambush of Straw Hat Ronin',
      text: '⚔️ *The rustle of pampas grass parts swiftly.* A rogue Ronin with a woven sedge hat steps onto the path, his thumb clicking his steel blade a quarter-inch from the scabbard.',
      resolveLoss: 0
    },
    {
      title: 'A Sudden Storm Squall',
      text: '🌪️ *The Guiding Wind roars into a sudden mountain tempest!* Leaves flurry like scarlet blades, whipping your haori cloak and scattering torch embers.',
      resolveLoss: 0
    }
  ];
  return encounters[Math.floor(Math.random() * encounters.length)];
}

// --- TURN PROCESSING ---
function processSamuraiAction(input) {
  const lower = input.toLowerCase().trim();
  const currentLoc = TSUSHIMA_LOCATIONS[gameState.player.location];

  // 1. Anti-Cheat & Bushido Evaluation
  const arbiter = evaluateArbiter(input);
  if (arbiter.blocked) {
    appendEntry('arbiter', 'The Bushido Arbiter', arbiter.reason);
    return;
  }

  // 2. Spatial Presence Evaluation
  const cartographer = evaluateCartographer(input);
  if (cartographer.blocked) {
    appendEntry('trouble', 'The Wind Cartographer', cartographer.reason);
    return;
  }

  // Record player action
  appendEntry('player', gameState.player.name, input);

  // 3. Travel Handling
  if (lower.includes('shrine') && lower.includes('ride') || (lower.includes('go to shrine') || lower.includes('komoda'))) {
    travelToProvince('komoda_shrine');
    return;
  }
  if (lower.includes('bamboo') && (lower.includes('ride') || lower.includes('go'))) {
    travelToProvince('bamboo_grove');
    return;
  }
  if (lower.includes('forest') && (lower.includes('ride') || lower.includes('go') || lower.includes('golden'))) {
    travelToProvince('golden_forest');
    return;
  }
  if (lower.includes('camp') && (lower.includes('ride') || lower.includes('go') || lower.includes('mongol'))) {
    travelToProvince('suribachi_camp');
    return;
  }

  // 4. Guiding Wind & Flute
  if (lower.includes('flute') || lower.includes('shakuhachi') || lower.includes('wind')) {
    triggerWindGust();
    playShakuhachiTone(329.63, 3.0);
    gameState.player.resolve = Math.min(gameState.player.maxResolve, gameState.player.resolve + 1);
    appendEntry('narrative', 'The Guiding Wind (導く風)', '*You lift the carved bamboo shakuhachi to your lips. A pure, resonant note pierces the autumn dusk. The trees answer immediately—a tremendous gust of wind surges through the canopy, carrying a river of scarlet maple leaves north toward destiny.* (Resolve +1)');
    updateHUD();
    return;
  }

  // 5. Haiku Composition
  if (lower.includes('haiku') || lower.includes('compose') || lower.includes('reflect')) {
    gameState.player.exp += 40;
    triggerWindGust();
    appendEntry('narrative', 'Haiku of Autumn Leaves (紅葉の俳句)', '*You kneel by the dark reflection pool, watching floating scarlet leaves mirror the dusk sky. You clear your mind:*\n\n*A leaf falls in silence,*\n*Carried upon the cold gale,*\n*The blade does not waver.*\n\n*Your spirit hardens with deep clarity.* (EXP +40)');
    completeTale('first_leaf');
    updateHUD();
    return;
  }

  // 6. Companion Dialogue (Yuna)
  if (gameState.player.location === 'golden_forest') {
    const yunaResponse = getYunaReaction(input);
    if (yunaResponse) {
      appendCharacterEntry('Yuna (The Thief)', '🦊', yunaResponse, gameState.player.bonds.yuna.points);
      updateHUD();
      return;
    }
  }

  // 7. Katana Strikes & Combat
  if (lower.includes('draw') || lower.includes('katana') || lower.includes('strike') || lower.includes('cut') || lower.includes('slash')) {
    triggerWindGust();
    gameState.player.exp += 30;
    appendEntry('narrative', 'Sakai Steel (境井の太刀)', '*With blinding swiftness, your thumb releases the guard and the Sakai steel flashes through the dusk air! A clean, whistling arc cleaves the falling leaves cleanly in two before the blade slips back into the scabbard with a crisp, definitive metallic click.* (EXP +30)');
    updateHUD();
    return;
  }

  // 8. Trouble & Enemy Encounter (1 in 4 turns)
  if (Math.random() < 0.28) {
    const trouble = generateTroubleEncounter();
    appendEntry('trouble', trouble.title, trouble.text);
    if (trouble.resolveLoss) {
      gameState.player.resolve = Math.max(0, gameState.player.resolve - trouble.resolveLoss);
    }
  }

  // 9. Ambient Narrative Reflection
  const ambientEchoes = [
    '*The mountain wind whispers through the cedar branches, rustling the fabric of your travel cloak. In the distance, sea waves break upon the rocky shores of Tsushima, constant and eternal.*',
    '*A solitary white crane lifts from the wetland reeds, its wings catching the dying amber glow of dusk. The road ahead remains contested, but your spirit is resolute.*',
    '*You adjust the tsuka-ito wrap on your katana hilt. The ancestors of Clan Sakai watch in silence from the mist.*'
  ];
  appendEntry('narrative', 'Chronicle of Tsushima', ambientEchoes[Math.floor(Math.random() * ambientEchoes.length)]);

  gameState.world.turn += 1;
  updateHUD();
}

// --- TRAVEL LOGIC ---
function travelToProvince(targetLocId) {
  const current = TSUSHIMA_LOCATIONS[gameState.player.location];
  if (!current.connected.includes(targetLocId)) {
    appendEntry('trouble', 'The Wind Cartographer (Route Impassable)', '🧭 The ridges of Mount Jogaku block direct passage from **' + current.name + '** to **' + TSUSHIMA_LOCATIONS[targetLocId].name + '**. You must first ride through **' + TSUSHIMA_LOCATIONS[current.connected[0]].name + '**.');
    return;
  }

  gameState.player.location = targetLocId;
  const target = TSUSHIMA_LOCATIONS[targetLocId];
  triggerWindGust();
  playShakuhachiTone(293.66, 2.0); // D4 note

  appendEntry('narrative', 'Riding Across Tsushima (馬を駆る)', '🐎 *You summon your faithful steed with a whistle. Galloping through golden pampas grass and ancient stone bridges, the scent of pine and ocean gives way...*\n\n**You have arrived at: ' + target.name + '**\n' + target.desc);

  updateHUD();
  renderTactics();
  renderLocationsMap();
}

function completeTale(taleId) {
  const t = gameState.tales.find(item => item.id === taleId);
  if (t && t.status === 'active') {
    t.status = 'completed';
    gameState.player.exp += t.rewardExp;
    appendEntry('narrative', '📜 Legend Increased: ' + t.title, '✨ **Tale Complete!** + ' + t.rewardExp + ' EXP gained. Your reputation as the Ghost spreads through the villages of Tsushima.');
    checkLegendRankUp();
  }
}

function checkLegendRankUp() {
  if (gameState.player.exp >= gameState.player.nextExp) {
    gameState.player.level += 1;
    gameState.player.exp -= gameState.player.nextExp;
    gameState.player.nextExp = Math.floor(gameState.player.nextExp * 1.6);
    gameState.player.maxHealth += 20;
    gameState.player.health = gameState.player.maxHealth;
    gameState.player.maxResolve = Math.min(6, gameState.player.maxResolve + 1);
    gameState.player.rank = gameState.player.level === 2 ? 'Ghost of Clan Sakai (冥人)' : 'Avenging Storm (嵐の化身)';
    appendEntry('arbiter', '⚖️ Legend Transcended', '🌟 **LEGEND ADVANCED!** You are now recognized as **' + gameState.player.rank + ' (Lv. ' + gameState.player.level + ')**! Maximum Health increased to ' + gameState.player.maxHealth + '; Maximum Resolve increased.');
  }
}

// --- UI RENDERING ---
function appendEntry(type, title, text) {
  const viewport = document.getElementById('chronicleViewport');
  const card = document.createElement('div');
  card.className = 'sumi-card ' + type;

  if (type === 'arbiter') {
    card.innerHTML = '<span style=\"font-weight:700; color:#94a3b8; display:block; margin-bottom:4px;\">' + title + '</span><div>' + formatMarkdown(text) + '</div>';
  } else if (type === 'trouble') {
    card.innerHTML = '<span class=\"trouble-heading\">' + title + '</span><div>' + formatMarkdown(text) + '</div>';
  } else if (type === 'player') {
    card.innerHTML = '<span style=\"font-size:11px; color:var(--ghost-cyan); font-weight:800; display:block; margin-bottom:4px;\">JIN SAKAI</span><div>' + formatMarkdown(text) + '</div>';
  } else {
    card.innerHTML = '<div>' + formatMarkdown(text) + '</div>';
  }

  viewport.appendChild(card);
  viewport.scrollTop = viewport.scrollHeight;
}

function appendCharacterEntry(name, icon, text, bondPoints) {
  const viewport = document.getElementById('chronicleViewport');
  const card = document.createElement('div');
  card.className = 'sumi-card character';

  card.innerHTML = `
    <div class=\"char-mon-seal\">` + icon + `</div>
    <div class=\"char-body\">
      <div class=\"char-meta-row\">
        <span class=\"char-honorific\">` + name + `</span>
        <span class=\"bond-gauge\">♥ Devotion: ` + bondPoints + `/100</span>
      </div>
      <div>` + formatMarkdown(text) + `</div>
    </div>
  `;

  viewport.appendChild(card);
  viewport.scrollTop = viewport.scrollHeight;
}

function formatMarkdown(text) {
  return text.replace(/\\*([^\\*]+)\\*/g, '<em>$1</em>');
}

function renderTactics() {
  const bar = document.getElementById('tacticsBar');
  bar.innerHTML = '';
  const current = TSUSHIMA_LOCATIONS[gameState.player.location];

  current.tactics.forEach(tactic => {
    const btn = document.createElement('button');
    btn.className = 'tactic-btn';
    btn.textContent = tactic;
    btn.onclick = () => {
      document.getElementById('playerActionInput').value = tactic;
      processSamuraiAction(tactic);
    };
    bar.appendChild(btn);
  });
}

function updateHUD() {
  const loc = TSUSHIMA_LOCATIONS[gameState.player.location];
  document.getElementById('hudLocationName').textContent = loc.name;
  document.getElementById('hudAtmosphere').innerHTML = loc.atmosphere;
  
  document.getElementById('hudHealthBar').style.width = ((gameState.player.health / gameState.player.maxHealth) * 100) + '%';
  document.getElementById('hudHealthText').textContent = gameState.player.health;

  // Resolve Orbs
  const orbsEl = document.getElementById('hudResolveOrbs');
  let orbsHtml = '';
  for (let i = 0; i < gameState.player.maxResolve; i++) {
    orbsHtml += (i < gameState.player.resolve) ? '<span class=\"orb filled\">●</span>' : '<span class=\"orb empty\">○</span>';
  }
  orbsEl.innerHTML = orbsHtml;

  document.getElementById('hudRankText').textContent = gameState.player.rank + ' (Lv. ' + gameState.player.level + ')';
}

function renderLocationsMap() {
  const grid = document.getElementById('locationsGrid');
  grid.innerHTML = '';

  Object.values(TSUSHIMA_LOCATIONS).forEach(loc => {
    const isHere = loc.id === gameState.player.location;
    const isAdjacent = TSUSHIMA_LOCATIONS[gameState.player.location].connected.includes(loc.id);

    const cell = document.createElement('div');
    cell.className = 'loc-cell ' + (isHere ? 'active-here' : '');

    cell.innerHTML = `
      <div class=\"loc-title-row\">
        <span>` + loc.name + `</span>
        ` + (isHere ? '<span style=\"color:var(--maple-red); font-size:11px;\">【現在地】</span>' : '') + `
      </div>
      <div class=\"loc-desc\">` + loc.desc + `</div>
      <div class=\"loc-inhabitants\">Allies & Shadows: ` + loc.npcs.join(', ') + `</div>
      <button class=\"loc-ride-btn\" ` + (isHere || !isAdjacent ? 'disabled' : '') + ` onclick=\"rideToLocation('` + loc.id + `')\">
        ` + (isHere ? 'Currently Stationed' : isAdjacent ? 'Ride Horse Here' : 'Path Impassable') + `
      </button>
    `;
    grid.appendChild(cell);
  });
}

window.rideToLocation = function(id) {
  document.getElementById('mapModal').classList.remove('open');
  travelToProvince(id);
};

function renderGearAndBonds() {
  const grid = document.getElementById('gearGrid');
  grid.innerHTML = '';
  gameState.player.inventory.forEach(item => {
    const cell = document.createElement('div');
    cell.className = 'gear-cell';
    cell.innerHTML = `
      <div class=\"gear-icon\">` + item.icon + `</div>
      <div class=\"gear-name\">` + item.name + `</div>
      <div class=\"gear-qty\">Count: ` + item.qty + `</div>
    `;
    grid.appendChild(cell);
  });

  const cluster = document.getElementById('bondsCluster');
  cluster.innerHTML = '';
  Object.values(gameState.player.bonds).forEach(bond => {
    const tile = document.createElement('div');
    tile.className = 'bond-tile';
    tile.innerHTML = `
      <div>
        <span style=\"font-weight:700;\">` + bond.icon + ' ' + bond.name + `</span>
        <div style=\"font-size:11px; color:var(--washi-dim);\">` + bond.title + `</div>
      </div>
      <div style=\"text-align:right;\">
        <span style=\"color:var(--maple-red); font-weight:700;\">♥ Devotion: ` + bond.points + `/100</span>
      </div>
    `;
    cluster.appendChild(tile);
  });
}

function renderTales() {
  const list = document.getElementById('talesList');
  list.innerHTML = '';
  gameState.tales.forEach(tale => {
    const item = document.createElement('div');
    item.style.padding = '14px';
    item.style.background = 'rgba(255,255,255,0.025)';
    item.style.border = '1px solid var(--sumi-border)';
    item.style.marginBottom = '8px';
    item.innerHTML = `
      <div style=\"display:flex; justify-content:space-between; margin-bottom:4px;\">
        <span style=\"font-weight:700;\">` + tale.title + `</span>
        <span style=\"font-size:11px; color:` + (tale.status === 'completed' ? 'var(--bamboo-gold)' : 'var(--maple-red)') + `;\">
          ` + (tale.status === 'completed' ? '✓ Mastered' : '● Active Tale') + `
        </span>
      </div>
      <div style=\"font-size:12px; color:var(--washi-dim); line-height:1.5;\">` + tale.desc + `</div>
      <div style=\"font-size:11px; color:var(--bamboo-gold); margin-top:4px;\">Legendary Boon: +` + tale.rewardExp + ` EXP</div>
    `;
    list.appendChild(item);
  });
}

function setupListeners() {
  const input = document.getElementById('playerActionInput');
  const btn = document.getElementById('sendActionBtn');

  function submitAction() {
    const val = input.value.trim();
    if (!val) return;
    input.value = '';
    processSamuraiAction(val);
  }

  btn.addEventListener('click', submitAction);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitAction();
    }
  });

  document.getElementById('soundscapeBtn').addEventListener('click', toggleSoundscape);

  // Modals
  document.getElementById('openMapBtn').addEventListener('click', () => {
    renderLocationsMap();
    document.getElementById('mapModal').classList.add('open');
  });
  document.getElementById('closeMapModal').addEventListener('click', () => {
    document.getElementById('mapModal').classList.remove('open');
  });

  document.getElementById('openInventoryBtn').addEventListener('click', () => {
    renderGearAndBonds();
    document.getElementById('inventoryModal').classList.add('open');
  });
  document.getElementById('closeInventoryModal').addEventListener('click', () => {
    document.getElementById('inventoryModal').classList.remove('open');
  });

  document.getElementById('openTalesBtn').addEventListener('click', () => {
    renderTales();
    document.getElementById('talesModal').classList.add('open');
  });
  document.getElementById('closeTalesModal').addEventListener('click', () => {
    document.getElementById('talesModal').classList.remove('open');
  });

  document.getElementById('openCouncilBtn').addEventListener('click', () => {
    document.getElementById('councilModal').classList.add('open');
  });
  document.getElementById('closeCouncilModal').addEventListener('click', () => {
    document.getElementById('councilModal').classList.remove('open');
  });

  window.addEventListener('click', (e) => {
    ['mapModal', 'inventoryModal', 'talesModal', 'councilModal'].forEach(id => {
      const el = document.getElementById(id);
      if (e.target === el) el.classList.remove('open');
    });
  });
}

// Initial Boot
window.addEventListener('DOMContentLoaded', () => {
  setupListeners();
  updateHUD();
  renderTactics();

  appendEntry('narrative', 'Prologue: Autumn in Tsushima (対馬の秋)',
    '*The Guiding Wind sweeps gently down from the sacred peaks of Mount Jogaku, sending an endless drift of scarlet Japanese maple leaves tumbling across the stone lantern path.*\n\n*You are Jin Sakai. Behind you, the Golden Forest shimmers in the dying amber light of dusk. Yuna sits near the reflection pool, testing the edge of her dagger with watchful eyes.*\n\n**The island of Tsushima awaits your blade and your spirit.**'
  );
});
