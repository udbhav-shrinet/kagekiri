// 影切 「KAGEKIRI」 — 100% Direct AI Powered Samurai Game

let conversationHistory = [];
let soundOn = false;
let audioCtx = null;
let isCallingAI = false;

// Default API settings (stored in localStorage)
const API_CONFIG = {
  baseUrl: localStorage.getItem('kagekiri_api_url') || '',
  apiKey: localStorage.getItem('kagekiri_api_key') || '',
  model: localStorage.getItem('kagekiri_model') || 'meta-llama/Llama-3.2-3B-Instruct'
};

// --- GENTLE LEAF PARTICLES ---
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
  constructor() { this.reset(); }
  reset() {
    this.x = Math.random() * (canvas.width + 100) - 50;
    this.y = -20 - Math.random() * 80;
    this.size = 8 + Math.random() * 10;
    this.speedX = 0.8 + Math.random() * 1.5;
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
  if (!document.hidden) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let l of leaves) {
      l.update();
      l.draw();
    }
  }
  requestAnimationFrame(animate);
}
animate();

// --- JAPANESE LOFI MUSIC ENGINE ---
let lofiActive = false;

function toggleLofiMusic() {
  const audio = document.getElementById('lofiAudio');
  const btn = document.getElementById('lofiBtn');
  if (!audio) return;

  lofiActive = !lofiActive;
  if (lofiActive) {
    audio.volume = 0.35; // gentle, non-intrusive background volume
    audio.play().catch(e => console.warn('Audio play restricted:', e));
    btn.classList.add('active');
    btn.textContent = '♫ Lofi: Playing';
  } else {
    audio.pause();
    btn.classList.remove('active');
    btn.textContent = '♫ Lofi: Off';
  }
}

// --- MINIMAL SOUNDSCAPE (WEB AUDIO) ---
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

