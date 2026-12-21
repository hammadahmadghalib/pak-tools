"use client";
import { useMemo, useState } from "react";
import { formatRs } from "@/lib/site";

type Slab = { upTo: number; rate: number; fixed: number; label: string };

// Salaried individuals, Finance Act slabs. Verify with FBR before filing.
const SLABS: Record<string, { slabs: Slab[]; surcharge: boolean; note: string }> = {
  "2026-27": {
    surcharge: false,
    note: "Tax Year 2027 (1 July 2026 – 30 June 2027)",
    slabs: [
      { upTo: 600_000, rate: 0, fixed: 0, label: "Up to Rs. 600,000 — 0%" },
      { upTo: 1_200_000, rate: 0.01, fixed: 0, label: "Rs. 600,001 – 1,200,000 — 1% of amount above 600,000" },
      { upTo: 2_200_000, rate: 0.11, fixed: 6_000, label: "Rs. 1,200,001 – 2,200,000 — Rs. 6,000 + 11%" },
      { upTo: 3_200_000, rate: 0.2, fixed: 116_000, label: "Rs. 2,200,001 – 3,200,000 — Rs. 116,000 + 20%" },
      { upTo: 4_100_000, rate: 0.25, fixed: 316_000, label: "Rs. 3,200,001 – 4,100,000 — Rs. 316,000 + 25%" },
      { upTo: 5_600_000, rate: 0.29, fixed: 541_000, label: "Rs. 4,100,001 – 5,600,000 — Rs. 541,000 + 29%" },
      { upTo: 7_000_000, rate: 0.32, fixed: 976_000, label: "Rs. 5,600,001 – 7,000,000 — Rs. 976,000 + 32%" },
      { upTo: Infinity, rate: 0.35, fixed: 1_424_000, label: "Above Rs. 7,000,000 — Rs. 1,424,000 + 35%" },
    ],
  },
  "2025-26": {
    surcharge: true,
    note: "Tax Year 2026 (1 July 2025 – 30 June 2026)",
    slabs: [
      { upTo: 600_000, rate: 0, fixed: 0, label: "Up to Rs. 600,000 — 0%" },
      { upTo: 1_200_000, rate: 0.01, fixed: 0, label: "Rs. 600,001 – 1,200,000 — 1% of amount above 600,000" },
      { upTo: 2_200_000, rate: 0.11, fixed: 6_000, label: "Rs. 1,200,001 – 2,200,000 — Rs. 6,000 + 11%" },
      { upTo: 3_200_000, rate: 0.23, fixed: 116_000, label: "Rs. 2,200,001 – 3,200,000 — Rs. 116,000 + 23%" },
      { upTo: 4_100_000, rate: 0.3, fixed: 346_000, label: "Rs. 3,200,001 – 4,100,000 — Rs. 346,000 + 30%" },
      { upTo: Infinity, rate: 0.35, fixed: 616_000, label: "Above Rs. 4,100,000 — Rs. 616,000 + 35%" },
    ],
  },
};

function slabBase(slabs: Slab[], i: number): number {
  return i === 0 ? 0 : slabs[i - 1].upTo;
}

export default function TaxTool() {
  const [year, setYear] = useState("2026-27");
  const [mode, setMode] = useState<"monthly" | "annual">("monthly");
  const [amount, setAmount] = useState("");

  const result = useMemo(() => {
    const n = parseFloat(amount.replace(/,/g, ""));
    if (!isFinite(n) || n <= 0) return null;
    const annual = mode === "monthly" ? n * 12 : n;
    const cfg = SLABS[year];
    const idx = cfg.slabs.findIndex((s) => annual <= s.upTo);
    const slab = cfg.slabs[idx === -1 ? cfg.slabs.length - 1 : idx];
    const base = slabBase(cfg.slabs, cfg.slabs.indexOf(slab));
    let tax = slab.fixed + (annual - base) * slab.rate;
    let surchargeAmt = 0;
    if (cfg.surcharge && annual > 10_000_000) {
      surchargeAmt = tax * 0.09;
      tax += surchargeAmt;
    }
    return {
      annual,
      tax,
      surchargeAmt,
      monthlyTax: tax / 12,
      monthlyNet: annual / 12 - tax / 12,
      annualNet: annual - tax,
      effective: (tax / annual) * 100,
      slabLabel: slab.label,
    };
  }, [amount, mode, year]);

  return (
    <div className="card">
      <div className="grid-2">
        <div className="field">
          <label htmlFor="year">Tax year (saal)</label>
          <select id="year" value={year} onChange={(e) => setYear(e.target.value)}>
            <option value="2026-27">2026-27 (Tax Year 2027)</option>
            <option value="2025-26">2025-26 (Tax Year 2026)</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="mode">Salary monthly hai ya annual?</label>
          <select id="mode" value={mode} onChange={(e) => setMode(e.target.value as "monthly" | "annual")}>
            <option value="monthly">Monthly salary</option>
            <option value="annual">Annual salary (saal ki)</option>
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="salary">
          {mode === "monthly" ? "Monthly salary (Rs.)" : "Annual salary (Rs.)"}
        </label>
        <input
          id="salary"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          inputMode="decimal"
          placeholder={mode === "monthly" ? "e.g. 150000" : "e.g. 1800000"}
        />
        <p className="hint">Taxable salary likhein (allowances shamil karke jo taxable hon).</p>
      </div>

      {result ? (
        <div className="result" aria-live="polite">
          <div>Monthly tax</div>
          <div className="big">{formatRs(result.monthlyTax)}</div>
          <table className="result-table">
            <tbody>
              <tr><td>Annual salary</td><td>{formatRs(result.annual)}</td></tr>
              <tr><td>Annual tax ({SLABS[year].note})</td><td>{formatRs(result.tax)}</td></tr>
              {result.surchargeAmt > 0 ? (
                <tr><td>Surcharge 9% (income 1 crore se zyada)</td><td>{formatRs(result.surchargeAmt)}</td></tr>
              ) : null}
              <tr><td>Monthly salary tax ke baad</td><td>{formatRs(result.monthlyNet)}</td></tr>
              <tr><td>Annual salary tax ke baad</td><td>{formatRs(result.annualNet)}</td></tr>
              <tr><td>Effective tax rate</td><td>{result.effective.toFixed(2)}%</td></tr>
              <tr><td>Aap ka slab</td><td style={{ textAlign: "right" }}>{result.slabLabel}</td></tr>
            </tbody>
          </table>
        </div>
      ) : (
        <p className="hint">Salary likhte hi tax calculate ho jayega. Rs. 50,000/month tak tax zero hai.</p>
      )}

      <h3>FBR Salary Tax Slabs {year}</h3>
      <table className="result-table">
        <thead><tr><th>Annual taxable income</th><th>Tax</th></tr></thead>
        <tbody>
          {SLABS[year].slabs.map((s) => (
            <tr key={s.label}><td colSpan={2}>{s.label}</td></tr>
          ))}
        </tbody>
      </table>
      <p className="hint">
        ⚠️ Yeh sirf estimate hai, salaried individuals ke liye. Tax qanoon har budget mein
        badal sakta hai — return file karne se pehle FBR (fbr.gov.pk) ya tax advisor se
        lazmi verify karein.
      </p>
    </div>
  );
}
