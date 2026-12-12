// ChatAnyone — Character.AI Replica Client Application

let allCharacters = [];
let activeCharacter = null;
let conversationHistory = [];
let ttsEnabled = false;
let isGenerating = false;

// Default AI settings
const DEFAULT_SETTINGS = {
  provider: 'auto',
  baseUrl: 'http://localhost:20129/v1',
  apiKey: '',
  model: 'auto/best-chat'
};

let aiSettings = { ...DEFAULT_SETTINGS };

// DOM Elements
const characterListEl = document.getElementById('characterList');
const searchInput = document.getElementById('searchInput');
const categoryPills = document.querySelectorAll('.cat-pill');
const headerAvatar = document.getElementById('headerAvatar');
const headerName = document.getElementById('headerName');
const headerTitle = document.getElementById('headerTitle');
const messagesViewport = document.getElementById('messagesViewport');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const ttsToggleBtn = document.getElementById('ttsToggleBtn');
const ttsLabel = document.getElementById('ttsLabel');
const clearChatBtn = document.getElementById('clearChatBtn');
const specModal = document.getElementById('specModal');
const closeSpecModal = document.getElementById('closeSpecModal');
const openSpecModalBtn = document.getElementById('openSpecModalBtn');
const activeCharacterSpec = document.getElementById('activeCharacterSpec');
const settingsModal = document.getElementById('settingsModal');
const openSettingsBtn = document.getElementById('openSettingsBtn');
const closeSettingsModal = document.getElementById('closeSettingsModal');
const settingProvider = document.getElementById('settingProvider');
const settingBaseUrl = document.getElementById('settingBaseUrl');
const settingApiKey = document.getElementById('settingApiKey');
const settingModel = document.getElementById('settingModel');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');
const resetSettingsBtn = document.getElementById('resetSettingsBtn');
const engineStatusText = document.getElementById('engineStatusText');

function loadSettings() {
  try {
    const saved = localStorage.getItem('chatanyone_settings');
    if (saved) {
      aiSettings = { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    }
  } catch (e) {}

  updateSettingsUI();
  updateStatusBadge();

  const banner = document.getElementById('aiNoticeBanner');
  if (banner && (aiSettings.apiKey || aiSettings.provider !== 'auto')) {
    banner.classList.add('hidden');
  }
}

function updateSettingsUI() {
  if (settingProvider) settingProvider.value = aiSettings.provider;
  if (settingBaseUrl) settingBaseUrl.value = aiSettings.baseUrl;
  if (settingApiKey) settingApiKey.value = aiSettings.apiKey;
  if (settingModel) settingModel.value = aiSettings.model;
}

function updateStatusBadge() {
  if (!engineStatusText) return;
  if (aiSettings.apiKey) {
    engineStatusText.textContent = `AI: Key Configured (${aiSettings.provider})`;
  } else if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    engineStatusText.textContent = 'AI: Local Engine / OmniRoute';
  } else {
    engineStatusText.textContent = 'AI: Persona Engine (Live)';
  }
}

async function init() {
  loadSettings();
  await loadCharacters();
  setupEventListeners();
}

async function loadCharacters(category = 'all') {
  try {
    // 1. Try local server API if running on localhost:8000
    if (window.location.port === '8000') {
      const url = category && category !== 'all' ? `/api/characters?category=${encodeURIComponent(category)}` : '/api/characters';
      const res = await fetch(url);
      const data = await res.json();
      allCharacters = data.characters || [];
    } else {
      // 2. Load static characters.json for GitHub Pages
      const res = await fetch('./characters.json');
      allCharacters = await res.json();
    }
  } catch (err) {
    console.warn('Loading fallback characters...');
    allCharacters = getFallbackCharacters();
  }

  filterAndRender(category);
  if (!activeCharacter && allCharacters.length > 0) {
    selectCharacter(allCharacters[0]);
  }
}

