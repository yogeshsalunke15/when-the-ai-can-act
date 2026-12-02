# Coding standards

These rules apply to every file in the repository. Tooling enforces most of them:
`npm run check` runs formatting, linting, type checking and tests.

## 1. Stack and versions

| Area | Choice | Notes |
|---|---|---|
| Runtime | Node.js 26 (Active LTS) | `.nvmrc`, `engines`, Docker `node:26-alpine` |
| Language | TypeScript 6.0, strict | Backend runs `.ts` directly (Node type stripping); the web app is bundled by Vite. TypeScript 7 once `typescript-eslint` supports it |
| Backend | Express 5, zod 4, pino 10 | |
| Frontend | React 19, Vite 8 | |
| Tests | Vitest 5 | Tests sit next to the code they test |
| Lint / format | ESLint 10 + typescript-eslint (strict, type-checked), Prettier 3 | |
| Packages | npm workspaces, exact versions, committed lockfile | |

## 2. Repository structure

```
api/          Express backend: agent loop, policy gate, approvals, audit (app container)
mcp-server/   MCP tool server (mcp-tools container)
web/          React UI, built to static files served by api
shared/       Code and types used by more than one workspace (one source of truth)
demo-data/    Synthetic fixtures and receipts
infra/        IAM policy, guardrail config, scripts
evals/        Live reliability runs on Bedrock (make eval)
learn/        Lesson scripts for the terminal (planned, empty)
docs/         Plan, design, runbook, ADRs, this file
```

Every folder and file role, layer by layer: [`codebase-guide.md`](codebase-guide.md).

Inside a workspace, `src/` is grouped **by feature**, not by technical layer:
`api/src/health/`, `api/src/policy/`, `api/src/approvals/`. Each feature folder holds
its routes, logic, types and tests.

## 3. Naming

| Thing | Convention | Example |
|---|---|---|
| Folders | kebab-case | `mcp-server/`, `src/health/` |
| TypeScript files | kebab-case, named after the main export | `build-health-report.ts` |
| React component files | PascalCase, one component per file | `HealthStatusPanel.tsx` |
| Test files | `<file>.test.ts(x)` next to the file | `build-health-report.test.ts` |
| Variables, functions, parameters | camelCase, full words, no abbreviations | `mcpServerUrl`, not `mcpUrl` or `url` |
| Functions | start with a verb | `readApplicationConfig`, `checkMcpServerHealth` |
| Booleans | start with `is`, `are`, `has`, `can`, `should`, `was` | `isMcpServerReachable`, `areGuardrailsEnabled` |
| Module-level constants | UPPER_SNAKE_CASE, with a unit suffix where it applies | `MCP_HEALTH_CHECK_TIMEOUT_MILLISECONDS` |
| Types and interfaces | PascalCase, no `I` prefix | `ApplicationConfig` |
| React components | PascalCase | `App`, `HealthStatusPanel` |
| Environment variables | UPPER_SNAKE_CASE | `BEDROCK_MODEL_ID` |
| Packages | `@actwise/<workspace>` | `@actwise/shared` |

## 4. Code style

- **File header:** one-line `/** @file … */` comment at the top of each source file.
- **Order in a file:** imports → module-level constants → types → exported functions → private helpers.
  Declarations go at the top of a function body, before logic.
- **Small functions:** one job each; a function with several steps calls one named helper per step.
  A separate concern goes into its own file.
- **One source of truth:** shared values, types and helpers live once (in `shared/` when two
  workspaces need them) and are imported, never copied.
- **No magic numbers:** timeouts, limits, ports and thresholds are named constants or config,
  with a short comment on why that value.
- **Types:** strict mode; no `any` (use `unknown` and narrow); `interface` for object shapes,
  `type` for unions and aliases; `import type` for type-only imports; explicit return types on
  exported functions. Only syntax that Node can strip (no `enum`, no `namespace`).
- **Async:** `async`/`await`. Our own functions do not take the caller's logic as a callback;
  expose start/stop pairs instead. Platform callbacks (`array.map`, event handlers, Express
  route handlers) are fine.
- **Bodies:** always braces (`curly: all`), never one-line function bodies.
- **Strings:** single quotes; Prettier formats everything (120 columns).
- **Modules:** ES modules only. Strict mode is implicit, so no `'use strict'`.
- **Comments:** only *why*, never *what*. No ticket numbers, build numbers, personal names or
  test notes in code, comments or docs.
- **Logging:** structured JSON via the shared pino logger, `logger.error({ err }, 'message')`.
  Never `console.log` in services. Never log credentials or full environment objects.
- **Errors:** fail closed. Validate all input at the boundary with zod.
- **Unused code:** no unused imports, variables or exports.

## 5. Tests

- Unit tests for every rule and pure function; scenario tests with a mock model for the two demo cases.
- Test names describe behaviour: `'returns DENY when the tool is not permitted for the role'`.
- `npm test` needs no AWS credentials.

## 6. Git

- Conventional commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`.
- The `gitleaks` pre-commit hook must pass; never commit `.env` or credentials.
- `npm run check` passes before every push.
