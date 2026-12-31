"use client";
import { useMemo, useState } from "react";
import { formatRs } from "@/lib/site";

// 1 tola = 11.664 gram (standard Pakistan/India weight)
const GRAMS_PER_TOLA = 11.664;
// Nisab: 7.5 tola sona ya 52.5 tola chandi
const NISAB_GOLD_TOLA = 7.5;
const NISAB_SILVER_TOLA = 52.5;

function num(v: string): number {
  const n = parseFloat(v.replace(/,/g, ""));
  return isFinite(n) && n > 0 ? n : 0;
}

export default function ZakatTool() {
  const [cash, setCash] = useState("");
  const [bank, setBank] = useState("");
  const [goldQty, setGoldQty] = useState("");
  const [goldUnit, setGoldUnit] = useState<"tola" | "gram">("tola");
  const [goldPrice, setGoldPrice] = useState("");
  const [silverQty, setSilverQty] = useState("");
  const [silverUnit, setSilverUnit] = useState<"tola" | "gram">("tola");
  const [silverPrice, setSilverPrice] = useState("");
  const [stock, setStock] = useState("");
  const [receivables, setReceivables] = useState("");
  const [debts, setDebts] = useState("");
  const [nisabBasis, setNisabBasis] = useState<"silver" | "gold">("silver");

  const r = useMemo(() => {
    const goldTola = goldUnit === "tola" ? num(goldQty) : num(goldQty) / GRAMS_PER_TOLA;
    const silverTola =
      silverUnit === "tola" ? num(silverQty) : num(silverQty) / GRAMS_PER_TOLA;
    const goldValue = goldTola * num(goldPrice);
    const silverValue = silverTola * num(silverPrice);
    const assets =
      num(cash) + num(bank) + goldValue + silverValue + num(stock) + num(receivables);
    const net = Math.max(0, assets - num(debts));
    const nisab =
      nisabBasis === "gold"
        ? NISAB_GOLD_TOLA * num(goldPrice)
        : NISAB_SILVER_TOLA * num(silverPrice);
    const nisabKnown = nisab > 0;
    const aboveNisab = nisabKnown && net >= nisab;
    const zakat = aboveNisab ? net * 0.025 : 0;
    const zakatIfAbove = net * 0.025;
    const goldPriceMissing = goldTola > 0 && num(goldPrice) === 0;
    const silverPriceMissing = silverTola > 0 && num(silverPrice) === 0;
    return {
      goldTola,
      silverTola,
      goldValue,
      silverValue,
      assets,
      net,
      nisab,
      nisabKnown,
      aboveNisab,
      zakat,
      zakatIfAbove,
      goldPriceMissing,
      silverPriceMissing,
      hasInput: assets > 0 || num(debts) > 0,
    };
  }, [
    cash, bank, goldQty, goldUnit, goldPrice,
    silverQty, silverUnit, silverPrice,
    stock, receivables, debts, nisabBasis,
  ]);

  return (
    <div className="card">
      <div className="grid-2">
        <div className="field">
          <label htmlFor="cash">Naqad cash (Rs.)</label>
          <input id="cash" value={cash} onChange={(e) => setCash(e.target.value)} inputMode="decimal" placeholder="e.g. 200000" />
        </div>
        <div className="field">
          <label htmlFor="bank">Bank balance (Rs.)</label>
          <input id="bank" value={bank} onChange={(e) => setBank(e.target.value)} inputMode="decimal" placeholder="e.g. 500000" />
        </div>
        <div className="field">
          <label htmlFor="goldQty">Sona (gold) kitna hai?</label>
          <input id="goldQty" value={goldQty} onChange={(e) => setGoldQty(e.target.value)} inputMode="decimal" placeholder="e.g. 5" />
        </div>
        <div className="field">
          <label htmlFor="goldUnit">Sona kis unit mein hai?</label>
          <select id="goldUnit" value={goldUnit} onChange={(e) => setGoldUnit(e.target.value as "tola" | "gram")}>
            <option value="tola">Tola</option>
            <option value="gram">Gram</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="goldPrice">Aaj sona ka rate per tola (Rs.)</label>
          <input id="goldPrice" value={goldPrice} onChange={(e) => setGoldPrice(e.target.value)} inputMode="decimal" placeholder="Apne sheher ka aaj ka rate likhein" />
        </div>
        <div className="field">
          <label htmlFor="silverQty">Chandi (silver) kitni hai?</label>
          <input id="silverQty" value={silverQty} onChange={(e) => setSilverQty(e.target.value)} inputMode="decimal" placeholder="e.g. 20" />
        </div>
        <div className="field">
          <label htmlFor="silverUnit">Chandi kis unit mein hai?</label>
          <select id="silverUnit" value={silverUnit} onChange={(e) => setSilverUnit(e.target.value as "tola" | "gram")}>
            <option value="tola">Tola</option>
            <option value="gram">Gram</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="silverPrice">Aaj chandi ka rate per tola (Rs.)</label>
          <input id="silverPrice" value={silverPrice} onChange={(e) => setSilverPrice(e.target.value)} inputMode="decimal" placeholder="Apne sheher ka aaj ka rate likhein" />
        </div>
        <div className="field">
          <label htmlFor="stock">Dukaan / business stock ki qeemat (Rs.)</label>
          <input id="stock" value={stock} onChange={(e) => setStock(e.target.value)} inputMode="decimal" placeholder="e.g. 300000" />
        </div>
        <div className="field">
          <label htmlFor="receivables">Udhaar jo lena hai (receivables, Rs.)</label>
          <input id="receivables" value={receivables} onChange={(e) => setReceivables(e.target.value)} inputMode="decimal" placeholder="e.g. 50000" />
        </div>
        <div className="field">
          <label htmlFor="debts">Qarz jo dena hai (debts, Rs.)</label>
          <input id="debts" value={debts} onChange={(e) => setDebts(e.target.value)} inputMode="decimal" placeholder="e.g. 100000" />
        </div>
        <div className="field">
          <label htmlFor="nisabBasis">Nisab kis hisaab se?</label>
          <select id="nisabBasis" value={nisabBasis} onChange={(e) => setNisabBasis(e.target.value as "silver" | "gold")}>
            <option value="silver">Chandi — 52.5 tola (aam tor par yehi use hota hai)</option>
            <option value="gold">Sona — 7.5 tola</option>
          </select>
        </div>
      </div>

      {r.hasInput ? (
        <div className="result" aria-live="polite">
          <div>
            {r.nisabKnown
              ? r.aboveNisab
                ? "Aap ki zakat (2.5%)"
                : "Maal nisab se kam hai — zakat farz nahi"
              : "Agar maal nisab se zyada hai to zakat (2.5%)"}
          </div>
          <div className="big">{formatRs(r.nisabKnown ? r.zakat : r.zakatIfAbove)}</div>
          <table className="result-table">
            <tbody>
              <tr><td>Naqad + bank</td><td>{formatRs(num(cash) + num(bank))}</td></tr>
              <tr>
                <td>Sona ({r.goldTola.toFixed(2)} tola)</td>
                <td>{r.goldPriceMissing ? "Rate likhein" : formatRs(r.goldValue)}</td>
              </tr>
              <tr>
                <td>Chandi ({r.silverTola.toFixed(2)} tola)</td>
                <td>{r.silverPriceMissing ? "Rate likhein" : formatRs(r.silverValue)}</td>
              </tr>
              <tr><td>Business stock + lena wala udhaar</td><td>{formatRs(num(stock) + num(receivables))}</td></tr>
              <tr><td>Minus: dena wala qarz</td><td>− {formatRs(num(debts))}</td></tr>
              <tr className="total"><td>Zakat wala kul maal</td><td>{formatRs(r.net)}</td></tr>
              <tr>
                <td>
                  Nisab ({nisabBasis === "gold" ? "7.5 tola sona" : "52.5 tola chandi"})
                </td>
                <td>{r.nisabKnown ? formatRs(r.nisab) : "Rate likhein"}</td>
              </tr>
            </tbody>
          </table>
          {!r.nisabKnown && (
            <p className="hint">
              Nisab check karne ke liye {nisabBasis === "gold" ? "sona" : "chandi"} ka aaj ka
              per tola rate likhein — rate roz badalta hai, is liye calculator khud rate nahi
              lagata.
            </p>
          )}
          {(r.goldPriceMissing || r.silverPriceMissing) && (
            <p className="hint">
              Aap ne sona/chandi ki miqdaar likhi hai lekin rate nahi likha, is liye us ki
              qeemat kul maal mein shamil nahi hui.
            </p>
          )}
          <p className="hint">
            Yeh sirf ek estimate hai. Ghar, gaari aur roz istemal ki cheezon par zakat nahi
            hoti. Apne khaas case (jese plot, shares, pension) ke liye kisi mufti/aalim se
            zaroor poochein.
          </p>
        </div>
      ) : (
        <p className="hint">
          Cash, bank, sona, chandi, stock aur udhaar likhte hi zakat calculate ho jayegi.
          Sona/chandi ka aaj ka per tola rate khud likhna hoga kyunke rate roz badalta hai.
        </p>
      )}
    </div>
  );
}
