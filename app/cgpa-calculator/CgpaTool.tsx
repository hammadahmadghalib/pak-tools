"use client";
import { useMemo, useState } from "react";

type Subject = { name: string; credits: string; grade: string };

// Common Pakistani university 4.0 grade mappings
const MAPPINGS: Record<string, { label: string; points: Record<string, number> }> = {
  standard: {
    label: "Standard 4.0 (A=4.0, A−=3.7, B+=3.3, B=3.0…)",
    points: {
      A: 4.0, "A-": 3.7, "B+": 3.3, B: 3.0, "B-": 2.7,
      "C+": 2.3, C: 2.0, "C-": 1.7, "D+": 1.3, D: 1.0, F: 0,
    },
  },
  half: {
    label: "Half-point 4.0 (A=4.0, B+=3.5, B=3.0, C+=2.5, C=2.0…)",
    points: {
      A: 4.0, "B+": 3.5, B: 3.0, "C+": 2.5, C: 2.0, D: 1.0, F: 0,
    },
  },
};

function num(v: string): number {
  const n = parseFloat(v.replace(/,/g, ""));
  return isFinite(n) && n > 0 ? n : 0;
}

// Round half-up for display. Plain toFixed shows 3.525 as "3.52" because the
// float is 3.5249999...; the tiny epsilon restores the hand-calculated 3.53.
function fmt(x: number, dp: number): string {
  const f = 10 ** dp;
  return (Math.round((x + 1e-9) * f) / f).toFixed(dp);
}

