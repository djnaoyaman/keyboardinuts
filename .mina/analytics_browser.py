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
    def assert_shared(p,marked):
        assert p.evaluate("() => [sessionStorage.getItem('mina:preview'),sessionStorage.getItem('mina:production')]")==(['1','1'] if marked else [None,None])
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
    assert_shared(p,False)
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
      ('GTM auth',OVERRIDE+GRANT,PATH+'?gtm_auth=123'),
      ('via test',OVERRIDE+GRANT,PATH+'?via=TEST'),
      ('release preview',OVERRIDE+GRANT,PATH+'?release=preview'),
      ('hash encoded path',OVERRIDE+GRANT,PATH+'#art%3Ftest%3D1'),
      ('hash encoded marker',OVERRIDE+GRANT,PATH+'#%70review'),
      ('hash partial encoded marker',OVERRIDE+GRANT,PATH+'#%70review?x=1'),
      ('hash malformed with marker',OVERRIDE+GRANT,PATH+'#%broken?preview=1'),
      ('search marker with malformed hash',OVERRIDE+GRANT,PATH+'?preview=1#%broken'),
      ('hash slash marker',OVERRIDE+GRANT,PATH+'#/PREVIEW'),
      ('hash debug query',OVERRIDE+GRANT,PATH+'#art?gtm_auth=x'),
      ('ordinary hash',OVERRIDE+GRANT,PATH+'#ordinary'),
      ('ordinary query with test value',OVERRIDE+GRANT,PATH+'?q=preview'),
      ('ordinary encoded value',OVERRIDE+GRANT,PATH+'#q=foo%26preview%3D1'),
      ('ordinary encoded question value',OVERRIDE+GRANT,PATH+'#q=foo%3Fpreview%3D1'),
      ('ordinary literal question value',OVERRIDE+GRANT,PATH+'#q=foo?preview=1'),
      ('ordinary hash keyword',OVERRIDE+GRANT,PATH+'#art?keyword=qa'),
      ('query no-track',OVERRIDE+GRANT,PATH+'?mina_no_track=1'),
      ('no-track cookie',OVERRIDE+GRANT+";document.cookie='mina_no_track=YES; path=/'",PATH),
      ('query colon production',OVERRIDE+GRANT,PATH+'?MINA%3APRODUCTION=1'),
      ('query colon preview',OVERRIDE+GRANT,PATH+'?mina%3Apreview=1'),
      ('hash colon encoded',OVERRIDE+GRANT,PATH+'#art%3Fmina%3Atest%3D1'),
      ('hash colon bare',OVERRIDE+GRANT,PATH+'#mina:preview'),
      ('query consent refusal',OVERRIDE+GRANT,PATH+'?analytics_consent=denied'),
      ('hash consent refusal',OVERRIDE+GRANT,PATH+'#art?analytics_consent=denied'),
      ('hash colon refusal',OVERRIDE+GRANT,PATH+'#mina:opt-out'),
      ('namespace shared 1',OVERRIDE+GRANT,PATH+'?mina:preview:one=1'),
      ('namespace shared 2',OVERRIDE+GRANT,PATH+'?MINA%3APRODUCTION%3AONE=1'),
      ('namespace shared 3',OVERRIDE+GRANT,PATH+'?mina:qa:one=1'),
      ('namespace shared 4',OVERRIDE+GRANT,PATH+'?mina:test:one=1'),
      ('namespace shared 5',OVERRIDE+GRANT,PATH+'?mina:debug:one=1'),
      ('namespace shared 6',OVERRIDE+GRANT,PATH+'?analytics:debug=1'),
      ('namespace shared 7',OVERRIDE+GRANT,PATH+'?release:preview=1'),
      ('namespace shared 8',OVERRIDE+GRANT,PATH+'?gtm:preview=1'),
      ('namespace shared 9',OVERRIDE+GRANT,PATH+'#x%3Fpreview%3Aone=1'),
      ('namespace shared 10',OVERRIDE+GRANT,PATH+'#x%3FMINA%3APREVIEW%3AONE=1'),
      ('namespace shared 11',OVERRIDE+GRANT,PATH+'#x%3Fpreview%3Aone%3D1'),
      ('namespace shared 12',OVERRIDE+GRANT,PATH+'#x%3Fq%3Dfoo%26preview%3D1&preview%3Aone=1'),
      ('namespace ordinary 1',OVERRIDE+GRANT,PATH+'#x%3Fq=foo%26preview%3D1'),
      ('namespace ordinary 2',OVERRIDE+GRANT,PATH+'#q=foo%3Fpreview%3Aone=1'),
      ('namespace ordinary 3',OVERRIDE+GRANT,PATH+'#x?q=foo%3Fpreview%3Aone=1'),
      ('namespace ordinary 4',OVERRIDE+GRANT,PATH+'?analytics%3Aconsent=denied'),
      ('namespace ordinary 5',OVERRIDE+GRANT,PATH+'?mina%3Aopt-out%3Aone=1'),
      ('namespace ordinary 6',OVERRIDE+GRANT,PATH+'#x%3Fanalytics%3Aconsent=denied'),
      ('namespace ordinary 7',OVERRIDE+GRANT,PATH+'#x%3Fmina%3Aopt-out%3Aone=1'),
      ('namespace ordinary 8',OVERRIDE+GRANT,PATH+'#x%3Fq%3Dfoo%26preview%3D1&something=1'),
      ('namespace ordinary 9',OVERRIDE+GRANT,PATH+'#x%3Fq%3Dfoo%2526preview%253D1'),
      ('namespace storage QA',OVERRIDE+GRANT+";sessionStorage.setItem('MINA:PREVIEW:ONE','yes')",PATH),
      ('namespace storage refusal',OVERRIDE+GRANT+";localStorage.setItem('ANALYTICS:CONSENT','denied')",PATH),
      ('namespace storage opt-out',OVERRIDE+GRANT+";sessionStorage.setItem('MINA:OPT-OUT:ONE','yes')",PATH),
      ('unknown',OVERRIDE+GRANT,PATH+'unknown/'),
    ]
    # Only explicit staging/test signals may establish a shared MINA tab lock.
    # Verify the same-tab shared lock independently of this game's own marker.
    shared={'production','session preview','case varied production','test storage','cross-site debug storage',
            'internal cookie','case varied internal cookie','production cookie','preview','production hash',
            'GTM preview','GTM auth','via test','release preview','hash encoded path','hash encoded marker',
            'hash slash marker','hash debug query','hash partial encoded marker',
            'hash malformed with marker','search marker with malformed hash',
            'query colon production','query colon preview','hash colon encoded','hash colon bare'}
    shared.update({'namespace shared 1','namespace shared 2','namespace shared 3','namespace shared 4','namespace shared 5','namespace shared 6','namespace shared 7','namespace shared 8','namespace shared 9','namespace shared 10','namespace shared 11','namespace shared 12','namespace storage QA'})
    for label,setup,r in blocked:
        c=context(setup);p=c.new_page();goto(p,r)
        assert events(p)==[] and len(expected_requests)==13,label
        assert_shared(p,label in shared)
        if '?' in r or '#' in r:
            if label in shared:
                p.evaluate("sessionStorage.removeItem('mina:keyboardinuts:exclude')")
            goto(p)
            assert events(p)==[] and len(expected_requests)==13,(label,'after normalization')
            assert_shared(p,label in shared)
        c.close()
    # A preview flag must remain excluded even after deletion and an ordinary reload.
    c=context(OVERRIDE+GRANT+";if(!sessionStorage.getItem('fixture-preview-removed'))sessionStorage.setItem('mina:preview','1')")
    p=c.new_page();goto(p)
    assert events(p)==[] and len(expected_requests)==13
    assert_shared(p,True)
    p.evaluate("sessionStorage.setItem('fixture-preview-removed','1');sessionStorage.removeItem('mina:preview')")
    goto(p)
    assert_shared(p,True)
    assert events(p)==[] and len(expected_requests)==13
    assert p.locator('[data-mina-guardian]').is_disabled()
    c.close()
    # The window production marker is also a tab-scoped latch, even after the
    # same document clears the transient flag and dispatches pageshow.
    c=context(OVERRIDE+GRANT+";if(!sessionStorage.getItem('fixture-global-removed'))window.__MINA_INTERNAL__=true")
    p=c.new_page();goto(p)
    assert events(p)==[] and len(expected_requests)==13
    assert p.evaluate("sessionStorage.getItem('mina:keyboardinuts:exclude')")=='1'
    assert_shared(p,True)
    p.evaluate("sessionStorage.setItem('fixture-global-removed','1');delete window.__MINA_INTERNAL__;window.dispatchEvent(new Event('pageshow'))")
    assert events(p)==[] and len(expected_requests)==13
    assert p.locator('[data-mina-guardian]').is_disabled()
    goto(p)
    assert events(p)==[] and len(expected_requests)==13
    assert p.locator('[data-mina-guardian]').is_disabled()
    c.close()
    # A private answer or ordinary anchor may not globally mark the tab.
    # A later explicit test signal must stop this page and persist after reload.
    c=context(OVERRIDE+GRANT);p=c.new_page();goto(p,PATH+'#main')
    assert_event(p,PATH);assert len(expected_requests)==14;assert_shared(p,False)
    p.evaluate("location.hash='test=1'")
    p.wait_for_function("() => window['ga-disable-G-H8FLV1B8H1']===true")
    assert len(events(p))==1 and len(expected_requests)==14;assert_shared(p,True)
    p.evaluate("sessionStorage.removeItem('mina:keyboardinuts:exclude')")
    goto(p,ROUTES[1]);assert events(p)==[] and len(expected_requests)==14;assert_shared(p,True)
    c.close()
    # No connection to actual GTM/GA, including configured fake tag.
    assert not unexpected,unexpected
    print('MINA shared tab gate:',len(shared),'explicit production/test cases; normal input/opt-out do not share; post-consent latch and normalization verified',flush=True)
    print('MINA guardian-consent browser:',len(ROUTES),'routes,',len(blocked),'blocked cases, revoke/regrant and exact payload OK',flush=True)
