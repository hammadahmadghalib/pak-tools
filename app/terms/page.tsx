import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "HisabYaar terms of use — free tools, calculators sirf estimate ke liye hain, tax ke liye FBR se verify karein.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <section className="tool-page content">
      <h1>Terms of Use</h1>
      <p><em>Last updated: December 2026</em></p>
      <h2>Free tools</h2>
      <p>
        HisabYaar ke tamam tools muft istemal ke liye hain. Aap inhein zaati aur karobari
        kaamon ke liye istemal kar sakte hain.
      </p>
      <h2>Calculators sirf estimate hain</h2>
      <p>
        Salary tax calculator FBR ke published slabs par mabni estimate deta hai. Tax qanoon
        har budget mein badal sakta hai — return file karne se pehle FBR ya tax advisor se
        lazmi verify karein. Calculator ke natijay par amal ki zimmedari aap ki apni hai.
      </p>
      <h2>Invoice generator</h2>
      <p>
        Banaye gaye bill ki durustgi ki zimmedari istemal karne walay ki hai. Yeh tool
        FBR digital invoicing ka mutabadil nahi hai.
      </p>
      <h2>Zimmedari ki had</h2>
      <p>
        Website "jaisi hai" ki bunyad par di jati hai. Kisi nuqsan ki surat mein HisabYaar
        zimmedar nahi hoga. Hum baghair notice ke tools mein tabdeeli kar sakte hain.
      </p>
    </section>
  );
}
