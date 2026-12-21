"use client";
import { useEffect } from "react";

/**
 * AdSense placeholder. Renders nothing until NEXT_PUBLIC_ADSENSE_ID is set.
 * After AdSense approval, set the env var in Vercel and redeploy.
 * Optionally pass a slot id from your AdSense ad unit.
 */
export default function AdSlot({ slot }: { slot?: string }) {
  const client = process.env.NEXT_PUBLIC_ADSENSE_ID;
  useEffect(() => {
    if (!client) return;
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      (w.adsbygoogle = w.adsbygoogle || []).push({});
    } catch {
      /* ad blocker or not loaded yet — ignore */
    }
  }, [client]);
  if (!client) return null;
  return (
    <div className="ad-slot" aria-label="Advertisement">
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={client}
        {...(slot ? { "data-ad-slot": slot } : {})}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
