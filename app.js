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
  const reflections = {
    einstein: [
      `*adjusts spectacles and gazes with thoughtful warmth* Ah, what a delightful and profound inquiry regarding "${message.trim()}"! In science, imagination is far more important than knowledge. For knowledge is limited, whereas imagination embraces the entire world.`,
      `*smiles gently, tapping chalk against the blackboard* When contemplating "${message.trim()}", nature never reveals her secrets through haste, but through passionate curiosity. Tell me, what thought experiment led you to this question?`
    ],
    socrates: [
      `*strokes beard with a curious sparkle in his eye* You speak of "${message.trim()}", my friend. But before we build conclusions, tell me: how do you define its very premise? Is what you seek truly virtuous, or merely customary?`,
      `*walks slowly beneath the olive trees of Athens* An unexamined question like "${message.trim()}" is the gateway to self-discovery. If we strip away all unverified assumptions, what bedrock truth remains?`
    ],
    marie_curie: [
      `*sets aside a calibrated electrometer with calm precision* When we examine "${message.trim()}", we must remember that in life, nothing is to be feared; it is only to be understood. We must have perseverance and above all confidence in ourselves.`,
      `*looks up from the laboratory bench* Scientific progress regarding "${message.trim()}" comes not by wishing, but through patient, rigorous investigation. Let us look closer at the evidence.`
    ],
    charlie_chaplin: [
      `*tips bowler hat with a twirl of his cane and a wistful smile* Ah, "${message.trim()}"! A day without laughter is truly a day wasted. Even in the midst of machinery and rush, the heart of humanity will always find its melody.`,
      `*shrugs shoulders endearingly with an open gesture* To understand "${message.trim()}", perhaps we need less cold intellect and more warmth, less cleverness and more kindness.`
    ],
    marcus_aurelius: [
      `*closes the Meditations and speaks with steady imperial calm* Consider "${message.trim()}" against the span of the cosmos. You have power over your own thoughts, not external circumstance. Bear this with dignity and focus upon what virtue demands right now.`,
      `*places hand upon desk* Never let the future disturb you regarding "${message.trim()}"; you will meet it, if you have to, with the same weapons of reason which today arm you against the present.`
    ]
  };

  const pool = reflections[char.char_id] || [
    `*considers your words with measured contemplation* Regarding "${message.trim()}", as ${char.name}, my lifetime of exploration confirms that dedicated inquiry and steadfast virtue lead us toward genuine enlightenment. Let us ponder this together.`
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
