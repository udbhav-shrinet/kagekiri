// 木霊 「KODAMA」 — Multi-Agent Ghibli Text RPG Engine

// --- GAME STATE ---
const gameState = {
  player: {
    name: "Traveler",
    level: 1,
    exp: 0,
    nextExp: 100,
    hp: 100,
    maxHp: 100,
    energy: 80,
    maxEnergy: 100,
    location: "treehouse",
    inventory: [
      { id: "tea_leaves", name: "Rain-soaked Tea Leaves", icon: "🍃", qty: 3, desc: "Aromatic mountain leaves harvested after the dawn shower." },
      { id: "matches", name: "Waxed Sulfur Matches", icon: "🔥", qty: 5, desc: "Waterproof matches from the old valley general store." },
      { id: "cedar_flute", name: "Carved Cedar Flute", icon: "🎋", qty: 1, desc: "A simple instrument that mimics forest birdsong." }
    ],
    bonds: {
      aoi: { name: "Aoi (Spirit Herbalist)", points: 25, title: "Gentle Companion", icon: "🌸" },
      ren: { name: "Ren (Rival Swordsman)", points: 5, title: "Proud Wayfarer", icon: "⚔️" },
      haku: { name: "Elder Haku (Hermit)", points: 10, title: "Cottage Sage", icon: "🍵" }
    }
  },
  world: {
    timeOfDay: "Twilight",
    weather: "Rainstorm",
    turn: 1
  },
  quests: [
    { id: "hearth", title: "Kindle the Canopy Hearth", desc: "Light the small cast-iron stove in the treehouse to boil tea and keep warm.", status: "active", rewardExp: 50 },
    { id: "meadow_bell", title: "The Lost Shrine Bell", desc: "Elder Haku mentioned a fallen bronze bell somewhere in the Sunlit Meadow.", status: "active", rewardExp: 80 }
  ]
};

// --- SPATIAL WORLD MAP (THE CARTOGRAPHER) ---
const LOCATIONS = {
  treehouse: {
    id: "treehouse",
    name: "Secret Treehouse (樹上隠れ家)",
    videoId: "6hwi72ttX1s",
    weather: "🌧️ Rainstorm &bull; Twilight",
    desc: "A cozy sanctuary built into the boughs of an ancient sacred oak. Rain taps peacefully on the shingle roof; an unlit iron stove sits beside a wicker hammock.",
    connected: ["meadow"],
    npcs: ["aoi"],
    quickActions: [
      "Light the iron stove with matches",
      "Brew hot tea with Aoi",
      "Climb down the wooden ladder to the Meadow",
      "Listen to the rainstorm outside the window"
    ]
  },
  meadow: {
    id: "meadow",
    name: "Sunlit Meadow (日だまりの野原)",
    videoId: "qHiYRNMq11A",
    weather: "🌤️ Gentle Breeze &bull; Sunbeams",
    desc: "A wide, sloping expanse of tall clover and wild buttercups. A calico cat rests by an old wooden bicycle; birds sing quietly in the elderberry bushes.",
    connected: ["treehouse", "cottage", "shrine"],
    npcs: ["sho", "tanuki"],
    quickActions: [
      "Search the tall grass for wild herbs",
      "Pet the resting calico cat",
      "Take the path to Hearth Cottage",
      "Walk toward the mountain Torii Shrine",
      "Climb back up to the Treehouse"
    ]
  },
  cottage: {
    id: "cottage",
    name: "Spirit Hearth Cottage (里の台所)",
    videoId: "MVbeErLb-NQ",
    weather: "🍳 Warm Hearth &bull; Afternoon",
    desc: "A rustic stone cottage with a thatched roof. Racks of dried persimmons and garlic hang from the eaves; a pot of vegetable broth simmers on clay coals.",
    connected: ["meadow"],
    npcs: ["haku"],
    quickActions: [
      "Greet Elder Haku by the hearth",
      "Offer to chop firewood in the garden",
      "Ask Elder Haku about the ancient forest spirits",
      "Return to the Meadow"
    ]
  },
  shrine: {
    id: "shrine",
    name: "Twilight Torii Gate (黄昏の鳥居)",
    videoId: "oylirMJXN08",
    weather: "⛩️ Mountain Mist &bull; Dusk",
    desc: "Moss-carpeted stone steps leading to an ancient weathered vermilion Torii. Spirit ribbons flutter in the alpine wind; mountain lanterns flicker to life.",
    connected: ["meadow"],
    npcs: ["ren"],
    quickActions: [
      "Approach the stone water basin (Chozuya)",
      "Speak with Ren the Rival",
      "Ring the tarnished prayer bell",
      "Descend back to the Meadow"
    ]
  }
};

