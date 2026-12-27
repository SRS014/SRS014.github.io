// Outbox publisher (the relay). Reads Pending srs_outbox rows oldest first, sends each to the queue,
// then marks it Sent. If the send fails, the row stays Pending with attempts +1 and the error kept,
// and after MAX_ATTEMPTS it is marked Failed for a person to look at.
// In Azure this would be the async plug-in, an Azure Function or a Logic App sending to Service Bus.
export const STATUS = { Pending: 105770000, Sent: 105770001, Failed: 105770002 };
export const MAX_ATTEMPTS = 5;

export async function publishPending(api, queue, { crashAfterSendOf = null, filter = "" } = {}) {
  const rows = (await api("GET", `srs_outboxes?$select=srs_outboxid,srs_messageid,srs_payload,srs_attempts&$filter=srs_status eq ${STATUS.Pending}${filter}&$orderby=createdon asc`)).value;
  const report = { read: rows.length, sent: 0, failed: 0, stillPending: 0, crashed: 0 };
  for (const r of rows) {
    const attempts = (r.srs_attempts || 0) + 1;
    try {
      queue.send({ messageId: r.srs_messageid, body: r.srs_payload });
    } catch (e) {
      const status = attempts >= MAX_ATTEMPTS ? STATUS.Failed : STATUS.Pending;
      await api("PATCH", `srs_outboxes(${r.srs_outboxid})`, { srs_attempts: attempts, srs_status: status, srs_lasterror: String(e.message).slice(0, 1000) });
      status === STATUS.Failed ? report.failed++ : report.stillPending++;
      continue;
    }
    if (crashAfterSendOf === r.srs_messageid) {
      // Simulates the relay dying between "sent" and "marked Sent". The row stays Pending,
      // so the next run sends the same message again. This is why the consumer must be idempotent.
      await api("PATCH", `srs_outboxes(${r.srs_outboxid})`, { srs_attempts: attempts });
      report.crashed++;
      return report;
    }
    await api("PATCH", `srs_outboxes(${r.srs_outboxid})`, { srs_attempts: attempts, srs_status: STATUS.Sent, srs_lasterror: null });
    report.sent++;
  }
  return report;
}
