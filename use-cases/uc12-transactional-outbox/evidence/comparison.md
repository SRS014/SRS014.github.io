# Outbox vs a direct flow trigger, when the target is down

**What this is:** a comparison from the design and from Microsoft Learn. The outbox side ran (see `outbox-tests.json` and `relay-demo.json`). The direct-flow side **was not built or run**: the flow tooling on this machine needs the Azure CLI signed in. The install finished late, and nobody has signed in yet. So the flow column describes documented behaviour, not something I measured.

## The two designs

- **Direct flow.** "When a row is added, modified or deleted" (Dataverse) → HTTP call to the target system.
- **Outbox.** A synchronous plug-in writes an `srs_outbox` row inside the contact update transaction. A publisher reads Pending rows, sends them to a queue and marks them Sent. A consumer skips message IDs it has already processed.

## When the target is down

| Question | Direct flow trigger | Outbox (what ran) |
| --- | --- | --- |
| Is the change saved? | Yes. The flow runs after the save, outside its transaction. | Yes, together with the outbox row. If either write fails, both roll back (step 2 passed). |
| What happens to the message? | The HTTP action retries by its retry policy, then the run fails. The message now lives only in a failed run. | The row stays Pending with attempts +1 and the error kept (relay step "Queue outage" passed). |
| Recovery | Someone finds the failed run and resubmits it, or writes a catch branch that stores the failure somewhere. | The next publisher run sends every Pending row, oldest first. Nothing to find by hand. |
| Duplicates | A resubmit can send the same change twice. The target has to cope. | Expected. The publisher crashed between send and mark in the test, sent message m1 twice, and the consumer applied it once and logged the duplicate. |
| Ordering | Runs can overlap, so changes can arrive out of order. | Rows are read oldest first. With a real broker, Learn suggests Service Bus sessions for ordering. I didn't test ordering under load. |
| Can you see the backlog? | Only through run history. | It's a table: filter on Status = Pending or Failed. |
| Moving parts | One flow. | A table, a plug-in, a publisher, a queue, a consumer with its own store. |

## Retry facts and where they come from

- Power Automate lets you set an action's retry policy to fixed or exponential intervals ([Use robust error handling](https://learn.microsoft.com/power-automate/guidance/coding-guidelines/error-handling)).
- The **default** policy, per the Azure Logic Apps page, is "an exponential interval policy that sends up to 4 retries", with intervals capped between 5 and 45 seconds ([Handle errors in Azure Logic Apps](https://learn.microsoft.com/azure/logic-apps/error-exception-handling#retry-policies)). That page is about Logic Apps. I didn't find a Power Automate page that states the same default, so treat it as likely, not confirmed for flows.
- Either way, retries cover a blip of seconds or minutes. A target that is down for an hour outlasts them.
- The outbox delivers at least once, so consumers must be idempotent ([Transactional Outbox pattern](https://learn.microsoft.com/power-platform/architecture/reference-architectures/transactional-outbox-pattern)).

## When I'd pick which

- **Direct flow:** low volume, a person can resubmit the odd failed run, and a lost or late message costs little. This is most internal notifications.
- **Outbox:** the target must not drift (stock, billing, dispatch), outages last longer than retries, or someone will ask "did every change get there?" and you need to answer from a table.

The condition that flips it: if losing an occasional message is fine, the flow with retries wins on simplicity.