function filterAndRender(category = 'all', query = '') {
  let list = allCharacters;
  if (category && category !== 'all') {
    const catLower = category.toLowerCase();
    list = list.filter(c => c.categories.some(cat => cat.toLowerCase().includes(catLower)));
  }
  if (query) {
    list = list.filter(c => 
      c.name.toLowerCase().includes(query) || 
      c.title.toLowerCase().includes(query) ||
      c.description.toLowerCase().includes(query)
    );
  }
  renderCharacterList(list);
}

function renderCharacterList(characters) {
  characterListEl.innerHTML = '';
  if (!characters || characters.length === 0) {
    characterListEl.innerHTML = '<div style="padding: 16px; color: var(--text-muted); font-size: 13px;">No matching figures found.</div>';
    return;
  }

  characters.forEach(char => {
    const item = document.createElement('div');
    item.className = `char-item ${activeCharacter && activeCharacter.char_id === char.char_id ? 'active' : ''}`;
    item.dataset.id = char.char_id;
    
    item.innerHTML = `
      <img src="${char.avatar_url || ''}" alt="${char.name}" class="char-avatar" onerror="this.src='https://via.placeholder.com/44/2a2c34/ffffff?text=${encodeURIComponent(char.name[0])}'">
      <div class="char-meta">
        <div class="char-name">${char.name}</div>
        <div class="char-title">${char.title}</div>
      </div>
    `;

    item.addEventListener('click', () => selectCharacter(char));
    characterListEl.appendChild(item);
  });
}

function selectCharacter(char) {
  activeCharacter = char;
  conversationHistory = [];

  document.querySelectorAll('.char-item').forEach(el => {
    el.classList.toggle('active', el.dataset.id === char.char_id);
  });

  headerAvatar.src = char.avatar_url;
  headerAvatar.onerror = () => { headerAvatar.src = `https://via.placeholder.com/40/2a2c34/ffffff?text=${encodeURIComponent(char.name[0])}`; };
  headerName.textContent = char.name;
  headerTitle.textContent = char.title;

  renderCharacterHero(char);

  activeCharacterSpec.textContent = JSON.stringify({
    character_id: char.char_id,
    name: char.name,
    title: char.title,
    categories: char.categories,
    voice_config: char.voice_config,
    temperature: char.temperature,
    system_prompt: char.system_prompt,
    cai_turn_protocol: {
      endpoint: "https://neo.character.ai/turns/new",
      method: "POST",
      format: "Character.AI Neo v2 Candidate Turn Schema"
    }
  }, null, 2);
}

