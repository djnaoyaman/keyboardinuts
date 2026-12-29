"""Isolated real-browser tests; all requests fulfilled from local release or rejected."""
from pathlib import Path
from urllib.parse import urlsplit,unquote
from analytics import SITE,PATH,ROUTES
SITE_ORIGIN='https://djnaoyaman.github.io'
GTM='https://www.googletagmanager.com/gtm.js?id=GTM-5C8NB8QH'
KEY='mina:consent:keyboardinuts:v1'
EVENTS="""() => (window.dataLayer||[]).filter(x=>x[0]==='event').map(x=>Array.from(x))"""
GRANT="localStorage.setItem('"+KEY+"','guardian-granted')"
OVERRIDE="Object.defineProperty(navigator,'webdriver',{get:()=>false});"

def verify(browser,root,width=1366,fixture=False):
    root=Path(root).resolve()
    expected_requests=[];unexpected=[]
    def serve(route):
        u=urlsplit(route.request.url)
        if route.request.url==GTM:
            expected_requests.append(route.request.url)
            return route.fulfill(status=200,content_type='application/javascript',body='window.__minaFakeLoaded=true; /* isolated fake GTM; no network */')
        if u.netloc!='djnaoyaman.github.io' or not u.path.startswith(PATH):
            unexpected.append(route.request.url)
            return route.abort()
        target=(root/unquote(u.path[len(PATH):])).resolve()
        if target.is_dir():target=target/'index.html'
        if route.request.resource_type=='media':return route.fulfill(status=204,body='')
        if fixture and (u.path.endswith('.mjs') or u.path.endswith('keyboardinuts.css')): 
            # For local partial fixture only, never used by the CI full build.
            return route.fulfill(status=200,content_type='text/javascript' if u.path.endswith('.mjs') else 'text/css',body='')
        if not target.is_relative_to(root) or not target.is_file():return route.fulfill(status=404,body='Missing')
        return route.fulfill(path=target)
    def context(init='',agent='MINA isolated synthetic reader'):
        c=browser.new_context(viewport={'width':width,'height':860},service_workers='block',reduced_motion='reduce',user_agent=agent)
        c.add_init_script(init)
        c.route('**/*',serve)
        return c
    def goto(p,path=PATH):
        response=p.goto(SITE_ORIGIN+path,wait_until='load',timeout=25000)
        return response
    def events(p): return p.evaluate(EVENTS)
    def toggle(p):
        detail=p.locator('[data-mina-parent]')
        if detail.count() and detail.get_attribute('open') is None:detail.locator('summary').click()
    def assert_event(p,route):
        p.wait_for_function("() => window.__minaFakeLoaded===true")
        e=events(p)
        expected={'site_id':'keyboardinuts','site_category':'education','content_group':'typing_game',
          'page_location':SITE_ORIGIN+route,'page_title':'すいのキーボードーナッツ','page_referrer':'','send_to':'G-H8FLV1B8H1'}
        assert e==[['event','page_view',expected]],e
        assert p.evaluate("Array.from(window.dataLayer[0])[2]")=={'analytics_storage':'granted','ad_storage':'denied','ad_user_data':'denied','ad_personalization':'denied','personalization_storage':'denied'}
        cfg=p.evaluate("Array.from(window.dataLayer[1])[1]")
        assert cfg['send_page_view'] is False and cfg['allow_google_signals'] is False and cfg['allow_ad_personalization_signals'] is False and cfg['url_passthrough'] is False,cfg
        assert p.locator('script[src*="googletagmanager.com"]').count()==1
    c=context(OVERRIDE)
    p=c.new_page()
    for r in ROUTES:
        goto(p,r)
        assert events(p)==[] and not expected_requests,(r,events(p))
        assert p.locator('[data-mina-allow]').is_disabled(),r
    goto(p)
    if not fixture:
        title_settings=p.get_by_role('button',name='音のせってい')
        if title_settings.count() and title_settings.is_visible():title_settings.click(timeout=10000)
        else:p.get_by_role('button',name='せってい',exact=True).click(timeout=10000)
        p.locator('.desk-settings-grid [data-mina-parent]').wait_for(timeout=10000)
    toggle(p)
    assert p.locator('[data-mina-allow]').is_disabled()
    p.locator('[data-mina-guardian]').check()
    p.locator('[data-mina-allow]').click()
    assert_event(p,PATH)
    assert len(expected_requests)==1
    # Ordinary game/store interactions cannot emit extra events.
    p.evaluate("window.dispatchEvent(new Event('pageshow'));document.dispatchEvent(new Event('visibilitychange'));")
    assert_event(p,PATH)
    p.evaluate("localStorage.setItem('fixture-saved-game','sentinel')")
    for r in ROUTES:
        goto(p,r)
        assert_event(p,r)
        assert p.evaluate("localStorage.getItem('fixture-saved-game')")=='sentinel'
    assert len(expected_requests)==1+len(ROUTES)
    # Revocation forbids new tag/events, including same-document regrant.
    toggle(p)
    p.locator('[data-mina-deny]').click()
    assert p.evaluate("window['ga-disable-G-H8FLV1B8H1']") is True
    assert p.evaluate("localStorage.getItem('"+KEY+"')")=='denied'
    p.locator('[data-mina-guardian]').check();p.locator('[data-mina-allow]').click()
    assert len(events(p))==1 and len(expected_requests)==12
    assert p.locator('[data-mina-status]').inner_text()=='再読み込み後にオン'
    p.reload(wait_until='load');assert_event(p,ROUTES[-1]);assert len(expected_requests)==13
    toggle(p);p.locator('[data-mina-deny]').click();p.reload(wait_until='load')
    assert events(p)==[] and len(expected_requests)==13
    # 404 remains without tag even for an authorized synthetic reader.
    p.evaluate(GRANT);goto(p,PATH+'404.html')
    assert events(p)==[] and len(expected_requests)==13
    c.close()
    # Existing opt-outs and forbidden locations with pre-saved permission.
    blocked=[
      ('automation webdriver',GRANT,PATH),
      ('production',OVERRIDE+GRANT+";localStorage.setItem('mina:production','1')",PATH),
      ('generic deny',OVERRIDE+GRANT+";localStorage.setItem('analytics_consent','denied')",PATH),
      ('session generic deny',OVERRIDE+GRANT+";sessionStorage.setItem('analytics_consent','denied')",PATH),
      ('case varied generic deny',OVERRIDE+GRANT+";localStorage.setItem('ANALYTICS_CONSENT','DENIED')",PATH),
      ('opt-out TRUE',OVERRIDE+GRANT+";localStorage.setItem('mina:opt-out','TRUE')",PATH),
      ('opt-out yes',OVERRIDE+GRANT+";sessionStorage.setItem('mina:opt-out','yes')",PATH),
      ('case varied opt-out',OVERRIDE+GRANT+";localStorage.setItem('MINA:OPT-OUT','YeS')",PATH),
      ('session preview',OVERRIDE+GRANT+";sessionStorage.setItem('mina:preview','1')",PATH),
      ('case varied production',OVERRIDE+GRANT+";localStorage.setItem('MINA:PRODUCTION','TrUe')",PATH),
      ('test storage',OVERRIDE+GRANT+";sessionStorage.setItem('MINA:TEST','on')",PATH),
      ('cross-site debug storage',OVERRIDE+GRANT+";sessionStorage.setItem('sanrei_analytics_debug','1')",PATH),
      ('internal cookie',OVERRIDE+GRANT+";document.cookie='mina.kikizake.internal=1; path=/'",PATH),
      ('case varied internal cookie',OVERRIDE+GRANT+";document.cookie='MINA.KIKIZAKE.INTERNAL=TRUE; path=/'",PATH),
      ('case varied cookie deny',OVERRIDE+GRANT+";document.cookie='ANALYTICS_CONSENT=DENIED; path=/'",PATH),
      ('production cookie',OVERRIDE+GRANT+";document.cookie='mina_internal=yes; path=/'",PATH),
      ('ChatGPT-User UA',OVERRIDE+GRANT+";Object.defineProperty(navigator,'userAgent',{get:()=> 'ChatGPT-User'})",PATH),
      ('Google-InspectionTool UA',OVERRIDE+GRANT+";Object.defineProperty(navigator,'userAgent',{get:()=> 'Google-InspectionTool'})",PATH),
      ('Playwright UA',OVERRIDE+GRANT+";Object.defineProperty(navigator,'userAgent',{get:()=> 'Playwright'})",PATH),
      ('case varied GA disable',OVERRIDE+GRANT+";window['GA-DISABLE-G-OLD']=true",PATH),
      ('GPC',OVERRIDE+GRANT+";Object.defineProperty(navigator,'globalPrivacyControl',{get:()=>true})",PATH),
      ('DNT',OVERRIDE+GRANT+";Object.defineProperty(navigator,'doNotTrack',{get:()=> '1'})",PATH),
      ('storage inaccessible',OVERRIDE+"Object.defineProperty(window,'localStorage',{get:()=>{throw Error('blocked')}})",PATH),
      ('cookie deny',OVERRIDE+GRANT+";document.cookie='analytics_consent=denied; path=/'",PATH),
      ('preview',OVERRIDE+GRANT,PATH+'?PREVIEW=1'),
      ('production hash',OVERRIDE+GRANT,PATH+'#test'),
      ('legacy course deep link',OVERRIDE+GRANT,PATH+'?course=flagpic'),
      ('free-input',OVERRIDE+GRANT,PATH+'?q=DO_NOT_SEND'),
      ('GTM preview',OVERRIDE+GRANT,PATH+'?gtm_preview=123'),
      ('unknown',OVERRIDE+GRANT,PATH+'unknown/'),
    ]
    for label,setup,r in blocked:
        c=context(setup);p=c.new_page();goto(p,r)
        assert events(p)==[] and len(expected_requests)==13,label
        if '?' in r or '#' in r:
            goto(p)
            assert events(p)==[] and len(expected_requests)==13,(label,'after normalization')
        c.close()
    # A preview flag must remain excluded even after deletion and an ordinary reload.
    c=context(OVERRIDE+GRANT+";if(!sessionStorage.getItem('fixture-preview-removed'))sessionStorage.setItem('mina:preview','1')")
    p=c.new_page();goto(p)
    assert events(p)==[] and len(expected_requests)==13
    p.evaluate("sessionStorage.setItem('fixture-preview-removed','1');sessionStorage.removeItem('mina:preview')")
    goto(p)
    assert events(p)==[] and len(expected_requests)==13
    assert p.locator('[data-mina-guardian]').is_disabled()
    c.close()
    # The window production marker is also a tab-scoped latch, even after the
    # same document clears the transient flag and dispatches pageshow.
    c=context(OVERRIDE+GRANT+";if(!sessionStorage.getItem('fixture-global-removed'))window.__MINA_INTERNAL__=true")
    p=c.new_page();goto(p)
    assert events(p)==[] and len(expected_requests)==13
    assert p.evaluate("sessionStorage.getItem('mina:keyboardinuts:exclude')")=='1'
    p.evaluate("sessionStorage.setItem('fixture-global-removed','1');delete window.__MINA_INTERNAL__;window.dispatchEvent(new Event('pageshow'))")
    assert events(p)==[] and len(expected_requests)==13
    assert p.locator('[data-mina-guardian]').is_disabled()
    goto(p)
    assert events(p)==[] and len(expected_requests)==13
    assert p.locator('[data-mina-guardian]').is_disabled()
    c.close()
    # No connection to actual GTM/GA, including configured fake tag.
    assert not unexpected,unexpected
    print('MINA guardian-consent browser:',len(ROUTES),'routes,',len(blocked),'blocked cases, revoke/regrant and exact payload OK',flush=True)
