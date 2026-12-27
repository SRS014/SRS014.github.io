// UC11 step 2 baseline: a rules-only extractor (regular expressions, no AI). It handles the layouts it was written
// for and nothing else. Its job in this build is to show where fixed patterns stop working.
const MONTHS = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
const pad = (n) => String(n).padStart(2, "0");

export function parseAck(text) {
  const po = text.match(/PO[\s-]?(\d{5})/i);
  // Dates: ISO, or "12 February 2027". The last date that follows a delivery word wins.
  let delivery = null;
  for (const line of text.split(/\r?\n/)) {
    if (!/deliver|due/i.test(line)) continue;
    const iso = line.match(/(\d{4})-(\d{2})-(\d{2})/);
    const long = line.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
    if (iso) delivery = `${iso[1]}-${iso[2]}-${iso[3]}`;
    else if (long && MONTHS[long[2].toLowerCase()]) delivery = `${long[3]}-${pad(MONTHS[long[2].toLowerCase()])}-${pad(long[1])}`;
  }
  const lines = [];
  // 1. Table rows: "1   M12 anchor bolt   400   0.85"
  for (const m of text.matchAll(/^\s*\d+\s+(.+?)\s{2,}(\d+)\s+([\d.]+)\s*$/gm)) lines.push({ item: m[1].trim(), quantity: Number(m[2]), unitPrice: Number(m[3]) });
  // 2. "Door hanger roller x 80 @ 6.75"
  if (!lines.length) for (const m of text.matchAll(/^(.+?)\s+x\s+(\d+)\s+@\s+([\d.]+)\s*$/gim)) lines.push({ item: m[1].trim(), quantity: Number(m[2]), unitPrice: Number(m[3]) });
  // 3. Key: value blocks: "Item: ...", "Quantity: ...", "Unit price: ..."
  if (!lines.length) {
    const item = text.match(/^Item:\s*(.+)$/im), qty = text.match(/^Quantity:\s*(\d+)/im), price = text.match(/^Unit price:\s*([\d.]+)/im);
    if (item && qty && price) lines.push({ item: item[1].trim(), quantity: Number(qty[1]), unitPrice: Number(price[1]) });
  }
  return { poNumber: po ? `PO-${po[1]}` : null, lines, confirmedDelivery: delivery };
}
