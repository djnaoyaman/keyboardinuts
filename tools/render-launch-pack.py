"""Render canonical landing pages and share cards using the checked game artwork.
Usage: python tools/render-launch-pack.py <assembled current web root>.
"""
from pathlib import Path
from html import escape
from xml.sax.saxutils import escape as xml
from PIL import Image, ImageDraw, ImageFont, ImageOps
import json,re,subprocess,sys,tempfile
P=Path(__file__).resolve().parents[1]/'patches/omochi-1.1.0'
SRC=Path(sys.argv[1])
ROOT='https://djnaoyaman.github.io/keyboardinuts/'
SITE='すいのキーボードーナッツ'
EDITION='1.2.12'
STYLE_EDITION='1.2.11'
THEMES=[
 ('pref','prefectures','都道府県','地図のかたちから47都道府県を覚えよう。','都道府県の輪郭を見て名前を答えるコース。47都道府県を、タイピングと4択クイズで練習できます。','pref-house.webp','#f8d9b3'),
 ('math','math','計算','習った計算から、数字を打って20問。','小学校で習う計算を単元ごとに選ぶコース。数字の入力や4択クイズで練習できます。','math-house.webp','#f9dbb9'),
 ('kanji','kanji','漢字の読み','小学校1〜4年の漢字を、ことばで読む。','小学校1〜4年で習う642字から、毎回ランダムに50問。タイピングでも4択クイズでも、ことばの読みを学べます。','book-house.webp','#f4e6c9'),
 ('fish','fish','魚','水の中の生き物。魚の漢字を読もう。','魚の名前の漢字から読みを答えるコース。タイピングや4択クイズで魚の名前を覚えよう。','fish-house.webp','#cdf0f5'),
 ('bug','insects','虫','虫へんの字から、虫の名前を覚えよう。','虫の名前を漢字から読み解くコース。タイピングと4択クイズで挑戦できます。','bug-house.webp','#e7f0b9'),
 ('bird','birds','鳥','空や水辺の鳥。漢字でどう書く？','鳥の名前の漢字を見て読みを答えるコース。タイピングと4択クイズで、鳥の名前を覚えられます。','bird-house.webp','#f3deb4'),
 ('plant','plants','植物','花や木の名前を、漢字から読もう。','花や木の漢字を読むコース。タイピングと4択クイズで植物の名前を覚えよう。','plant-house.webp','#e7f1c6'),
 ('birdpic','bird-picture','鳥の絵あて','おもちの図鑑の絵を見て、鳥の名前を。','『おもちの文鳥ぐらし』の図鑑の絵を見て、鳥の名前を答えるコース。毎回10問をタイピングや4択で遊べます。','birds-omochi/java-sparrow.webp','#f4dbe7'),
 ('sharkpic','shark-picture','サメの絵あて','ひれや模様を見て、サメを見分けよう。','サメの絵を見て名前を答えるコース。初級・中級・上級それぞれ10種から、タイピングや4択で学べます。','sharks/whale-shark.webp','#cbecef'),
 ('flagpic','world-flags','世界の国旗','6つの地域、30の国旗から10問。','世界の国旗 はじめの30。30か国の国旗から毎回10問。国の名前をタイピングまたは4択で答え、地図で場所を見られます。','flag-course.svg','#e4edc8'),
]
HOME='ドーナッツ島でタイピングを練習する無料のゲーム。都道府県・計算・漢字から、鳥やサメの絵あて、世界の国旗まで。タイピングはPCで、4択クイズはスマホでも楽しめます。'
h=escape
def save(rel,content):
 out=P/rel
 out.parent.mkdir(parents=True,exist_ok=True)
 out.write_text(content,encoding='utf-8')
def icon_head():
 return '<link rel="icon" href="/keyboardinuts/assets/launch/favicon.svg" type="image/svg+xml"><link rel="icon" href="/keyboardinuts/favicon.ico" sizes="32x32"><link rel="icon" href="/keyboardinuts/assets/launch/favicon-32.png" type="image/png" sizes="32x32"><link rel="mask-icon" href="/keyboardinuts/assets/launch/safari-pinned-tab.svg" color="#5b2d1e"><link rel="apple-touch-icon" href="/keyboardinuts/assets/launch/apple-touch-icon.png"><link rel="manifest" href="/keyboardinuts/manifest.webmanifest"><meta name="theme-color" content="#4acde3"><meta name="apple-mobile-web-app-title" content="キーボードーナッツ">'
