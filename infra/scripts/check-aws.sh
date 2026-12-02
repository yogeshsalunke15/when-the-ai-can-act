#!/usr/bin/env bash
# Checks that the current AWS credentials can reach Bedrock for the demo.
# Run it through `make check-aws` (credentials from .env.aws). Prints account and ARN, never key values.
set -euo pipefail

region="${AWS_REGION:-eu-central-1}"
model_id="${BEDROCK_MODEL_ID:-}"

echo '== 1. Identity'
aws sts get-caller-identity --query '{Account: Account, Arn: Arn}' --output table

echo "== 2. Region: ${region}"

echo '== 3. Anthropic inference profiles visible (eu.anthropic.*: EU regions only)'
anthropic_profiles="$(aws bedrock list-inference-profiles --region "${region}" \
  --query "inferenceProfileSummaries[?starts_with(inferenceProfileId, 'eu.anthropic.')].inferenceProfileId" \
  --output text | tr '\t' '\n' | sort)"
echo "${anthropic_profiles}"

if [ -z "${model_id}" ]; then
  model_id="$(echo "${anthropic_profiles}" | grep -i haiku | tail -n 1 || true)"
  echo "   BEDROCK_MODEL_ID not set, smoke test uses: ${model_id:-<none found>}"
fi
if [ -z "${model_id}" ]; then
  echo 'FAIL: no model to test. Set BEDROCK_MODEL_ID in .env.' >&2
  exit 1
fi

echo "== 4. Smoke test: Converse with ${model_id}"
if ! aws bedrock-runtime converse --region "${region}" --model-id "${model_id}" \
  --messages '[{"role":"user","content":[{"text":"Reply with exactly: ActWise smoke test OK"}]}]' \
  --inference-config '{"maxTokens":20}' \
  --query '{Text: output.message.content[0].text, StopReason: stopReason, InputTokens: usage.inputTokens, OutputTokens: usage.outputTokens}' \
  --output table; then
  echo 'FAIL: Converse call refused. Check the IAM policy, an organisation policy, or a missing one-time Marketplace subscription for the model.' >&2
  exit 1
fi

echo '== 5. Guardrails in this account and region'
aws bedrock list-guardrails --region "${region}" --query 'guardrails[].{Name: name, Id: id, Status: status}' --output table

echo 'OK: AWS checks passed.'
