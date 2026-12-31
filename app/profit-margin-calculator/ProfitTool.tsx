"use client";
import { useMemo, useState } from "react";
import { formatRs } from "@/lib/site";

export default function ProfitTool() {
  const [cost, setCost] = useState("");
  const [price, setPrice] = useState("");
  const [qty, setQty] = useState("1");

  const r = useMemo(() => {
    const c = parseFloat(cost.replace(/,/g, "")),
      p = parseFloat(price.replace(/,/g, "")),
      q = parseFloat(qty.replace(/,/g, ""));
    if (!isFinite(c) || !isFinite(p) || c < 0 || p < 0) return null;
    const profit = p - c;
    const margin = p > 0 ? (profit / p) * 100 : 0;
    const markup = c > 0 ? (profit / c) * 100 : 0;
    const quantity = isFinite(q) && q > 0 ? q : 1;
    return { profit, margin, markup, totalProfit: profit * quantity, quantity };
  }, [cost, price, qty]);

  return (
    <div className="card">
      <div className="grid-2">
        <div className="field">
          <label htmlFor="cost">Cost price — khareed qeemat (Rs.)</label>
          <input id="cost" value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" placeholder="e.g. 800" />
        </div>
        <div className="field">
          <label htmlFor="price">Selling price — farokht qeemat (Rs.)</label>
          <input id="price" value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="e.g. 1000" />
        </div>
        <div className="field">
          <label htmlFor="qty">Quantity (kitni items)</label>
          <input id="qty" value={qty} onChange={(e) => setQty(e.target.value)} inputMode="decimal" />
        </div>
      </div>
      {r ? (
        <div className="result" aria-live="polite">
          <div>Profit per item {r.profit < 0 ? "(nuqsan!)" : ""}</div>
          <div className="big" style={r.profit < 0 ? { color: "#b3261e" } : undefined}>
            {formatRs(r.profit)}
          </div>
          <table className="result-table">
            <tbody>
              <tr><td>Profit margin % (selling price par)</td><td>{r.margin.toFixed(2)}%</td></tr>
              <tr><td>Markup % (cost price par)</td><td>{r.markup.toFixed(2)}%</td></tr>
              <tr><td>Total profit ({r.quantity} items)</td><td>{formatRs(r.totalProfit)}</td></tr>
            </tbody>
          </table>
          <p className="hint">
            Margin aur markup mein farq: margin farokht qeemat ka hissa hai, markup khareed
            qeemat par izafa hai. Dukaan-dar aam tor par markup dekhte hain.
          </p>
        </div>
      ) : (
        <p className="hint">Cost aur selling price likhte hi munafa calculate ho jayega.</p>
      )}
    </div>
  );
}
