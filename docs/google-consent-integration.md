# Web Google tag consent audit

## Findings and remediation

The Next.js layout, standalone public entry, and direct game entry previously
loaded GTM eagerly; the layout and direct game also loaded AdSense independently
of the disabled H5 ad config. They now all load the same first-party
`/google-consent.js` gate. Google tags make no requests by default. Same-origin
iframes reuse the parent's decision; standalone and cross-origin games start
with a new denied decision. Native protocols/Capacitor skip this web gate.

No grant is stored by this bridge. A real consent-management platform must
supply a current, validated decision for all four purposes before calling:

```js
window.level29Consent.apply({
  ad_storage: 'granted',
  analytics_storage: 'granted',
  ad_user_data: 'granted',
  ad_personalization: 'granted',
});
```

Partial decisions, booleans and missing purposes do not load either Google tag.
This conservative bridge does not attempt granular container auditing. GTM can
contain arbitrary tags; review its actual published container before deployment.
The CMP should call `apply` again on changes. Withdrawal (for example `apply({})`)
sends denied states and reloads the page to unload previously loaded third-party
tags. The CMP must retain the withdrawn choice and must not regrant on reload.
Game pagehide handlers preserve existing progress; no save is erased.

H5 game-break ads remain disabled in test mode. Even explicit H5 configuration
cannot initialize without the shared grant AND its own enabled/consent flags.
Native AdMob/StoreKit behavior is intentionally unchanged.

## Not completed by code alone

This bridge is **not a CMP**, consent banner, or legal certification. Google tags
remain off until a consent platform is integrated. Use a Google-certified CMP
where required; verify its publisher setup and geographic policy yourself. Do
not call `apply` unconditionally at startup or set hard-coded consent to true.

This audit covers repository-controlled Google tag entry points. It does not
certify remote GTM contents, Spotify/YouTube embeds, native SDKs or anonymous
Vercel Analytics. External font requests also remain. Review those services
separately for your legal/privacy requirements.

Reference: https://support.google.com/tagmanager/answer/14009635?hl=en
