# Removing the demo's AWS resources

Run this when you no longer need the live demo. It removes everything the demo created in AWS and the
local key file. All AWS resources are in region **eu-central-1** unless noted. Sign in to the AWS console
with your normal admin access (not the `actwise-demo` user: it has no console access).

Order matters: turn off logging first, so the log group and role are no longer in use when you
delete them.

## 1. Turn off Bedrock model invocation logging

Logging is account-wide in the region, so it records every Bedrock call, not only ActWise.

1. Bedrock → **Settings** (left menu, bottom), region eu-central-1.
2. Switch **Model invocation logging** off.
3. Press **Save settings**.

Check: reopen Settings; the switch shows off.

## 2. Delete the log group

1. CloudWatch → **Log management** (Logs → Log groups).
2. Select `/actwise/bedrock-invocations`.
3. **Actions → Delete log group(s)** → confirm.

## 3. Delete the logging role

1. IAM → **Roles**.
2. Search `actwise-req-response-logger`.
3. Select it → **Delete** → type the role name → confirm. Its attached policies go with it.

## 4. Delete the demo IAM user and its key

1. IAM → **Users** → `actwise-demo`.
2. Tab **Security credentials** → **Access keys** → **Actions → Deactivate**, then **Delete**.
3. Back on the user list, select `actwise-demo` → **Delete** → confirm. This also removes it from its group.
4. If the group was created only for this demo, delete the group too (IAM → **User groups**);
   otherwise remove only its inline ActWise Bedrock policy.

## 5. Delete the guardrail (optional)

Keep it if you want to run the demo again later; it costs nothing while unused.

1. Bedrock → **Guardrails** → `actwise-demo-guardrail`.
2. **Delete** → confirm.

## 6. Delete the local key files

```bash
rm .env.aws   # run from the repository root
```

If you downloaded the access key as a CSV file when you created it, delete that file too.
If you deleted the guardrail, remove its ID from `.env` (or run `make env` again).

## 7. Check nothing is left

| Check | Where | Expected |
|---|---|---|
| Invocation logging | Bedrock → Settings | Off |
| Log group | CloudWatch → Log groups, search `actwise` | None |
| Role | IAM → Roles, search `actwise` | None |
| User | IAM → Users, search `actwise` | None |
| Guardrail (if deleted) | Bedrock → Guardrails | No `actwise-demo-guardrail` |
| Local key | `ls .env.aws` | No such file |

After this, `make up` no longer reaches Bedrock; `make up-no-aws` still runs the demo with the
labelled offline mock model.
