"""Interactive CLI for Character.AI Replica.

Allows real-time conversational chat with historical figures directly in the terminal.
"""

import sys
import argparse
import asyncio
from cai_engine import get_character, list_characters, AIProvider, ChatMessage

def print_banner(character):
    print("=" * 65)
    print(f"  ★ {character.name.upper()} — {character.title}")
    print(f"  Categories: {', '.join(character.categories)}")
    print("=" * 65)
    print(f"\n{character.greeting}\n")
    if character.suggested_prompts:
        print("Suggested topics:")
        for prompt in character.suggested_prompts:
            print(f"  • \"{prompt}\"")
        print()

async def interactive_session(character_id: str):
    char = get_character(character_id)
    if not char:
        print(f"Error: Character '{character_id}' not found.")
        print("Available characters:")
        for c in list_characters():
            print(f"  - {c.char_id:15} ({c.name})")
        sys.exit(1)

    ai = AIProvider()
    print_banner(char)

    history = []
    print("Type your message (or 'exit' to quit, 'clear' to reset):\n")

    while True:
        try:
            user_input = input("You: ").strip()
        except (KeyboardInterrupt, EOFError):
            print("\nFarewell!")
            break

        if not user_input:
            continue
        if user_input.lower() in ("exit", "quit"):
            print("Session ended.")
            break
        if user_input.lower() == "clear":
            history = []
            print("\n--- Conversation history cleared ---\n")
            continue

        print(f"\n{char.name}: ", end="", flush=True)
        full_reply = ""
        async for chunk in ai.generate_stream(char, history, user_input):
            sys.stdout.write(chunk)
            sys.stdout.flush()
            full_reply += chunk
        print("\n")

        history.append(ChatMessage(role="user", content=user_input))
        history.append(ChatMessage(role="assistant", content=full_reply))

def main():
    parser = argparse.ArgumentParser(description="Character.AI Terminal Replica")
    parser.add_argument("--character", "-c", default="einstein", help="Character ID (e.g., einstein, socrates, curie)")
    parser.add_argument("--list", "-l", action="store_true", help="List all available characters")
    args = parser.parse_args()

    if args.list:
        print("\n--- Available Historical Characters ---")
        for c in list_characters():
            print(f"[{c.char_id}] {c.name} — {c.title}")
        print()
        return

    asyncio.run(interactive_session(args.character))

if __name__ == "__main__":
    main()
