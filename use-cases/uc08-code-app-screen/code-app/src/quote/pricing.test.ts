import { describe, expect, it } from "vitest";
import sample from "../data/sample-quote-response.json";
import { parseQuote, priceConfiguration, QuoteFormatError, selectionBlocker } from "./pricing";

const quote = parseQuote(sample);
const byCode = (code: string) => quote.configurations.find((c) => c.code === code)!;

describe("parseQuote", () => {
  it("reads all four levels of the sample", () => {
    expect(quote.quoteId).toBe("Q-24017");
    expect(quote.configurations.map((c) => c.type)).toEqual(["standard", "custom"]);
    expect(byCode("CFG-A").components[0].pricing.rules[0]).toEqual({ kind: "discount", reason: "Framework agreement", percent: 5 });
  });

  it("names the exact path of a bad value", () => {
    const bad = structuredClone(sample) as typeof sample;
    (bad.configurations[1].components[1].pricing.rules[0] as { fixed: unknown }).fixed = "2400";
    expect(() => parseQuote(bad)).toThrow(new QuoteFormatError("configurations[1].components[1].pricing.rules[0].fixed: expected a number"));
  });

  it("rejects a rule kind it doesn't know instead of ignoring it", () => {
    const bad = structuredClone(sample) as typeof sample;
    (bad.configurations[0].components[0].pricing.rules[0] as { kind: string }).kind = "rebate";
    expect(() => parseQuote(bad)).toThrow(/unknown rule kind "rebate"/);
  });

  it("rejects an unknown configuration type", () => {
    const bad = structuredClone(sample) as typeof sample;
    (bad.configurations[0] as { type: string }).type = "modular";
    expect(() => parseQuote(bad)).toThrow(/unknown configuration type "modular"/);
  });
});

describe("priceConfiguration", () => {
  it("prices CFG-A: 5% discount on the machine, 12% surcharge on 6 landing doors", () => {
    const p = priceConfiguration(byCode("CFG-A"));
    expect(p.lines.map((l) => l.total)).toEqual([17480, 12600, 9072]);
    expect(p.total).toBe(39152);
    expect(p.adjustments).toBe(52);
  });

  it("prices CFG-B: fixed 2,400 engineering charge added once", () => {
    const p = priceConfiguration(byCode("CFG-B"));
    expect(p.lines.map((l) => l.total)).toEqual([18400, 33600, 8100]);
    expect(p.total).toBe(60100);
  });
});

describe("selectionBlocker", () => {
  it("lets a standard configuration be chosen", () => expect(selectionBlocker(byCode("CFG-A"))).toBeNull());
  it("blocks a custom configuration with a blocking engineering note", () =>
    expect(selectionBlocker(byCode("CFG-B"))).toMatch(/wind-load check/));
  it("allows a custom configuration once no note is blocking", () => {
    const cfg = structuredClone(byCode("CFG-B"));
    if (cfg.type === "custom") cfg.engineeringNotes[0].blocking = false;
    expect(selectionBlocker(cfg)).toBeNull();
  });
});
