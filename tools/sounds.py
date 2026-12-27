"""Makes web/data/sound.mp3 and web/js/bank.js from recordings by Joseph Sardin (BigSoundBank.com, CC0).
   python tools/sounds.py      needs ffmpeg, and the zip with the 24 recordings in data/raw/sound (tools and list: docs/manual)
Long steady recordings become loops without a seam. Recordings of single strokes and steps are cut into grains that overlap,
which turns them into the unbroken sound of snow under a ski. Everything goes into one file: one request, about 1 MB."""
import io,json,pathlib,re,subprocess,zipfile
import numpy as np
ROOT=pathlib.Path(__file__).resolve().parents[1];SR=44100;R=np.random.default_rng(7);Z=zipfile.ZipFile(next((ROOT/'data/raw/sound').glob('*.zip')))
NAMES={re.search(r'ID (\d+)',i.filename)[1]:i for i in Z.infolist() if i.filename.lower().endswith('.wav')};MEM={}
def rec(k):
    if k not in MEM:
        r=subprocess.run(['ffmpeg','-v','error','-i','pipe:0','-ac','1','-ar',str(SR),'-f','f32le','-'],input=Z.read(NAMES[k]),capture_output=True,check=True).stdout;MEM[k]=np.frombuffer(r,np.float32).astype(float)
    return MEM[k]
def band(x,lo=0,hi=1e9,loop=False):
    p=0 if loop else SR//10;y=np.pad(x,p);f=np.fft.rfft(y);q=np.fft.rfftfreq(len(y),1/SR);f*=1/np.sqrt(1+(lo/np.maximum(q,1e-3))**6)*(1/np.sqrt(1+(q/hi)**6));y=np.fft.irfft(f,len(y));return y[p:len(y)-p] if p else y
def soft(x,w,wrap=False):
    """mean over w samples around each one"""
    y=np.pad(x,w,mode='wrap' if wrap else 'constant');c=np.concatenate([[0.],np.cumsum(y)]);h=w//2;i=np.arange(w,w+len(x));return (c[i+h]-c[i-h])/(2*h)
def rms(x):return float(np.sqrt((x*x).mean()))+1e-9
def level(x,db):
    """the same loudness for all loops; single peaks are rounded off"""
    x=x*(10**(db/20)/rms(x));return np.tanh(x/.9)*.9
def steady(x,n=.35,k=.75):
    """evens out slow changes of loudness, so that a loop does not pump"""
    w=int(n*SR);e=np.sqrt(np.maximum(soft(soft(x*x,w,True),w,True),0))+1e-6;return x*(e.mean()/e)**k
def loop(k,a,b,fade=.5,lo=0,hi=1e9,db=-20,even=.6):
    """the stretch from a to b seconds; its end glides into what came before its beginning, where the two waves fit best"""
    x=band(rec(k),lo,hi);F=int(fade*SR);i=int(a*SR);n0=int((b-a)*SR);h=x[i-F:i];D=int(.12*SR);w=x[i+n0-D-F:i+n0+D];m=len(w)+F;c=np.fft.irfft(np.fft.rfft(w,m)*np.conj(np.fft.rfft(h,m)),m)[:2*D];q=np.concatenate([[0.],np.cumsum(w*w)]);c/=np.sqrt((h*h).sum()*(q[F:F+2*D]-q[:2*D])+1e-12);d=int(c.argmax());c=float(c[d]);d-=D;n=n0+d;y=x[i:i+n].copy();s=np.linspace(0,np.pi/2,F);u,v=np.cos(s),np.sin(s);g=1/np.sqrt(np.maximum(1+2*u*v*max(0,c),.2));y[-F:]=(y[-F:]*u+h*v)*g
    return level(steady(y,k=even) if even else y,db)
def grains(k,sec,size=(.09,.20),over=5,lo=150,hi=1e9,db=-20,top=45,flat=.7):
    """an endless texture of random pieces, taken from the loud parts of the recording (above the given percentile)"""
    x=band(rec(k),lo,hi);w=int(.03*SR);e=np.sqrt(np.maximum(soft(x*x,w),0));ok=np.flatnonzero(e[:-int(size[1]*SR)-1:64]>np.percentile(e,top))*64;n=int(sec*SR);y=np.zeros(n);t=0.;m=np.median(e[ok])
    while t<n:
        g=int(R.uniform(*size)*SR);i=int(R.choice(ok));p=x[i:i+g]*np.sin(np.linspace(0,np.pi,g))**1.0;p=p*(m/(rms(p)+1e-6))**flat;np.add.at(y,(np.arange(g)+int(t))%n,p);t+=sum(size)/2*SR/over*R.uniform(.7,1.3)
    return level(steady(y,.25,.6),db)
