# CLAUDE.md

All project instructions live in `AGENTS.md`. Read it first and follow it.
Current state and handover: `docs/STATUS.md` (read before starting any work; update it when you finish).

Claude-specific notes:

- Project skills are in `.claude/skills/`.
- Never read `.env`, `~/.aws/credentials` or the macOS Keychain. Use `make check-aws` to test AWS access.
- No commit or push without the user's confirmation.
