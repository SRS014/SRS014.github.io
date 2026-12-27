// UC11 matching rules: plain code, no AI. Takes one extraction (the JSON schema in ../rules.json), the purchase
// order it names, and the tolerances, and returns Match or Exception with every reason.
export const normalizePo = (s) => { const m = String(s ?? "").match(/PO[\s-]?(\d{5})/i); return m ? `PO-${m[1]}` : null; };
const norm = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

export function matchAck(ext, po, tol) {
  const reasons = [];
  if (!ext) return { outcome: "Exception", reasons: ["No extraction"] };
  if (!po) return { outcome: "Exception", reasons: [`No purchase order found for "${ext.poNumber ?? "?"}"`] };
  const lines = ext.lines ?? [];
  if (lines.length !== po.lines.length) reasons.push(`Line count: acknowledgment ${lines.length}, PO ${po.lines.length}`);
  for (const pl of po.lines) {
    const al = lines.find((l) => norm(l.item) === norm(pl.item));
    if (!al) { reasons.push(`PO line "${pl.item}" not found in the acknowledgment`); continue; }
    if (al.quantity !== pl.quantity) reasons.push(`${pl.item}: quantity ${al.quantity}, PO ${pl.quantity} (must match exactly)`);
    const pct = ((al.unitPrice - pl.unitPrice) / pl.unitPrice) * 100;
    if (Math.abs(pct) > tol.unitPricePercent + 1e-9) reasons.push(`${pl.item}: unit price ${al.unitPrice}, PO ${pl.unitPrice} (${pct > 0 ? "+" : ""}${pct.toFixed(1)}%, limit ±${tol.unitPricePercent}%)`);
  }
  if (!ext.confirmedDelivery) reasons.push("No confirmed delivery date");
  else {
    const late = daysBetween(po.requestedDelivery, ext.confirmedDelivery);
    if (late > tol.deliveryDaysLate) reasons.push(`Delivery ${ext.confirmedDelivery}: ${late} days after the requested ${po.requestedDelivery} (limit ${tol.deliveryDaysLate})`);
  }
  return { outcome: reasons.length ? "Exception" : "Match", reasons };
}
