import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Pak Tools privacy policy — tools browser mein chalte hain, aap ka data server par save nahi hota. Cookies, Google AdSense aur Analytics ki tafseel.",
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPage() {
  return (
    <section className="tool-page content">
      <h1>Privacy Policy</h1>
      <p><em>Last updated: December 2026</em></p>
      <h2>Hum kya data lete hain?</h2>
      <p>
        Pak Tools ke tamam tools (invoice generator, tax calculator, age calculator, image
        compressor, profit calculator) aap ke browser mein chalte hain. Aap jo bill, salary,
        date of birth ya photo tool mein daalte hain, woh hamare server par upload ya save
        nahi hoti.
      </p>
      <h2>Cookies aur ads</h2>
      <p>
        Yeh website Google AdSense ke zariye ads dikha sakti hai. Google aur us ke partners
        cookies istemal karke aap ki pehle ki visits ki bunyad par ads dikha sakte hain.
        Aap Google Ads Settings (adssettings.google.com) se personalized ads band kar sakte
        hain. Third-party vendors bhi cookies istemal kar sakte hain.
      </p>
      <h2>Analytics</h2>
      <p>
        Hum Google Analytics istemal kar sakte hain taake samajh saken ke konsay tools zyada
        use hotay hain. Yeh data majmoi (aggregate) hota hai aur kisi shakhs ki pehchan
        nahi karta.
      </p>
      <h2>External links</h2>
      <p>
        Website par Dukaan Bill aur WhatsApp ke links hain. Un websites ki privacy policy
        un ki apni hai.
      </p>
      <h2>Rabta</h2>
      <p>Privacy se mutaliq sawal ke liye WhatsApp karein: 0335-9635567, ya Contact page dekhein.</p>
    </section>
  );
}
