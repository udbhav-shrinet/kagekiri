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
    stance: "stone", // stone | water | wind | moon
    inventory: [
      { id: "sakai_katana", name: "Sakai Storm Katana (境井の太刀)", icon: "⚔️", qty: 1, desc: "A folded-steel blade passed through six generations of Clan Sakai." },
      { id: "bamboo_flute", name: "Shakuhachi Flute (尺八)", icon: "🎋", qty: 1, desc: "A bamboo flute whose melody guides the storm winds across Tsushima." },
      { id: "iron_kunai", name: "Throwing Kunai (苦無)", icon: "🗡️", qty: 3, desc: "Staggering throwing blades favored in ghost warfare." },
      { id: "tea_pitcher", name: "Camellia Leaf Tea (椿茶)", icon: "🍵", qty: 2, desc: "Fragrant herbal brew that restores spirit resolve." }
    ],
    bonds: {
      yuna: { name: "Yuna (The Thief)", points: 30, title: "Fierce Ally & Shadow", icon: "🦊" },
      masako: { name: "Lady Masako (安達夫人)", points: 15, title: "Avenging Clan Matriarch", icon: "🏹" },
      ishikawa: { name: "Sensei Ishikawa (石川先生)", points: 10, title: "Master of the Way of the Bow", icon: "🎯" }
    }
  },
  world: {
    windDirection: "North (北風)",
    timeOfDay: "Dusk (黄昏)",
    turn: 1
  },
  tales: [
    { id: "first_leaf", title: "The Guiding Wind's Whisper (風の導き)", desc: "Compose a haiku under the crimson maple trees in the Golden Forest.", status: "active", rewardExp: 60 },
    { id: "shrine_clearing", title: "Cleansing the Torii Steps (鳥居の浄化)", desc: "Inspect the mossy steps of Komoda Shrine for Mongol scouts.", status: "active", rewardExp: 90 }
  ]
};

const STANCE_NAMES = {
  stone: "Stone (対剣 - Swords)",
  water: "Water (対盾 - Shields)",
  wind: "Wind (対槍 - Spears)",
  moon: "Moon (対剛 - Brutes)"
};

// --- SPATIAL MAP (THE WIND CARTOGRAPHER) ---
const TSUSHIMA_LOCATIONS = {
  golden_forest: {
    id: "golden_forest",
    name: "Golden Forest (黄金の森)",
    atmosphere: "Crimson Maples &bull; Autumn Dusk",
    desc: "A vast cathedral of towering golden ginkgo and deep crimson Japanese maples. Scarlet leaves swirl in gusts of sea breeze; a small reflection pool mirrors the twilight sky.",
    connected: ["komoda_shrine", "bamboo_grove"],
    npcs: ["yuna"],
    tactics: [
      { text: "Draw Katana in Stance", icon: "【刃】" },
      { text: "Play Shakuhachi to Summon Wind", icon: "【風】" },
      { text: "Ask Yuna about Mongol movements", icon: "【語】" },
      { text: "Compose Haiku at Reflection Pool", icon: "【詠】" },
      { text: "Ride North to the Silent Bamboo Grove", icon: "【行】" }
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
      { text: "Purify Hands at Chozuya Basin", icon: "【水】" },
      { text: "Scout the trail toward Mongol Camp", icon: "【索】" },
      { text: "Speak with Lady Masako", icon: "【語】" },
      { text: "Return South to the Golden Forest", icon: "【行】" }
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
      { text: "Execute Bamboo Strike Sequence", icon: "【連】" },
      { text: "Listen for Mongol scouts in mist", icon: "【気】" },
      { text: "Converse with Sensei Ishikawa", icon: "【語】" },
      { text: "Return to the Golden Forest", icon: "【行】" }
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
      { text: "Issue a Standoff Challenge (一騎討ち)", icon: "【闘】" },
      { text: "Assassinate sentry from rooftops", icon: "【闇】" },
      { text: "Hurl Throwing Kunai at torchlight", icon: "【投】" },
      { text: "Retreat South toward Komoda Shrine", icon: "【退】" }
    ]
  }
};