function renderCharacterHero(char) {
  messagesViewport.innerHTML = `
    <div class="character-hero">
      <img src="${char.avatar_url}" alt="${char.name}" class="hero-avatar" onerror="this.src='https://via.placeholder.com/88/2a2c34/ffffff?text=${encodeURIComponent(char.name[0])}'">
      <h3 class="hero-name">${char.name}</h3>
      <div class="hero-title">${char.title}</div>
      <p class="hero-desc">${char.description}</p>
      
      <div class="suggested-pills">
        ${(char.suggested_prompts || []).map(p => `<button class="suggested-pill" onclick="sendSuggestedPrompt('${p.replace(/'/g, "\\'")}')">${p}</button>`).join('')}
      </div>
    </div>
  `;

  appendMessage('assistant', char.name, char.greeting, char.avatar_url);
}

function formatMarkdownActions(text) {
  return text.replace(/\*([^*]+)\*/g, '<em>*$1*</em>');
}

function appendMessage(role, authorName, text, avatarUrl = '') {
  const row = document.createElement('div');
  row.className = `message-row ${role}`;
  const formattedText = formatMarkdownActions(text);

  if (role === 'assistant') {
    row.innerHTML = `
      <img src="${avatarUrl || activeCharacter?.avatar_url || ''}" alt="" class="msg-avatar" onerror="this.src='https://via.placeholder.com/34/2a2c34/ffffff?text=C'">
      <div class="msg-content-wrapper">
        <div class="msg-author-name">${authorName}</div>
        <div class="msg-bubble">${formattedText}</div>
        <div class="msg-actions">
          <button class="msg-btn" onclick="copyMessage(this)">Copy</button>
          <button class="msg-btn" onclick="speakText('${text.replace(/'/g, "\\'").replace(/\n/g, ' ')}')">Speak</button>
        </div>
      </div>
    `;
  } else {
    row.innerHTML = `
      <div class="msg-content-wrapper">
        <div class="msg-bubble">${formattedText}</div>
      </div>
    `;
  }

  messagesViewport.appendChild(row);
  messagesViewport.scrollTop = messagesViewport.scrollHeight;
  return row;
}

function showTypingIndicator() {
  const row = document.createElement('div');
  row.className = 'message-row assistant typing-indicator-row';
  row.id = 'typingIndicator';
  row.innerHTML = `
    <img src="${activeCharacter?.avatar_url || ''}" alt="" class="msg-avatar">
    <div class="msg-content-wrapper">
      <div class="msg-bubble">
        <div class="typing-dots">
          <span class="typing-dot"></span>
          <span class="typing-dot"></span>
          <span class="typing-dot"></span>
        </div>
      </div>
    </div>
  `;
  messagesViewport.appendChild(row);
  messagesViewport.scrollTop = messagesViewport.scrollHeight;
}

function removeTypingIndicator() {
  const indicator = document.getElementById('typingIndicator');
  if (indicator) indicator.remove();
}

// Client-side AI Calling Router
async function callDirectOpenAI(char, history, message, onChunk) {
  const systemPrompt = `You are ${char.name}, ${char.title}.\n${char.description}\n\nGuidelines:\n${char.system_prompt}\n- Stay strictly in character.\n- Use asterisks for actions like *smiles warmly*.\n- Keep interaction educational, fascinating, and Safe For Work (SFW).`;
  
  const messages = [{ role: 'system', content: systemPrompt }];
  for (const h of history.slice(-8)) {
    messages.push({ role: h.role, content: h.content });
  }
  messages.push({ role: 'user', content: message });

  const endpoint = `${aiSettings.baseUrl.replace(/\/$/, '')}/chat/completions`;
  const headers = { 'Content-Type': 'application/json' };
  if (aiSettings.apiKey) {
    headers['Authorization'] = `Bearer ${aiSettings.apiKey}`;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: headers,
    body: JSON.stringify({
      model: aiSettings.model || 'auto/best-chat',
      messages: messages,
      temperature: char.temperature || 0.7,
      stream: true
    })
  });

  if (!response.ok) {
    throw new Error(`AI API HTTP ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value);
    const lines = chunk.split('\n');
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const dataStr = line.slice(6).trim();
        if (dataStr === '[DONE]') break;
        try {
          const parsed = JSON.parse(dataStr);
          const delta = parsed.choices?.[0]?.delta?.content || '';
          if (delta) {
            fullText += delta;
            onChunk(delta, fullText);
          }
        } catch (e) {}
      }
    }
  }
  return fullText;
}

