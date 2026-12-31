"use client";
import { useMemo, useState } from "react";
import { formatRs } from "@/lib/site";

type Item = { id: number; name: string; qty: string; price: string };

let nextId = 3;

export default function InvoiceTool() {
  const [shopName, setShopName] = useState("");
  const [shopPhone, setShopPhone] = useState("");
  const [customer, setCustomer] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [invoiceNo, setInvoiceNo] = useState("1");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [items, setItems] = useState<Item[]>([
    { id: 1, name: "", qty: "1", price: "" },
    { id: 2, name: "", qty: "1", price: "" },
  ]);
  const [discount, setDiscount] = useState("");
  const [taxPercent, setTaxPercent] = useState("");
  const [paid, setPaid] = useState("");

  const num = (v: string) => {
    const n = parseFloat(v.replace(/,/g, ""));
    return isFinite(n) && n > 0 ? n : 0;
  };

  const { subtotal, discountAmt, taxAmt, total, balance } = useMemo(() => {
    const sub = items.reduce((s, i) => s + num(i.qty) * num(i.price), 0);
    const disc = Math.min(num(discount), sub);
    const tax = ((sub - disc) * num(taxPercent)) / 100;
    const tot = sub - disc + tax;
    return {
      subtotal: sub,
      discountAmt: disc,
      taxAmt: tax,
      total: tot,
      balance: Math.max(tot - num(paid), 0),
    };
  }, [items, discount, taxPercent, paid]);

  const update = (id: number, field: keyof Item, value: string) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, [field]: value } : i)));

  const addItem = () =>
    setItems((prev) => [...prev, { id: nextId++, name: "", qty: "1", price: "" }]);

  const removeItem = (id: number) =>
    setItems((prev) => (prev.length > 1 ? prev.filter((i) => i.id !== id) : prev));

  const filled = items.filter((i) => i.name.trim() || num(i.price) > 0);

  return (
    <>
      <div className="card no-print">
        <div className="grid-2">
          <div className="field">
            <label htmlFor="shop">Dukaan / Shop ka naam</label>
            <input id="shop" value={shopName} onChange={(e) => setShopName(e.target.value)} placeholder="e.g. Ahmed Mobile Repair" />
          </div>
          <div className="field">
            <label htmlFor="shopPhone">Shop phone / WhatsApp</label>
            <input id="shopPhone" value={shopPhone} onChange={(e) => setShopPhone(e.target.value)} placeholder="03xx-xxxxxxx" inputMode="tel" />
          </div>
          <div className="field">
            <label htmlFor="customer">Customer ka naam</label>
            <input id="customer" value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Customer name" />
          </div>
          <div className="field">
            <label htmlFor="custPhone">Customer phone</label>
            <input id="custPhone" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="03xx-xxxxxxx" inputMode="tel" />
          </div>
          <div className="field">
            <label htmlFor="invNo">Bill / Invoice number</label>
            <input id="invNo" value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} inputMode="numeric" />
          </div>
          <div className="field">
            <label htmlFor="invDate">Date</label>
            <input id="invDate" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>

        <h3>Items</h3>
        <table className="items-table">
          <thead>
            <tr><th>Item / Service</th><th style={{ width: 80 }}>Qty</th><th style={{ width: 130 }}>Rate (Rs.)</th><th style={{ width: 110 }}>Amount</th><th style={{ width: 44 }} aria-label="Remove" /></tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id}>
                <td><input value={i.name} onChange={(e) => update(i.id, "name", e.target.value)} placeholder="Item ka naam" aria-label="Item name" /></td>
                <td><input value={i.qty} onChange={(e) => update(i.id, "qty", e.target.value)} inputMode="decimal" aria-label="Quantity" /></td>
                <td><input value={i.price} onChange={(e) => update(i.id, "price", e.target.value)} inputMode="decimal" placeholder="0" aria-label="Rate" /></td>
                <td>{formatRs(num(i.qty) * num(i.price))}</td>
                <td>
                  <button type="button" className="btn btn-danger btn-small" onClick={() => removeItem(i.id)} aria-label="Item delete karein">✕</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p><button type="button" className="btn btn-outline btn-small" onClick={addItem}>+ Item Add Karein</button></p>

        <div className="grid-2">
          <div className="field">
            <label htmlFor="discount">Discount (Rs.)</label>
            <input id="discount" value={discount} onChange={(e) => setDiscount(e.target.value)} inputMode="decimal" placeholder="0" />
          </div>
          <div className="field">
            <label htmlFor="tax">Tax / GST %</label>
            <input id="tax" value={taxPercent} onChange={(e) => setTaxPercent(e.target.value)} inputMode="decimal" placeholder="e.g. 18" />
          </div>
          <div className="field">
            <label htmlFor="paid">Advance / Paid (Rs.)</label>
            <input id="paid" value={paid} onChange={(e) => setPaid(e.target.value)} inputMode="decimal" placeholder="0" />
          </div>
        </div>
      </div>

      <div className="invoice-preview print-area" aria-label="Bill preview">
        <div className="inv-head">
          <div>
            <h2>{shopName || "Aap Ki Dukaan"}</h2>
            {shopPhone ? <div>Phone: {shopPhone}</div> : null}
          </div>
          <div style={{ textAlign: "right" }}>
            <strong>INVOICE / BILL</strong>
            <div>No: {invoiceNo || "-"}</div>
            <div>Date: {date}</div>
          </div>
        </div>
        {customer || customerPhone ? (
          <p><strong>Customer:</strong> {customer}{customerPhone ? ` — ${customerPhone}` : ""}</p>
        ) : null}
        <table>
          <thead>
            <tr><th>#</th><th>Item</th><th>Qty</th><th>Rate</th><th>Amount</th></tr>
          </thead>
          <tbody>
            {filled.length === 0 ? (
              <tr><td colSpan={5}>Upar items add karein, bill yahan banta jayega.</td></tr>
            ) : (
              filled.map((i, idx) => (
                <tr key={i.id}>
                  <td>{idx + 1}</td>
                  <td>{i.name || "-"}</td>
                  <td>{num(i.qty)}</td>
                  <td>{formatRs(num(i.price))}</td>
                  <td>{formatRs(num(i.qty) * num(i.price))}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <table className="result-table" style={{ maxWidth: 380, marginLeft: "auto" }}>
          <tbody>
            <tr><td>Subtotal</td><td>{formatRs(subtotal)}</td></tr>
            {discountAmt > 0 ? <tr><td>Discount</td><td>− {formatRs(discountAmt)}</td></tr> : null}
            {taxAmt > 0 ? <tr><td>Tax ({num(taxPercent)}%)</td><td>{formatRs(taxAmt)}</td></tr> : null}
            <tr className="total"><td>Total</td><td>{formatRs(total)}</td></tr>
            {num(paid) > 0 ? <tr><td>Paid / Advance</td><td>{formatRs(num(paid))}</td></tr> : null}
            {balance > 0 ? <tr className="total"><td>Baqaya / Udhaar</td><td>{formatRs(balance)}</td></tr> : null}
          </tbody>
        </table>
        <p className="hint">Shukriya! Dobara tashreef layein.</p>
      </div>

      <p className="no-print">
        <button type="button" className="btn" onClick={() => window.print()}>
          🖨️ Print / PDF Save Karein
        </button>
      </p>
      <p className="hint no-print">
        Print par click karke "Save as PDF" bhi chun sakte hain. Bill sirf aap ke browser
        mein banta hai, kahin upload nahi hota.
      </p>
    </>
  );
}
