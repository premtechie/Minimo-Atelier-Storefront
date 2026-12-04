import Script from "next/script";
import { META_PIXEL_ID } from "@/lib/meta-pixel";

/*
 * Loads Meta's pixel script. The queue stub, "init" and every event are in
 * lib/meta-pixel.ts; page views are sent from components/site-tracking.tsx on
 * every navigation.
 */
export function MetaPixel() {
  if (!META_PIXEL_ID) return null;
  return (
    <>
      <Script id="meta-pixel" src="https://connect.facebook.net/en_US/fbevents.js" strategy="afterInteractive" />
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img height="1" width="1" style={{ display: "none" }} alt="" src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`} />
      </noscript>
    </>
  );
}