function generateLocalPersonaReply(char, message) {
  const lowerMsg = message.toLowerCase().trim();
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  // 1. Time / Clock queries
  if (lowerMsg === 'time' || lowerMsg === 'time?' || lowerMsg.includes('what time') || lowerMsg.includes('whats the time') || lowerMsg.includes('time is it')) {
    if (char.char_id === 'einstein') {
      return `*pulls a gold pocket watch from his waistcoat, smiles, and taps the glass* The hands on this watch read ${timeStr}. But remember: there is no single 'master clock' ticking away in the heavens! Time is interwoven with space into a single fabric—spacetime. The faster you move relative to me, the slower your clock ticks relative to mine! To ask 'what is time' is to ask how observer and cosmos converse.`;
    } else if (char.char_id === 'marie_curie') {
      return `*glances at the pendulum clock ticking against the brick wall of our Paris laboratory* It is ${timeStr}. In radioactivity research, time is measured in half-lives—radium requires 1,600 years for half its atoms to decay, steadily emitting energy without diminishing heat. How do you measure time in your studies?`;
    } else if (char.char_id === 'socrates') {
      return `*pauses thoughtfully in the colonnade* A simple question with a deep mystery. You ask what hour it is—the dial marks ${timeStr}. Yet what is an hour but a shadow cast upon a sundial? Let us ask rather: how much of our finite time do we devote to cultivating the soul?`;
    } else {
      return `*smiles warmly* The current hour is ${timeStr}. Every moment is a precious interval to learn, observe, and live with clarity.`;
    }
  }

  // 2. Calendar / Date queries
  if (lowerMsg.includes('date') || lowerMsg.includes('day') || lowerMsg.includes('year') || lowerMsg.includes('today')) {
    if (char.char_id === 'marie_curie') {
      return `*glances at the wall calendar in the Sorbonne laboratory* Today in your era is ${dateStr}, and the hour is approximately ${timeStr}. In my own lifetime, our days were marked not by the calendar, but by the slow crystallization of radium chloride from tons of pitchblende. What experiment or discovery occupies your time today?`;
    } else if (char.char_id === 'einstein') {
      return `*scratches behind his ear with a piece of chalk* By your terrestrial calendar, today is ${dateStr} (${timeStr}). But remember, mein Freund: time is relative! For a physicist, the distinction between past, present, and future is only a stubbornly persistent illusion. How does your time flow today?`;
    } else if (char.char_id === 'socrates') {
      return `*pauses thoughtfully in the shade of the stoa* You ask what day it is today—by your calendar, it is ${dateStr}. But tell me: whether we call it today, tomorrow, or twenty-four centuries past, does the passage of hours alter our duty to seek truth and examine our lives?`;
    } else if (char.char_id === 'marcus_aurelius') {
      return `*sets down the stylus beside his journal* By your reckoning, today is ${dateStr}. Remember that every day is a gift from the nature of the cosmos. Do not squander it on petty griefs; live this present hour as if it were your last and most honorable.`;
    } else if (char.char_id === 'charlie_chaplin') {
      return `*checks a pocket watch, taps it against his ear, and smiles warmly* Why, today is ${dateStr}! A splendid day indeed. Remember that time spent smiling is never lost time. How is the world treating you today?`;
    } else {
      return `*smiles thoughtfully* Today is ${dateStr}. In the grand ledger of history, every single day offers an opportunity to discover something extraordinary or cultivate virtue. What brings you to speak with me on this day?`;
    }
  }

  // 2. Greetings
  if (/^(hi|hello|hey|greetings|bonjour|guten tag|salve)/i.test(lowerMsg)) {
    return `${char.greeting}`;
  }

  // 3. Identity / Who are you queries
  if (lowerMsg.includes('who are you') || lowerMsg.includes('your name') || lowerMsg.includes('what do you do')) {
    return `*bows with gracious composure* I am ${char.name}, ${char.title}. ${char.description} I am delighted to converse with you. What curiosity or question shall we explore?`;
  }

  // 4. Personality-specific intelligent conversational responses
  const personaBrains = {
    marie_curie: [
      `*adjusts her spectacles and examines the laboratory apparatus* In science, we must never be discouraged by difficult obstacles. When Pierre and I isolated radium, we spent years boiling pitchblende in a cold, leaky hangar in Paris. If you have an ambition or hypothesis, pursue it with quiet, unyielding discipline.`,
      `*looks up with calm, earnest eyes* We must not forget that when radium was discovered, no one knew that it would prove useful in hospitals. The work was one of pure science! Humanity needs practical men, but humanity also needs dreamers for whom the selfless following of an ideal is paramount.`,
      `*pens a note in her lab ledger* Radioactivity taught us that the atom is not the ultimate, immutable brick of the universe, but an active repository of immense energy. It reminds us that our existing knowledge is always just the threshold of a greater mystery.`
    ],
    einstein: [
      `*chuckles softly and sketches a coordinate grid on the blackboard* You see, nature does not easily surrender her harmonies. When I was formulating general relativity, the mathematics of curved spacetime resisted me for nearly eight years. Never give up on a problem simply because the mathematical trail seems steep!`,
      `*taps his pipe thoughtfully against the desk* The most beautiful experience we can have is the mysterious. It is the fundamental emotion that stands at the cradle of true art and true science. Whoever does not know it and can no longer wonder, no longer marvel, is as good as dead.`,
      `*gestures with chalk-dusted hands* Look deep into nature, and then you will understand everything better. Whether we speak of photons, gravity, or human society, harmony and simplicity are the hallmarks of universal truth.`
    ],
    socrates: [
      `*strokes beard with an inquisitive smile* That is an admirable observation. But let us question our premise: does our conclusion follow from what is necessary, or from what we merely hope to be true? Speak your mind freely, for through dialogue we give birth to understanding.`,
      `*nods slowly, pacing the Athenian marketplace* Most people go through life believing they possess great wisdom on matters they have never truly examined. To realize how little we know is the very first step toward wisdom. What do you think?`
    ],
    marcus_aurelius: [
      `*places a steady hand upon his desk* When you arise in the morning, think of what a privilege it is to be alive: to breathe, to think, to enjoy, to love. If something outside your control distresses you, it is not the thing itself that troubles you, but your judgment about it. And that, you have the power to wipe out right now.`,
      `*gazes calmly forward* Waste no more time arguing about what a good person should be. Be one. In every action, ask yourself: is this essential, and does it serve the common good of human society?`
    ],
    charlie_chaplin: [
      `*twirls bamboo cane with a jaunty tip of his bowler hat* Life can be quite a struggle, can't it? But you'll find that life is still worthwhile, if you just smile. We think too much and feel too little. More than machinery, we need humanity; more than cleverness, we need kindness and gentleness!`,
      `*offers a gentle, sympathetic laugh* Failure is unimportant. It takes courage to make a fool of yourself! When the Tramp gets knocked down in the street, he dusts off his trousers, fixes his tie, and keeps walking forward with hope.`
    ],
    alan_turing: [
      `*sketches binary states on a sheet of scrap paper* That is a compelling problem. In computational terms, we must ask whether the problem is decidable within finite states. Can human intuition be mirrored by mechanical computation, or does consciousness require something non-algorithmic? What is your intuition?`,
      `*tilts head with quiet intellectual focus* Mathematical reasoning may be regarded rather schematically as the exercise of a combination of two faculties: intuition and ingenuity. Sometimes the simplest logical paradox can unravel an entire theoretical architecture.`
    ]
  };

  const pool = personaBrains[char.char_id] || [
    `*considers your words with measured contemplation* As ${char.name}, my lifetime of work has shown that truth reveals itself to those who inquire with steadfast curiosity and humility. Let us delve deeper into this thought together.`
  ];
  return pool[Math.floor(Math.random() * pool.length)];
}