// --- 100% DIRECT AI GENERATION (ZERO HARDCODING) ---
async function sendActionToAI(playerInput) {
  if (isCallingAI) return;
  const input = playerInput.trim();
  if (!input) return;

  appendEntry('player-action', `❯ ${input}`);
  conversationHistory.push({ role: 'user', content: input });

  isCallingAI = true;
  const sendBtn = document.getElementById('sendBtn');
  sendBtn.disabled = true;

  // Show live thinking indicator
  const indicator = appendEntry('narrative', `*The Guiding Wind carries your intent across the mountain...*`);

  try {
    let aiResponseText = "";

    // 1. If running on local server (localhost:8000), use real OmniRoute backend
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          character_id: 'kagekiri',
          message: input,
          history: conversationHistory.slice(-8)
        })
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      aiResponseText = data.message;
    }
    // 2. If running on GitHub Pages and user configured an AI key
    else if (API_CONFIG.apiKey) {
      const endpoint = `${(API_CONFIG.baseUrl || 'https://router.huggingface.co/hf-inference/v1').replace(/\/$/, '')}/chat/completions`;
      const systemPrompt = "You are the Guiding Wind (導く風) and the Multi-Agent Council of Kagekiri (影切). You narrate the interactive journey of the masterless shadow-wanderer. Acknowledge and physically describe the player performing the exact deed. Enforce spatial distance, samurai physics, and companion reactions (Yuna). Write in poetic, cinematic Japanese samurai prose. End every turn with: [結末 OUTCOME]: <consequence>";

      const messages = [{ role: 'system', content: systemPrompt }];
      for (const h of conversationHistory.slice(-8)) {
        messages.push({ role: h.role, content: h.content });
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${API_CONFIG.apiKey}`
        },
        body: JSON.stringify({
          model: API_CONFIG.model || 'meta-llama/Llama-3.2-3B-Instruct',
          messages: messages,
          temperature: 0.75,
          max_tokens: 450
        })
      });

      if (!res.ok) throw new Error(`AI API HTTP ${res.status}`);
      const data = await res.json();
      aiResponseText = data.choices[0].message.content;
    }
    // 3. If on GitHub Pages without key, prompt user directly (NO fake hardcoded responses!)
    else {
      indicator.remove();
      promptApiKeySetup(input);
      isCallingAI = false;
      sendBtn.disabled = false;
      return;
    }

    indicator.remove();

    // Parse out [結末 OUTCOME] if present
    let narrative = aiResponseText;
    let outcome = null;
    const outcomeMatch = aiResponseText.match(/\[結末 OUTCOME\]:\s*(.*)/i);
    if (outcomeMatch) {
      outcome = outcomeMatch[1].trim();
      narrative = aiResponseText.replace(/\[結末 OUTCOME\]:\s*.*$/i, '').trim();
    }

    appendEntry('narrative', narrative, outcome);
    conversationHistory.push({ role: 'assistant', content: aiResponseText });
    playFluteTone();

  } catch (err) {
    indicator.remove();
    console.error('AI call error:', err);
    appendEntry('narrative', `*The storm wind falters (${err.message}). If connecting locally, ensure python app.py is running. If on GitHub Pages, enter your free Hugging Face token.*`);
  } finally {
    isCallingAI = false;
    sendBtn.disabled = false;
    document.getElementById('actionInput').focus();
  }
}

function promptApiKeySetup(lastInput) {
  const container = document.getElementById('chronicle');
  const div = document.createElement('div');
  div.className = 'zen-entry narrative';
  div.style.borderLeftColor = 'var(--zen-gold)';

  div.innerHTML = `
    <div>
      <em>*The Guiding Wind awaits the breath of the AI model.*</em><br><br>
      To receive <strong>100% real, dynamic AI responses</strong> with zero hardcoded scripts on GitHub Pages, connect your free AI token:<br>
      <div style="margin-top: 12px; display: flex; gap: 8px;">
        <input type="password" id="promptKeyInput" placeholder="Paste free Hugging Face token (hf_...) or OpenAI key" style="flex:1; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.15); padding:6px 10px; color:#fff; font-family:inherit; font-size:13px; outline:none;">
        <button id="promptSaveKeyBtn" style="background:var(--zen-red); border:none; color:#fff; padding:6px 14px; font-family:inherit; cursor:pointer; font-size:13px;">Save</button>
      </div>
      <div style="font-size:11px; color:var(--zen-dim); margin-top:6px;">
        Get a 100% free token in 15 seconds at <a href="https://huggingface.co/settings/tokens" target="_blank" style="color:var(--zen-gold);">huggingface.co/settings/tokens</a>. Or run <code>python app.py</code> locally on <a href="http://localhost:8000" style="color:var(--zen-gold);">http://localhost:8000</a> (already connected to OmniRoute).
      </div>
    </div>
  `;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;

  document.getElementById('promptSaveKeyBtn').addEventListener('click', () => {
    const val = document.getElementById('promptKeyInput').value.trim();
    if (val) {
      API_CONFIG.apiKey = val;
      API_CONFIG.baseUrl = val.startsWith('hf_') ? 'https://router.huggingface.co/hf-inference/v1' : 'https://api.openai.com/v1';
      API_CONFIG.model = val.startsWith('hf_') ? 'meta-llama/Llama-3.2-3B-Instruct' : 'gpt-4o-mini';
      localStorage.setItem('kagekiri_api_key', API_CONFIG.apiKey);
      localStorage.setItem('kagekiri_api_url', API_CONFIG.baseUrl);
      localStorage.setItem('kagekiri_model', API_CONFIG.model);
      div.remove();
      sendActionToAI(lastInput);
    }
  });
}

function appendEntry(type, text, outcome = null) {
  const container = document.getElementById('chronicle');
  const div = document.createElement('div');
  div.className = `zen-entry ${type}`;

  let html = `<div>${formatText(text)}</div>`;
  if (outcome) {
    html += `<div class="zen-outcome-tag">[ 結末 OUTCOME ]: ${outcome}</div>`;
  }

  div.innerHTML = html;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
  return div;
}

function formatText(str) {
  return str.replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
}

// --- INITIAL BOOT ---
document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('actionInput');
  const btn = document.getElementById('sendBtn');

  function submit() {
    const val = input.value;
    input.value = '';
    sendActionToAI(val);
  }

  btn.addEventListener('click', submit);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
  });

  document.getElementById('audioBtn').addEventListener('click', toggleAudio);
  const lofiBtn = document.getElementById('lofiBtn');
  if (lofiBtn) lofiBtn.addEventListener('click', toggleLofiMusic);

  // Opening Prologue
  appendEntry('narrative', 
    `*Autumn dusk deepens over the ancient realm of Kagekiri. A cold mountain wind descends from the sacred peaks, scattering scarlet Japanese maple leaves across the stone lantern path.*\n\n` +
    `*You are the masterless shadow-wanderer. Behind you, the Golden Forest shimmers in dying amber light. Yuna rests near the pool, testing the edge of her dagger with quiet, watchful eyes.*\n\n` +
    `**Declare your intent. Every word is judged live by the AI spirits of Kagekiri.**`
  );
});
