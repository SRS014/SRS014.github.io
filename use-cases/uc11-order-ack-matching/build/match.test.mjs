// node --test build/match.test.mjs  (from the use case folder)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { matchAck, normalizePo } from "./match.mjs";

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const tol = read("../rules.json").tolerances;
const pos = read("../samples/purchase-orders.json");
const expected = read("../samples/expected-extractions.json");
const toExt = (e) => ({ poNumber: e.poNumber, confirmedDelivery: e.confirmedDelivery, lines: e.lines.map(([item, quantity, unitPrice]) => ({ item, quantity, unitPrice })) });
const poFor = (n) => pos.find((p) => p.poNumber === normalizePo(n));
const run = (file) => { const e = toExt(expected[file]); return matchAck(e, poFor(e.poNumber), tol); };

test("README expectations: 3 matches, 2 exceptions", () => {
  assert.equal(run("ack-01-clean.txt").outcome, "Match");
  assert.equal(run("ack-02-clean.txt").outcome, "Match");
  assert.equal(run("ack-05-messy.txt").outcome, "Match");
  const price = run("ack-03-price.txt"); assert.equal(price.outcome, "Exception"); assert.match(price.reasons.join(), /\+4\.5%/);
  const late = run("ack-04-date.txt"); assert.equal(late.outcome, "Exception"); assert.match(late.reasons.join(), /9 days after/);
});
test("exactly 2% over is allowed, 2.1% is not", () => {
  const po = { requestedDelivery: "2027-01-10", lines: [{ item: "A", quantity: 1, unitPrice: 100 }] };
  assert.equal(matchAck({ poNumber: "PO-1", confirmedDelivery: "2027-01-10", lines: [{ item: "A", quantity: 1, unitPrice: 102 }] }, po, tol).outcome, "Match");
  assert.equal(matchAck({ poNumber: "PO-1", confirmedDelivery: "2027-01-10", lines: [{ item: "A", quantity: 1, unitPrice: 102.1 }] }, po, tol).outcome, "Exception");
});
test("5 days late is allowed, 6 is not; early is fine", () => {
  const po = { requestedDelivery: "2027-01-10", lines: [{ item: "A", quantity: 1, unitPrice: 1 }] };
  const at = (d) => matchAck({ confirmedDelivery: d, lines: [{ item: "A", quantity: 1, unitPrice: 1 }] }, po, tol).outcome;
  assert.equal(at("2027-01-15"), "Match"); assert.equal(at("2027-01-16"), "Exception"); assert.equal(at("2027-01-01"), "Match");
});
test("quantity must match exactly; missing lines and unknown POs are exceptions", () => {
  const po = { requestedDelivery: "2027-01-10", lines: [{ item: "A", quantity: 10, unitPrice: 1 }, { item: "B", quantity: 1, unitPrice: 1 }] };
  const r = matchAck({ confirmedDelivery: "2027-01-10", lines: [{ item: "a", quantity: 9, unitPrice: 1 }] }, po, tol);
  assert.equal(r.outcome, "Exception"); assert.equal(r.reasons.length, 3);
  assert.equal(matchAck({ poNumber: "PO-99999", lines: [] }, undefined, tol).outcome, "Exception");
});
test("PO numbers are normalized", () => { assert.equal(normalizePo("ur ref PO 50105"), "PO-50105"); assert.equal(normalizePo("nothing"), null); });
