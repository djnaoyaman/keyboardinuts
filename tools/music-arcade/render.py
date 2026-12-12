import math, subprocess as sp, json, hashlib, wave, sys, re
from pathlib import Path
import numpy as np
from score import A
R=32000
SCALES={'maj':[0,2,4,5,7,9,11],'minor':[0,2,3,5,7,8,10],'dorian':[0,2,3,5,7,9,10],'mix':[0,2,4,5,7,9,10]}
def add(buf,at,dur,n,vol,voice,accent=0):
 first=round(at*R); N=min(len(buf)-first,round(dur*R)); 
 if N<3:return
 t=np.arange(N)/R
 if voice=='noise':
  # 15-bit LFSR sequenced at a coarse period; NY-style short bursts, not drum recordings.
  div=6 if accent else 12
  z=np.empty((N+div-1)//div); s=1+(first%32766)
  for i in range(len(z)): 
   z[i]=(s&1)*2-1; s=(s>>1)|(((s^(s>>1))&1)<<14)
  y=np.repeat(z,div)[:N]
  env=np.exp(-t/(.020 if accent else .008))
 else:
  f=440*2**((n-69)/12); d={25:.25,50:.50,12:.125}.get(voice)
  p=f*t
  if voice == 'tri':
   y=2*(np.abs(2*((p+.25)%1)-1)-.5)
  else:
   # Band-limited Fourier pulse; 25/50 percent duty, no chorus or modern instruments.
   lim=min(18,int(14000/f))
   y=np.zeros(N)
   for k in range(1,lim+1):
    y+=(2*np.sin(np.pi*k*d)/(np.pi*k))*np.cos(2*np.pi*k*(p-d/2))
  env=.80+.20*np.exp(-t*33)
 env=env*np.minimum(1,t/.0025)*np.minimum(1,(N-1-np.arange(N))/(R*.006))
 buf[first:first+N]+=vol*y*env

def pitch(s,degree,key):
 return key+12*(degree//7)+s[degree%7]
def bars(track):
 bpm=track['bpm']; k=track['key']; tick=15/bpm; s=SCALES[track['mode']]
 lead=track['phrases']; chords=track['chords']; st=track['style']; assert len(chords)==len(lead)
 base=np.zeros(round(R*tick*16*len(lead)))
 plans={
 'skip':[(0,0,3),(4,4,2),(7,7,1),(8,0,3),(12,4,3)],
 'ship':[(x,[0,7,0,4][x%4],.70) for x in range(16)],
 'ghost':[(0,0,4),(6,2,1.5),(8,0,4),(14,4,1.5)],
 'run':[(x,[0,0,4,7][(x//2)%4],1.65) for x in range(0,16,2)],
 'club':[(0,0,3),(3,7,2),(6,4,1),(8,0,3),(11,7,2),(14,2,1.5)],
 'march':[(0,0,3),(4,4,3),(8,0,3),(12,7,3)],
 'waltz':[(0,0,4),(5,4,2),(8,7,2),(12,4,3)],
 'water':[(0,0,6),(8,4,3),(12,7,3)],
 'fight':[(0,0,2),(3,0,1),(5,4,1.5),(8,0,2),(11,7,1),(13,4,2)]
 }
 for i,(m,c) in enumerate(zip(lead,chords)):
  q=16*i
  for pos,deg,L in plans[st]:
   bass=k-24
   add(base,(q+pos)*tick,L*tick,pitch(s,c+deg,bass),.18,'tri')
  t=0; occupancy=np.zeros(16,bool)
  for tok in m.split():
   a,_,d=tok.partition(':'); d=int(d or 1)
   if a!='r':
    add(base,(q+t)*tick,.87*d*tick,pitch(s,int(a),k),.31 if t in (0,8) else .27,50 if st in ('skip','water','waltz') else 25)
    occupancy[t:t+d]=True
   t+=d
  assert t==16,(track['title'],i,t)
  if st in ('ship','run','fight'):
   ct=[(1,2,.7),(3,4,.7),(7,6,.7),(9,2,.7),(11,4,.7),(15,6,.7)]
  elif st in ('skip','water','waltz'):
   ct=[(2,2,1.4),(6,4,1.4),(10,6,1.4),(14,4,1.4)]
  else:
   ct=[(2,4,1),(5,2,1.5),(10,4,1),(13,0,1.5)]
  for pos,degree,L in ct:
   resting=not occupancy[pos]
   add(base,(q+pos)*tick,L*tick,pitch(s,c+degree,k-12),.13 if resting else .064,25 if st in ('skip','water','waltz') else 50)
  dpos=[2,6,10,14] if st in ('ghost','water','waltz') else [2,4,6,10,12,14]
  if st=='fight':dpos=[3,5,8,11,13,15]
  for pos in dpos:
   accent=pos in (4,8,12)
   add(base,(q+pos)*tick,.052 if accent else .024,0,.047 if accent else .025,'noise',accent)
 return base
def launch():
 b=np.zeros(round(R*1.23))
 for st,d,n in [(0,.08,74),(.09,.08,76),(.18,.08,81),(.29,.10,78),(.40,.13,83),(.56,.56,86)]:
  add(b,st,d,n,.34,25); add(b,st+.031,d*.64,n-12,.13,50)
 add(b,.54,.50,50,.22,'tri')
 for at in (.09,.29,.56):add(b,at,.064,0,.08,'noise',1)
 return b
def encode(x,p,loop):
 assert x.size>0 and abs(x[0])+abs(x[-1])<1e-8
 x*=min((10**((-18.5 if loop else -17)/20))/float(np.sqrt(np.mean(x*x))), .74/float(np.max(np.abs(x))))
 pcm=np.rint(x*32767).astype('<i2'); data=pcm.tobytes()
 if loop:
  sp.run(['ffmpeg','-nostdin','-y','-v','error','-f','s16le','-ar',str(R),'-ac','1','-i','-','-c:a','flac','-compression_level','8',str(p)],input=data,check=True)
 else:
  with wave.open(str(p),'wb') as w: w.setparams((1,2,R,len(pcm),'NONE',''));w.writeframes(data)
 assert sp.check_output(['ffmpeg','-nostdin','-v','error','-i',str(p),'-f','s16le','-'])==data
 def db(x):return round(20*math.log10(x),2)
 return pcm,dict(sampleRate=R,frames=len(pcm),durationSeconds=round(len(pcm)/R,9),peakDbfs=db(np.max(np.abs(pcm.astype(float)))/32768),rmsDbfs=db(np.sqrt(np.mean(pcm.astype(float)**2))/32768),bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest(),originalSynthesis=True,audition='decoded PCM verified; human audition pending')
def main():
 base=Path(sys.argv[1]); folder=Path(sys.argv[2]); demo='--demo' in sys.argv[3:]; ids=[0,3] if demo else list(range(len(A)))
 mp=json.loads(base.read_text()); folder.mkdir(parents=True,exist_ok=True); js=[]; pre=[]
 for i in ids:
  t=A[i]; ident=f'bgm-{i+1:02}'; f=folder/(ident+'.flac'); pcm,m=encode(bars(t),f,True)
  js.append(dict(id=ident,title=t['title'],kind='bgm',src='assets/audio/'+f.name+'?v=arcade-1',gain=.70,bpm=t['bpm'],melodySource='Original composition; 8-bit arcade homage, no musical quotation',**m,loop=dict(startFrame=0,endFrameExclusive=m['frames'],startSeconds=0,endSeconds=m['durationSeconds'],seamDeltaLsb=0)))
  n=min(len(pcm),round(R*60/t['bpm']*16) if i in (0,3) else R*4)
  pre.append(pcm[:n].copy())
 f=folder/'jingle-launch.wav'; pcm,m=encode(launch(),f,False); pre.append(pcm)
 js.append(dict(id='jingle-launch',title='ドーナツ号、しゅっぱつ！',kind='jingle',src='assets/audio/'+f.name+'?v=arcade-1',gain=1,melodySource='Original composition; arcade stage-start homage',**m))
 seq=[]
 for x in pre:
  x[-1600:]=np.rint(x[-1600:]*np.linspace(1,0,1600)).astype('<i2')
  seq += [x, np.zeros(R//3,dtype='<i2')]
 out=folder.parent/('first-three-preview.mp3' if demo else 'arcade-soundtrack-preview.mp3')
 sp.run(['ffmpeg','-nostdin','-y','-v','error','-f','s16le','-ac','1','-ar',str(R),'-i','-','-c:a','libmp3lame','-q:a','2',str(out)],input=np.concatenate(seq).tobytes(),check=True)
 if not demo:
  assert len(A)==13 and {x['id'] for x in js}=={x['id'] for x in mp['assets'] if x['kind']!='sfx'}
  mp['origin']='Original arcade-game homages: pulse × 2, triangle bass and LFSR noise; new compositions and synthesis, no samples or quoted melodies. All existing effects unchanged.'
  mp['assets']=js+[x for x in mp['assets'] if x['kind']=='sfx']
  (folder/'manifest.json').write_text(json.dumps(mp,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':main()
