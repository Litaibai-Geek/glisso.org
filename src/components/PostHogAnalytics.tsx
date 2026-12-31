"use client"

/**
 * Loads PostHog analytics when a project API key is configured,
 * respecting the site's cookie consent state.
 */

import Script from "next/script"
import { SiteConfig } from "@/config/SiteConfig"

export function PostHogAnalytics(props: {
  apiKey: string | undefined
  apiHost?: string
}) {
  if (!props.apiKey) {
    return null
  }

  const host = props.apiHost ?? "https://us.i.posthog.com"
  const cookieKey = `${SiteConfig.site.cookieKey}_cookie_consent`

  return (
    <Script id="posthog-analytics" strategy="afterInteractive">
      {`!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src="https://us-assets.i.posthog.com/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled getDelegate reset set_config opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]); function phReadKey(k){var v='';try{v=localStorage.getItem(k)||'';}catch(e){}if(!v){try{v=sessionStorage.getItem(k)||'';}catch(e){}}return v;} var phConsent = document.cookie.match(/(?:^|; )${cookieKey}=([^;]*)/)?.[1] || ''; if (!phConsent) { phConsent = phReadKey('${cookieKey}'); } var phRawRegion = phReadKey('${SiteConfig.site.cookieKey}_consent_region'); var phRegion = ''; if (phRawRegion === 'open' || phRawRegion === 'strict') { phRegion = phRawRegion; } else if (phRawRegion) { var phRp = phRawRegion.split(':'); if (phRp.length === 2 && (phRp[0] === 'open' || phRp[0] === 'strict') && Number(phRp[1]) > Date.now()) { phRegion = phRp[0]; } } var phAccepted = phConsent === 'accepted' || (!phConsent && phRegion === 'open'); window.posthog.init('${props.apiKey}', { api_host: '${host}', person_profiles: 'identified_only', persistence: phAccepted ? 'localStorage+cookie' : 'memory', opt_out_capturing_by_default: !phAccepted });`}
    </Script>
  )
}
