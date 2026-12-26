// Parsing and pricing for the quote response. Pure functions, so they can be unit tested
// without Power Apps. This is the part a custom page would hold in nested Power Fx.
import type { Component, Configuration, PricingRule, QuoteResponse } from "./types";

export class QuoteFormatError extends Error {}

const fail = (path: string, msg: string): never => { throw new QuoteFormatError(`${path}: ${msg}`); };
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v: unknown, path: string) => (typeof v === "number" && Number.isFinite(v) ? v : fail(path, "expected a number"));
const str = (v: unknown, path: string) => (typeof v === "string" && v.length > 0 ? v : fail(path, "expected text"));
const arr = (v: unknown, path: string) => (Array.isArray(v) ? v : fail(path, "expected a list"));

function parseRule(v: unknown, path: string): PricingRule {
  if (!isObj(v)) return fail(path, "expected a rule");
  const reason = str(v.reason, `${path}.reason`);
  switch (v.kind) {
    case "discount": case "surcharge": return { kind: v.kind, reason, percent: num(v.percent, `${path}.percent`) };
    case "engineering": return { kind: "engineering", reason, fixed: num(v.fixed, `${path}.fixed`) };
    default: return fail(`${path}.kind`, `unknown rule kind "${String(v.kind)}"`);
  }
}

function parseComponent(v: unknown, path: string): Component {
  if (!isObj(v) || !isObj(v.pricing)) return fail(path, "expected a component with pricing");
  return {
    part: str(v.part, `${path}.part`),
    qty: num(v.qty, `${path}.qty`),
    pricing: {
      base: num(v.pricing.base, `${path}.pricing.base`),
      rules: arr(v.pricing.rules, `${path}.pricing.rules`).map((r, i) => parseRule(r, `${path}.pricing.rules[${i}]`)),
    },
  };
}

function parseConfiguration(v: unknown, path: string): Configuration {
  if (!isObj(v)) return fail(path, "expected a configuration");
  const base = {
    code: str(v.code, `${path}.code`),
    label: str(v.label, `${path}.label`),
    components: arr(v.components, `${path}.components`).map((c, i) => parseComponent(c, `${path}.components[${i}]`)),
  };
  if (v.type === "standard") return { ...base, type: "standard" };
  if (v.type === "custom") {
    const notes = arr(v.engineeringNotes ?? [], `${path}.engineeringNotes`).map((n, i) => {
      if (!isObj(n)) return fail(`${path}.engineeringNotes[${i}]`, "expected a note");
      return { by: str(n.by, `${path}.engineeringNotes[${i}].by`), note: str(n.note, `${path}.engineeringNotes[${i}].note`), blocking: n.blocking === true };
    });
    return { ...base, type: "custom", engineeringNotes: notes };
  }
  return fail(`${path}.type`, `unknown configuration type "${String(v.type)}"`);
}

export function parseQuote(v: unknown): QuoteResponse {
  if (!isObj(v)) return fail("quote", "expected an object");
  return {
    quoteId: str(v.quoteId, "quoteId"),
    customer: str(v.customer, "customer"),
    currency: str(v.currency, "currency"),
    configurations: arr(v.configurations, "configurations").map((c, i) => parseConfiguration(c, `configurations[${i}]`)),
  };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface RuleEffect { rule: PricingRule; amount: number }
export interface ComponentPrice { component: Component; subtotal: number; effects: RuleEffect[]; total: number }

// Percent rules apply to base x qty. Fixed engineering charges are added once per component.
export function priceComponent(component: Component): ComponentPrice {
  const subtotal = component.pricing.base * component.qty;
  const effects = component.pricing.rules.map((rule): RuleEffect => {
    switch (rule.kind) {
      case "discount": return { rule, amount: round2(-subtotal * rule.percent / 100) };
      case "surcharge": return { rule, amount: round2(subtotal * rule.percent / 100) };
      case "engineering": return { rule, amount: rule.fixed };
    }
  });
  return { component, subtotal, effects, total: round2(subtotal + effects.reduce((s, e) => s + e.amount, 0)) };
}

export interface ConfigurationPrice { configuration: Configuration; lines: ComponentPrice[]; total: number; adjustments: number }

export function priceConfiguration(configuration: Configuration): ConfigurationPrice {
  const lines = configuration.components.map(priceComponent);
  const total = round2(lines.reduce((s, l) => s + l.total, 0));
  const adjustments = round2(lines.reduce((s, l) => s + l.effects.reduce((a, e) => a + e.amount, 0), 0));
  return { configuration, lines, total, adjustments };
}

// A standard configuration can always be chosen. A custom one can't while any engineering
// note is blocking: that's the "different processing per response type".
export function selectionBlocker(configuration: Configuration): string | null {
  if (configuration.type === "standard") return null;
  const blocking = configuration.engineeringNotes.filter((n) => n.blocking);
  return blocking.length ? `Waiting on engineering: ${blocking.map((n) => n.note).join(" ")}` : null;
}