// --- GHOST OF TSUSHIMA CANVAS ENGINE (WIND & FALLING LEAVES) ---
const canvas = document.getElementById('windCanvas');
const ctx = canvas.getContext('2d');
let leaves = [];
let windStrength = 1.3;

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
    this.x = Math.random() * (canvas.width + 250) - 150;
    this.y = -20 - Math.random() * 120;
    this.size = 11 + Math.random() * 14;
    this.speedX = (1.8 + Math.random() * 2.8) * windStrength;
    this.speedY = 1.1 + Math.random() * 1.8;
    this.rotation = Math.random() * Math.PI * 2;
    this.rotSpeed = (Math.random() - 0.5) * 0.05;
    this.opacity = 0.45 + Math.random() * 0.5;
    const colors = ['#dc2626', '#b91c1c', '#ea580c', '#f59e0b', '#d97706', '#991b1b'];
    this.color = colors[Math.floor(Math.random() * colors.length)];
  }
  update() {
    this.x += this.speedX * (windStrength * 0.75);
    this.y += this.speedY;
    this.rotation += this.rotSpeed;
    if (this.y > canvas.height + 25 || this.x > canvas.width + 120) {
      this.reset();
    }
  }
  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    ctx.globalAlpha = this.opacity;
    ctx.fillStyle = this.color;
    
    // Japanese maple leaf polygon (5-lobed)
    ctx.beginPath();
    ctx.moveTo(0, -this.size);
    ctx.lineTo(this.size * 0.35, -this.size * 0.4);
    ctx.lineTo(this.size * 0.9, -this.size * 0.5);
    ctx.lineTo(this.size * 0.45, 0);
    ctx.lineTo(this.size * 0.75, this.size * 0.65);
    ctx.lineTo(0, this.size * 0.28);
    ctx.lineTo(-this.size * 0.75, this.size * 0.65);
    ctx.lineTo(-this.size * 0.45, 0);
    ctx.lineTo(-this.size * 0.9, -this.size * 0.5);
    ctx.lineTo(-this.size * 0.35, -this.size * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

for (let i = 0; i < 48; i++) {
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
  windStrength = 3.8;
  setTimeout(() => {
    const fade = setInterval(() => {
      windStrength = Math.max(1.3, windStrength - 0.12);
      if (windStrength <= 1.3) clearInterval(fade);
    }, 100);
  }, 1400);
}

// --- WEB AUDIO SYNTHESIZER (ZERO ADS) ---
let audioCtx = null;
let soundActive = false;
let windNoiseNode = null;
let voiceActive = false;

function toggleSoundscape() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  soundActive = !soundActive;
  const btn = document.getElementById('soundscapeBtn');
  const txt = document.getElementById('soundscapeText');

  if (soundActive) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    startWindSynth();
    playFluteNote(329.63, 2.5); // E4 Flute note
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
  for (let i = 0; i < bufferSize; i++) output[i] = Math.random() * 2 - 1;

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

function playFluteNote(freq = 440, duration = 2.0) {
  if (!audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

    gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.14, audioCtx.currentTime + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {}
}

function playBladeClash() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, audioCtx.currentTime + 0.15);

    gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.25);
  } catch (e) {}
}

// --- ACTIVE CHARACTER VOICES (TEXT-TO-SPEECH) ---
function toggleVoiceSpeech() {
  voiceActive = !voiceActive;
  const btn = document.getElementById('voiceToggleBtn');
  const txt = document.getElementById('voiceToggleText');
  if (voiceActive) {
    btn.classList.add('active');
    txt.textContent = 'Voice: Active';
    speakVoice("The spirits of Tsushima are listening.", "narrator");
  } else {
    btn.classList.remove('active');
    txt.textContent = 'Voice: Off';
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }
}

function speakVoice(text, role = "narrator") {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();

  // Strip markdown, asterisks, brackets
  const clean = text.replace(/[*_#`[\]()]/g, '').replace(/【[^】]*】/g, '').trim();
  if (!clean) return;

  const utterance = new SpeechSynthesisUtterance(clean);
  const voices = window.speechSynthesis.getVoices();
  
  // Prefer Japanese voice if available, else atmospheric low pitch
  const jpVoice = voices.find(v => v.lang.startsWith('ja') || v.lang.includes('JP'));
  if (jpVoice) {
    utterance.voice = jpVoice;
    utterance.rate = 0.95;
    utterance.pitch = role === "yuna" ? 1.1 : 0.9;
  } else {
    utterance.rate = 0.92;
    utterance.pitch = role === "yuna" ? 1.05 : 0.85;
  }

  window.speechSynthesis.speak(utterance);
}

// --- MULTI-AGENT TSUSHIMA COUNCIL & DYNAMIC ACTION PARSER ---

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
        reason: '🧭 *The Wind Cartographer traces your position across Tsushima.* You stand at **' + currentLoc.name + '**. ' + npcName + ' is stationed across the province at **' + locName + '**. The wind carries only silence across that distance; you must ride your steed across the island to face them.'
      };
    }
  }
  return { blocked: false };
}

