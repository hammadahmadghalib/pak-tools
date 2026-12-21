"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="tool-page">
      <h1>Kuch ghalat ho gaya</h1>
      <p>Page load nahi ho saka. Dobara try karein, ya home page par jayein.</p>
      <p>
        <button className="btn" onClick={reset}>Dobara Try Karein</button>{" "}
        <a className="btn btn-outline" href="/">Home</a>
      </p>
    </section>
  );
}
