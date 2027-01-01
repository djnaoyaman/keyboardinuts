/* MINA Official — guardian opt-in, fixed public page views only. */
(() => {
  'use strict';
  const HOST='https://djnaoyaman.github.io', MEASUREMENT='G-H8FLV1B8H1', CONTAINER='GTM-5C8NB8QH';
  const ROOT='/keyboardinuts/', ROUTES=new Set([ROOT,...['prefectures','math','kanji','fish','insects','birds','plants','bird-picture','shark-picture','world-flags'].map(x=>ROOT+'courses/'+x+'/')]);
  const KEY='mina:consent:keyboardinuts:v1', LOCK='mina:keyboardinuts:exclude', DISABLE='ga-disable-'+MEASUREMENT;
  const path=()=>location.pathname.replace(/\/index\.html$/,'/');
  const route=path(), panel=document.querySelector('[data-mina-parent]');
  if (!panel || document.currentScript?.getAttribute('data-mina-page')!==route || location.origin!==HOST || !ROUTES.has(route) || window.top!==window.self ||
      document.querySelector('link[rel="canonical"]')?.getAttribute('href')!==HOST+route ||
      document.querySelector('meta[name="robots"][content*="noindex" i]') || window.__minaOfficial ||
      window.gtag || window.google_tag_manager || document.querySelector('script[src*="googletagmanager.com/"]')) return;
  window.__minaOfficial=true;
  const internal=new Set(['mina:production','mina:preview','mina:opt-out','mina_internal','mina_analytics_disabled','mina.kpp.internal','kpp_internal','mina.kikizake.internal','buncho.analytics.qa','mina_no_track','sanrei_analytics_debug']);
  const isInternal=k=>internal.has(k)||/^mina[:_](?:production|preview|internal|opt[-_]?out|no[-_]?track|analytics[-_]?disabled|qa|test|debug)(?:$|[:_-])/i.test(k);
  const isProduction=k=>isInternal(k)&&!/^mina[:_](?:opt[-_]?out|no[-_]?track|analytics[-_]?disabled)(?:$|[:_-])/i.test(k);
  let locked=false, started=false, stopped=false, failed=false, sent=false;
  const isOn=v=>/^(?:1|true|yes|on)$/i.test(String(v??'').trim());
  const isDenied=v=>String(v??'').trim().toLowerCase()==='denied';
  // Explicit production/test markers alone create the shared same-tab lock.
  // Ordinary game inputs, anchors and opt-outs stay local; they are not QA markers.
  const refusalParam=k=>/^(?:analytics[:_-]consent|mina[:_](?:opt[-_]?out|no[-_]?track|analytics[-_]?disabled))(?:$|[:_-])/i.test(k);
  const explicitProduction=k=>!refusalParam(k)&&(isProduction(String(k).trim().toLowerCase()) ||
    /^(?:preview|debug|qa|test|gtm_|mina_internal|mina_preview)/i.test(k) ||
    /^(?:analytics|release|gtm|gtag)(?:$|[:_-])/i.test(k)||
    /^mina[:_](?:production|preview|internal|qa|test|debug)(?:$|[:_-])/i.test(k));
  const productionParams=raw=>[...new URLSearchParams(raw)].some(([k,v])=>
    explicitProduction(k)||(/^via$/i.test(k)&&/^test$/i.test(v)));
  function shareProduction(){
    locked=true;
    sessionStorage.setItem('mina:preview','1');
    sessionStorage.setItem('mina:production','1');
  }
  // Parse raw fragment structure before decoding: an encoded value must not
  // impersonate an independent preview parameter. A wholly encoded legacy
  // fragment is unwrapped once; decode individual keys, not ordinary values.
  function fragmentInfo(hash){
    let fragment=String(hash||'').replace(/^#/,'').replace(/^\/+/, '');
    let malformed=false;
    const decode=value=>{try{return decodeURIComponent(value);}catch{malformed=true;return value;}};
    // A wholly encoded legacy fragment is unwrapped once, as before. Mixed
    // encodings never turn escaped reader values into independent keys.
    if(!/[?=&]/.test(fragment))fragment=decode(fragment).replace(/^\/+/, '');
    else {
      const encodedQuestion=fragment.search(/%3f/i), boundary=fragment.search(/[?=&]|%3d|%26/i);
      if(encodedQuestion>=0&&(boundary<0||encodedQuestion<boundary)){
        const tail=fragment.slice(encodedQuestion+3).split('&').map(part=>{
          const encodedEquals=part.search(/%3d/i), rawEquals=part.indexOf('=');
          return encodedEquals>=0&&(rawEquals<0||encodedEquals<rawEquals)
            ?part.slice(0,encodedEquals)+'='+part.slice(encodedEquals+3):part;
        }).join('&');
        fragment=fragment.slice(0,encodedQuestion)+'?'+tail;
      }
    }
    const question=fragment.indexOf('?');
    const before=question>=0?fragment.slice(0,question):fragment;
    const query=question>=0&&!/[=&]/.test(before)?fragment.slice(question+1):fragment;
    const key=decode(before.split(/[=&]/,1)[0]);
    return {fragment,query,key,malformed};
  }
  function observeProduction(){
    if(window.__MINA_INTERNAL__||productionParams(location.search))shareProduction();
    const info=fragmentInfo(location.hash);
    if(productionParams(info.query)||explicitProduction(info.key))shareProduction();
  }
  function forbidden(k,v){
    k=String(k).trim().toLowerCase();
    if(isInternal(k)&&isOn(v)){
      // Production/preview exclusion lasts for this tab even after its flag is removed.
      if(isProduction(k))shareProduction();
      return true;
    }
    return /^analytics[:_-]consent(?:$|[:_-])/i.test(k)&&isDenied(v);
  }
  function storageBlocked(storage){
    let blocked=false;
    for(let i=0;i<storage.length;i++){
      const k=storage.key(i);
      if(k!==null&&forbidden(k,storage.getItem(k)))blocked=true;
    }
    return blocked;
  }
  function cookieBlocked(){
    let blocked=false;
    for(const pair of document.cookie.split(';')){
      const i=pair.indexOf('=');
      if(i>=0&&forbidden(pair.slice(0,i),pair.slice(i+1)))blocked=true;
    }
    return blocked;
  }
  function allowed() {
    try{
      // Legacy course/query links still work but are not measured. Never send a raw query, hash, or referrer.
      if(isOn(sessionStorage.getItem(LOCK))||window.__MINA_INTERNAL__||location.search||(location.hash&&location.hash!=='#main'))locked=true;
      observeProduction();
      const storageDeny=storageBlocked(localStorage), sessionDeny=storageBlocked(sessionStorage), cookieDeny=cookieBlocked();
      if(locked)sessionStorage.setItem(LOCK,'1');
      const deny=window[DISABLE]&&!stopped;
      if(locked || location.origin!==HOST || path()!==route ||
        document.querySelector('link[rel="canonical"]')?.getAttribute('href')!==HOST+route ||
        document.querySelector('meta[name="robots"][content*="noindex" i]') ||
        navigator.webdriver || /Codex|ChatGPT|Playwright|Headless|Googlebot|Google-InspectionTool|bingbot|crawler|spider/i.test(navigator.userAgent||'') ||
        navigator.globalPrivacyControl || isOn(navigator.doNotTrack) || isOn(window.doNotTrack) ||
        window.minaOptOut || window.__MINA_INTERNAL__ || deny ||
        Object.keys(window).some(k=>/^ga-disable-/i.test(k)&&k!==DISABLE&&window[k]) ||
        storageDeny || sessionDeny || cookieDeny) return false;
      return true;
    }catch{locked=true;try{sessionStorage.setItem(LOCK,'1');}catch{}return false;}
  }
  function state(){try{return !allowed()?'blocked':localStorage.getItem(KEY)==='guardian-granted'?'granted':'denied';}catch{return 'blocked';}}
  function stop(){if(started){window[DISABLE]=true;stopped=true;}}
  const fields={site_id:'keyboardinuts',site_category:'education',content_group:'typing_game',page_location:HOST+route,page_title:'すいのキーボードーナッツ',page_referrer:''};
  function tag(){window.dataLayer.push(arguments);}
  function boot(){
    if(started||stopped||failed||document.prerendering||state()!=='granted')return;
    started=true;
    window.dataLayer=window.dataLayer||[];
    tag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',personalization_storage:'denied'});
    tag('set',{...fields,send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,ads_data_redaction:true,url_passthrough:false});
    window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
    const g=document.createElement('script');g.async=true;g.referrerPolicy='no-referrer';
    g.src='https://www.googletagmanager.com/gtm.js?id='+CONTAINER;
    g.onerror=()=>{failed=true;stop();refresh();};
    document.head.appendChild(g);
  }
  const yes=panel.querySelector('[data-mina-allow]'),no=panel.querySelector('[data-mina-deny]'),status=panel.querySelector('[data-mina-status]');
  const confirm=panel.querySelector('[data-mina-guardian]');
  function refresh(){
    const s=state();
    if(s!=='granted') stop();
    else if(!document.prerendering)try{
      boot();if(started&&!sent&&!stopped&&!failed&&state()==='granted') {tag('event','page_view',{...fields,send_to:MEASUREMENT});sent=true;}
    }catch{failed=true;stop();}
    yes.disabled=s==='blocked'||!confirm.checked;confirm.disabled=s==='blocked';
    status.textContent=failed?'読込できませんでした':s!=='granted'?'オフ':stopped?'再読み込み後にオン':'オン';
  }
  function choose(value){
    if(value==='denied')stop();
    try{
      if(value==='denied'||(confirm.checked&&allowed()))localStorage.setItem(KEY,value);
    }catch{stop();}
    confirm.checked=false;refresh();
  }
  confirm.addEventListener('change',refresh);
  yes.addEventListener('click',()=>choose('guardian-granted'));no.addEventListener('click',()=>choose('denied'));
  ['pageshow','storage','popstate','hashchange'].forEach(k=>window.addEventListener(k,refresh));
  ['visibilitychange','prerenderingchange'].forEach(k=>document.addEventListener(k,refresh));
  // Keep the same control and listeners when it is moved to the native settings screen.
  const footer=panel.parentElement, main=document.querySelector('main');
  function place(){
    const target=document.body.dataset.phase==='settings'?document.querySelector('.desk-settings-grid'):null;
    const home=target||footer;
    if(panel.parentElement!==home)home.appendChild(panel);
  }
  if(main) new MutationObserver(place).observe(main,{childList:true});
  new MutationObserver(place).observe(document.body,{attributes:true,attributeFilter:['data-phase']});
  place();refresh();
})();