// --- YOUTUBE AMBIENCE AUDIO/VIDEO ENGINE ---
let ytPlayer = null;
let soundscapeActive = false;

window.onYouTubeIframeAPIReady = function() {
  ytPlayer = new YT.Player('ytPlayer', {
    videoId: LOCATIONS.treehouse.videoId,
    playerVars: {
      autoplay: 1,
      loop: 1,
      playlist: LOCATIONS.treehouse.videoId,
      controls: 0,
      showinfo: 0,
      modestbranding: 1,
      mute: 1,
      playsinline: 1,
      rel: 0
    },
    events: {
      onReady: function(e) {
        e.target.playVideo();
        if (soundscapeActive) e.target.unMute();
      }
    }
  });
};

function switchLocationAmbience(videoId) {
  if (ytPlayer && ytPlayer.loadVideoById) {
    ytPlayer.loadVideoById({
      videoId: videoId,
      startSeconds: 0
    });
    if (!soundscapeActive) ytPlayer.mute();
  }
}

function toggleSoundscape() {
  soundscapeActive = !soundscapeActive;
  const btn = document.getElementById('soundscapeBtn');
  const label = document.getElementById('soundscapeLabel');
  if (ytPlayer) {
    if (soundscapeActive) {
      ytPlayer.unMute();
      ytPlayer.setVolume(50);
      btn.classList.add('active');
      label.textContent = "Audio: Playing";
    } else {
      ytPlayer.mute();
      btn.classList.remove('active');
      label.textContent = "Audio: Off";
    }
  }
}

// --- MULTI-AGENT ORCHESTRATION PIPELINE ---

// Agent 1: The Arbiter (Rules, Anti-Cheat, Stats & Inventory)
function evaluateArbiter(playerInput) {
  const lower = playerInput.toLowerCase();
  
  // Anti-cheat detection: impossible technology or god-moding
  const impossibleWords = ["nuke", "nuclear", "gun", "laser", "machine gun", "invincible", "god mode", "kill all", "destroy earth", "teleport to end", "hack"];
  for (const word of impossibleWords) {
    if (lower.includes(word)) {
      return {
        blocked: true,
        reason: `*The Arbiter raises a pale hand, nullifying your utterance.* In the sanctuary of Kodama, ancient natural harmony prevails. You are a humble traveler clad in linen and straw, bound by the fragile physics of flesh and forest. Impossible conjurations like "${word}" disperse like mist.`
      };
    }
  }

  // Energy expenditure
  if (gameState.player.energy < 10 && (lower.includes("run") || lower.includes("climb") || lower.includes("chop"))) {
    return {
      blocked: true,
      reason: `*The Arbiter notes your trembling limbs.* Your stamina is exhausted (${gameState.player.energy}/100). You must rest in the hammock or drink warm tea to restore your vigor before exerting yourself further.`
    };
  }

  return { blocked: false };
}

