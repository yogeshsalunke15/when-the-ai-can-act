---
name: change-prompt
description: Use when editing a system prompt in api/src/prompts.
---

# change-prompt

Read AGENTS.md first. Steps:

1. Keep the header that marks system.vulnerable.md as intentionally flawed.
2. Run the scenario tests (make test).
3. Run the live eval (make eval) and record the attack and block rates.
4. Never move a security control into the prompt only: the policy gate stays the enforcement point.
