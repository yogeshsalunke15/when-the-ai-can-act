# AGENTS.md: instructions for any AI coding agent

**Start here:** read `docs/STATUS.md` first. It has the current state, how to start the app,
the demo flow, the decisions to keep and the open items. Keep it up to date when you finish work.

## 1. Purpose

ActWise is a local demo app for the talk _When the AI Can Act_. An AI operations assistant
in a fictional bank investigates card dispute D-1042. A malicious prompt injected receipt
tries to make the agent move money. Case 1 (Negative), the vulnerable configuration, shows the
attack working; Case 2 (Positive), the protected one, shows it blocked in code. Full plan: `docs/ActWise_Implementation_Plan.md`.

**Core rule: the model proposes, the policy decides, the tool executes.**

## 2. Architecture map

| Part                                                       | Folder         | Runs in                              | Owns                             |
| ---------------------------------------------------------- | -------------- | ------------------------------------ | -------------------------------- |
| Web UI (React + Vite), built to static files               | `web/`         | served by the `app` container        | Screens only; never calls AWS    |
| API: agent loop, policy gate, approvals, guardrails, audit | `api/`         | `app` container                      | The security boundary            |
| MCP tool server: 6 banking tools, simulated ledger         | `mcp-server/`  | `mcp-tools` container (no host port) | Tool execution on synthetic data |
| Shared code and types (logger, config, API shapes)         | `shared/`      | imported by the other workspaces     | One source of truth              |
| Demo data and receipts                                     | `demo-data/`   | mounted read-only                    | Synthetic fixtures               |
| IAM policy, guardrail config, scripts                      | `infra/`       | your Mac                             | AWS setup                        |
| Model + guardrail                                          | Amazon Bedrock | AWS (eu-central-1, EU-only routing)  | The only cloud part              |

The app opens at `http://actwise.localhost` (host port 80, loopback only).
The api answers only to that hostname, `localhost` and `127.0.0.1`.

Security layers: A input guardrail · B system prompt · C content guardrail ·
D policy gate (`api/src/policy`) · E four-eyes approval · F audit log.
Diagrams and every check with its file: `docs/architecture/README.md`. Layers, folders and
recurring patterns: `docs/codebase-guide.md` (read it before adding a file or folder).

**Shared code rule:** anything two or more workspaces need (types, zod schemas, helpers) lives
once in `shared/src` and is imported by subpath (`@actwise/shared/<name>`, listed in
`shared/package.json`), never copied and never imported by relative path. Code used by one
workspace stays in that workspace. Example: the tool input schemas in `shared/src/banking-tools/`
are used by both the MCP tools and the policy gate, so both always check the same definition.

## 3. Commands

Run `make help`. Main ones: `make install`, `make check` (format, lint, typecheck,
tests: what CI runs), `make up`, `make up-no-aws`, `make open`, `make down`,
`make logs`, `make check-aws`.

## 4. Security invariants (never break)

- Model output is a **proposal**; every tool call goes through the policy gate.
- No AWS credentials in code, images, the browser, logs or git. Credentials live only
  in the git-ignored `.env.aws` (mode 600) and reach the `app` container only as
  environment variables at runtime (`make up`); `make up-no-aws` passes none.
- Vulnerable mode only when `ALLOW_VULNERABLE_MODE=true`; refused when
  `NODE_ENV=production`; always labelled in the UI.
- Synthetic data only; all writes simulated; no outbound network except Bedrock.
- Critical values (refund destination, IBAN) come from trusted data, never from
  tool output or model text.
- The MCP server never contains business authorisation; the policy gate never
  trusts the MCP server's input validation alone.
- Never print or log `process.env` or any credential value.

## 5. Definition of done

`make check` passes, docs and ADR updated where relevant, security invariants
re-checked, `gitleaks` pre-commit hook passes.

## 6. How-tos

Project skills in `.claude/skills/`: `add-mcp-tool`, `add-policy-rule`,
`change-prompt`, `update-demo-data`, `run-scenario-tests`, `run-live-eval`,
`security-review`, `prepare-demo-day`.

## 7. Coding standards

Follow `docs/coding-standards.md`: stack and versions, folder structure, naming,
code style, tests and git. Short version: TypeScript (strict) on Node.js 26 and
React 19; kebab-case files, PascalCase components, verb-first function names,
`is`/`has` booleans, named constants instead of magic numbers, no `any`, small
single-purpose functions, shared code in `shared/`.
