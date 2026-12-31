"use client";
import { useEffect, useMemo, useRef, useState } from "react";

type Subject = { name: string; credits: string; gradeId: string };
type GradeDef = { id: string; name: string; points: string };
type MappingKey = "standard" | "half" | "custom";

// Common Pakistani university 4.0 grade mappings
const PRESETS: Record<"standard" | "half", { label: string; grades: GradeDef[] }> = {
  standard: {
    label: "Standard 4.0 (A=4.0, A−=3.7, B+=3.3, B=3.0…)",
    grades: [
      ["A", "4.0"], ["A-", "3.7"], ["B+", "3.3"], ["B", "3.0"], ["B-", "2.7"],
      ["C+", "2.3"], ["C", "2.0"], ["C-", "1.7"], ["D+", "1.3"], ["D", "1.0"], ["F", "0"],
    ].map(([name, points]) => ({ id: name, name, points })),
  },
  half: {
    label: "Half-point 4.0 (A=4.0, B+=3.5, B=3.0, C+=2.5, C=2.0…)",
    grades: [
      ["A", "4.0"], ["B+", "3.5"], ["B", "3.0"], ["C+", "2.5"],
      ["C", "2.0"], ["D", "1.0"], ["F", "0"],
    ].map(([name, points]) => ({ id: name, name, points })),
  },
};

const STORAGE_KEY = "hisabyaar-cgpa-custom-system-v1";

function defaultCustomGrades(): GradeDef[] {
  return PRESETS.standard.grades.map((g, i) => ({ ...g, id: `custom-${i + 1}` }));
}

function num(v: string): number {
  const n = parseFloat(v.replace(/,/g, ""));
  return isFinite(n) && n > 0 ? n : 0;
}

// Grade points may legitimately be 0 (F), so this is separate from num().
function parsePoints(v: string): number | null {
  const t = v.trim().replace(/,/g, "");
  if (t === "") return null;
  const n = parseFloat(t);
  return isFinite(n) && n >= 0 && n <= 10 ? n : null;
}

function fmtPoints(v: string): string {
  const p = parsePoints(v);
  if (p === null) return "?";
  return String(Math.round(p * 100) / 100);
}

// Round half-up for display. Plain toFixed shows 3.525 as "3.52" because the
// float is 3.5249999...; the tiny epsilon restores the hand-calculated 3.53.
function fmt(x: number, dp: number): string {
  const f = 10 ** dp;
  return (Math.round((x + 1e-9) * f) / f).toFixed(dp);
}