// Dynamic Action & Intent Parser (Acknowledge and Resolve Every Action)
function parseAndResolveAction(rawInput) {
  const input = rawInput.trim();
  const lower = input.toLowerCase();
  const currentLoc = TSUSHIMA_LOCATIONS[gameState.player.location];

  // 1. COMBAT / BLADEWORK / STRIKES
  if (lower.includes('draw') || lower.includes('strike') || lower.includes('attack') || lower.includes('slash') || lower.includes('cut') || lower.includes('blade') || lower.includes('katana')) {
    triggerWindGust();
    playBladeClash();
    const stanceName = STANCE_NAMES[gameState.player.stance];
    gameState.player.exp += 35;
    gameState.player.resolve = Math.min(gameState.player.maxResolve, gameState.player.resolve + 1);

    const narrative = `*You tighten your grip on the ray-skin hilt of the Sakai Storm Katana. Shifting into **${stanceName}**, you execute: "${input}".*\n\n` +
      `*Steel sings as it parts from the wooden scabbard in a silver flash! The razor-sharp edge cleaves the swirling autumn leaves with lethal balance. Every muscle remembers the years of rigorous training under Lord Shimura. The wind howling through the canopy carries the metallic resonance of your draw across the clearing.*`;
    
    const consequence = {
      outcome: `Sword drawn with lethal poise in ${stanceName}. Blade honed and ready for engagement.`,
      shift: `+35 EXP &bull; +1 Resolve Gained &bull; Guiding Wind stirred Northward.`
    };
    return { type: 'narrative', title: 'Sakai Steel (境井の太刀)', text: narrative, consequence, voice: 'narrator' };
  }

  // 2. STEALTH / ASSASSINATE / KUNAI
  if (lower.includes('sneak') || lower.includes('assassinate') || lower.includes('kunai') || lower.includes('shadow') || lower.includes('hide') || lower.includes('creep')) {
    triggerWindGust();
    gameState.player.exp += 40;
    const narrative = `*Lowering your stance, you slip into the pampas grass to execute: "${input}".*\n\n` +
      `*You move like a phantom across the damp earth. Your footsteps leave neither sound nor bent stalks. Drawing a weighted iron Kunai from your sash, you peer through the autumn mist. The line between samurai honor and the necessity of the Ghost blurs beneath your mask.*`;
    
    const consequence = {
      outcome: `You vanished into the shadows undetected. Tactical ambush advantage secured.`,
      shift: `+40 EXP &bull; Ghost Reputation Increased.`
    };
    return { type: 'narrative', title: 'The Way of the Ghost (冥人の影)', text: narrative, consequence, voice: 'narrator' };
  }

  // 3. SHAKUHACHI / FLUTE / CALLING THE WIND
  if (lower.includes('flute') || lower.includes('shakuhachi') || lower.includes('wind') || lower.includes('song') || lower.includes('play')) {
    triggerWindGust();
    playFluteNote(329.63, 3.2);
    gameState.player.resolve = Math.min(gameState.player.maxResolve, gameState.player.resolve + 1);
    
    const narrative = `*You retrieve the notched cedar Shakuhachi flute from your haori to fulfill: "${input}".*\n\n` +
      `*A haunting, solemn melody breathes across the valley. The forest stirs in direct communion—a tremendous, sudden gale surges down from Mount Jogaku, sweeping up a torrent of crimson maple leaves that spiral toward the north.*`;
    
    const consequence = {
      outcome: `The Guiding Wind awakens and bends to your song, blowing Northward.`,
      shift: `+1 Resolve Orb Restored &bull; Atmospheric fog cleared.`
    };
    return { type: 'narrative', title: 'The Guiding Wind (導く風)', text: narrative, consequence, voice: 'narrator' };
  }

  // 4. HAIKU COMPOSITION & MEDITATION
  if (lower.includes('haiku') || lower.includes('compose') || lower.includes('meditate') || lower.includes('reflect') || lower.includes('pool')) {
    triggerWindGust();
    gameState.player.exp += 45;
    gameState.player.health = Math.min(gameState.player.maxHealth, gameState.player.health + 20);
    completeTale('first_leaf');

    const narrative = `*Kneeling beside the quiet waters to execute: "${input}", you observe the rippling surface where amber leaves float like fallen standards.*\n\n` +
      `*A leaf falls in silence,*\n` +
      `*Carried upon the cold gale,*\n` +
      `*The blade does not waver.*\n\n` +
      `*Your breath steadies. The turmoil of invasion gives way to impenetrable inner focus.*`;
    
    const consequence = {
      outcome: `Haiku composed in memory of Tsushima's fallen. Spirit cleansed.`,
      shift: `+45 EXP &bull; +20 Health Restored &bull; Tale Completed.`
    };
    return { type: 'narrative', title: 'Haiku of Autumn Leaves (紅葉の俳句)', text: narrative, consequence, voice: 'narrator' };
  }

  // 5. CONVERSATION WITH YUNA (DYNAMIC REPLIES)
  if (lower.includes('yuna') || (gameState.player.location === 'golden_forest' && (lower.includes('talk') || lower.includes('ask') || lower.includes('speak') || lower.includes('brother') || lower.includes('sake') || lower.includes('plan')))) {
    gameState.player.bonds.yuna.points = Math.min(100, gameState.player.bonds.yuna.points + 6);
    let replyText = "";
    if (lower.includes('brother') || lower.includes('taka')) {
      replyText = `*Yuna's hand tightens around her dagger scabbard, eyes darkening with fierce devotion.* "Taka is the only family I have left, Jin. He's a blacksmith, not a warrior. When we rescue him from Azamo Bay, he'll forge you armor worthy of Clan Sakai... Just promise me you'll bring him back alive." (Devotion +6)`;
    } else if (lower.includes('sake') || lower.includes('drink') || lower.includes('rest')) {
      replyText = `*Yuna offers a faint, wry smile, passing a small bamboo flask.* "Don't get too comfortable, samurai. But take a sip. Cold nights on Tsushima are kinder when the sake burns your throat." (Devotion +6)`;
    } else {
      replyText = `*Yuna tilts her head, watching you through the fluttering crimson leaves.* "You asked about that, Jin? Every day we survive, the Mongols learn that Tsushima will not bend. Keep your blade sharp. Whatever shadows we have to step through, we step through together." (Devotion +6)`;
    }

    const consequence = {
      outcome: `Yuna hears your words and opens her heart to your resolve.`,
      shift: `+6 Bond Points with Yuna (Total: ${gameState.player.bonds.yuna.points}/100).`
    };
    return { type: 'character', name: 'Yuna (The Thief)', icon: '🦊', text: replyText, consequence, voice: 'yuna' };
  }

  // 6. SENSORY TEA & HEALING
  if (lower.includes('tea') || lower.includes('drink') || lower.includes('eat') || lower.includes('heal') || lower.includes('recover')) {
    gameState.player.health = Math.min(gameState.player.maxHealth, gameState.player.health + 30);
    gameState.player.resolve = Math.min(gameState.player.maxResolve, gameState.player.resolve + 2);

    const narrative = `*Responding to your need: "${input}", you produce your earthen pitcher of steeped Camellia tea.*\n\n` +
      `*The hot, bitter brew warms your throat and spreads deep heat through your chest and fingers. Cold rain and battle fatigue melt away, restoring your spirit.*`;
    
    const consequence = {
      outcome: `Drank restorative Camellia brew. Body and spirit refreshed.`,
      shift: `+30 Health Restored &bull; +2 Resolve Restored.`
    };
    return { type: 'narrative', title: 'Camellia Herb Rest (薬草茶)', text: narrative, consequence, voice: 'narrator' };
  }

  // 7. DEFAULT CONTEXT-AWARE SAMURAI RESOLUTION
  triggerWindGust();
  gameState.player.exp += 20;
  const narrative = `*You commit your mind to the deed: "${input}". Stepping deliberately across the mossy stone ground of ${currentLoc.name}, your senses expand to read every shift in the mountain breeze.*\n\n` +
    `*Your action carries weight across Tsushima. The guiding wind swirls the scarlet leaves in agreement, acknowledging your intention as you advance the chronicle.*`;

  const consequence = {
    outcome: `You executed "${input}". The land and shadows acknowledge your presence.`,
    shift: `+20 EXP Gained &bull; World advanced 1 Turn.`
  };
  return { type: 'narrative', title: 'The Wayfarer Acts (武士の足跡)', text: narrative, consequence, voice: 'narrator' };
}