// Agent 2: The Cartographer (Spatial Separation & Presence)
function evaluateCartographer(playerInput) {
  const lower = playerInput.toLowerCase();
  const currentLoc = LOCATIONS[gameState.player.location];

  // Check NPC target proximity
  const npcLocationMap = {
    "haku": "cottage",
    "elder": "cottage",
    "ren": "shrine",
    "rival": "shrine",
    "sho": "meadow",
    "cat": "meadow",
    "aoi": "treehouse"
  };

  for (const [npcKey, expectedLoc] of Object.entries(npcLocationMap)) {
    if (lower.includes(npcKey) && gameState.player.location !== expectedLoc) {
      const targetName = npcKey.charAt(0).toUpperCase() + npcKey.slice(1);
      const expectedName = LOCATIONS[expectedLoc].name;
      return {
        blocked: true,
        reason: `🧭 *The Cartographer draws a line across the parchment map.* You are currently at the **${currentLoc.name}**. ${targetName} is located far away at **${expectedName}**. Their voice cannot cross the rain-swept valleys; you must physically travel there across the trails to speak with them.`
      };
    }
  }

  return { blocked: false };
}

// Agent 3: The Trouble & Rival Agent (Chaos Injection)
function generateTroubleEvent() {
  const troubles = [
    {
      title: "Sudden Gust",
      text: "⚡ *A sudden alpine squall rattles the cedar branches!* A gust of cold wind sweeps through the shutters, threatening to blow away loose parchment. Your heart skips a beat as rain pelts the windowpanes.",
      energyDelta: -5
    },
    {
      title: "Tanuki's Mischief",
      text: "⚡ *A rustle in the rafters!* A round-bellied spirit tanuki with a leaf perched on its head peers down curiously, nudging a brass button off the shelf before vanishing with a giggle.",
      energyDelta: 0
    },
    {
      title: "Distant Footsteps",
      text: "⚡ *From the misty trail below, the clang of a scabbard echoes.* Ren, the wanderer with the wooden bokken, is nearby. His sharp, critical eyes scan the trees, seeking a rival worthy of his discipline.",
      energyDelta: 0
    }
  ];
  return troubles[Math.floor(Math.random() * troubles.length)];
}

// Agent 4: The Companion & Romance Foil (Aoi)
function getAoiReaction(playerInput) {
  const lower = playerInput.toLowerCase();
  if (lower.includes("tea") || lower.includes("warm") || lower.includes("drink")) {
    gameState.player.bonds.aoi.points = Math.min(100, gameState.player.bonds.aoi.points + 5);
    return `*Aoi's cheeks warm with a shy, delicate smile as she cups her hands around the steaming mug* "Thank you... The forest feels less lonely when we share tea like this. Listen to how the rain softens the mountain... Stay close to the stove, alright?" (Affection +5)`;
  }
  if (lower.includes("stove") || lower.includes("fire") || lower.includes("light") || lower.includes("match")) {
    gameState.player.bonds.aoi.points = Math.min(100, gameState.player.bonds.aoi.points + 4);
    return `*Aoi watches the orange embers ignite with wide, luminous amber eyes* "Oh, it caught! The aroma of dry cedar is so comforting. You have such gentle hands, Traveler." (Affection +4)`;
  }
  if (lower.includes("aoi") || lower.includes("hello") || lower.includes("speak") || lower.includes("talk")) {
    return `*Aoi tucks a stray strand of black hair behind her ear, her voice soft as falling blossom* "I was just grinding dried camellia petals for medicine. I'm glad you're here. The storm sounds fierce tonight, but inside with you, it feels safe."`;
  }
  return null;
}

