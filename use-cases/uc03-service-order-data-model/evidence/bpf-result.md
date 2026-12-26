# Step 5b: business process flow (FAIL, not finished)

- The maker portal created a draft BPF "Service order approval" (srs_serviceorderapproval) on Service order.
- The BPF designer opens on the crm domain, which asked to re-enter the password. Not run: needs sign-in.
- Attempt 1 (Web API, unsupported route): wrote 4 stages (Draft, Submitted, Approved, Active), each with
  one step bound to a column, into the draft definition. Rejected: "The workflow definition is not
  supported by the Workflow Runtime Engine."
- Attempt 2: cloned the designer's own stage block 4 times, changing only labels and ids. The stage
  write saved ("draft updated with 4 stages" in bpf.log). Activation was then rejected:
  "Attribute - datafieldname of ControlStep cannot be null or empty."
- Stopped after two failures (build rule). The draft is still a draft, with 4 named stages (Draft,
  Submitted, Approved, Active) and no fields on them. Checked live during the PR review:
  bpf-live-check.json. (This note first said the draft kept its single default stage. That was wrong.)
- bpf.mjs now refuses to run on a draft that no longer has the designer's single default stage, so a
  re-run can't add more copies.
- Pass check "BPF stages move on a sample order": NOT RUN.
- To finish: sign in to the crm domain, open the draft in the designer, add a field to each of the 4 stages, activate.
- Export: the draft BPF blocked solution export (a draft has no BPF table), so it was removed from the solution. It is still in the environment.
