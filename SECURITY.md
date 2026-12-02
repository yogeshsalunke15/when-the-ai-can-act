# Security

This app is a **deliberately vulnerable demo** in one mode (Case 1). It runs only
on the presenter's Mac and uses synthetic data. It must never be exposed to a
network or deployed with vulnerable mode enabled.

## Invariants

See `AGENTS.md` section 4. They are checked by the `security-review` skill before
every merge.

## Credentials

| What                                        | Where                                                                                                           | Lifetime                     |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| IAM user `actwise-demo` access key          | `.env.aws` in the project folder: git-ignored, Docker-ignored, file mode 600 (owner only)                       | Until deleted after the talk |
| Credentials inside the `app` container      | Environment variables loaded from `.env.aws` (`env_file` in `docker-compose.yml`); `make up-no-aws` passes none | While the container runs     |
| `ADMIN_TOKEN` (app ↔ mcp-tools admin calls) | `.env`, git-ignored, file mode 600, created by `make env`                                                       | Local only                   |

IAM policy for the user: `infra/iam/actwise-demo-policy.json` (replace `ACCOUNT_ID` with your account ID). It allows Bedrock
model calls (Anthropic) and applying a guardrail, nothing else.

## Threat model (demo app itself)

| Threat                               | Control                                                                                                                                                                                                                 |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App reachable from the network       | Port bound to `127.0.0.1:80` (loopback only); `mcp-tools` has no host port                                                                                                                                              |
| DNS rebinding from a web page        | api answers only to `actwise.localhost`, `localhost`, `127.0.0.1` (HTTP 421 otherwise)                                                                                                                                  |
| Key leak from the repo               | `.gitignore`; `gitleaks` pre-commit hook fails closed; CI secret scan                                                                                                                                                   |
| Key leak on the Mac                  | `.env.aws` readable by the owner only (mode 600); no copy in `~/.aws`                                                                                                                                                   |
| Key leak from the image or container | `.dockerignore` keeps `.env*` out of every image; key only as environment variables at runtime, never sent to the browser or logged; no `~/.aws` mount; containers run as non-root, read-only, all capabilities dropped |
| Key misuse if leaked                 | Bedrock-only policy; key deleted after the talk                                                                                                                                                                         |
| Vulnerable mode left on              | Env flag, refused in production, red badge in the UI                                                                                                                                                                    |
| Real data exposure                   | Synthetic data only                                                                                                                                                                                                     |

## After the talk

Follow `docs/aws-cleanup.md`: turn off Bedrock invocation logging, delete the log group and the
logging role, delete the `actwise-demo` access key and IAM user, then delete `.env.aws` and the
downloaded access key CSV file from the Mac.
