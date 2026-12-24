'use strict';
// CMP bridge, not a consent banner or certification. No Google request before
// all four purposes are explicitly granted by the site's consent platform.
(function(w,d){
  if(!/^https?:$/.test(w.location.protocol)||w.Capacitor?.isNativePlatform?.())return;
  try{if(w.top!==w&&w.top.level29Consent){w.level29Consent=w.top.level29Consent;return;}}catch(_){/* Cross-origin standalone game owns its consent. */}
  if(w.level29Consent)return;
  const purposes=['ad_storage','analytics_storage','ad_user_data','ad_personalization'];
  let allowed=false,loaded=false;
  w.dataLayer=w.dataLayer||[];
  w.gtag=w.gtag||function(){w.dataLayer.push(arguments);};
  const denied=Object.fromEntries(purposes.map(k=>[k,'denied']));
  w.gtag('consent','default',denied);
  function append(src,id){const tag=d.createElement('script');tag.id=id;tag.async=true;tag.src=src;tag.crossOrigin='anonymous';d.head.appendChild(tag);}
  function apply(consent){
    const grant=purposes.every(k=>consent?.[k]==='granted');
    if(grant===allowed)return false;
    allowed=grant;
    w.gtag('consent','update',grant?Object.fromEntries(purposes.map(k=>[k,'granted'])):denied);
    if(!grant){
      // A loaded GTM container can contain arbitrary third-party tags. Updating
      // Google consent alone cannot unload them: reload into the denied default.
      // Never persist a grant here; the CMP must supply a fresh verified decision.
      try{w.level29Save?.save();}finally{if(loaded)w.location.reload();}
      return true;
    }
    if(!loaded){
      loaded=true;w.__level29GTM='GTM-MTKR4ZCD';
      w.gtag('js',new Date());w.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
      append('https://www.googletagmanager.com/gtm.js?id=GTM-MTKR4ZCD','level29-gtm');
      append('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9730543201329278','level29-adsense');
    }
    return true;
  }
  w.level29Consent={apply,get allowed(){return allowed;}};
})(window,document);
