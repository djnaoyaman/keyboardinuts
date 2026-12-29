"""Site-specific static guardian-consent guard (no external network)."""
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET
import json,re
from risk import TRACK,CODE,HTML
SITE='https://djnaoyaman.github.io/keyboardinuts/'
PATH='/keyboardinuts/'
SLUGS=('prefectures','math','kanji','fish','insects','birds','plants','bird-picture','shark-picture','world-flags')
ROUTES=(PATH,)+tuple(PATH+'courses/'+s+'/' for s in SLUGS)
LOADER='assets/mina-privacy.js'
CSS='assets/mina-privacy.css'
AD=re.compile(r'adsbygoogle|googlesyndication|doubleclick[.]net|googleadservices|connect[.]facebook[.]net',re.I)
CSP_HOSTS=('https://www.googletagmanager.com','https://www.google-analytics.com','https://region1.google-analytics.com','https://analytics.google.com')

def check_release(root,mode):
    files=[p for p in root.rglob('*') if p.is_file()]
    expected={r.removeprefix(PATH)+'index.html':r for r in ROUTES}
    if mode=='consent':
        got=tuple(urlsplit(x.text).path for x in ET.parse(root/'sitemap.xml').getroot().findall('./*/{*}loc'))
        assert got==ROUTES,got
        assert (root/LOADER).is_file() and (root/CSS).is_file()
    for p in files:
        if p.suffix.lower() not in CODE|HTML|{'.json','.xml','.webmanifest'}:continue
        rel=p.relative_to(root).as_posix()
        data=p.read_text(encoding='utf-8-sig')
        assert not AD.search(data),'Advertising signature: '+rel
        if mode!='consent':
            assert not TRACK.search(data),'Search-only tracking: '+rel
            continue
        if rel in expected:
            route=expected[rel]
            script=f'<script src="{PATH}{LOADER}?v=1" data-mina-page="{route}" defer></script>'
            css=f'<link rel="stylesheet" href="{PATH}{CSS}?v=1">'
            assert data.count(script)==1 and data.count(css)==1 and data.count('data-mina-parent')==1,rel
            assert data.count('data-mina-guardian')==1 and data.count('data-mina-allow disabled')==1 and data.count('data-mina-deny')==1,rel
            assert f'<link rel="canonical" href="https://djnaoyaman.github.io{route}">' in data,rel
            csp=re.findall(r'<meta http-equiv="Content-Security-Policy" content="([^"]+)">',data)
            assert len(csp)==1,rel
            d={s.strip().split(' ',1)[0]:s.strip().split(' ',1)[1] for s in csp[0].split(';') if s.strip()}
            assert d['script-src']=="'self' https://www.googletagmanager.com",rel
            assert d['img-src']=="'self' data: https://www.google-analytics.com https://region1.google-analytics.com",rel
            assert d['connect-src']=="'self' https://www.googletagmanager.com https://www.google-analytics.com https://region1.google-analytics.com https://analytics.google.com",rel
            assert not TRACK.search(data.replace(csp[0],'')),'Direct analytics in '+rel
        elif rel==LOADER:
            assert set(re.findall(r'\b(?:GTM-[A-Z0-9]+|G-[A-Z0-9]{8,})\b',data))=={'G-H8FLV1B8H1','GTM-5C8NB8QH'},rel
            assert not re.search(r'\b(?:fetch|XMLHttpRequest|sendBeacon)\s*\(',data),rel
            assert data.count("g.src='https://www.googletagmanager.com/gtm.js?id='+CONTAINER;")==1,rel
        else:
            assert not TRACK.search(data) and 'mina-privacy.js' not in data,'Unauthorized tracking or loader: '+rel
    if mode=='consent':
        for rel in expected:assert (root/rel).is_file(),rel
    print('MINA guardian-mode static contract',mode,'OK',flush=True)