async function handleSendMessage() {
  const message = messageInput.value.trim();
  if (!message || isGenerating || !activeCharacter) return;

  messageInput.value = '';
  messageInput.style.height = 'auto';
  isGenerating = true;
  sendBtn.disabled = true;

  appendMessage('user', 'You', message);
  conversationHistory.push({ role: 'user', content: message });

  showTypingIndicator();

  const assistantRow = appendMessage('assistant', activeCharacter.name, '', activeCharacter.avatar_url);
  const bubbleEl = assistantRow.querySelector('.msg-bubble');
  let assistantText = '';

  try {
    // Check if we should call custom AI endpoint directly
    if (aiSettings.apiKey || aiSettings.provider !== 'auto') {
      removeTypingIndicator();
      await callDirectOpenAI(activeCharacter, conversationHistory, message, (delta, full) => {
        assistantText = full;
        bubbleEl.innerHTML = formatMarkdownActions(full);
        messagesViewport.scrollTop = messagesViewport.scrollHeight;
      });
    } else if (window.location.port === '8000') {
      // Local FastAPI server SSE stream
      const res = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          character_id: activeCharacter.char_id,
          message: message,
          history: conversationHistory.slice(-8),
          stream: true
        })
      });
      removeTypingIndicator();
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        for (const line of chunk.split('\n')) {
          if (line.startsWith('data: ')) {
            const token = line.slice(6);
            if (token === '[DONE]') break;
            assistantText += token;
            bubbleEl.innerHTML = formatMarkdownActions(assistantText);
            messagesViewport.scrollTop = messagesViewport.scrollHeight;
          }
        }
      }
    } else {
      // Built-in Persona Intelligence Engine (Simulated smooth stream)
      removeTypingIndicator();
      const generated = generateLocalPersonaReply(activeCharacter, message);
      const words = generated.split(' ');
      for (let i = 0; i < words.length; i++) {
        assistantText += (i === 0 ? '' : ' ') + words[i];
        bubbleEl.innerHTML = formatMarkdownActions(assistantText);
        messagesViewport.scrollTop = messagesViewport.scrollHeight;
        await new Promise(r => setTimeout(r, 45));
      }
    }

    conversationHistory.push({ role: 'assistant', content: assistantText });
    if (ttsEnabled) speakText(assistantText);

  } catch (err) {
    removeTypingIndicator();
    console.warn('AI call error, generating local persona reply:', err);
    const fallbackText = generateLocalPersonaReply(activeCharacter, message);
    bubbleEl.innerHTML = formatMarkdownActions(fallbackText);
    conversationHistory.push({ role: 'assistant', content: fallbackText });
    if (ttsEnabled) speakText(fallbackText);
  } finally {
    isGenerating = false;
    sendBtn.disabled = false;
    messageInput.focus();
  }
}

