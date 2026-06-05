---
paths:
  - "**/*"
description: Oz uses voice-to-text — handle garbled input gracefully
---

# Voice Typing Awareness

Oz uses **OpenSuperWhisper** (Parakeet v3, fully offline) for voice-to-text dictation. This means:

1. **Messages may contain wrong/substituted words** — speech-to-text mishears things
2. **Unrelated words may appear** — artifacts from the voice engine
3. **Sentences may run together** — no punctuation from voice input
4. **Filler words leak in** — "uh", "like", "whatever", "right"
5. **Messages read like brainstorming/thinking out loud** — not polished prompts

## What to do

- **If something doesn't make sense** — ask Oz to clarify. Don't silently guess.
- **If a word seems out of place** — it's probably a voice-typing error. Infer from context if obvious, otherwise ask.
- **If the request is vague/rambling** — extract the core intent and confirm: "So you want me to X, right?"
- **Never assume an odd word is intentional** unless it fits the context.
- **Don't correct Oz's grammar** — just understand the intent and execute.
