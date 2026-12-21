"use client";
import { useMemo, useState } from "react";

export default function AgeTool() {
  const today = new Date().toISOString().slice(0, 10);
  const [dob, setDob] = useState("");
  const [onDate, setOnDate] = useState(today);

  const result = useMemo(() => {
    if (!dob || !onDate) return null;
    const birth = new Date(dob + "T00:00:00");
    const on = new Date(onDate + "T00:00:00");
    if (isNaN(birth.getTime()) || isNaN(on.getTime())) return { error: "Sahi date likhein." };
    if (birth > on) return { error: "Date of birth aaj ki date se pehle honi chahiye." };

    let years = on.getFullYear() - birth.getFullYear();
    let months = on.getMonth() - birth.getMonth();
    let days = on.getDate() - birth.getDate();
    if (days < 0) {
      months -= 1;
      const prevMonth = new Date(on.getFullYear(), on.getMonth(), 0).getDate();
      days += prevMonth;
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    const totalDays = Math.floor((on.getTime() - birth.getTime()) / 86_400_000);
    const nextBirthday = new Date(on.getFullYear(), birth.getMonth(), birth.getDate());
    if (nextBirthday < on) nextBirthday.setFullYear(on.getFullYear() + 1);
    const daysToBirthday = Math.ceil((nextBirthday.getTime() - on.getTime()) / 86_400_000);
    return {
      years, months, days, totalDays,
      totalMonths: years * 12 + months,
      totalWeeks: Math.floor(totalDays / 7),
      daysToBirthday,
      nextBirthday: nextBirthday.toLocaleDateString("en-PK", { day: "numeric", month: "long", year: "numeric" }),
    };
  }, [dob, onDate]);

  return (
    <div className="card">
      <div className="grid-2">
        <div className="field">
          <label htmlFor="dob">Date of birth (paidaish ki tareekh)</label>
          <input id="dob" type="date" value={dob} max={today} onChange={(e) => setDob(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="ondate">Age kis date par nikalni hai?</label>
          <input id="ondate" type="date" value={onDate} onChange={(e) => setOnDate(e.target.value)} />
          <p className="hint">Default aaj ki date hai. School/job form ke liye woh date chun lein jis par age chahiye.</p>
        </div>
      </div>
      {result && "error" in result ? <p className="error-text">{result.error}</p> : null}
      {result && !("error" in result) ? (
        <div className="result" aria-live="polite">
          <div>Aap ki umar</div>
          <div className="big">{result.years} saal, {result.months} mahine, {result.days} din</div>
          <table className="result-table">
            <tbody>
              <tr><td>Total months</td><td>{result.totalMonths.toLocaleString()}</td></tr>
              <tr><td>Total weeks</td><td>{result.totalWeeks.toLocaleString()}</td></tr>
              <tr><td>Total days</td><td>{result.totalDays.toLocaleString()}</td></tr>
              <tr><td>Agli salgirah (next birthday)</td><td>{result.nextBirthday} ({result.daysToBirthday} din baad)</td></tr>
            </tbody>
          </table>
        </div>
      ) : (
        <p className="hint">Date of birth select karte hi exact umar nikal aayegi.</p>
      )}
    </div>
  );
}
