// Types for the Liftgear quote API response (fictional). Four levels:
// quote -> configurations -> components -> pricing rules.
export type PricingRule =
  | { kind: "discount"; reason: string; percent: number }
  | { kind: "surcharge"; reason: string; percent: number }
  | { kind: "engineering"; reason: string; fixed: number };

export interface Component {
  part: string;
  qty: number;
  pricing: { base: number; rules: PricingRule[] };
}

export interface EngineeringNote { by: string; note: string; blocking: boolean }

interface ConfigurationBase { code: string; label: string; components: Component[] }
export interface StandardConfiguration extends ConfigurationBase { type: "standard" }
export interface CustomConfiguration extends ConfigurationBase { type: "custom"; engineeringNotes: EngineeringNote[] }
export type Configuration = StandardConfiguration | CustomConfiguration;

export interface QuoteResponse {
  quoteId: string;
  customer: string;
  currency: string;
  configurations: Configuration[];
}
