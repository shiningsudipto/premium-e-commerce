import Script from "next/script";
import { Suspense } from "react";
import type { StoreConfig } from "../../lib/store-data";
import { CustomCode, PixelPageViews } from "./tracking-client";

// Analytics and custom code from admin → Settings → Tracking, on storefront pages only (the admin
// has its own layout). Only IDs come from settings, and each service's official snippet is built
// here; they load after the page is interactive so they don't slow it down. The IDs are checked
// by the API (format) and JSON-encoded below, so they can't break out of the script.

type Tracking = StoreConfig["tracking"];

export function TrackingHead({ tracking }: { tracking: Tracking }) {
  const { ga4, gtm, clarity, metaPixel } = tracking;
  return (
    <>
      {gtm && (
        <Script id="gtm" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(gtm)});`}
        </Script>
      )}
      {ga4 && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`}
            strategy="afterInteractive"
          />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config',${JSON.stringify(ga4)});`}
          </Script>
        </>
      )}
      {clarity && (
        <Script id="clarity" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script",${JSON.stringify(clarity)});`}
        </Script>
      )}
      {metaPixel && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',${JSON.stringify(metaPixel)});fbq('track','PageView');`}
        </Script>
      )}
      {tracking.customHead.trim() && <CustomCode html={tracking.customHead} target="head" />}
    </>
  );
}

// At the start of <body>: GTM's no-JavaScript fallback. At the end: the custom body code and
// Meta Pixel page views on client-side navigation (GA4 counts those by itself).
export function TrackingBodyStart({ tracking }: { tracking: Tracking }) {
  if (!tracking.gtm) return null;
  return (
    <noscript>
      <iframe
        src={`https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(tracking.gtm)}`}
        height="0"
        width="0"
        style={{ display: "none", visibility: "hidden" }}
        title="Google Tag Manager"
      />
    </noscript>
  );
}

export function TrackingBodyEnd({ tracking }: { tracking: Tracking }) {
  return (
    <>
      {tracking.metaPixel && (
        <Suspense>
          <PixelPageViews />
        </Suspense>
      )}
      {tracking.customBody.trim() && <CustomCode html={tracking.customBody} target="body" />}
    </>
  );
}
