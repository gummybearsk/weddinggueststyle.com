'use client'

import { useEffect } from 'react'
import Script from 'next/script'
import { ConsentBanner, useConsent } from './ConsentBanner'

/**
 * Analytics, gated behind consent.
 *
 * These scripts previously mounted unconditionally, which meant Google
 * Analytics and Microsoft Clarity set cookies for EEA/UK visitors with no
 * notice — a problem now, and an AdSense blocker (ADS-PRIV-02) later.
 *
 * The gate is real rather than cosmetic: nothing renders until a decision
 * exists, so `denied` means the scripts never load and no cookie is written.
 * Outside the EEA/UK/CH the banner never appears and consent resolves to
 * granted immediately, so the overwhelming majority of visitors see no change.
 */
export function Analytics() {
  const { consent, needsAsking, decide } = useConsent()

  // One listener counts the clicks that matter (2026-12-28: GA4 had no custom events, so
  // affiliate clicks, shares and tool use could not be measured). Sends nothing without consent.
  useEffect(() => {
    if (consent !== 'granted') return
    const send = (name: string, params: Record<string, string>) =>
      (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag?.('event', name, params)
    const onClick = (e: MouseEvent) => {
      const el = e.target instanceof Element ? e.target : null
      const a = el?.closest('a[href]')
      if (a?.getAttribute('rel')?.includes('sponsored')) {
        const asin = a.getAttribute('href')?.match(/\/dp\/([A-Z0-9]{10})/)?.[1]
        return send('affiliate_click', { item: asin ?? 'other', page: location.pathname })
      }
      const share = el?.closest('[data-share]')?.getAttribute('data-share')
      if (share) return send('share_click', { method: share })
      const code = el?.closest('[data-dress-code]')?.getAttribute('data-dress-code')
      if (code) send('tool_use', { tool: 'dress_code_decoder', result: code })
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [consent])

  return (
    <>
      {needsAsking && <ConsentBanner onDecide={decide} />}

      {consent === 'granted' && (
        <>
          <Script
            src="https://www.googletagmanager.com/gtag/js?id=G-9NBJF1PB8E"
            strategy="afterInteractive"
          />
          <Script id="google-analytics" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-9NBJF1PB8E');
            `}
          </Script>
          <Script id="ms-clarity" strategy="afterInteractive">
            {`
              (function(c,l,a,r,i,t,y){
                  c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                  t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                  y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
              })(window, document, "clarity", "script", "w0rf19q2vc");
            `}
          </Script>
        </>
      )}
    </>
  )
}
