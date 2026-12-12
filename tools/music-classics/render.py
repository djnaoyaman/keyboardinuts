"""Local deterministic chiptune synth. No MIDI, recordings, samples, or third-party arrangements."""
import argparse, hashlib, json, math, subprocess, wave
from pathlib import Path
import numpy as np
from score import S
RATE=24000
PITCH={'C':0,'C#':1,'D':2,'Eb':3,'E':4,'F':5,'F#':6,'G':7,'Ab':8,'A':9,'Bb':10,'B':11}
SHAPE={'maj9':[0,4,7,11,14],'maj7':[0,4,7,11],'m9':[0,3,7,10,14],'m7':[0,3,7,10],'7':[0,4,7,10],'sus':[0,5,7,12]}
def parse(s):
 root=s[:2] if s[1] in '#b' else s[:1]
 return PITCH[root],SHAPE[s[len(root):]]
def add(buf,start,width,note,amp,voice,):
 a=max(0,round(start*RATE)); n=min(round(width*RATE),len(buf)-a)
 if n<=0:return
 t=np.arange(n)/RATE; f=440*2**((note-69)/12)
 phase=2*np.pi*f*t
 if voice=='flute':
  y=np.sin(phase)+.23*np.sin(phase*2)+.20*np.sin(phase*3)+.055*np.sin(phase*5)
  attack=.012; release=.036; decay=np.exp(-t/(width*.60+.1))
 elif voice=='glass':
  y=np.sin(phase)+.32*np.sin(phase*2)*np.exp(-t*10)+.14*np.sin(phase*3)*np.exp(-t*7)
  attack=.008; release=.043; decay=np.exp(-t*1.4)
 elif voice=='pulse':
  y=np.sin(phase)+.23*np.sin(phase*3)+.10*np.sin(phase*5)+.038*np.sin(phase*7)
  attack=.007; release=.029; decay=np.exp(-t*1.3)
 elif voice=='bass':
  y=np.sin(phase)+.13*np.sin(phase*3)+.027*np.sin(phase*5)
  attack=.018; release=.049; decay=np.exp(-t*2.2)
 else:
  y=np.sin(phase)+.18*np.sin(phase*2)+.11*np.sin(phase*3)
  attack=.03; release=.09; decay=np.exp(-t*.85)
 env=np.minimum(1,t/attack)*np.minimum(1,(n-1-np.arange(n))/(RATE*release))*decay
 buf[a:a+n]+=amp*env*y

def events(raw):
 for token in raw.split():
  a,*d=token.split(':')
  yield None if a=='r' else int(a),float(d[0]) if d else 1.

def render(track):
 bpm=track['bpm']; metre=track['metre']; beat=60/bpm; bars=len(track['lead'])
 assert bars==len(track['chords'])
 # A complete note theme, followed by a light second pass; no copying of any modern game arrangement.
 out=np.zeros(round(RATE*beat*bars*metre*2))
 air=track['mood']=='air'; creep=track['mood']=='creep'
 for i in range(bars*2):
  bar=i%bars; echo=i>=bars
  chord=track['chords'][bar]
  rt, tones=parse(chord)
  pos=i*metre
  root=36+rt
  add(out,(pos+.01)*beat,(metre-.15 if air else .88)*beat,root,.108 if air else .17,'bass')
  if not air:
   add(out,(pos+metre/2)*beat,(.52 if creep else 1.08)*beat,root+7,.10,'bass')
  # Keep the lead in front, leave audible rests, and favor bass/inner leads rather than drums.
  for j,c in enumerate(tones[1:]):
   if air:
    pitch=48+rt+c; pitch-=12 if pitch>73 else 0
    add(out,(pos+.14+j*.13)*beat,(metre-.41-j*.13)*beat,pitch,.032 if j else .048,'pad')
   else:
    pitch=48+rt+c; pitch-=12 if pitch>72 else 0
    add(out,(pos+.55+j*.39)*beat,.37*beat,pitch,.036 if not creep else .029,'glass')
  b=0
  for p,d in events(track['lead'][bar]):
   if p is not None:
    st=(pos+b)*beat; dur=beat*d*(.91 if air else .84)
    add(out,st,dur,track['key']+p,.35 if b==0 else .29,'flute' if air else 'pulse')
    if echo and d>=.9 and b>0.5:
     add(out,st+.18*beat,min(.56*beat,dur),track['key']+p+12,.055,'glass')
   b+=d
  assert abs(b-metre)<.001,(track['name'],bar,b,metre)
  if not creep and not air and bar%4==3:
   add(out,(pos+metre-.32)*beat,.24*beat,root+12,.034,'glass')
 return out

