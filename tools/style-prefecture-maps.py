"""Apply the same atlas palette to the 47 released MLIT outline images.
Input: the extracted keyboardinuts-static.zip/assets/maps directory.
Output: patches/omochi-1.1.0/assets/maps, or another directory for inspection.
The viewport trims blank margins. No projection, coordinates, geometry, or inset placement are changed.
"""
import argparse, hashlib, json, re
from pathlib import Path

DEFS = '''<defs>
 <linearGradient id="sea" x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#f6fffc"/><stop offset="1" stop-color="#d8f0ea"/></linearGradient>
 <pattern id="crossings" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M19.5 0v20M0 19.5h20" fill="none" stroke="#2a746c" stroke-opacity=".12" stroke-width=".55"/></pattern>
 <linearGradient id="land" x1="0" y1="0" x2="350" y2="260" gradientUnits="userSpaceOnUse"><stop stop-color="#ffbd86"/><stop offset=".52" stop-color="#f5a395"/><stop offset="1" stop-color="#e18485"/></linearGradient>
 <filter id="print-depth" x="-10%" y="-12%" width="120%" height="124%" color-interpolation-filters="sRGB"><feDropShadow dx="0" dy="1.7" stdDeviation=".7" flood-color="#633848" flood-opacity=".23"/></filter>
 </defs><g aria-hidden="true"><path fill="url(#sea)" d="M0 0h400v260H0z"/><path fill="url(#crossings)" d="M0 0h400v260H0z"/></g>'''
LAND = '<g fill="#995526" fill-rule="evenodd" stroke="#5B2D1E" stroke-width=".56" stroke-linejoin="round">'
STYLED = '<g data-atlas-land="1" fill="url(#land)" fill-rule="evenodd" stroke="#63354a" stroke-width=".9" stroke-linejoin="round" filter="url(#print-depth)">'

def geometry(s):
    # Only original geography paths and inset rectangle placements.
    col = s.split('fill-rule="evenodd"',1)[1]
    return dict(land=re.findall(r'<path\s+d="([^"]+)"',col),
                inset=re.findall(r'<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"',s))
def crop_viewport(g):
    # Scope to original polygons and every inset frame, not styling or labels.
    pairs=[(float(x),float(y)) for path in g['land'] for x,y in
           re.findall(r'(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)',path)]
    for x,y,w,h in g['inset']:
        x,y,w,h=map(float,(x,y,w,h));pairs.extend(((x,y),(x+w,y+h)))
    lo_x,hi_x=min(x for x,y in pairs),max(x for x,y in pairs)
    lo_y,hi_y=min(y for x,y in pairs),max(y for x,y in pairs)
    # Keep the plate aspect ratio; give the outline up to 7 original units around it.
    w=min(400.0,max(hi_x-lo_x+14,(hi_y-lo_y+14)*400/260))
    h=w*260/400
    x=max(0,min(400-w,(lo_x+hi_x-w)/2))
    y=max(0,min(260-h,(lo_y+hi_y-h)/2))
    assert x<=lo_x and y<=lo_y and x+w>=hi_x and y+h>=hi_y
    return f'{x:.4f} {y:.4f} {w:.4f} {h:.4f}'
def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('original',type=Path); ap.add_argument('destination',type=Path)
    a=ap.parse_args(); a.destination.mkdir(parents=True,exist_ok=True)
    files=sorted(a.original.glob('shape-??.svg'))
    assert [f.name for f in files]==[f'shape-{i:02}.svg' for i in range(1,48)]
    summary={}
    for f in files:
        s=f.read_text()
        assert s.count(LAND)==1 and 'viewBox="0 0 400 260"' in s
        g=geometry(s); assert g['land']
        close=s.index('>')+1
        art=s[:close]+DEFS+s[close:]
        art=art.replace(LAND,STYLED).replace('fill="none" stroke="#8B6653" stroke-dasharray="3 3"', 'fill="#fffdf0" stroke="#447f75" stroke-width=".8" stroke-dasharray="3 3"')
        art=art.replace('viewBox="0 0 400 260"',f'viewBox="{crop_viewport(g)}"',1)
        assert geometry(art)==g
        (a.destination/f.name).write_text(art)
        summary[f.name]=hashlib.sha256(('|'.join(g['land'])+'\n'+'|'.join(','.join(x) for x in g['inset'])).encode()).hexdigest()
    (a.destination/'geometry-sha256.json').write_text(json.dumps(summary,indent=2)+'\n')
if __name__=='__main__': main()
