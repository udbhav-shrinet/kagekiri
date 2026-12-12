# 影切 「KAGEKIRI」 — The Blade of Oumatoki

[![Live on GitHub Pages](https://img.shields.io/badge/Live-GitHub%20Pages-b91c1c?style=for-the-badge&logo=github)](https://udbhav-shrinet.github.io/kagekiri/)
[![License: MIT](https://img.shields.io/badge/License-MIT-d97706.svg)](https://opensource.org/licenses/MIT)
[![AI Engine: 100% Neural](https://img.shields.io/badge/AI%20Engine-100%25%20Neural%20Generation-10b981.svg)]()
[![Aesthetic: Zen Minimal](https://img.shields.io/badge/Aesthetic-Japanese%20Zen-06070a.svg)]()

> **Kagekiri (影切)** — *"The Shadow-Cutter"*. A masterless samurai text adventure RPG driven by a multi-agent AI council, rendered in pure Japanese Zen minimalism with drifting scarlet autumn maples and built-in Japanese lofi beats.

🌐 **Play the Live Adventure on GitHub Pages:**  
👉 **[https://udbhav-shrinet.github.io/kagekiri/](https://udbhav-shrinet.github.io/kagekiri/)**

---

## What is Kagekiri?

In Japanese folklore, **Kagekiri (影切)** is the legendary spirit-tempered blade capable of cleaving physical foes and spiritual shadows during *Oumatoki* (逢魔時 — the twilight demon hour).

In this interactive chronicle, every action you type is judged live by an orchestrated council of specialized AI spirits:
- **100% Direct AI Generation**: Nothing is pre-scripted or hardcoded. The world dynamically reacts to every strike, step, dialogue, and haiku.
- **The Wind Cartographer (風の道標)**: Enforces spatial distance and physical presence across the provinces.
- **The Bushido Arbiter (武士道の審判)**: Enforces samurai combat physics and honor, nullifying god-moding and modern exploits.
- **The Trouble Agent (魔障)**: Spawns rogue straw-hat ronin, ambush archers, and mountain squalls.
- **The Companion Foil (Yuna 🌸)**: Weaves emotional nuance, unspoken devotion, and shared campfire moments.

---

## Features & Optimizations

- **Pure Zen Minimalism**: Spacious 740px reading column, zero clutter, generous breathing room, elegant Shippori Mincho typography.
- **Canvas Autumn Leaves Engine**: Lightweight 60 FPS HTML5 canvas simulating scarlet Japanese maples (*Momiji*) caught in the guiding wind. Optimized to auto-pause when the browser tab is inactive to preserve battery and GPU.
- **Royalty-Free Japanese Lofi Music**: Bundled zero-ad, non-copyright background chillhop track (`lofi.mp3`) with an understated toggle in the header.
- **Web Audio Flute & Wind**: Procedural Web Audio Shakuhachi flute notes and wind gusts with zero network requests.
- **Dual AI Runtime**:
  - **Local Mode**: Runs against your local OmniRoute / OpenAI gateway at `http://localhost:8000`.
  - **GitHub Pages Mode**: Connects directly to Hugging Face Serverless API (`meta-llama/Llama-3.2-3B-Instruct`) or OpenRouter over client-side HTTPS.

---

## Quickstart

### 1. Web App on GitHub Pages
Visit **[https://udbhav-shrinet.github.io/kagekiri/](https://udbhav-shrinet.github.io/kagekiri/)** in any modern desktop or mobile browser.

### 2. Local Python Server (OmniRoute Connected)
```bash
git clone https://github.com/udbhav-shrinet/kagekiri.git
cd kagekiri

# Install dependencies
pip install -r requirements.txt

# Start the local game server
python app.py
```
Open **`http://localhost:8000`** in your browser. All requests route directly through your local LLM gateway.

---

## License

MIT License. Designed for creative storytelling, multi-agent AI research, and atmospheric text gaming.