export default function CgpaTool() {
  const [mapping, setMapping] = useState<MappingKey>("standard");
  const [customGrades, setCustomGrades] = useState<GradeDef[]>(defaultCustomGrades);
  const [subjects, setSubjects] = useState<Subject[]>([
    { name: "", credits: "3", gradeId: "A" },
    { name: "", credits: "3", gradeId: "B+" },
    { name: "", credits: "3", gradeId: "B" },
    { name: "", credits: "2", gradeId: "A-" },
    { name: "", credits: "1", gradeId: "A" },
  ]);
  const [prevCgpa, setPrevCgpa] = useState("");
  const [prevCredits, setPrevCredits] = useState("");
  const loaded = useRef(false);
  const idCounter = useRef(100);

  const grades: GradeDef[] =
    mapping === "custom" ? customGrades : PRESETS[mapping].grades;

  // Restore the saved custom system (and whether it was selected) once.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as {
          grades?: GradeDef[];
          selected?: boolean;
        };
        if (
          Array.isArray(saved.grades) &&
          saved.grades.length > 0 &&
          saved.grades.every(
            (g) =>
              g && typeof g.id === "string" && typeof g.name === "string" &&
              typeof g.points === "string"
          )
        ) {
          const restored = saved.grades;
          setCustomGrades(restored);
          const maxId = restored.reduce((m, g) => {
            const n = parseInt(g.id.replace(/\D/g, ""), 10);
            return isFinite(n) ? Math.max(m, n) : m;
          }, 100);
          idCounter.current = maxId + 1;
          if (saved.selected) {
            setMapping("custom");
            setSubjects((rows) =>
              rows.map((r) => {
                const match = restored.find((g) => g.name === r.gradeId);
                return { ...r, gradeId: match ? match.id : restored[0].id };
              })
            );
          }
        }
      }
    } catch {
      // Corrupt/blocked storage: fall back to defaults silently.
    }
    loaded.current = true;
  }, []);

  // Save the custom system automatically whenever it changes.
  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ grades: customGrades, selected: mapping === "custom" })
      );
    } catch {
      // Storage full/blocked: tool still works for this visit.
    }
  }, [customGrades, mapping]);

  function changeMapping(m: MappingKey) {
    if (m === mapping) return;
    const from = grades;
    const to = m === "custom" ? customGrades : PRESETS[m].grades;
    const fallback = to.find((g) => g.name === "B") ?? to[0];
    setSubjects((rows) =>
      rows.map((r) => {
        const currentName = from.find((g) => g.id === r.gradeId)?.name;
        const match = to.find((g) => g.name === currentName);
        return { ...r, gradeId: match ? match.id : fallback.id };
      })
    );
    setMapping(m);
  }

  function updateSubject(i: number, patch: Partial<Subject>) {
    setSubjects((rows) => rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  }

  function updateCustomGrade(id: string, patch: Partial<GradeDef>) {
    setCustomGrades((rows) =>
      rows.map((g) => (g.id === id ? { ...g, ...patch } : g))
    );
  }

  function addCustomGrade() {
    const names = new Set(customGrades.map((g) => g.name.trim().toLowerCase()));
    let name = "Naya";
    let n = 2;
    while (names.has(name.toLowerCase())) name = `Naya ${n++}`;
    const id = `custom-${idCounter.current++}`;
    setCustomGrades((rows) => [...rows, { id, name, points: "" }]);
  }

  function deleteCustomGrade(id: string) {
    if (customGrades.length <= 1) return;
    const remaining = customGrades.filter((g) => g.id !== id);
    setCustomGrades(remaining);
    // Subjects that used the deleted grade move to the first remaining grade.
    setSubjects((rows) =>
      rows.map((r) => (r.gradeId === id ? { ...r, gradeId: remaining[0].id } : r))
    );
  }

  const customProblems = useMemo(() => {
    if (mapping !== "custom") return [];
    const problems: string[] = [];
    const seen = new Set<string>();
    for (const g of customGrades) {
      const name = g.name.trim();
      if (!name) problems.push("Ek grade ka naam khaali hai — naam likhein.");
      else if (seen.has(name.toLowerCase()))
        problems.push(`"${name}" naam do dafa hai — har grade ka naam alag rakhein.`);
      seen.add(name.toLowerCase());
      if (parsePoints(g.points) === null)
        problems.push(
          `"${name || "?"}" ke grade points sahi likhein (0 se 10 ke darmiyan, masalan 3.7).`
        );
    }
    return [...new Set(problems)];
  }, [mapping, customGrades]);

  const r = useMemo(() => {
    const byId = new Map(grades.map((g) => [g.id, g]));
    const scale = Math.max(
      0,
      ...grades.map((g) => parsePoints(g.points) ?? 0)
    );
    const effectiveScale = scale > 0 ? scale : 4;
    let totalCredits = 0;
    let totalPoints = 0;
    for (const s of subjects) {
      const c = num(s.credits);
      const def = byId.get(s.gradeId);
      const p = def ? parsePoints(def.points) : null;
      if (c > 0 && p !== null) {
        totalCredits += c;
        totalPoints += c * p;
      }
    }
    if (totalCredits === 0) return null;
    const gpa = totalPoints / totalCredits;
    const pc = num(prevCredits);
    const pg = parseFloat(prevCgpa.replace(/,/g, ""));
    const hasPrev = pc > 0 && isFinite(pg) && pg >= 0 && pg <= effectiveScale;
    const cgpa = hasPrev ? (pg * pc + totalPoints) / (pc + totalCredits) : gpa;
    const cgpaCredits = hasPrev ? pc + totalCredits : totalCredits;
    return {
      gpa,
      cgpa,
      totalCredits,
      cgpaCredits,
      hasPrev,
      scale: effectiveScale,
      percentage: (cgpa / effectiveScale) * 100,
    };
  }, [subjects, grades, prevCgpa, prevCredits]);

  const defaultSubjectGrade =
    grades.find((g) => g.name === "B")?.id ?? grades[0]?.id ?? "";

  return (
    <div className="card">
      <div className="field">
        <label htmlFor="mapping">University ka grade system</label>
        <select
          id="mapping"
          value={mapping}
          onChange={(e) => changeMapping(e.target.value as MappingKey)}
        >
          {Object.entries(PRESETS).map(([key, m]) => (
            <option key={key} value={key}>{m.label}</option>
          ))}
          <option value="custom">Apna grade system banayein (customize karein)</option>
        </select>
        <p className="hint">
          Har university ka grade points table thora alag ho sakta hai — apni university ke
          transcript wala system select karein, ya "Apna grade system banayein" chun kar
          har grade ke points khud likh dein.
        </p>
      </div>

      {mapping === "custom" && (
        <div
          style={{
            border: "1px solid var(--border)",
            borderRadius: "var(--radius)",
            padding: 14,
            marginBottom: 16,
          }}
        >
          <strong>Apna grade system</strong>
          <p className="hint" style={{ marginTop: 4 }}>
            Har grade ka naam aur points apni university ke table ke mutabiq likhein.
            Naya grade add ya delete bhi kar sakte hain. Yeh system is browser mein
            khud save ho jata hai — dobara aane par waisa hi milega.
          </p>

          <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
            <div style={{ flex: 1, fontWeight: 600, fontSize: ".92rem" }}>Grade ka naam</div>
            <div style={{ width: 110, fontWeight: 600, fontSize: ".92rem" }}>Grade points</div>
            <div style={{ width: 44 }} aria-hidden="true" />
          </div>

          {customGrades.map((g, i) => (
            <div
              key={g.id}
              style={{ display: "flex", gap: 10, marginTop: 8, alignItems: "center" }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <input
                  aria-label={`Grade ${i + 1} ka naam`}
                  value={g.name}
                  onChange={(e) => updateCustomGrade(g.id, { name: e.target.value })}
                  placeholder="e.g. A"
                />
              </div>
              <div style={{ width: 110, flexShrink: 0 }}>
                <input
                  aria-label={`${g.name || `Grade ${i + 1}`} ke grade points`}
                  value={g.points}
                  onChange={(e) => updateCustomGrade(g.id, { points: e.target.value })}
                  inputMode="decimal"
                  placeholder="e.g. 3.7"
                />
              </div>
              <button
                type="button"
                className="btn btn-small btn-danger"
                style={{ width: 44, flexShrink: 0, paddingLeft: 0, paddingRight: 0 }}
                onClick={() => deleteCustomGrade(g.id)}
                disabled={customGrades.length <= 1}
                aria-label={`${g.name || `Grade ${i + 1}`} delete karein`}
              >
                ✕
              </button>
            </div>
          ))}

          {customProblems.map((p) => (
            <p key={p} className="hint error-text">{p}</p>
          ))}

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
            <button
              type="button"
              className="btn btn-small btn-outline"
              onClick={addCustomGrade}
            >
              + Naya grade add karein
            </button>
            <button
              type="button"
              className="btn btn-small btn-outline"
              onClick={() => changeMapping("standard")}
            >
              Standard par wapas
            </button>
          </div>
          <p className="hint">
            "Standard par wapas" se aam 4.0 system lag jayega — aap ka custom system
            save rahega, upar se dobara select kar sakte hain.
          </p>
        </div>
      )}

      {subjects.map((s, i) => (
        <div className="grid-2" key={i} style={{ marginTop: 10, alignItems: "end" }}>
          <div className="field">
            <label htmlFor={`name-${i}`}>Subject {i + 1} (naam, optional)</label>
            <input
              id={`name-${i}`}
              value={s.name}
              onChange={(e) => updateSubject(i, { name: e.target.value })}
              placeholder={`e.g. Subject ${i + 1}`}
            />
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <div className="field" style={{ flex: 1, minWidth: 0 }}>
              <label htmlFor={`credits-${i}`}>Credit hours</label>
              <input
                id={`credits-${i}`}
                value={s.credits}
                onChange={(e) => updateSubject(i, { credits: e.target.value })}
                inputMode="decimal"
                placeholder="3"
              />
            </div>
            <div className="field" style={{ flex: 1, minWidth: 0 }}>
              <label htmlFor={`grade-${i}`}>Grade</label>
              <select
                id={`grade-${i}`}
                value={s.gradeId}
                onChange={(e) => updateSubject(i, { gradeId: e.target.value })}
              >
                {grades.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name.trim() || "?"} ({fmtPoints(g.points)})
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
            setSubjects((rows) => [
              ...rows,
              { name: "", credits: "3", gradeId: defaultSubjectGrade },
            ])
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
          <div className="big">
            {fmt(r.hasPrev ? r.cgpa : r.gpa, 2)} / {fmt(r.scale, 2)}
          </div>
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
            Percentage sirf andaaza hai (CGPA ÷ {fmt(r.scale, 2)} × 100). Har university ka CGPA se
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