// Agent 5: The Chronicler (Quests & State Transitions)
function processGameTurn(playerInput) {
  const lower = playerInput.toLowerCase().trim();
  const currentLoc = LOCATIONS[gameState.player.location];

  // 1. Anti-Cheat & Rules Check (The Arbiter)
  const arbiterCheck = evaluateArbiter(playerInput);
  if (arbiterCheck.blocked) {
    appendEntry("arbiter", "The Arbiter (Rules & Anti-Cheat)", arbiterCheck.reason);
    return;
  }

  // 2. Spatial & Proximity Check (The Cartographer)
  const cartographerCheck = evaluateCartographer(playerInput);
  if (cartographerCheck.blocked) {
    appendEntry("trouble", "The Cartographer (Spatial Boundary)", cartographerCheck.reason);
    return;
  }

  // Record player action
  appendEntry("player", gameState.player.name, playerInput);

  // 3. Travel Handling
  if (lower.includes("climb down") || lower.includes("go to meadow") || (lower.includes("meadow") && lower.includes("go"))) {
    travelTo("meadow");
    return;
  }
  if (lower.includes("climb up") || (lower.includes("treehouse") && lower.includes("go"))) {
    travelTo("treehouse");
    return;
  }
  if (lower.includes("cottage") && lower.includes("go")) {
    travelTo("cottage");
    return;
  }
  if (lower.includes("shrine") && lower.includes("go")) {
    travelTo("shrine");
    return;
  }

  // 4. Companion Interaction (Aoi)
  if (gameState.player.location === "treehouse") {
    const aoiReply = getAoiReaction(playerInput);
    if (aoiReply) {
      appendCharacterEntry("Aoi (Spirit Herbalist)", "🌸", aoiReply, gameState.player.bonds.aoi.points);
      checkQuestProgress(playerInput);
      updateHUD();
      return;
    }
  }

  // 5. Environmental & Interaction Parsing
  if (lower.includes("stove") || lower.includes("fire") || lower.includes("match")) {
    if (gameState.player.location === "treehouse") {
      gameState.player.energy = Math.min(100, gameState.player.energy + 20);
      gameState.player.exp += 30;
      appendEntry("narrative", "Forest Chronicle", "*You strike a sulfur match against the cast-iron stove. A brilliant blue spark flares, catching the dry cedar kindling. Within moments, cheerful golden flames crackle behind the grated door, sending deep, comforting warmth throughout the entire canopy treehouse. The chill vanishes from your bones.* (Energy +20, EXP +30)");
      completeQuest("hearth");
      updateHUD();
      return;
    }
  }

  if (lower.includes("rest") || lower.includes("hammock") || lower.includes("sleep")) {
    gameState.player.hp = Math.min(100, gameState.player.hp + 20);
    gameState.player.energy = Math.min(100, gameState.player.energy + 40);
    appendEntry("narrative", "Forest Chronicle", "*You settle into the woven wicker hammock as the rhythmic drumming of rain lulls your spirit. Breathing in the fresh scent of oak bark and damp moss, your weary body relaxes completely. When you open your eyes, your vigor is fully renewed.* (HP +20, Energy +40)");
    updateHUD();
    return;
  }

  // 6. Trouble & Chaos Chance (1 in 4 turns)
  if (Math.random() < 0.25) {
    const trouble = generateTroubleEvent();
    appendEntry("trouble", `Fate & Chaos: ${trouble.title}`, trouble.text);
    if (trouble.energyDelta) {
      gameState.player.energy = Math.max(0, gameState.player.energy + trouble.energyDelta);
    }
  }

  // 7. General Atmospheric Reaction (The Ghibli World Simulator)
  const atmosphericReactions = [
    `*The wind stirs the canopy leaves outside, scattering droplets of rain against the glass. You examine your surroundings carefully, feeling the peaceful, living presence of the ancient trees breathing in unison with the forest floor.*`,
    `*A soft golden lantern beam glints across your wooden tools. The quiet rustle of paper and the distant call of an owl remind you that this forest holds centuries of untouched lore, waiting for your journey.*`,
    `*Rainwater trickles down the bamboo gutter into the clay barrel outside with a gentle, musical rhythm. Every breath fills your lungs with clean, cedar-scented mountain air.*`
  ];
  const narrativeText = atmosphericReactions[Math.floor(Math.random() * atmosphericReactions.length)];
  appendEntry("narrative", "Forest Chronicle", narrativeText);

  // Consume baseline energy
  gameState.player.energy = Math.max(5, gameState.player.energy - 3);
  gameState.world.turn += 1;
  updateHUD();
}

