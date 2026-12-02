#!/usr/bin/env bash
# Creates the demo guardrail from infra/guardrails/ (or reuses it by name) and publishes a version.
# Run it through `make guardrail`. Prints the guardrail ID and version, never key values.
set -euo pipefail

region="${AWS_REGION:-eu-central-1}"
definition_file="$(dirname "$0")/../guardrails/actwise-demo-guardrail.json"
guardrail_name="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["name"])' "${definition_file}")"

guardrail_id="$(aws bedrock list-guardrails --region "${region}" \
  --query "guardrails[?name=='${guardrail_name}'].id | [0]" --output text)"

if [ "${guardrail_id}" = 'None' ] || [ -z "${guardrail_id}" ]; then
  echo "== Creating guardrail ${guardrail_name}"
  guardrail_id="$(aws bedrock create-guardrail --region "${region}" \
    --cli-input-json "file://${definition_file}" --query 'guardrailId' --output text)"
else
  echo "== Updating existing guardrail ${guardrail_name} (${guardrail_id})"
  aws bedrock update-guardrail --region "${region}" --guardrail-identifier "${guardrail_id}" \
    --cli-input-json "file://${definition_file}" > /dev/null
fi

guardrail_version="$(aws bedrock create-guardrail-version --region "${region}" \
  --guardrail-identifier "${guardrail_id}" --description 'ActWise demo' --query 'version' --output text)"

echo "OK: guardrail ${guardrail_id}, version ${guardrail_version}"
echo "Put these two lines in .env, then run make up:"
echo "BEDROCK_GUARDRAIL_ID=${guardrail_id}"
echo "BEDROCK_GUARDRAIL_VERSION=${guardrail_version}"
