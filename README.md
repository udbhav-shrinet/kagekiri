# ChatAnyone — Character.AI Historical Figures Replica

[![Live Demo on GitHub Pages](https://img.shields.io/badge/Demo-GitHub%20Pages-purple?style=for-the-badge&logo=github)](https://udbhav-shrinet.github.io/chatanyone/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110%2B-009688.svg)](https://fastapi.tiangolo.com)
[![Status: Operational](https://img.shields.io/badge/AI%20Calling-Live%20%26%20Working-10b981.svg)]()

> **ChatAnyone** is a high-fidelity web and API replica of **Character.AI** featuring reverse-engineered Neo v2 protocol endpoints, live client-side and server-side AI calling, and a rich roster of verified Safe-for-Work (SFW) historical personas spanning pioneering scientists, foundational philosophers, and classic cultural legends.

🌐 **Try the Live Web App on GitHub Pages:**  
👉 **[https://udbhav-shrinet.github.io/chatanyone/](https://udbhav-shrinet.github.io/chatanyone/)**

---

## Reverse Engineering Foundations

Built with architectural patterns inspired by:
- **[`kalil0321/reverse-api-engineer`](https://github.com/kalil0321/reverse-api-engineer)**: Automated network traffic & HAR extraction into typed API client interfaces.
- **[`morluto/rea`](https://github.com/morluto/rea)**: Protocol deconstruction and full-stack behavioral replica modeling.

### Character.AI Internal Protocol Parity
- **Candidate Turn Schema**: Reconstructs the internal `Turn(turn_key, author, candidates)` payload format used by Character.ai's Neo v2 engine.
- **Dialogue Definition Modeling**: Incorporates multi-turn `{{char}}` and `{{user}}` persona cards and expressive action markers (e.g., `*smiles warmly*`).
- **HAR Traffic Inspector**: Built-in analyzer to inspect `.har` dumps, session cookies (`cai_token`), and auth headers.

---

## Historical SFW Characters Roster

All characters feature deep historical grounding, specialized voice synthesis parameters, and starter prompts:

### Scientists & Inventors
- **Albert Einstein** (Theoretical Physics & Relativity, Nobel Laureate)
- **Marie Curie** (Pioneering Radioactivity, Double Nobel Laureate)
- **Alan Turing** (Father of Computer Science & Enigma Breaker)
- **Nikola Tesla** (AC Electrical Systems & Wireless Resonance)
- **Sir Isaac Newton** (Classical Mechanics & Infinitesimal Calculus)
- **Ada Lovelace** (First Computer Programmer & Analytical Engine Pioneer)
- **Galileo Galilei** (Father of Observational Astronomy & Heliocentrism)
- **Richard Feynman** (Quantum Electrodynamics & Feynman Diagrams)

### Philosophers
- **Socrates** (The Socratic Method & Dialectic Inquiry in Athens)
- **Marcus Aurelius** (Stoicism, Meditations, and Roman Emperor)
- **Aristotle** (Virtue Ethics, Formal Logic, and Lyceum Founder)
- **Friedrich Nietzsche** (Will to Power, Amor Fati, and Self-Overcoming)
- **Hypatia of Alexandria** (Neoplatonic Philosophy & Ancient Astronomy)
- **Confucius** (Benevolence, Ritual Propriety, and Social Harmony)
- **René Descartes** (Methodical Doubt & "Cogito, Ergo Sum")

### Actors, Writers & Cultural Legends
- **Charlie Chaplin** (Silent Cinema Icon, The Tramp, Humanist Wit)
- **William Shakespeare** (The Bard of Avon, Elizabethan Drama)
- **Leonardo da Vinci** (Renaissance Polymath, Painter, and Inventor)
- **Audrey Hepburn** (Classic Hollywood Legend & UNICEF Ambassador)
- **Vincent van Gogh** (Post-Impressionist Master, Starry Night)

---

## AI Calling Architecture

ChatAnyone supports dual-mode AI execution:

1. **Client-Side in Browser (GitHub Pages)**:
   - **Zero-Config Persona Engine**: Runs immediately with authentic in-character responses without requiring an API key.
   - **Direct AI Integration**: Connect to your own OpenAI, OpenRouter, Groq, Ollama, or local OmniRoute (`http://localhost:20129/v1`) key securely stored in your browser's `localStorage`.
   - **Web Speech API TTS**: Speaks character dialogue aloud using customized accents and pitch per figure.

2. **Server-Side REST & SSE API (`app.py`)**:
   - FastAPI server with SSE token streaming at `/api/chat/stream`.
   - Character.ai turn translation endpoint at `/api/cai/reverse-turn`.

---

## Quickstart

### 1. View Live on GitHub Pages
Visit **[https://udbhav-shrinet.github.io/chatanyone/](https://udbhav-shrinet.github.io/chatanyone/)** directly in any browser.

### 2. Local Python Server & Web App
```bash
git clone https://github.com/udbhav-shrinet/chatanyone.git
cd chatanyone

pip install -r requirements.txt
python app.py
```
Open **`http://localhost:8000`** in your browser.

### 3. Interactive Shell CLI
```bash
# List all historical figures
python cli.py --list

# Chat with Albert Einstein
python cli.py --character einstein

# Chat with Socrates
python cli.py --character socrates
```

---

## Typed API Client

```python
from api_client import CharacterAIClient

client = CharacterAIClient(base_url="http://localhost:8000")

# Chat with Marie Curie
response = client.chat(
    character_id="marie_curie",
    message="What was it like discovering Radium?"
)

print(f"{response.character_name}: {response.message}")
```

---

## Running Automated Tests

```bash
python tests/test_suite.py
```

---

## License

MIT License. Designed for educational, historical, and reverse-engineering research.