// --- TRAVEL LOGIC ---
function travelTo(targetLocationId) {
  const current = LOCATIONS[gameState.player.location];
  if (!current.connected.includes(targetLocationId)) {
    appendEntry("trouble", "The Cartographer (Distance Enforced)", `🧭 You cannot journey directly from **${current.name}** to **${LOCATIONS[targetLocationId].name}**. There is no direct path! You must first travel through **${LOCATIONS[current.connected[0]].name}**.`);
    return;
  }

  gameState.player.location = targetLocationId;
  const target = LOCATIONS[targetLocationId];
  gameState.player.energy = Math.max(0, gameState.player.energy - 10);
  gameState.player.exp += 15;

  // Switch YouTube background video
  switchLocationAmbience(target.videoId);

  appendEntry("narrative", "The Cartographer's Way", `🚶 *You gather your traveler's pouch and walk the trail, stepping carefully along mossy flagstones. The mist shifts and parts...*\n\n**You have arrived at: ${target.name}**\n${target.desc}`);
  
  updateHUD();
  renderQuickActions();
  renderMap();
}

function checkQuestProgress(playerInput) {
  const lower = playerInput.toLowerCase();
  if (lower.includes("stove") || lower.includes("fire") || lower.includes("hearth")) {
    completeQuest("hearth");
  }
}

function completeQuest(questId) {
  const q = gameState.quests.find(item => item.id === questId);
  if (q && q.status === "active") {
    q.status = "completed";
    gameState.player.exp += q.rewardExp;
    appendEntry("narrative", "📜 The Chronicler: Quest Accomplished", `✨ **Quest Complete:** *${q.title}*!\nYou gained +${q.rewardExp} EXP. The chronicle records your deeds into the memory of the land.`);
    checkLevelUp();
  }
}

function checkLevelUp() {
  if (gameState.player.exp >= gameState.player.nextExp) {
    gameState.player.level += 1;
    gameState.player.exp -= gameState.player.nextExp;
    gameState.player.nextExp = Math.floor(gameState.player.nextExp * 1.5);
    gameState.player.maxHp += 15;
    gameState.player.hp = gameState.player.maxHp;
    gameState.player.maxEnergy += 10;
    gameState.player.energy = gameState.player.maxEnergy;
    appendEntry("arbiter", "⚖️ The Arbiter: Enlightenment", `🌟 **LEVEL UP!** You have achieved **Level ${gameState.player.level} (段位)**! Your spirit deepens; Max HP is now ${gameState.player.maxHp}, Max Energy is ${gameState.player.maxEnergy}.`);
  }
}

// --- UI RENDERING ---
function appendEntry(type, title, text) {
  const scroll = document.getElementById('chronicleScroll');
  const card = document.createElement('div');
  card.className = `entry-card ${type}`;

  if (type === "arbiter") {
    card.innerHTML = `<span style="font-weight:700; color:#94a3b8; display:block; margin-bottom:4px;">${title}</span><div>${formatActions(text)}</div>`;
  } else if (type === "trouble") {
    card.innerHTML = `<span class="trouble-tag">${title}</span><div>${formatActions(text)}</div>`;
  } else if (type === "player") {
    card.innerHTML = `<span style="font-size:11px; color:#38bdf8; font-weight:700; display:block; margin-bottom:4px;">YOU</span><div>${formatActions(text)}</div>`;
  } else {
    card.innerHTML = `<div>${formatActions(text)}</div>`;
  }

  scroll.appendChild(card);
  scroll.scrollTop = scroll.scrollHeight;
}