// Main Turn Execution
function processSamuraiAction(input) {
  const lower = input.toLowerCase().trim();

  // 1. Anti-Cheat & Bushido Evaluation
  const arbiter = evaluateArbiter(input);
  if (arbiter.blocked) {
    appendEntry('arbiter', 'The Bushido Arbiter', arbiter.reason);
    if (voiceActive) speakVoice(arbiter.reason, "narrator");
    return;
  }

  // 2. Spatial Presence Evaluation
  const cartographer = evaluateCartographer(input);
  if (cartographer.blocked) {
    appendEntry('trouble', 'The Wind Cartographer', cartographer.reason);
    if (voiceActive) speakVoice(cartographer.reason, "narrator");
    return;
  }

  // Record player action
  appendEntry('player', gameState.player.name, input);

  // 3. Travel Handling
  if ((lower.includes('shrine') && lower.includes('ride')) || lower.includes('go to shrine') || lower.includes('komoda')) {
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

  // 4. Resolve Action dynamically
  const resolution = parseAndResolveAction(input);

  if (resolution.type === 'character') {
    appendCharacterEntry(resolution.name, resolution.icon, resolution.text, gameState.player.bonds.yuna.points, resolution.consequence);
    if (voiceActive) speakVoice(resolution.text, resolution.voice);
  } else {
    appendEntry(resolution.type, resolution.title, resolution.text, resolution.consequence);
    if (voiceActive) speakVoice(resolution.text, resolution.voice);
  }

  // 5. Trouble / Hazard Chance (1 in 4 turns)
  if (Math.random() < 0.25) {
    const trouble = generateTroubleEvent();
    appendEntry('trouble', trouble.title, trouble.text);
    if (voiceActive) speakVoice(trouble.text, "narrator");
  }

  checkLegendRankUp();
  updateHUD();
}

function generateTroubleEvent() {
  const troubles = [
    {
      title: 'Mongol Scouting Horn (蒙古の角笛)',
      text: '🔥 *A guttural brass horn wails through the red maples!* Three Mongol scouts on horseback gallop along the mountain ridge, brandishing curved sabers and watching for samurai survivors.'
    },
    {
      title: 'Ambush of Straw Hat Ronin (笠をかぶる浪人)',
      text: '⚔️ *The rustle of pampas grass parts swiftly.* A rogue Ronin with a woven sedge hat steps onto the path, his thumb clicking his steel blade a quarter-inch from the scabbard.'
    },
    {
      title: 'A Sudden Mountain Tempest (山荒らしの突風)',
      text: '🌪️ *The Guiding Wind roars into a sudden mountain tempest!* Leaves flurry like scarlet blades, whipping your haori cloak and scattering torch embers.'
    }
  ];
  return troubles[Math.floor(Math.random() * troubles.length)];
}

// --- TRAVEL LOGIC ---
function travelToProvince(targetLocId) {
  const current = TSUSHIMA_LOCATIONS[gameState.player.location];
  if (!current.connected.includes(targetLocId)) {
    const errText = '🧭 The ridges of Mount Jogaku block direct passage from **' + current.name + '** to **' + TSUSHIMA_LOCATIONS[targetLocId].name + '**. You must first ride through **' + TSUSHIMA_LOCATIONS[current.connected[0]].name + '**.';
    appendEntry('trouble', 'The Wind Cartographer (Route Impassable)', errText);
    if (voiceActive) speakVoice(errText, "narrator");
    return;
  }

  gameState.player.location = targetLocId;
  const target = TSUSHIMA_LOCATIONS[targetLocId];
  triggerWindGust();
  playFluteNote(293.66, 2.2);

  const travelText = `🐎 *You summon your faithful steed with a sharp whistle. Galloping through golden pampas grass and ancient stone bridges, the scent of pine and ocean gives way...*\n\n**You have arrived at: ${target.name}**\n${target.desc}`;
  appendEntry('narrative', 'Riding Across Tsushima (馬を駆る)', travelText, {
    outcome: `Arrived safely at ${target.name}.`,
    shift: `Nearby residents: ${target.npcs.join(', ')} &bull; Guiding wind updated.`
  });
  if (voiceActive) speakVoice(travelText, "narrator");

  updateHUD();
  renderTactics();
  renderLocationsMap();
}

function completeTale(taleId) {
  const t = gameState.tales.find(item => item.id === taleId);
  if (t && t.status === 'active') {
    t.status = 'completed';
    gameState.player.exp += t.rewardExp;
    appendEntry('narrative', '📜 Legend Increased: ' + t.title, '✨ **Tale Complete!** +' + t.rewardExp + ' EXP gained. Your reputation as the Ghost spreads through the villages of Tsushima.');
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

// --- UI RENDERING & SPEAK BUTTONS ---
function appendEntry(type, title, text, consequence = null) {
  const viewport = document.getElementById('chronicleViewport');
  const card = document.createElement('div');
  card.className = 'sumi-card ' + type;

  let headerHtml = `
    <div class="card-top-action-row">
      <span class="card-heading-title" style="color: ${type === 'trouble' ? 'var(--bamboo-gold)' : type === 'arbiter' ? 'var(--washi-dim)' : type === 'player' ? 'var(--ghost-cyan)' : 'var(--maple-red)'};">${title}</span>
      <button class="speak-card-btn" onclick="speakFromCard(this)" title="Speak Text (詠)">🔊 詠</button>
    </div>
  `;

  let consequenceHtml = '';
  if (consequence) {
    consequenceHtml = `
      <div class="consequence-strip">
        <span class="consequence-label">[ 結末 OUTCOME ]</span>
        <div>${consequence.outcome}</div>
        <div style="color: var(--kintsugi-gold); margin-top: 2px;">${consequence.shift}</div>
      </div>
    `;
  }

  card.innerHTML = headerHtml + `<div>${formatMarkdown(text)}</div>` + consequenceHtml;
  viewport.appendChild(card);
  viewport.scrollTop = viewport.scrollHeight;
}

function appendCharacterEntry(name, icon, text, bondPoints, consequence = null) {
  const viewport = document.getElementById('chronicleViewport');
  const card = document.createElement('div');
  card.className = 'sumi-card character';

  let consequenceHtml = '';
  if (consequence) {
    consequenceHtml = `
      <div class="consequence-strip">
        <span class="consequence-label">[ 結末 OUTCOME ]</span>
        <div>${consequence.outcome}</div>
        <div style="color: var(--kintsugi-gold); margin-top: 2px;">${consequence.shift}</div>
      </div>
    `;
  }

  card.innerHTML = `
    <div class="char-kamon-icon">${icon}</div>
    <div class="char-body">
      <div class="card-top-action-row">
        <div class="char-meta-row" style="margin-bottom:0;">
          <span class="char-honorific">${name}</span>
          <span class="bond-gauge" style="margin-left:12px;">♥ Devotion: ${bondPoints}/100</span>
        </div>
        <button class="speak-card-btn" onclick="speakFromCard(this)" title="Speak Character Dialogue (詠)">🔊 詠</button>
      </div>
      <div>${formatMarkdown(text)}</div>
      ${consequenceHtml}
    </div>
  `;

  viewport.appendChild(card);
  viewport.scrollTop = viewport.scrollHeight;
}

window.speakFromCard = function(btn) {
  const card = btn.closest('.sumi-card');
  const text = card.innerText.replace(/🔊 詠/g, '');
  speakVoice(text, card.classList.contains('character') ? 'yuna' : 'narrator');
};

function formatMarkdown(text) {
  return text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

// Creative Tanzaku Buttons Rendering
function renderTactics() {
  const bar = document.getElementById('tacticsBar');
  bar.innerHTML = '';
  const current = TSUSHIMA_LOCATIONS[gameState.player.location];

  current.tactics.forEach(tactic => {
    const btn = document.createElement('button');
    btn.className = 'tanzaku-tactic-btn';
    btn.innerHTML = `<span class="hanko-seal">${tactic.icon}</span> <span>${tactic.text}</span>`;
    btn.onclick = () => {
      document.getElementById('playerActionInput').value = tactic.text;
      processSamuraiAction(tactic.text);
    };
    bar.appendChild(btn);
  });
}

function updateHUD() {
  const loc = TSUSHIMA_LOCATIONS[gameState.player.location];
  document.getElementById('hudLocationName').textContent = loc.name;
  document.getElementById('hudStanceName').textContent = STANCE_NAMES[gameState.player.stance];

  document.getElementById('hudHealthBar').style.width = ((gameState.player.health / gameState.player.maxHealth) * 100) + '%';
  document.getElementById('hudHealthText').textContent = `${gameState.player.health}/${gameState.player.maxHealth}`;

  // Resolve Orbs
  const orbsEl = document.getElementById('hudResolveOrbs');
  let orbsHtml = '';
  for (let i = 0; i < gameState.player.maxResolve; i++) {
    orbsHtml += (i < gameState.player.resolve) ? '<span class="orb filled">●</span>' : '<span class="orb empty">○</span>';
  }
  orbsEl.innerHTML = orbsHtml;

  document.getElementById('hudRankText').textContent = `${gameState.player.rank} (Lv. ${gameState.player.level})`;
}

// Stance Tab Buttons
function setupStanceTabs() {
  const tabs = document.querySelectorAll('.stance-btn');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      gameState.player.stance = tab.dataset.stance;
      playBladeClash();
      triggerWindGust();
      updateHUD();
      appendEntry('narrative', 'Stance Shift (構え替え)', `*With a subtle shift of your wrists, you adjust your posture into **${STANCE_NAMES[gameState.player.stance]}**.*`);
    });
  });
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
      <div class="loc-title-row">
        <span>${loc.name}</span>
        ${isHere ? '<span style="color:var(--maple-red); font-size:11px;">【現在地】</span>' : ''}
      </div>
      <div class="loc-desc">${loc.desc}</div>
      <div class="loc-inhabitants">Allies & Shadows: ${loc.npcs.join(', ')}</div>
      <button class="loc-ride-btn" ${isHere || !isAdjacent ? 'disabled' : ''} onclick="rideToLocation('${loc.id}')">
        ${isHere ? 'Currently Stationed' : isAdjacent ? 'Ride Steed Here' : 'Path Impassable'}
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
      <div class="gear-icon">${item.icon}</div>
      <div class="gear-name">${item.name}</div>
      <div class="gear-qty">Count: ${item.qty}</div>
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
        <span style="font-weight:700;">${bond.icon} ${bond.name}</span>
        <div style="font-size:11px; color:var(--washi-dim);">${bond.title}</div>
      </div>
      <div style="text-align:right;">
        <span style="color:var(--maple-red); font-weight:700;">♥ Devotion: ${bond.points}/100</span>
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
    item.style.clipPath = 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))';
    item.innerHTML = `
      <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
        <span style="font-weight:700;">${tale.title}</span>
        <span style="font-size:11px; color:${tale.status === 'completed' ? 'var(--kintsugi-gold)' : 'var(--maple-red)'};">
          ${tale.status === 'completed' ? '✓ Mastered' : '● Active Tale'}
        </span>
      </div>
      <div style="font-size:12px; color:var(--washi-dim); line-height:1.5;">${tale.desc}</div>
      <div style="font-size:11px; color:var(--bamboo-gold); margin-top:4px;">Legendary Boon: +${tale.rewardExp} EXP</div>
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
  document.getElementById('voiceToggleBtn').addEventListener('click', toggleVoiceSpeech);

  setupStanceTabs();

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
    '*The Guiding Wind sweeps gently down from the sacred peaks of Mount Jogaku, sending an endless drift of scarlet Japanese maple leaves tumbling across the stone lantern path.*\n\n*You are Jin Sakai. Behind you, the Golden Forest shimmers in the dying amber light of dusk. Yuna sits near the reflection pool, testing the edge of her dagger with watchful eyes.*\n\n**The island of Tsushima awaits your blade and your spirit.**',
    {
      outcome: 'Awakened at the Golden Forest reflection pool with the Sakai Katana drawn.',
      shift: 'Stance: Stone Stance (対剣) &bull; Guiding wind blowing North.'
    }
  );
});
