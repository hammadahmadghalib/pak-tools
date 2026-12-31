"use client";
import { useMemo, useState } from "react";
import { formatRs } from "@/lib/site";

function monthLabel(start: Date, add: number): string {
  const d = new Date(start.getFullYear(), start.getMonth() + add, 1);
  return d.toLocaleDateString("en-PK", { month: "long", year: "numeric" });
}

export default function CommitteeTool() {
  const now = new Date();
  const defaultStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [members, setMembers] = useState("10");
  const [qist, setQist] = useState("10000");
  const [startMonth, setStartMonth] = useState(defaultStart);
  const [copied, setCopied] = useState(false);

  const r = useMemo(() => {
    const m = parseInt(members.replace(/,/g, ""), 10);
    const q = parseFloat(qist.replace(/,/g, ""));
    const [y, mo] = startMonth.split("-").map(Number);
    if (!isFinite(m) || m < 2 || m > 100 || !isFinite(q) || q <= 0 || !y || !mo) return null;
    const start = new Date(y, mo - 1, 1);
    const pool = m * q;
    const schedule = Array.from({ length: m }, (_, i) => ({
      month: monthLabel(start, i),
      member: i + 1,
      amount: pool,
    }));
    return { m, q, pool, schedule, endLabel: monthLabel(start, m - 1) };
  }, [members, qist, startMonth]);

  const summary = r
    ? [
        `Committee hisaab — ${r.m} members, har mahina qist ${formatRs(r.q)}`,
        `Har mahina total pool: ${formatRs(r.pool)}`,
        `Duration: ${r.m} mahinay (${r.schedule[0].month} se ${r.endLabel} tak)`,
        "",
        "Baari schedule:",
        ...r.schedule.map((s) => `${s.month}: Member ${s.member} ko ${formatRs(s.amount)}`),
        "",
        "Committee ka hisaab phone mein rakhein: committeeyaar.vercel.app (14 din FREE)",
      ].join("\n")
    : "";

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="card">
      <div className="grid-2">
        <div className="field">
          <label htmlFor="members">Members kitne hain?</label>
          <input
            id="members"
            value={members}
            onChange={(e) => setMembers(e.target.value)}
            inputMode="numeric"
            placeholder="e.g. 10"
          />
        </div>
        <div className="field">
          <label htmlFor="qist">Har mahina qist (Rs.)</label>
          <input
            id="qist"
            value={qist}
            onChange={(e) => setQist(e.target.value)}
            inputMode="decimal"
            placeholder="e.g. 10000"
          />
        </div>
        <div className="field">
          <label htmlFor="start">Committee kab shuru hogi?</label>
          <input
            id="start"
            type="month"
            value={startMonth}
            onChange={(e) => setStartMonth(e.target.value)}
          />
        </div>
      </div>
      {r ? (
        <div className="result" aria-live="polite">
          <div>Har mahina total pool (ek member ki baari)</div>
          <div className="big">{formatRs(r.pool)}</div>
          <table className="result-table">
            <tbody>
              <tr><td>Members</td><td>{r.m}</td></tr>
              <tr><td>Har member ki monthly qist</td><td>{formatRs(r.q)}</td></tr>
              <tr><td>Committee duration</td><td>{r.m} mahinay</td></tr>
              <tr><td>Aakhri baari</td><td>{r.endLabel}</td></tr>
              <tr className="total"><td>Har member total dega / lega</td><td>{formatRs(r.pool)}</td></tr>
            </tbody>
          </table>
          <h3 style={{ margin: "14px 0 4px" }}>Baari schedule</h3>
          <table className="result-table">
            <thead>
              <tr><th>Mahina</th><th>Baari kis ki</th><th>Raqam</th></tr>
            </thead>
            <tbody>
              {r.schedule.map((s) => (
                <tr key={s.member}>
                  <td>{s.month}</td>
                  <td>Member {s.member}</td>
                  <td>{formatRs(s.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="hint">
            Baari ka order aap apni marzi se badal sakte hain — qura-andazi se ya pehle se
            tay karke. Har member poori committee mein {formatRs(r.pool)} dega aur apni
            baari par {formatRs(r.pool)} lega.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
            <button type="button" className="btn btn-small" onClick={copySummary}>
              {copied ? "Copy ho gaya ✓" : "Summary copy karein"}
            </button>
            <a
              className="btn btn-small btn-outline"
              href={`https://wa.me/?text=${encodeURIComponent(summary)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp par share karein
            </a>
          </div>
        </div>
      ) : (
        <p className="hint">
          Members (2 se 100) aur qist likhein, committee ka poora hisaab aur baari schedule
          foran ban jayega.
        </p>
      )}
    </div>
  );
}
