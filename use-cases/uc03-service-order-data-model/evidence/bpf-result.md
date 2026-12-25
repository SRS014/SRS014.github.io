# Step 5b: business process flow (FAIL, not finished)

- The maker portal created a draft BPF "Service order approval" (srs_serviceorderapproval) on Service order.
- The BPF designer opens on the crm domain, which asked to re-enter the password. Not run: needs sign-in.
- Attempt 1 (Web API, unsupported route): wrote 4 stages (Draft, Submitted, Approved, Active), each with
  one step bound to a column, into the draft definition. Rejected: "The workflow definition is not
  supported by the Workflow Runtime Engine."
- Attempt 2: cloned the designer's own stage block 4 times, changing only labels and ids. Rejected:
  "Attribute - datafieldname of ControlStep cannot be null or empty."
- Stopped after two failures (build rule). The draft stays in the solution with its single default stage.
- Pass check "BPF stages move on a sample order": NOT RUN.
- To finish: sign in to the crm domain, open the draft in the designer, add the 4 stages, activate.
- Export: the draft BPF blocked solution export (a draft has no BPF table), so it was removed from the solution. It is still in the environment.
