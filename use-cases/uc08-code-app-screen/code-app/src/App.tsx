import { useEffect, useMemo, useState } from "react";
import sample from "./data/sample-quote-response.json";
import { parseQuote, priceConfiguration, selectionBlocker, type ConfigurationPrice } from "./quote/pricing";
import type { PricingRule } from "./quote/types";
import { Srs_quoteselectionsService } from "./generated";
import type { Srs_quoteselections } from "./generated/models/Srs_quoteselectionsModel";

const money = (n: number, currency: string) => new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
const ruleText = (r: PricingRule) => r.kind === "engineering" ? `${r.reason}: +${r.fixed.toLocaleString("en-US")} fixed` : `${r.reason}: ${r.kind === "discount" ? "-" : "+"}${r.percent}%`;

type View = "tree" | "summary";

export default function App() {
  const quote = useMemo(() => parseQuote(sample), []);
  const priced = useMemo(() => quote.configurations.map(priceConfiguration), [quote]);
  const [code, setCode] = useState(priced[0].configuration.code);
  const [view, setView] = useState<View>("tree");
  const [saved, setSaved] = useState<Srs_quoteselections[]>([]);
  const [status, setStatus] = useState<string>("");
  const current = priced.find((p) => p.configuration.code === code)!;
  const blocker = selectionBlocker(current.configuration);

  async function loadSaved() {
    const r = await Srs_quoteselectionsService.getAll({ filter: `srs_quoteid eq '${quote.quoteId}'`, orderBy: ["createdon desc"], top: 5,
      select: ["srs_name", "srs_configurationcode", "srs_total", "createdon"] });
    if (r.success) setSaved(r.data); else setStatus(`Couldn't load saved choices: ${r.error?.message ?? "unknown error"}`);
  }
  useEffect(() => { void loadSaved(); }, []);

  async function choose(p: ConfigurationPrice) {
    setStatus("Saving...");
    const r = await Srs_quoteselectionsService.create({
      srs_name: `${quote.quoteId} ${p.configuration.code}`, srs_quoteid: quote.quoteId,
      srs_configurationcode: p.configuration.code, srs_total: p.total, statecode: 0,
    });
    setStatus(r.success ? `Saved ${p.configuration.code} for ${quote.quoteId}: ${money(p.total, quote.currency)}` : `Save failed: ${r.error?.message ?? "unknown error"}`);
    if (r.success) await loadSaved();
  }

  return (
    <div className="app">
      <header>
        <div>
          <p className="eyebrow">Liftgear Quotes (fictional)</p>
          <h1>Quote {quote.quoteId} · {quote.customer}</h1>
        </div>
        <span className="pill">{quote.configurations.length} configurations</span>
      </header>

      <div className="layout">
        <nav className="configs" aria-label="Configurations">
          {priced.map((p) => (
            <button key={p.configuration.code} className={`config ${p.configuration.code === code ? "active" : ""}`} onClick={() => setCode(p.configuration.code)}>
              <span className={`type ${p.configuration.type}`}>{p.configuration.type}</span>
              <strong>{p.configuration.code}</strong>
              <span>{p.configuration.label}</span>
              <span className="total">{money(p.total, quote.currency)}</span>
            </button>
          ))}
        </nav>

        <main>
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={view === "tree"} onClick={() => setView("tree")}>Component tree</button>
            <button role="tab" aria-selected={view === "summary"} onClick={() => setView("summary")}>Price summary</button>
          </div>

          {view === "tree" ? (
            <ul className="tree">
              <li><strong>{current.configuration.code}</strong> {current.configuration.label}
                <ul>
                  {current.lines.map((l) => (
                    <li key={l.component.part}>
                      {l.component.part} × {l.component.qty} <span className="muted">base {l.component.pricing.base.toLocaleString("en-US")}</span>
                      {l.effects.length > 0 && (
                        <ul>{l.effects.map((e, i) => <li key={i} className={e.amount < 0 ? "neg" : "pos"}>{ruleText(e.rule)}</li>)}</ul>
                      )}
                    </li>
                  ))}
                </ul>
              </li>
              {current.configuration.type === "custom" && current.configuration.engineeringNotes.map((n, i) => (
                <li key={`n${i}`} className={n.blocking ? "note blocking" : "note"}>{n.by}: {n.note}{n.blocking ? " (blocking)" : ""}</li>
              ))}
            </ul>
          ) : (
            <table className="summary">
              <thead><tr><th>Part</th><th>Qty</th><th>Subtotal</th><th>Adjustments</th><th>Total</th></tr></thead>
              <tbody>
                {current.lines.map((l) => (
                  <tr key={l.component.part}>
                    <td>{l.component.part}</td><td>{l.component.qty}</td><td>{money(l.subtotal, quote.currency)}</td>
                    <td>{l.effects.length ? money(l.total - l.subtotal, quote.currency) : "-"}</td><td>{money(l.total, quote.currency)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><td colSpan={4}>Total</td><td>{money(current.total, quote.currency)}</td></tr></tfoot>
            </table>
          )}

          <div className="choose">
            <button className="primary" disabled={!!blocker} onClick={() => void choose(current)}>Choose {current.configuration.code}</button>
            {blocker && <span className="blocker">{blocker}</span>}
            {status && <span className="status">{status}</span>}
          </div>

          <section className="saved">
            <h2>Saved choices in Dataverse</h2>
            {saved.length === 0 ? <p className="muted">None yet.</p> : (
              <ul>{saved.map((s) => <li key={s.srs_quoteselectionid}>{s.srs_name} · {money(s.srs_total ?? 0, quote.currency)} · {s.createdon ? new Date(s.createdon).toLocaleString("en-GB") : ""}</li>)}</ul>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
