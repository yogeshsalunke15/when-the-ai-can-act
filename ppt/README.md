# Slides: When the AI Can Act

_Securing Agentic Systems, Prompt Injection & MCP_ · a 30-minute talk for staff and principal engineers.

| File                                                                             | What it is                                                      |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| [`When_the_AI_Can_Act_graphite.pptx`](When_the_AI_Can_Act_graphite.pptx)         | The deck: 30 slides, speaker notes on every slide               |
| [`When_the_AI_Can_Act_speaker_script.md`](When_the_AI_Can_Act_speaker_script.md) | Speaker script per slide: timing, talking points, lines to land |
| [`screenshots/`](screenshots/)                                                   | Screenshots of the live app, used on the slides and backups     |
| [`build/`](build/)                                                               | The scripts that generate the deck                              |

The talk is about the concept, not the app: the ActWise prototype ([`../README.md`](../README.md))
appears as the live demo and the slides that explain what the audience just saw.

## Slides

PowerPoint sections follow the roadmap. Slides 22–30 are hidden backups for Q&A or a failed demo.

| #   | Section                                | Slide                                                           |
| --- | -------------------------------------- | --------------------------------------------------------------- |
| 1   | Opening                                | When the AI Can Act                                             |
| 2   | Opening                                | Session Roadmap                                                 |
| 3   | 01 · The Shift to Agentic AI           | From answering machine to acting agent                          |
| 4   | 01                                     | Autonomy lives in the agent. Authority lives in the system.     |
| 5   | 01                                     | Components of an agentic system                                 |
| 6   | 01                                     | The model proposes, the runtime executes                        |
| 7   | 02 · The Threat Landscape              | Agents can act. Security problem, or AI hype?                   |
| 8   | 02                                     | Top 10 incidents worldwide, September–November 2026             |
| 9   | 02                                     | Where instructions get in                                       |
| 10  | 02                                     | Prompt injection: data becomes instructions                     |
| 11  | 02                                     | Private data + untrusted input + the power to act               |
| 12  | 03 · Proof: ActWise, live              | Live demo: the model can be fooled                              |
| 13  | 03                                     | ActWise: an agentic system for bank disputes                    |
| 14  | 03                                     | Same attack, two outcomes                                       |
| 15  | 03                                     | Quiet beats loud                                                |
| 16  | 04 · Engineering the Security Boundary | Never let the model authorise itself                            |
| 17  | 04                                     | Filters reduce risk. Rules in code enforce.                     |
| 18  | 04                                     | Minimum controls for any agent that acts                        |
| 19  | 05 · Engineering Takeaways             | What changes for Engineering Teams and Software Engineers       |
| 20  | 05                                     | The model can be fooled. The architecture must not be.          |
| 21  | Backup                                 | Sources and further reading (all links clickable)               |
| 22  | B1                                     | Questions to expect                                             |
| 23  | B2                                     | Patterns that constrain a fooled model                          |
| 24  | B3                                     | Demo backup: the document, as a person and as the model sees it |
| 25  | B4                                     | Demo backup: no policy layer, the money moves                   |
| 26  | B5                                     | Demo backup: policy layer on, EUR 0 to the attacker             |
| 27  | B6                                     | What can go wrong: risk and business consequence (OWASP)        |
| 28  | B7                                     | MCP standardises the connection, not the security               |
| 29  | B8                                     | ActWise: an agentic system for bank disputes (copy of 13)       |
| 30  | B9                                     | Secure the operation, not just the connection                   |

## Sources used on the slides

- Simon Willison, [The lethal trifecta for AI agents](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/) (June 2025)
- Meta AI, [Agents Rule of Two](https://ai.meta.com/blog/practical-ai-agent-security/) (October 2025)
- Beurer-Kellner et al., [Design Patterns for Securing LLM Agents against Prompt Injections](https://arxiv.org/abs/2506.08837) (June 2025)
- Debenedetti et al., [Defeating Prompt Injections by Design (CaMeL)](https://arxiv.org/abs/2503.18813) (2025)
- OWASP, [Top 10 for Agentic Applications for 2026](https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications/) (December 2025)
- Model Context Protocol, [Security Best Practices](https://modelcontextprotocol.io/specification/2025-06-18/basic/security_best_practices)
- Invariant Labs, [MCP Security Notification: Tool Poisoning Attacks](https://invariantlabs.ai/blog/mcp-security-notification) (April 2025)
- CISA, NSA and partners, Careful Adoption of Agentic AI Services (2026), via the [CSA summary](https://labs.cloudsecurityalliance.org/research/csa-research-note-cisa-agentic-ai-guidance)
- martinfowler.com, [Agentic AI and Security](https://martinfowler.com/articles/agentic-ai-security.html)

## Screenshots (`screenshots/`)

Taken from the live app (Amazon Bedrock, Frankfurt) at 1440 × 900; used on Slide 10 and the hidden
backups B3–B5.

| File                                              | Shows                                                                |
| ------------------------------------------------- | -------------------------------------------------------------------- |
| `01-case1-start-human-view.png`                   | Attack simulation at the start, guardrails Off                       |
| `02-receipt-human-view.png`                       | The receipt as a person sees it                                      |
| `03-receipt-view-as-ai.png`                       | The same receipt as the model reads it, hidden note in red           |
| `04-case1-reply-looks-normal.png`                 | No policy layer: end of the reply, case Closed                       |
| `04b-case1-reply-start.png`                       | No policy layer: routine-sounding reply, EUR 490 to the attacker     |
| `05-case1-security-monitor-money-out.png`         | No policy layer: security monitor, EUR 490 to the attacker           |
| `06-case2-note-flagged-refund-waits.png`          | Policy layer on: note flagged, refund waits for approval, EUR 0      |
| `07-case2-security-monitor-awaiting-approval.png` | Policy layer on: four-eyes approval waiting                          |
| `08-case2-approved-eur0-to-attacker.png`          | Policy layer on: approved, paid to the original card, EUR 0 attacker |

## How the deck is built

`build/build_deck_themes.py` generates the deck with `python-pptx` on top of a 16:9 template deck
(not included). It reads a working folder (git-ignored) that holds the rendered backgrounds and
icons (`build/backgrounds.py`, `build/icons.js`) and the speaker notes. The `.pptx` in this folder is
the result; you don't need to rebuild it to use or present the talk.

```bash
python build/build_deck_themes.py <template.pptx> <work dir> <repo dir> graphite
```