def graph(course,canonical,description,image):
 w=dict(**{'@type':'WebSite','@id':ROOT+'#website'},name=SITE,url=ROOT,inLanguage='ja')
 g=dict(**{'@type':['WebApplication','VideoGame'],'@id':ROOT+'#game'},name=SITE,url=ROOT,image=ROOT+'assets/ogp-keyboardinuts-v1.jpg',description=HOME,inLanguage='ja',applicationCategory='EducationalApplication',operatingSystem='Web browser',offers={'@type':'Offer','price':0,'priceCurrency':'JPY'},isAccessibleForFree=True)
 if course:
  _,slug,label,*_=course
  page=dict(**{'@type':'WebPage','@id':canonical+'#page'},url=canonical,name=label+' | '+SITE,description=description,primaryImageOfPage={'@type':'ImageObject','url':image,'width':1200,'height':630},isPartOf={'@id':ROOT+'#website'},about={'@id':ROOT+'#game'},inLanguage='ja',breadcrumb={'@id':canonical+'#breadcrumbs'})
  crumb=dict(**{'@type':'BreadcrumbList','@id':canonical+'#breadcrumbs'},itemListElement=[{'@type':'ListItem','position':1,'name':SITE,'item':ROOT},{'@type':'ListItem','position':2,'name':label,'item':canonical}])
  hay=[w,g,page,crumb]
 else:
  hay=[w,g]
 return json.dumps({'@context':'https://schema.org','@graph':hay},ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
notice=re.search(r'<aside id="keyboard-device-notice".*?</aside>',(SRC/'index.html').read_text(),re.S)[0]
cards=[]
for id,slug,label,short,desc,asset,tint in THEMES:
 cards.append(f'<a data-launch-course="{id}" href="/keyboardinuts/courses/{slug}/">{h(label)}</a>')
footer='<footer class="launch-course-footer"><details><summary>コース一覧</summary><nav aria-label="全コース">'+' '.join(cards)+'</nav></details><details class="launch-share"><summary>共有・ホーム画面への追加</summary><div class="launch-share-buttons" hidden><button class="btn" type="button" data-share-link hidden>共有する</button><button class="btn" type="button" data-copy-link>リンクをコピー</button></div><p data-share-status role="status"></p><label data-manual-link hidden>コピーするリンク <input readonly aria-label="コピーするリンク"></label><p class="small">また遊ぶときは、PCならブックマークに。iPhone・iPadはSafariの共有メニュー、Androidはブラウザーのメニューから「ホーム画面に追加」を選べます。</p></details></footer>'
credit='<footer class="launch-mina-credit"><a href="/#project-keyboardinuts">制作：MINAの作品集へ <span aria-hidden="true">↗</span></a></footer>'
def render(course=None):
 id,slug,label,short,desc,asset,tint=course or ('','',SITE,'見て、読んで、キーボードであそぼう。',HOME,'','')
 canonical=ROOT+'courses/'+slug+'/' if course else ROOT
 title=f'{label} | {SITE}' if course else SITE
 image=ROOT+('assets/launch/'+slug+'.jpg' if course else 'assets/ogp-keyboardinuts-v1.jpg')
 alt=f'ドーナッツ島の「{label}」コースの案内' if course else 'すいのキーボードーナッツのロゴと、色とりどりの施設が並ぶドーナッツ島'
 def meta(prop,k,v):return f'<meta {prop}="{h(k,quote=True)}" content="{h(v,quote=True)}">'
 og={'type':'website','locale':'ja_JP','site_name':SITE,'title':title,'description':desc,'url':canonical,'image':image,'image:type':'image/jpeg','image:width':'1200','image:height':'630','image:alt':alt}
 x={'card':'summary_large_image','title':title,'description':desc,'image':image,'image:alt':alt}
 return (f'<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{h(title)}</title>\n'
 +(f'<base href="/keyboardinuts/">' if course else '')+f'<link rel="canonical" href="{canonical}">'+meta('name','description',desc)+meta('name','robots','index,follow,max-image-preview:large')+'\n'
 +'\n'.join(meta('property','og:'+k,v) for k,v in og.items())+'\n'+'\n'.join(meta('name','twitter:'+k,v) for k,v in x.items())+'\n'
 +icon_head()+'<meta name="referrer" content="strict-origin-when-cross-origin"><meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data:; media-src \'self\' blob:; connect-src \'self\'; object-src \'none\'; base-uri \'self\'; form-action \'self\'">'+f'<script type="application/ld+json">{graph(course,canonical,desc,image)}</script>\n'
 +f'<link rel="stylesheet" href="assets/keyboardinuts.css?v={STYLE_EDITION}"></head><body'+(f' data-course="{id}"' if course else '')+'>'
 +f'<a class="skip" href="{('/keyboardinuts/courses/'+slug+'/' if course else '')}#main">本文へ</a>'+notice+f'<main id="main" tabindex="-1"><section class="shell card launch-intro"><h1>{h(label)}</h1><p>{h(desc)}</p><p class="small">タイピングはパソコンのキーボードで。4択クイズはスマホでも遊べます。</p></section></main>'
 +footer+credit+f'<noscript><p class="shell card">ゲームで遊ぶには、ブラウザーの JavaScript を有効にしてください。</p></noscript><script type="module" src="src/ui/device-notice.mjs?v=1.2.8"></script><script type="module" src="src/ui/share-launch.mjs?v=1.2.10"></script><script type="module" src="src/ui/game.mjs?v={EDITION}"></script></body></html>\n')
save('index.html',render())
for row in THEMES: save('courses/'+row[1]+'/index.html',render(row))
codes=[(label,ROOT+'courses/'+slug+'/',desc) for _,slug,label,_,desc,*_ in THEMES]
save('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'  <url><loc>{xml(u)}</loc></url>\n' for u in [ROOT]+[r[1] for r in codes])+'</urlset>\n')
save('robots.txt','User-agent: *\nAllow: /\nSitemap: '+ROOT+'sitemap.xml\n')
save('llms.txt','# '+SITE+'\n\n> '+HOME+'\n\n## コース\n\n'+'\n'.join(f'- [{label}]({u}): {desc}' for label,u,desc in codes)+'\n')
save('manifest.webmanifest',json.dumps(dict(id='/keyboardinuts/',name=SITE,short_name='キーボードーナッツ',lang='ja',description=HOME,start_url='/keyboardinuts/',scope='/keyboardinuts/',display='standalone',background_color='#fff6e1',theme_color='#4acde3',icons=[dict(src=f'/keyboardinuts/assets/launch/app-{n}.png',sizes=f'{n}x{n}',type='image/png',purpose='any') for n in [192,512]]+[dict(src='/keyboardinuts/assets/launch/maskable-512.png',sizes='512x512',type='image/png',purpose='maskable')]),ensure_ascii=False,indent=2)+'\n')
save('404.html',f'''<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>ページが見つかりません | {SITE}</title>{icon_head()}<link rel="stylesheet" href="/keyboardinuts/assets/keyboardinuts.css?v={EDITION}"><main class="launch-error shell card" id="main"><img src="/keyboardinuts/assets/approved-logo.png" alt="{SITE}" width="300"><p class="tag">404</p><h1>道に迷ったみたい。</h1><p>このページは見つかりませんでした。ドーナッツ島にもどって、あそびたいコースをさがそう。</p><p><a class="btn primary" href="/keyboardinuts/">ドーナッツ島にもどる</a></p><details><summary>コース一覧</summary><nav aria-label="全コース">{' '.join(cards)}</nav></details></main></html>''')
icon='''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" rx="20" fill="#9ee7e4"/><circle cx="48" cy="49" r="32" fill="#eaa740" stroke="#623625" stroke-width="5"/><path d="M17 49a31 31 0 1 1 62 0c-5 3-5-4-11-2-6 4-7-3-12 0s-7 9-12 4c-5-5-10 4-15 0-6-4-6 4-12-2" fill="#f979a3" stroke="#7b3c2b" stroke-width="2.5" stroke-linejoin="round"/><circle cx="48" cy="47" r="10" fill="#9ee7e4" stroke="#623625" stroke-width="4"/><path d="m27 37 4 4m6-16 4 1m14-1 4 4m8 8 4-2m-37 21 4-2m24 1 4 3" stroke="#fff2bc" stroke-width="3" stroke-linecap="round"/></svg>'''
save('assets/launch/favicon.svg',icon)
save('assets/launch/safari-pinned-tab.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path fill="#000" fill-rule="evenodd" d="M48 11a37 37 0 1 0 0 74 37 37 0 1 0 0-74zm0 24a13 13 0 1 1 0 26 13 13 0 0 1 0-26z"/></svg>')
def svg_img(path,w,h):
 with tempfile.TemporaryDirectory() as tmp:
  png=Path(tmp)/'art.png'
  subprocess.run(['inkscape',str(path),f'--export-filename={png}',f'--export-width={w}'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,check=True)
  with Image.open(png) as rendered: return ImageOps.contain(rendered.convert('RGBA'),(w,h),Image.Resampling.LANCZOS)
badge=svg_img(P/'assets/launch/favicon.svg',512,512)
for n,rel in [(512,'assets/launch/app-512.png'),(192,'assets/launch/app-192.png'),(180,'assets/launch/apple-touch-icon.png')]:
 badge.resize((n,n),Image.Resampling.LANCZOS).save(P/rel,optimize=True)
badge.save(P/'favicon.ico',sizes=[(16,16),(32,32),(48,48)])
badge.resize((32,32),Image.Resampling.LANCZOS).save(P/'assets/launch/favicon-32.png',optimize=True)
fg=badge.resize((404,404),Image.Resampling.LANCZOS)
maskable=Image.new('RGB',(512,512),'#9ee7e4');maskable.paste(fg,(54,54),fg);maskable.save(P/'assets/launch/maskable-512.png',optimize=True)
fonts='/usr/share/fonts/opentype/noto/NotoSansCJK-'
def font(size,bold=False):return ImageFont.truetype(fonts+('Bold' if bold else 'Regular')+'.ttc',size,index=0)
def art(asset):
 p=SRC/'assets'/asset
 return svg_img(p,430,430) if p.suffix=='.svg' else Image.open(p).convert('RGBA')
logo=ImageOps.contain(Image.open(SRC/'assets/approved-logo.png').convert('RGBA'),(360,144),Image.Resampling.LANCZOS)
for i,row in enumerate(THEMES,1):
 _,slug,label,short,desc,asset,tint=row
 bg=ImageOps.fit(Image.open(SRC/'assets/ocean.webp').convert('RGBA'),(1200,630),Image.Resampling.LANCZOS)
 d=ImageDraw.Draw(bg);d.rounded_rectangle((35,37,1165,599),35,fill='#fff7e4',outline='#71442e',width=5)
 d.rounded_rectangle((657,70,1132,565),29,fill=tint,outline='#c49c6b',width=3)
 bg.alpha_composite(logo,(87,75))
 d.rounded_rectangle((85,258,314,305),22,fill='#e4f1d9',outline='#527459',width=2)
 d.text((102,263),f'コース {i:02d} / {len(THEMES):02d}',font=font(24,True),fill='#28583e')
 size=67 if len(label)<7 else 59
 d.text((83,328),label,font=font(size,True),fill='#4d291c')
 for j,b in enumerate([short] if len(short)<=19 else [short[:19],short[19:]]):
  d.text((88,431+j*37),b,font=font(26),fill='#61412c')
 d.text((89,521),'タイピング  /  4択クイズ',font=font(24,True),fill='#385c42')
 im=art(asset)
 if slug=='shark-picture':
  im=ImageOps.contain(im,(431,405),Image.Resampling.LANCZOS)
  mask=Image.new('L',im.size);ImageDraw.Draw(mask).rounded_rectangle((0,0,im.width-1,im.height-1),22,fill=255);im.putalpha(mask)
 else: im=ImageOps.contain(im,(428,425),Image.Resampling.LANCZOS)
 bg.alpha_composite(im,(895-im.width//2,315-im.height//2))
 bg.convert('RGB').save(P/f'assets/launch/{slug}.jpg',quality=88,optimize=True)
print('Rendered 11 unique canonical landing pages, ten course cards, manifest, app icons, 404, XML sitemap and llms.txt.')
