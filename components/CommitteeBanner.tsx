import { COMMITTEE_URL, WHATSAPP, WHATSAPP_LINK } from "@/lib/site";

export default function CommitteeBanner() {
  return (
    <aside className="dukaan-banner no-print">
      <div>
        <strong>Committee ka hisaab ab phone mein — CommitteeYaar</strong>
        <p>
          Members, qist paid/partial/pending, baari schedule aur WhatsApp reminder — register
          ke baghair. Paisa aap ke paas rehta hai, hisaab app mein. <b>14 din FREE</b>, phir
          sirf Rs. 499/month.
        </p>
      </div>
      <div className="dukaan-actions">
        <a className="btn btn-yellow" href={COMMITTEE_URL} target="_blank" rel="noopener noreferrer">
          14 Din FREE Try Karein
        </a>
        <a
          className="btn btn-outline-light"
          href={`${WHATSAPP_LINK}?text=${encodeURIComponent("DEMO")}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          WhatsApp DEMO: {WHATSAPP}
        </a>
      </div>
    </aside>
  );
}