export default function CgpaTool() {
  const [mapping, setMapping] = useState<keyof typeof MAPPINGS>("standard");
  const [subjects, setSubjects] = useState<Subject[]>([
    { name: "", credits: "3", grade: "A" },
    { name: "", credits: "3", grade: "B+" },
    { name: "", credits: "3", grade: "B" },
    { name: "", credits: "2", grade: "A-" },
    { name: "", credits: "1", grade: "A" },
  ]);
  const [prevCgpa, setPrevCgpa] = useState("");
  const [prevCredits, setPrevCredits] = useState("");

  const grades = Object.keys(MAPPINGS[mapping].points);

  function changeMapping(m: keyof typeof MAPPINGS) {
    setMapping(m);
    const valid = Object.keys(MAPPINGS[m].points);
    setSubjects((rows) =>
      rows.map((r) => ({ ...r, grade: valid.includes(r.grade) ? r.grade : "B" }))
    );
  }

  function update(i: number, patch: Partial<Subject>) {
    setSubjects((rows) => rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  }

  const r = useMemo(() => {
    const points = MAPPINGS[mapping].points;
    let totalCredits = 0;
    let totalPoints = 0;
    for (const s of subjects) {
      const c = num(s.credits);
      const p = points[s.grade];
      if (c > 0 && p !== undefined) {
        totalCredits += c;
        totalPoints += c * p;
      }
    }
    if (totalCredits === 0) return null;
    const gpa = totalPoints / totalCredits;
    const pc = num(prevCredits);
    const pg = parseFloat(prevCgpa.replace(/,/g, ""));
    const hasPrev = pc > 0 && isFinite(pg) && pg >= 0 && pg <= 4;
    const cgpa = hasPrev ? (pg * pc + totalPoints) / (pc + totalCredits) : gpa;
    const cgpaCredits = hasPrev ? pc + totalCredits : totalCredits;
    return {
      gpa,
      cgpa,
      totalCredits,
      cgpaCredits,
      hasPrev,
      percentage: (cgpa / 4) * 100,
    };
  }, [subjects, mapping, prevCgpa, prevCredits]);

  return (
    <div className="card">
      <div className="field">
        <label htmlFor="mapping">University ka grade system (4.0 scale)</label>
        <select
          id="mapping"
          value={mapping}
          onChange={(e) => changeMapping(e.target.value as keyof typeof MAPPINGS)}
        >
          {Object.entries(MAPPINGS).map(([key, m]) => (
            <option key={key} value={key}>{m.label}</option>
          ))}
        </select>
        <p className="hint">
          Har university ka grade points table thora alag ho sakta hai — apni university ke
          transcript wala system select karein.
        </p>
      </div>

      {subjects.map((s, i) => (
        <div className="grid-2" key={i} style={{ marginTop: 10, alignItems: "end" }}>
          <div className="field">
            <label htmlFor={`name-${i}`}>Subject {i + 1} (naam, optional)</label>
            <input
              id={`name-${i}`}
              value={s.name}
              onChange={(e) => update(i, { name: e.target.value })}
              placeholder={`e.g. Subject ${i + 1}`}
            />
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor={`credits-${i}`}>Credit hours</label>
              <input
                id={`credits-${i}`}
                value={s.credits}
                onChange={(e) => update(i, { credits: e.target.value })}
                inputMode="decimal"
                placeholder="3"
              />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor={`grade-${i}`}>Grade</label>
              <select
                id={`grade-${i}`}
                value={s.grade}
                onChange={(e) => update(i, { grade: e.target.value })}
              >
                {grades.map((g) => (
                  <option key={g} value={g}>
                    {g} ({MAPPINGS[mapping].points[g].toFixed(1)})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="btn btn-small btn-danger"
              style={{ alignSelf: "end", marginBottom: 2 }}
              onClick={() => setSubjects((rows) => rows.filter((_, j) => j !== i))}
              disabled={subjects.length <= 1}
              aria-label={`Subject ${i + 1} hatayein`}
            >
              ✕
            </button>
          </div>
        </div>
      ))}

      <div style={{ marginTop: 12 }}>
        <button
          type="button"
          className="btn btn-small btn-outline"
          onClick={() =>
            setSubjects((rows) => [...rows, { name: "", credits: "3", grade: "B" }])
          }
        >
          + Subject add karein
        </button>
      </div>

      <div className="grid-2" style={{ marginTop: 16 }}>
        <div className="field">
          <label htmlFor="prevCgpa">Pichla CGPA (agar hai, optional)</label>
          <input id="prevCgpa" value={prevCgpa} onChange={(e) => setPrevCgpa(e.target.value)} inputMode="decimal" placeholder="e.g. 3.25" />
        </div>
        <div className="field">
          <label htmlFor="prevCredits">Pichlay total credit hours (optional)</label>
          <input id="prevCredits" value={prevCredits} onChange={(e) => setPrevCredits(e.target.value)} inputMode="decimal" placeholder="e.g. 60" />
        </div>
      </div>
      <p className="hint">
        Overall CGPA chahiye to pichla CGPA aur us ke total credit hours likhein — is
        semester ke subjects upar add karein, overall CGPA khud ban jayega.
      </p>

      {r ? (
        <div className="result" aria-live="polite">
          <div>{r.hasPrev ? "Overall CGPA" : "Semester GPA"}</div>
          <div className="big">{fmt(r.hasPrev ? r.cgpa : r.gpa, 2)} / 4.00</div>
          <table className="result-table">
            <tbody>
              <tr><td>Is semester ka GPA</td><td>{fmt(r.gpa, 2)}</td></tr>
              <tr><td>Is semester ke credit hours</td><td>{r.totalCredits}</td></tr>
              {r.hasPrev && (
                <>
                  <tr><td>Overall CGPA</td><td>{fmt(r.cgpa, 2)}</td></tr>
                  <tr><td>Kul credit hours</td><td>{r.cgpaCredits}</td></tr>
                </>
              )}
              <tr className="total">
                <td>Percentage (andaaza)</td>
                <td>{fmt(r.percentage, 1)}%</td>
              </tr>
            </tbody>
          </table>
          <p className="hint">
            Percentage sirf andaaza hai (CGPA ÷ 4 × 100). Har university ka CGPA se
            percentage ka formula alag hota hai — official percentage ke liye apni
            university ka table dekhein.
          </p>
        </div>
      ) : (
        <p className="hint">Subjects ke credit hours aur grades select karte hi GPA ban jayega.</p>
      )}
    </div>
  );
}