def jingle():
 b=np.zeros(round(RATE*1.46))
 for j,p in enumerate([64,64,65,67]):
  add(b,j*.22,.17 if j<3 else .73,p,.40,'flute')
 for j,p in enumerate([48,55,64,74]):
  add(b,.66+j*.018,.68-j*.018,p,[.19,.11,.076,.06][j],'glass')
 return b

def db(v): return round(20*math.log10(v),2)
def encode(x,path,loop):
 # Short stereo-free frame keying preserves complete measures and silent seams.
 x[0]=x[-1]=0
 rg=np.sqrt(np.mean(x*x)); x*=min(10**((-19.5 if loop else -17)/20)/rg,.51/np.max(np.abs(x)))
 pcm=np.rint(x*32767).astype('<i2')
 if loop:
  subprocess.run(['ffmpeg','-y','-v','error','-f','s16le','-ar',str(RATE),'-ac','1','-i','-','-c:a','flac','-compression_level','8',str(path)],input=pcm.tobytes(),check=True)
 else:
  with wave.open(str(path),'wb') as w:w.setparams((1,2,RATE,len(pcm),'NONE',''));w.writeframes(pcm.tobytes())
 actual=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-f','s16le','-'])
 assert actual==pcm.tobytes()
 f=pcm.astype(float)/32768
 return dict(sampleRate=RATE,frames=len(pcm),durationSeconds=round(len(pcm)/RATE,9),peakDbfs=db(np.max(np.abs(f))),rmsDbfs=db(np.sqrt(np.mean(f*f))),bytes=path.stat().st_size,sha256=hashlib.sha256(path.read_bytes()).hexdigest(),audition='decoded-pcm-verified-human-audition-pending',originalSynthesis=True),pcm

def main():
 p=argparse.ArgumentParser();p.add_argument('manifest',type=Path);p.add_argument('out',type=Path);p.add_argument('--first',action='store_true');a=p.parse_args()
 a.out.mkdir(exist_ok=True,parents=True)
 m=json.loads(a.manifest.read_text()); m['origin']='Newly synthesized arrangements of public-domain historical melodies; no sampled recordings or modern game arrangements. Existing effects unchanged.'
 assets=[]; preview=[]; selected=[0,3,7,11]
 for idx,t in enumerate(S):
  if a.first and idx not in selected:continue
  ident=f'bgm-{idx+1:02}'
  f=a.out/(ident+'.flac')
  props,pcm=encode(render(t),f,True)
  assets.append(dict(id=ident,title=t['name'],kind='bgm',src='assets/audio/'+f.name+'?v=classics-1',gain=.7,bpm=t['bpm'],melodySource=t['source'],**props,loop=dict(startFrame=0,endFrameExclusive=props['frames'],startSeconds=0,endSeconds=props['durationSeconds'],seamDeltaLsb=0)))
  if idx in selected:preview.append(pcm[:int(RATE*(60/t['bpm']*t['metre']*4))].copy())
 if not a.first:
  f=a.out/'jingle-launch.wav'; props,pcm=encode(jingle(),f,False)
  assets.append(dict(id='jingle-launch',title='ドーナツ号、しゅっぱつ！',kind='jingle',src='assets/audio/'+f.name+'?v=classics-1',gain=1.0,melodySource=S[3]['source'],**props))
  preview.append(pcm)
  m['assets']=assets+[x for x in m['assets'] if x['kind']=='sfx']
  (a.out/'manifest.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
 arr=[]
 for a1 in preview:
  a1[-2400:]=(a1[-2400:]*np.linspace(1,0,2400)).astype('<i2')
  arr.extend([a1,np.zeros(round(RATE*.35),dtype='<i2')])
 pcm=np.concatenate(arr)
 subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(RATE),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','96k',str(a.out.parent/'classic-music-samples.mp3')],input=pcm.tobytes(),check=True)
if __name__=='__main__':main()