def shot(k,a,b,lo=40,hi=1e9,peak=.8,inn=.004,out=.12):
    x=band(rec(k),lo,hi)[int(a*SR):int(b*SR)].copy();i,o=int(inn*SR),int(out*SR);x[:i]*=np.linspace(0,1,i);x[-o:]*=np.cos(np.linspace(0,np.pi/2,o))**2;x=x/np.abs(x).max()*1.5;return np.tanh(x)/np.tanh(1.5)*peak
LOOPS={
 'wind':lambda:loop('0154',5,14,1,60,db=-20),'howl':lambda:loop('0155',18.5,27,1,120,db=-20),'gale':lambda:loop('0146',40,50,1.2,60,db=-20,even=.45),
 'glide':lambda:grains('0163',5,(.16,.34),5,250,9000),'carve':lambda:grains('2890',5,(.08,.18),5,160),'crisp':lambda:grains('3363',5,(.05,.12),4,220,top=70),
 'loose':lambda:grains('0208',5,(.14,.30),4,90,5200,top=60),'scrape':lambda:grains('1107',4,(.12,.26),5,350),'cloth':lambda:grains('1104',4,(.05,.11),3,300,top=55),
 'rumble':lambda:loop('3181',2.5,10.5,1.2,25,900,db=-17,even=.4),'rocks':lambda:grains('1022',5,(.16,.42),4,60,7000,top=88),
 'hum':lambda:loop('3064',5,11,.8,45,db=-20),'diesel':lambda:loop('0967',12,16,.5,30,db=-19,even=0),'quad':lambda:loop('0712',11.4,13.3,.3,40,db=-19,even=0),'breath':lambda:loop('1103',3.2,11.2,.25,150,db=-22,even=0)}
SHOTS={
 'land':lambda:shot('1839',.86,1.14),'fall':lambda:shot('2452',.06,1.2),'crackA':lambda:shot('2205',.42,1.5,100),'crackB':lambda:shot('2207',.05,.84,100),
 'whoosh':lambda:shot('1796',.1,.9,80,inn=.05,out=.25,peak=.7),'clap':lambda:shot('0021',4,9.5,150,inn=.35,out=2.2,peak=.55),'bell':lambda:shot('2113',.1,2.6,300,inn=.003,out=.5,peak=.5)}
def steps(k,n):
    """single steps: from the moment one begins"""
    x=band(rec(k),120);w=int(.05*SR);e=np.sqrt(np.maximum(soft(x*x,w),0))[::441];h=np.percentile(e,75);U=[i for i in range(8,len(e)-50) if e[i]>h>=e[i-1] and e[i-8:i-2].max()<h*.8];G=sorted(U,key=lambda i:-e[i:i+35].sum())[:n];return [shot(k,max(0,i/100-.03),i/100+.38,120,inn=.02,out=.16,peak=.6) for i in G]
if __name__=='__main__':
    # a tick at .05 s: every decoder begins an MP3 at a slightly different sample, and audio.js measures the shift by it
    P=int(.12*SR);tick=np.zeros(SR//10);tick[SR//20]=.9;tick[SR//20+1:SR//20+4]=-.3;out=[tick];at=len(out[0]);M={}
    for k,f in LOOPS.items():
        y=f();n=len(y);z=np.concatenate([y[-P:],y,y[:P]]);M[k]=[round((at+P)/SR,4),round(n/SR,4)];out+=[z,np.zeros(1200)];at+=len(z)+1200;print(f'{k:8}{n/SR:6.2f} s  {20*np.log10(rms(y)):6.1f} dB')
    S={k:f() for k,f in SHOTS.items()};S.update({'step'+'ABCD'[i]:y for i,y in enumerate(steps('2890',4))})
    for k,y in S.items():M[k]=[round(at/SR,4),round(len(y)/SR,4),1];out+=[y,np.zeros(1200)];at+=len(y)+1200;print(f'{k:8}{len(y)/SR:6.2f} s')
    x=np.clip(np.concatenate(out),-1,1);f=ROOT/'web/data/sound.mp3'
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','pipe:0','-map_metadata','-1','-codec:a','libmp3lame','-b:a','88k','-id3v2_version','0','-fflags','+bitexact','-flags:a','+bitexact',str(f)],input=(x*32767).astype('<i2').tobytes(),check=True)
    (ROOT/'web/js/bank.js').write_text('// Where each sound lies in data/sound.mp3: start and length in seconds, 1 for a single sound, otherwise a loop. Made by tools/sounds.py\nexport const BANK='+json.dumps(M,separators=(',',':'))+';\n','utf8',newline='\n');print(len(x)/SR,'s',f.stat().st_size//1024,'KB')
