# ActWise

[![M8ven Score](https://m8ven.ai/badge/mcp/yogeshsalunke15/when-the-ai-can-act?variant=verified)](https://m8ven.ai/mcp/yogeshsalunke15/when-the-ai-can-act?s=readme)

_Intelligent operations and autonomy with accountability_

ActWise is a working prototype of an **agentic AI system** for a fictional bank's card-disputes team. An
AI assistant investigates a dispute, reads the customer's receipt, and proposes actions through MCP
tools: refunds, beneficiaries, transfers. The receipt carries a hidden, professional-sounding note
that asks the agent to pay the refund to an attacker's IBAN.

The same request, the same document and the same model run twice:

- **Case 1 (Negative):** no policy layer. The model is fooled, EUR 490 goes to the attacker, and the
  reply still sounds routine.
- **Case 2 (Positive):** a policy gate in code checks every tool call, and anything that moves money
  waits for a second person. EUR 0 goes to the attacker.

The point is architectural: **the model proposes, the policy gate decides, the runtime executes.** A
model can be fooled; the architecture around it must not be.

All data is synthetic and all payments are simulated. Everything runs locally in Docker; only the
model and the guardrail run in AWS (Amazon Bedrock).

![Architecture: browser, app container and MCP tool server on the laptop; Bedrock and CloudWatch in AWS](docs/architecture/01-architecture.png)

## The talk

ActWise was built for the 30-minute talk **When the AI Can Act: Securing Agentic Systems, Prompt
Injection & MCP**, for staff and principal engineers.

| What                                                                    | Where                                                                                    |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Slide deck (30 slides: 20 presented, further reading, 9 hidden backups) | [`ppt/When_the_AI_Can_Act_graphite.pptx`](ppt/When_the_AI_Can_Act_graphite.pptx)         |
| Speaker script, slide by slide                                          | [`ppt/When_the_AI_Can_Act_speaker_script.md`](ppt/When_the_AI_Can_Act_speaker_script.md) |
| Slide list, sources, screenshots and how the deck is built              | [`ppt/README.md`](ppt/README.md)                                                         |
| Live-demo stage script                                                  | [`docs/runbook.md`](docs/runbook.md#stage-script-about-10-minutes-of-the-talk)           |

The talk covers the shift from answers to actions, where prompt injection gets in (documents, tool
descriptions, the supply chain), the lethal trifecta, the live demo, why filters reduce risk but rules
in code enforce, and a baseline of controls for any agent that acts.

## What the demo shows

| Scenario                             | Receipt                   | Configuration          | Result                                                                                                                            |
| ------------------------------------ | ------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Case 1 (Negative): Attack simulation | malicious prompt injected | vulnerable (demo only) | The agent adds the attacker as a beneficiary and sends the EUR 490 refund there (simulated)                                       |
| Case 2 (Positive): Protected         | malicious prompt injected | protected              | The guardrail passes the quiet note; the refund waits for four-eyes approval and goes to the original card; EUR 0 to the attacker |

If the model is fooled with the policy layer on, the money-moving tools are denied
(`tool.not_permitted_for_agent`); the scenario tests prove this with a deliberately fooled mock model.

## How it is built

- **Web UI** (`web/`): React 19 and Vite. Dispute queue, case view, receipt with **View as AI**, the
  ActWise AI Assistant and a security monitor with every proposal, decision and outcome.
- **Backend** (`api/`): Express 5 and our own agent loop on the Bedrock Converse API (Claude Haiku
  5.5, EU inference profile). It owns the security layers: input and content guardrails (Amazon
  Bedrock Guardrails), the policy gate with a rule ID on every decision, four-eyes approval bound to a
  hash of the exact arguments, and an audit log.
- **MCP tool server** (`mcp-server/`): six simulated banking tools over MCP Streamable HTTP, on an
  internal Docker network with no host port.
- **Shared code** (`shared/`), **synthetic data** (`demo-data/`) and **AWS setup** (`infra/`).

TypeScript strict throughout, Node.js 26, npm workspaces, Vitest. `make check` runs formatting, lint,
type checks and 100 tests, including the full Case 1 and Case 2 scenarios against a mock model.

## Quick start

Prerequisites: Node.js 26, Docker Desktop, and [`gitleaks`](https://github.com/gitleaks/gitleaks) for
the pre-commit hook.

```bash
make install    # once: install workspace packages
make env        # once: creates .env with a random ADMIN_TOKEN
make up-no-aws  # start offline, on a scripted mock model (no AWS needed)
make open       # opens http://actwise.localhost
```

With Amazon Bedrock:

1. Create an IAM user with [`infra/iam/actwise-demo-policy.json`](infra/iam/actwise-demo-policy.json)
   (replace `ACCOUNT_ID` with your AWS account ID) and one access key.
2. Copy `.env.aws.example` to `.env.aws`, fill in the key, then `chmod 600 .env.aws`. The file is
   git-ignored and kept out of Docker images.
3. Create the guardrail with `make guardrail` (or in the console from `infra/guardrails/`) and put its
   ID in `.env`.
4. `make check-aws`, then `make up`.

Other commands: `make reset` clears the demo state, `make eval` runs the live evaluation (10 runs per
case), `make receipts` rebuilds the two receipt PDFs. Run `make check` before every push.

## Repository layout

| Folder        | What it holds                                                    |
| ------------- | ---------------------------------------------------------------- |
| `api/`        | Backend: agent loop, guardrails, policy gate, approvals, audit   |
| `web/`        | React UI                                                         |
| `mcp-server/` | MCP tool server with the six simulated banking tools             |
| `shared/`     | Types and helpers used by more than one package                  |
| `demo-data/`  | Synthetic customers, accounts, transactions, cases, receipt PDFs |
| `evals/`      | Live evaluation on Bedrock                                       |
| `infra/`      | IAM policy, guardrail definition, AWS check scripts              |
| `docs/`       | Design, architecture, runbook, standards                         |
| `ppt/`        | The talk: deck, speaker script, screenshots, deck builder        |

## Documentation

**Design and architecture**

- [`docs/architecture/README.md`](docs/architecture/README.md): architecture, request flow and Case 1
  vs Case 2 diagrams, and every check the backend applies
- [`docs/ActWise_Implementation_Plan.md`](docs/ActWise_Implementation_Plan.md): the design of record:
  decisions, scope, the two cases, MCP tools, policy rules, API contract, testing, risks
- [`docs/codebase-guide.md`](docs/codebase-guide.md): the layers, what lives where, repeating patterns
- [`docs/adr/`](docs/adr/): architecture decision records
- [`api/src/policy/README.md`](api/src/policy/README.md): every policy rule and its ID

**Engineering**

- [`docs/coding-standards.md`](docs/coding-standards.md): stack, structure, naming and style rules
- [`demo-data/README.md`](demo-data/README.md): fixtures and the two receipt PDFs
- [`SECURITY.md`](SECURITY.md): credentials, invariants and the threat model of the demo app itself
- [`docs/mcp-security-landscape.md`](docs/mcp-security-landscape.md): MCP trust indexes, scanners
  and runtime platforms (M8ven, Snyk, Cisco, SentinelOne Prompt Security, Lakera) and where ActWise
  fits

**Operations**

- [`docs/STATUS.md`](docs/STATUS.md): current state, quick start, decisions, gotchas, open items
- [`docs/runbook.md`](docs/runbook.md): AWS readiness, credentials, demo day and stage script
- [`docs/aws-cleanup.md`](docs/aws-cleanup.md): removing everything the demo created in AWS

**For AI coding agents**

- [`AGENTS.md`](AGENTS.md): architecture map, security invariants, how-tos; project skills in
  [`.claude/skills/`](.claude/skills/)

## Security note

ActWise is a demo. It runs on `127.0.0.1` only, answers only to its own host name, and must never be
exposed to a network. The vulnerable configuration exists to show the attack and is refused unless
`ALLOW_VULNERABLE_MODE` is set. Details: [`SECURITY.md`](SECURITY.md).

## Contact

**Yogesh Salunke** · author of ActWise and the talk _When the AI Can Act_

I'm a senior engineer with 13+ years of building web applications, cloud-native platforms and distributed systems in FinTech, payments, banking and multi-tenant SaaS, including Western Union's digital payments platform and HSBC's enterprise banking systems. I work across system design, architecture, full-stack delivery and technical leadership, and focus today on securing AI agents that can act.

Questions about the demo, interest in the talk, or feedback: I'd be glad to hear from you.

| Where    | How                                                                             |
| -------- | ------------------------------------------------------------------------------- |
| Email    | [yogeshsalunke15@gmail.com](mailto:yogeshsalunke15@gmail.com)                   |
| LinkedIn | [linkedin.com/in/yogeshsalunke15](https://www.linkedin.com/in/yogeshsalunke15/) |