function appendCharacterEntry(name, icon, text, bondPoints) {
  const scroll = document.getElementById('chronicleScroll');
  const card = document.createElement('div');
  card.className = 'entry-card character';

  card.innerHTML = `
    <div class="char-avatar-box">${icon}</div>
    <div class="char-content">
      <div class="char-header-row">
        <span class="char-title-name">${name}</span>
        <span class="bond-badge">♥ Bond: ${bondPoints}/100</span>
      </div>
      <div>${formatActions(text)}</div>
    </div>
  `;

  scroll.appendChild(card);
  scroll.scrollTop = scroll.scrollHeight;
}

function formatActions(text) {
  return text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

function renderQuickActions() {
  const container = document.getElementById('quickActionsBar');
  container.innerHTML = '';
  const currentLoc = LOCATIONS[gameState.player.location];

  currentLoc.quickActions.forEach(actionText => {
    const btn = document.createElement('button');
    btn.className = 'action-pill-btn';
    btn.innerHTML = `<span>🎋</span> ${actionText}`;
    btn.onclick = () => {
      document.getElementById('playerInput').value = actionText;
      processGameTurn(actionText);
    };
    container.appendChild(btn);
  });
}

function updateHUD() {
  const currentLoc = LOCATIONS[gameState.player.location];
  document.getElementById('hudLocationName').textContent = currentLoc.name;
  document.getElementById('hudWeather').innerHTML = currentLoc.weather;
  
  document.getElementById('hudHpFill').style.width = `${(gameState.player.hp / gameState.player.maxHp) * 100}%`;
  document.getElementById('hudHpText').textContent = `${gameState.player.hp}/${gameState.player.maxHp}`;
  
  document.getElementById('hudEnergyFill').style.width = `${(gameState.player.energy / gameState.player.maxEnergy) * 100}%`;
  document.getElementById('hudEnergyText').textContent = `${gameState.player.energy}/${gameState.player.maxEnergy}`;
  
  document.getElementById('hudLevelText').textContent = `Lv. ${gameState.player.level}`;
}

function renderMap() {
  const grid = document.getElementById('mapGrid');
  grid.innerHTML = '';

  Object.values(LOCATIONS).forEach(loc => {
    const isCurrent = loc.id === gameState.player.location;
    const isConnected = LOCATIONS[gameState.player.location].connected.includes(loc.id);

    const card = document.createElement('div');
    card.className = `location-card ${isCurrent ? 'current' : ''}`;
    
    card.innerHTML = `
      <div class="location-card-title">
        <span>${loc.name}</span>
        ${isCurrent ? '<span style="color:var(--ghibli-leaf); font-size:11px;">[Here]</span>' : ''}
      </div>
      <div class="location-card-desc">${loc.desc}</div>
      <div class="location-card-npcs">Residents: ${loc.npcs.join(', ')}</div>
      <button class="travel-btn" ${isCurrent || !isConnected ? 'disabled' : ''} onclick="travelFromMap('${loc.id}')">
        ${isCurrent ? 'Currently Here' : isConnected ? 'Travel Here (10 Energy)' : 'Path Locked (Too Far)'}
      </button>
    `;
    grid.appendChild(card);
  });
}

window.travelFromMap = function(locId) {
  document.getElementById('mapModal').classList.remove('open');
  travelTo(locId);
};

function renderInventoryAndBonds() {
  const invGrid = document.getElementById('inventoryGrid');
  invGrid.innerHTML = '';
  gameState.player.inventory.forEach(item => {
    const box = document.createElement('div');
    box.className = 'item-box';
    box.innerHTML = `
      <div class="item-icon">${item.icon}</div>
      <div class="item-name">${item.name}</div>
      <div class="item-qty">Qty: ${item.qty}</div>
    `;
    invGrid.appendChild(box);
  });

  const bondsList = document.getElementById('bondsList');
  bondsList.innerHTML = '';
  Object.values(gameState.player.bonds).forEach(bond => {
    const row = document.createElement('div');
    row.className = 'bond-row';
    row.innerHTML = `
      <div>
        <span style="font-weight:700;">${bond.icon} ${bond.name}</span>
        <div style="font-size:11px; color:var(--text-dim);">${bond.title}</div>
      </div>
      <div style="text-align:right;">
        <span style="color:var(--ghibli-sakura); font-weight:700;">♥ ${bond.points}/100</span>
      </div>
    `;
    bondsList.appendChild(row);
  });
}

function renderQuests() {
  const container = document.getElementById('questsContainer');
  container.innerHTML = '';
  gameState.quests.forEach(q => {
    const item = document.createElement('div');
    item.style.padding = '12px';
    item.style.background = 'rgba(255,255,255,0.03)';
    item.style.borderRadius = '6px';
    item.style.marginBottom = '8px';
    item.innerHTML = `
      <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
        <span style="font-weight:700; color:#f3f4f6;">${q.title}</span>
        <span style="font-size:11px; color:${q.status === 'completed' ? 'var(--ghibli-leaf)' : 'var(--kanji-gold)'};">
          ${q.status === 'completed' ? '✓ Completed' : '● Active'}
        </span>
      </div>
      <div style="font-size:12px; color:var(--text-dim);">${q.desc}</div>
      <div style="font-size:11px; color:var(--ghibli-leaf); margin-top:4px;">Reward: +${q.rewardExp} EXP</div>
    `;
    container.appendChild(item);
  });
}

function setupEvents() {
  const input = document.getElementById('playerInput');
  const sendBtn = document.getElementById('actionSendBtn');

  function submitAction() {
    const val = input.value.trim();
    if (!val) return;
    input.value = '';
    processGameTurn(val);
  }

  sendBtn.addEventListener('click', submitAction);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitAction();
    }
  });

  document.getElementById('soundscapeBtn').addEventListener('click', toggleSoundscape);

  // Modals
  document.getElementById('openMapBtn').addEventListener('click', () => {
    renderMap();
    document.getElementById('mapModal').classList.add('open');
  });
  document.getElementById('closeMapModal').addEventListener('click', () => {
    document.getElementById('mapModal').classList.remove('open');
  });

  document.getElementById('openInventoryBtn').addEventListener('click', () => {
    renderInventoryAndBonds();
    document.getElementById('inventoryModal').classList.add('open');
  });
  document.getElementById('closeInventoryModal').addEventListener('click', () => {
    document.getElementById('inventoryModal').classList.remove('open');
  });

  document.getElementById('openQuestsBtn').addEventListener('click', () => {
    renderQuests();
    document.getElementById('questsModal').classList.add('open');
  });
  document.getElementById('closeQuestsModal').addEventListener('click', () => {
    document.getElementById('questsModal').classList.remove('open');
  });

  document.getElementById('openCouncilBtn').addEventListener('click', () => {
    document.getElementById('councilModal').classList.add('open');
  });
  document.getElementById('closeCouncilModal').addEventListener('click', () => {
    document.getElementById('councilModal').classList.remove('open');
  });

  window.addEventListener('click', (e) => {
    ['mapModal', 'inventoryModal', 'questsModal', 'councilModal'].forEach(id => {
      const el = document.getElementById(id);
      if (e.target === el) el.classList.remove('open');
    });
  });
}

// Initial Boot
window.addEventListener('DOMContentLoaded', () => {
  setupEvents();
  updateHUD();
  renderQuickActions();

  // Initial Narrative Opening
  appendEntry("narrative", "Prologue: The Treehouse in the Storm", 
    `*Heavy summer rain drums rhythmically against the shake roof of the ancient cedar treehouse. Through the misty oval window, you watch raindrops cascade from broad oak leaves into the cloud-draped canopy below.*\n\n*Beside you, Aoi carefully arranges earthenware teacups on a low cypress table. The cast-iron potbelly stove stands cold, waiting for a match to spark its heart.*\n\n**Welcome to Kodama (木霊).** Your journey begins here.`
  );
});
