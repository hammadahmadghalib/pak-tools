import { DUKAAN_URL, WHATSAPP, WHATSAPP_LINK } from "@/lib/site";

export default function DukaanBanner() {
  return (
    <aside className="dukaan-banner no-print">
      <div>
        <strong>Dukaan ka poora hisaab ek app mein — Dukaan Bill</strong>
        <p>
          Mobile Repair, Restaurant aur Pharmacy ke liye Roman Urdu billing software.
          Bill, print, udhaar aur WhatsApp reminder. <b>Pehle 2 din FREE</b>, phir sirf
          Rs. 1,500/month.
        </p>
      </div>
      <div className="dukaan-actions">
        <a className="btn btn-yellow" href={DUKAAN_URL} target="_blank" rel="noopener noreferrer">
          2 Din FREE Try Karein
        </a>
        <a className="btn btn-outline-light" href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer">
          WhatsApp: {WHATSAPP}
        </a>
      </div>
    </aside>
  );
}