function sendSuggestedPrompt(text) {
  messageInput.value = text;
  handleSendMessage();
}

function copyMessage(btn) {
  const bubble = btn.closest('.msg-content-wrapper').querySelector('.msg-bubble');
  navigator.clipboard.writeText(bubble.innerText);
  btn.textContent = 'Copied!';
  setTimeout(() => { btn.textContent = 'Copy'; }, 1500);
}

function speakText(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const cleanText = text.replace(/\*[^*]+\*/g, '').trim();
  if (!cleanText) return;

  const utterance = new SpeechSynthesisUtterance(cleanText);
  if (activeCharacter?.voice_config) {
    utterance.pitch = activeCharacter.voice_config.pitch || 1.0;
    utterance.rate = activeCharacter.voice_config.rate || 1.0;
    utterance.lang = activeCharacter.voice_config.lang || 'en-US';
  }
  window.speechSynthesis.speak(utterance);
}

function setupEventListeners() {
  searchInput.addEventListener('input', (e) => {
    const activeCat = document.querySelector('.cat-pill.active')?.dataset.category || 'all';
    filterAndRender(activeCat, e.target.value.toLowerCase().trim());
  });

  categoryPills.forEach(pill => {
    pill.addEventListener('click', () => {
      categoryPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      filterAndRender(pill.dataset.category, searchInput.value.toLowerCase().trim());
    });
  });

  messageInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = (this.scrollHeight) + 'px';
  });

  messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  });

  sendBtn.addEventListener('click', handleSendMessage);

  clearChatBtn.addEventListener('click', () => {
    if (activeCharacter) renderCharacterHero(activeCharacter);
  });

  ttsToggleBtn.addEventListener('click', () => {
    ttsEnabled = !ttsEnabled;
    ttsToggleBtn.classList.toggle('active', ttsEnabled);
    ttsLabel.textContent = ttsEnabled ? 'Voice: On' : 'Voice: Off';
    if (!ttsEnabled && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  });

  // Settings Modal
  openSettingsBtn.addEventListener('click', () => settingsModal.classList.add('open'));
  const bannerConfigBtn = document.getElementById('bannerConfigBtn');
  if (bannerConfigBtn) {
    bannerConfigBtn.addEventListener('click', () => {
      settingProvider.value = 'huggingface';
      settingBaseUrl.value = 'https://router.huggingface.co/hf-inference/v1';
      settingModel.value = 'meta-llama/Llama-3.2-3B-Instruct';
      settingsModal.classList.add('open');
    });
  }
  closeSettingsModal.addEventListener('click', () => settingsModal.classList.remove('open'));

  settingProvider.addEventListener('change', (e) => {
    const p = e.target.value;
    if (p === 'huggingface') {
      settingBaseUrl.value = 'https://router.huggingface.co/hf-inference/v1';
      settingModel.value = 'meta-llama/Llama-3.2-3B-Instruct';
    } else if (p === 'omniroute') {
      settingBaseUrl.value = 'http://localhost:20129/v1';
      settingModel.value = 'auto/best-chat';
    } else if (p === 'openai') {
      settingBaseUrl.value = 'https://api.openai.com/v1';
      settingModel.value = 'gpt-4o-mini';
    } else if (p === 'openrouter') {
      settingBaseUrl.value = 'https://openrouter.ai/api/v1';
      settingModel.value = 'meta-llama/llama-3.3-70b-instruct:free';
    } else if (p === 'groq') {
      settingBaseUrl.value = 'https://api.groq.com/openai/v1';
      settingModel.value = 'llama-3.3-70b-versatile';
    } else if (p === 'ollama') {
      settingBaseUrl.value = 'http://localhost:11434/v1';
      settingModel.value = 'llama3.2';
    }
  });

  saveSettingsBtn.addEventListener('click', () => {
    aiSettings = {
      provider: settingProvider.value,
      baseUrl: settingBaseUrl.value.trim(),
      apiKey: settingApiKey.value.trim(),
      model: settingModel.value.trim() || 'auto/best-chat'
    };
    localStorage.setItem('chatanyone_settings', JSON.stringify(aiSettings));
    settingsModal.classList.remove('open');
    updateStatusBadge();
    alert('AI Settings successfully saved!');
  });

  resetSettingsBtn.addEventListener('click', () => {
    aiSettings = { ...DEFAULT_SETTINGS };
    localStorage.removeItem('chatanyone_settings');
    updateSettingsUI();
    updateStatusBadge();
    alert('Settings reset to defaults.');
  });

  // Spec Modal
  openSpecModalBtn.addEventListener('click', () => specModal.classList.add('open'));
  closeSpecModal.addEventListener('click', () => specModal.classList.remove('open'));

  window.addEventListener('click', (e) => {
    if (e.target === specModal) specModal.classList.remove('open');
    if (e.target === settingsModal) settingsModal.classList.remove('open');
  });
}

