# MCP security tools and trust indexes

ActWise shows one layer of agent security: a policy gate in code that decides what an agent may do
at runtime. It is not the only layer. This page lists tools and companies that cover the others, so
you can see where ActWise fits and what to look at next.

Checked in December 2026. None of these is an endorsement, and ActWise has no affiliation with any
of them.

## Three different problems

| Layer                          | Question it answers                                                 | Examples below                                   |
| ------------------------------ | ------------------------------------------------------------------- | ------------------------------------------------ |
| Pre-install scanning           | What might be wrong with this MCP server or its tool descriptions?  | Snyk Agent Scan, Cisco MCP Scanner               |
| Trust and reputation           | What do we know about this tool and the person who published it?   | M8ven Trust Index, CraftedTrust, MCP Index       |
| Runtime enforcement            | What is this agent actually allowed to do, right now?               | SentinelOne Prompt Security, Lakera, **ActWise** |

A clean scan or a good trust grade does not make an agent safe: the ActWise MCP server passes
static analysis, and a fooled model can still call `initiate_transfer`. That is why the policy gate
decides, not the model and not the tool.

## Trust indexes for MCP servers

- **[M8ven Trust Index](https://m8ven.ai/mcp/yogeshsalunke15/when-the-ai-can-act)**: independent
  trust grades for MCP servers and agent tools, based on source analysis, dependency CVEs, publisher
  verification and reputation. ActWise is listed there (Verified Publisher, re-checked on every
  push).
- **[CraftedTrust](https://mcpservers.org/servers/mcp-craftedtrust-com)**: 0–100 trust scores for
  MCP servers across seven factors, with a public registry and embeddable badges.
- **[MCP Index](https://mcpservers.org/servers/mcpindex-ai)**: an index of the official MCP registry
  that checks whether a server still does what it declares and returns allow / deny / review
  verdicts an agent can query before calling a tool.

## Scanners you can run yourself

- **[Snyk Agent Scan](https://github.com/snyk/agent-scan)** (formerly Invariant Labs `mcp-scan`;
  Snyk acquired Invariant in 2025): discovers MCP servers and agent skills configured on your
  machine and scans tool descriptions for prompt injection, tool poisoning and similar issues. It
  starts the servers in your config to read their tools and sends tool names and descriptions to
  Snyk, so only point it at configurations you trust.
- **[Cisco MCP Scanner](https://github.com/cisco-ai-defense/mcp-scanner)**: open source; combines
  YARA rules, an LLM judge and (optionally) the Cisco AI Defense API, and can analyse an MCP server's
  source code for behaviour that does not match its description.

## Enterprise runtime platforms

- **[SentinelOne Prompt Security](https://www.sentinelone.com/platform/prompt-security-agentic-ai-security/)**
  (acquired by SentinelOne in 2025): discovers AI tools and agents in use across an organisation,
  blocks prompt injection and data leakage at runtime, and runs an MCP gateway that sits between AI
  applications and MCP servers with a risk score per server.
- **[Lakera](https://www.lakera.ai/)** (acquired by Check Point in 2025): runtime security for AI
  agents and for employees' use of AI, plus Lakera Red for AI red teaming before deployment.

## Where ActWise fits

ActWise is a teaching prototype of the runtime layer, built for the talk _When the AI Can Act_. It
shows, with a live attack, that controls must sit outside the model: a policy gate with a rule ID on
every decision, four-eyes approval bound to the exact arguments, guardrails as a filter (not a
fence) and an audit log. See [`architecture/README.md`](architecture/README.md) for every check and
[`../SECURITY.md`](../SECURITY.md) for the demo's own threat model.