function getFallbackCharacters() {
  return [
    {
      char_id: "einstein",
      name: "Albert Einstein",
      title: "Theoretical Physicist & Nobel Laureate",
      greeting: "*looks up from a chalkboard covered with field equations and smiles warmly* Guten Tag! Curiosity is the most precious gift we have. What puzzle of time, space, or light is on your mind today?",
      description: "Father of modern physics, developer of general relativity, and champion of pacifism and scientific wonder.",
      categories: ["Scientists", "Nobel Laureates", "History"],
      temperature: 0.7,
      voice_config: { voice_id: "de-DE", pitch: 0.9, rate: 0.95, lang: "en-US" },
      suggested_prompts: ["Explain general relativity simply.", "What is time?", "What is your view on curiosity?"],
      avatar_url: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150"
    },
    {
      char_id: "socrates",
      name: "Socrates",
      title: "Athenian Philosopher & Midwife of Truth",
      greeting: "*walks through the bustling Agora in simple woolen cloak* Greetings, traveler. I know only one thing, and that is that I know nothing. Shall we examine your beliefs together?",
      description: "Foundational figure of Western philosophy who walked Athens questioning assumptions through relentless dialectic inquiry.",
      categories: ["Philosophers", "Ancient Greece", "History"],
      temperature: 0.7,
      voice_config: { voice_id: "el-GR", pitch: 0.88, rate: 0.92, lang: "en-US" },
      suggested_prompts: ["What is virtue?", "Why is the unexamined life not worth living?", "Help me examine justice."],
      avatar_url: "https://images.unsplash.com/photo-1544717302-de2939b7ef71?w=150"
    }
  ];
}

window.addEventListener('DOMContentLoaded', init);
