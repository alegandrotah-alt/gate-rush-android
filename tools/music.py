# Composes and renders the music of Gate Rush: python3 tools/music.py [menu run1 run2 run3 boss]
# Every instrument is worked out here (the same workshop as Dreadgraft's tools/music.py, plus a pad, claps, toms and an acid bass); nothing is sampled. Writes www/gr/music/*.mp3 and loops.json. About three minutes.
import numpy as np, json, subprocess, sys, os, re, zlib
from scipy.signal import lfilter, butter, sosfilt
SR=44100; ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','www','gr','music')
SEMI={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def midi(n):
    m=re.match(r'([A-G])([#b]?)(-?\d)$',n); return 12*(int(m[3])+1)+SEMI[m[1]]+{'#':1,'b':-1,'':0}[m[2]]
hz=lambda m:440*2**((m-69)/12)
def T(d): return np.arange(int(d*SR))/SR
def fade(x,a=.002,r=.02):
    n=len(x);k=min(n//2,int(a*SR));q=min(n//2,int(r*SR))
    if k:x[:k]*=np.linspace(0,1,k)
    if q:x[-q:]*=np.linspace(1,0,q)
    return x
R=np.random.default_rng(11)
def noise(n): return R.standard_normal(n)
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,min(hi,SR*.45)],'band',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,min(f,SR*.45),'low',fs=SR,output='sos'),x)
def modal(f,ratios,amps,taus,d):
    t=T(d);y=np.zeros(len(t))
    for r,a,k in zip(ratios,amps,taus):
        if f*r<17000:y+=a*np.sin(2*np.pi*f*r*t+.3*r)*np.exp(-t/k)
    return y
def pluck(f,t60,bright,d,pos=.18):
    # a string: a short burst running round a loop that loses its high notes a little every time
    P=SR/f-.5;N=int(P);fr=P-N;g=10**(-3*P/(SR*t60));n=int(d*SR);x=np.zeros(n);b=lp(noise(N+400),bright)[400:];b-=b.mean();x[:N]=b/np.abs(b).max()
    q=int(N*pos)+1;x[q:q+N]-=x[:N].copy()*.8
    a=np.zeros(N+3);a[0]=1;h=np.convolve([.5,.5],[1-fr,fr]);a[N:N+3]-=g*h
    y=lfilter([1],a,x);return y/np.abs(y).max()
def saw(f,t,det=(0,),ph=0): # phase-true saws, a little apart; f may be a line
    y=np.zeros(len(t));p0=np.cumsum(np.broadcast_to(f,t.shape))/SR
    for i,c in enumerate(det):y+=2*((p0*2**(c/1200)+.37*i+ph)%1)-1
    return y/len(det)
def rich(f,t,cut,det=(0,),n0=0): # the same without folding back, for notes higher up
    y=np.zeros(len(t))
    for i,c in enumerate(det):
        q=f*2**(c/1200)
        for n in range(1,60):
            if q*n>min(15000,cut*5):break
            y+=np.sin(2*np.pi*q*n*t+n*n*.7+i*1.9)/n*np.exp(-q*n/cut)
    return y/len(det)
def ad(t,d,a,r): return np.clip(t/a,0,1)*np.where(t>d,np.exp(-(t-d)/(r*.35)),1)
drive=lambda x,k:np.tanh(x*k)/np.tanh(k)
def sweep(x,f0,f1,tau): # a filter that closes: a few still ones, faded into each other
    n=len(x);t=np.arange(n)/SR;c=f1+(f0-f1)*np.exp(-t/tau);fs=np.geomspace(max(60,f1),max(f0,f1*1.05),6);L=[lp(x,f,3) for f in fs];u=np.interp(np.log(c),np.log(fs),np.arange(6));y=np.zeros(n)
    for i in range(6):y+=L[i]*np.clip(1-np.abs(u-i),0,1)
    return y
def cab(x): # a loudspeaker box in front of a guitar
    return lp(hp(x,75,2),4300,3)+.55*bp(x,300,900,1)+.35*bp(x,1900,3300,1)
CACHE={}
def inst(k,m,d,v):
    d=round(d*24)/24;v=round(v*8)/8;key=(k,m,d,v)
    if key in CACHE:return CACHE[key]
    R.bit_generator.state=np.random.default_rng(zlib.crc32(repr(key).encode())).bit_generator.state
    f=hz(m) if m else 0
    if k=='drone':t=T(d+.9);y=lp(saw(f,t,(-9,0,8)),340+260*v,2)*(1+.25*np.sin(2*np.pi*.11*t))+.6*lp(saw(f*2,t,(-5,6)),520,2)*(.5+.5*np.sin(2*np.pi*.17*t+1));y=fade(y*ad(t,d,.6,.9),.01,.05)
    elif k=='choir':
        t=T(d+.8);vb=f*2**((9*np.sin(2*np.pi*4.9*t)*np.clip((t-.3)/.5,0,1))/1200);x=saw(vb,t,(-11,-4,5,12))+.05*noise(len(t));y=np.zeros(len(t))
        for F,w,g in((560,150,1),(980,190,.75),(2350,320,.30),(3200,420,.14)):y+=g*bp(x,F-w/2,F+w/2,2)
        y=fade((y+.12*lp(x,500))*ad(t,d,.28,.8),.01,.05)
    elif k=='str':t=T(min(.42,d+.14));y=rich(f,t,1500+2300*v,(-8,-2,5,11));y+=.05*bp(noise(len(t)),1800,5200)*np.exp(-t/.03);y*=np.clip(t/.010,0,1)*np.exp(-t/(.10+.05*v));y=fade(y,.002,.04)
    elif k=='strl':t=T(d+.35);vb=1+0*t;y=rich(f,t,1500+1500*v,(-9,-3,4,10))*(1+.05*np.sin(2*np.pi*5.3*t));y=fade(y*ad(t,d,.11,.35),.004,.04)
    elif k=='brass':
        t=T(d+.25);e=ad(t,d*.92,.06,.25)*(1-.18*np.clip(t/1.4,0,1));y=np.zeros(len(t));w=1+0.0028*np.sin(2*np.pi*4.8*t)*np.clip((t-.25)/.3,0,1);ph=2*np.pi*np.cumsum(f*w*(1-.02*np.exp(-t/.03)))/SR
        for c in(0,.004,-.005):
            for n in range(1,22):
                if f*n>9000:break
                y+=np.sin(ph*n*(1+c)+n*c*90)/n**.72*e**(1+n*.13)*np.exp(-f*n/(1900+2400*v))
        y=fade(drive(y/6,1.6),.002,.03)
    elif k=='braam':
        t=T(2.6);g=f*(1-.018*np.clip(t/2.2,0,1));x=saw(g,t,(-14,-5,4,13))+.8*saw(g*2,t,(-7,8))+.5*saw(g*3,t,(-6,5));y=drive(sweep(x,2600,220,.55)*1.4,3.2)*np.clip(t/.03,0,1)*np.exp(-t/.95);y+=.4*bp(noise(len(t)),200,1400)*np.exp(-t/.12);y=fade(y,.003,.2)
    elif k in('chug','gtr'):
        L=min(.30,d+.05) if k=='chug' else d+.12;y=np.zeros(int(L*SR))
        for iv,g in((0,1),(7,.85),(12,.6)):
            for dt in(0,6):q=pluck(f*2**(iv/12+dt/1200),.34 if k=='chug' else 3.2,1500 if k=='chug' else 3600,L,.12);y[:len(q)]+=q[:len(y)]*g
        y=lp(y,900 if k=='chug' else 5000,1)+.25*y if k=='chug' else y;y=cab(drive(y/2.2,16 if k=='chug' else 11));t=np.arange(len(y))/SR;y*=np.exp(-t/(.085 if k=='chug' else 9))*np.where(t>L-.05,np.exp(-(t-L+.05)/.012),1);y=fade(y,.0015,.02)
    elif k=='sbass':t=T(min(d,.9)+.06);x=saw(f,t,(-5,6))+.6*np.sign(np.sin(2*np.pi*f*t));y=drive(sweep(x,700+2200*v,190,.09)+.55*np.sin(2*np.pi*f*t),2.6)*ad(t,min(d,.9),.003,.06);y=fade(y,.002,.02)
    elif k=='reese':t=T(d+.15);y=drive(lp(saw(f,t,(-17,0,19)),620+500*v,2)+.5*np.sin(2*np.pi*f*t)+.25*bp(saw(f*2,t,(-21,23)),500,1500,1),2.4)*ad(t,d,.02,.15);y=fade(y,.003,.03)
    elif k=='arp':t=T(.55);y=sweep(rich(f,t,6000,(-6,7)),3400*v+500,350,.07)*np.exp(-t/.16);y=fade(y,.002,.05)
    elif k=='lead':t=T(d+.2);vb=f*2**((14*np.sin(2*np.pi*5.4*t)*np.clip((t-.22)/.3,0,1)-60*np.exp(-t/.03))/1200);y=drive(lp(saw(vb,t,(-6,0,7)),2900,2)*1.3,2.0)*ad(t,d*.95,.03,.2);y=fade(y,.003,.03)
    elif k=='piano':
        t=T(min(4,d+1.2));y=np.zeros(len(t));B=.0004
        for n in range(1,18):
            q=f*n*(1+B*n*n)**.5
            if q<11000:y+=np.sin(2*np.pi*q*t+n)/n**1.15*np.exp(-t/(1.7*(150/f)**.35/n**.62))*np.exp(-q/(1500+2200*v))
        y[:300]+=.05*lp(noise(300),1800)*np.exp(-np.arange(300)/70);y=fade(y*np.where(t>d+.4,np.exp(-(t-d-.4)/.25),1),.001,.1)
    elif k=='bell':y=fade(modal(f,[.5,1,1.183,1.506,2.0,2.66,3.01,4.17],[.5,1,.55,.35,.45,.22*v,.15*v,.10*v],[2.4,1.7,1.2,.9,.7,.4,.3,.2],4.2),.0008,.3)
    elif k=='kick':t=T(.36);p=2*np.pi*np.cumsum(46+150*np.exp(-t/.022)+40*np.exp(-t/.09))/SR;y=drive((np.sin(p)+.25*np.sin(2*p))*np.exp(-t/.11),1.8);y[:220]+=.5*bp(noise(220),1500,5000)*np.exp(-np.arange(220)/55);y=fade(y,.0006,.05)
    elif k=='mkick':t=T(.20);p=2*np.pi*np.cumsum(55+210*np.exp(-t/.012))/SR;y=np.sin(p)*np.exp(-t/.055);y[:170]+=.9*bp(noise(170),2500,7000)*np.exp(-np.arange(170)/38);y=fade(y,.0004,.03)
    elif k=='snare':
        n=int(.46*SR);a=np.arange(n)/SR;y=.7*np.sin(2*np.pi*np.cumsum(178+90*np.exp(-a/.014))/SR)*np.exp(-a/.075)+bp(noise(n),900,9000,1)*np.exp(-a/.085)*.8+.32*bp(noise(n),500,4200)*np.where(a<.27,1,np.exp(-(a-.27)/.016))*np.exp(-a/.35);y=fade(drive(y,1.7),.0006,.04)
    elif k=='tai':t=T(1.2);p=2*np.pi*np.cumsum(f*(1+.45*np.exp(-t/.035)))/SR;y=(np.sin(p)+.4*np.sin(1.59*p)*np.exp(-t/.10)+.22*np.sin(2.14*p)*np.exp(-t/.06))*np.exp(-t/.30);y[:1400]+=.55*lp(noise(1400),1500)*np.exp(-np.arange(1400)/260);y=fade(drive(y,1.6),.0008,.1)
    elif k=='hat':n=int(.07*SR);y=hp(noise(n),7000)*np.exp(-np.arange(n)/(.016*SR))
    elif k=='ohat':n=int(.34*SR);y=hp(noise(n),6000)*np.exp(-np.arange(n)/(.09*SR))
    elif k=='tick':n=int(.05*SR);a=np.arange(n)/SR;y=bp(noise(n),2500,5200)*np.exp(-a/.006)+.5*np.sin(2*np.pi*3100*a)*np.exp(-a/.008)
    elif k=='clang':y=modal(f,[1,1.71,2.43,3.19,4.52,6.1],[1,.8,.7,.55,.4,.3],[.30,.24,.18,.14,.10,.06],1.3);n=len(y);y+=.5*bp(noise(n),1800,6000)*np.exp(-np.arange(n)/(.02*SR));y=fade(drive(y/2,2.2),.0006,.1)
    elif k=='crash':n=int(2.6*SR);a=np.arange(n)/SR;y=hp(noise(n),3200)*np.exp(-a/.75)*np.minimum(a/.002,1)
    elif k=='rise':n=int(d*SR);u=np.arange(n)/n;y=sweep(noise(n)[::-1],5200,300,d/3)[::-1]*u**2.4+.35*saw(np.geomspace(60,240,n),u*d)*u**3;y=fade(y,.01,.01)
    elif k=='boom':t=T(2.4);p=2*np.pi*np.cumsum(38+70*np.exp(-t/.05))/SR;y=drive(np.sin(p)*1.4,2)*np.exp(-t/.60)+.25*lp(noise(len(t)),600)*np.exp(-t/.10);y=fade(y,.001,.2)
    elif k=='lute':t=T(min(2.2,d+1.1));y=pluck(f,1.9,3300+1800*v,len(t)/SR+.01,.22)[:len(t)]+.45*pluck(f*2**(3/1200),1.5,2400,len(t)/SR+.01,.31)[:len(t)];y=y+.35*bp(y,180,420,1);y[:260]+=.10*bp(noise(260),900,3600)*np.exp(-np.arange(260)/60);y=fade(y*np.where(t>d+.7,np.exp(-(t-d-.7)/.12),1),.0008,.05)
    elif k=='flute':
        t=T(d+.22);vb=f*2**((16*np.sin(2*np.pi*4.7*t)*np.clip((t-.35)/.5,0,1)-45*np.exp(-t/.035))/1200);ph=2*np.pi*np.cumsum(vb)/SR;e=ad(t,d*.94,.07,.22)*(1+.08*np.sin(2*np.pi*4.7*t));y=(np.sin(ph)+.34*np.sin(2*ph+.4)+.16*np.sin(3*ph+1)+.05*np.sin(4*ph))*e+.16*bp(noise(len(t)),f*.8,f*3.2,1)*e*(1+1.6*np.exp(-t/.05));y=fade(y,.004,.04)
    elif k=='glass':y=modal(f,[1,2.0,2.76,4.07,5.4],[1,.30,.42,.16*v,.10*v],[1.5,.9,.6,.35,.22],2.6);t=T(2.6);y=fade(y*np.clip(t/.006,0,1),.001,.25)
    elif k=='pad':t=T(d+1.3);x=saw(f,t,(-14,-5,6,13));w=.5+.5*np.sin(2*np.pi*.13*t+f);y=lp(x,700+600*v,2)*(1-w)+lp(x,1900+900*v,2)*w;y=fade(y*ad(t,d,.35,1.2),.01,.06)
    elif k=='acid':t=T(min(d,.5)+.08);x=saw(f,t,(0,))+.35*np.sign(np.sin(2*np.pi*f*t));y=sweep(x,500+3600*v,240,.075);y=drive(y+.35*bp(x,380+900*v,520+1300*v,1)+.5*np.sin(2*np.pi*f*t),2.6)*ad(t,min(d,.5),.003,.08);y=fade(y,.002,.02)
    elif k=='clap':
        n=int(.30*SR);y=np.zeros(n);z=bp(noise(n),850,4200)
        for s0 in(0,.011,.023):i=int(s0*SR);q=np.arange(n-i)/SR;y[i:]+=z[:n-i]*np.exp(-q/.007)*.7
        i=int(.034*SR);q=np.arange(n-i)/SR;y[i:]+=z[:n-i]*np.exp(-q/.070)
    elif k=='tom':t=T(.55);p=2*np.pi*np.cumsum(f*(1+1.3*np.exp(-t/.045)))/SR;y=drive(np.sin(p)*np.exp(-t/.16)*1.5,2)+.18*bp(noise(len(t)),400,2400)*np.exp(-t/.03);y=fade(y,.001,.03)
    elif k=='stab':t=T(.7);y=sweep(rich(f,t,5200,(-9,0,8)),4200*v+400,300,.09)*np.exp(-t/.20);y=fade(y,.002,.06)
    else:raise KeyError(k)
    y=y/max(1e-9,np.abs(y).max());CACHE[key]=y;return y
# loudness, place (-1 left, 1 right) and echo of each instrument
MIX=dict(drone=(.20,0,.20),choir=(.15,0,.55),str=(.26,-.20,.26),strl=(.13,.18,.40),brass=(.26,.10,.34),braam=(.42,0,.40),chug=(.46,0,.06),gtr=(.20,0,.14),sbass=(.36,0,.05),reese=(.30,0,.08),arp=(.16,.25,.34),lead=(.17,-.05,.36),piano=(.30,-.10,.42),bell=(.20,.12,.60),
 lute=(.27,-.22,.34),flute=(.15,.10,.52),glass=(.12,.22,.72),
 pad=(.105,0,.55),acid=(.30,0,.10),clap=(.26,.05,.30),tom=(.34,.12,.30),stab=(.15,-.12,.45),
 kick=(.50,0,.05),mkick=(.40,0,.05),snare=(.36,.04,.22),tai=(.46,-.10,.32),hat=(.058,.28,.06),ohat=(.058,.28,.10),tick=(.08,-.35,.22),clang=(.13,.32,.45),crash=(.09,.15,.35),rise=(.16,0,.30),boom=(.50,0,.30))
class Song:
    def __init__(s,bpm,bars,swing=0,hum=.005):s.b=60/bpm;s.bars=bars;s.sw=swing;s.n=int(round(bars*4*s.b*SR));s.L=np.zeros(s.n);s.Rr=np.zeros(s.n);s.W=np.zeros(s.n);s.hum=hum;s.r=np.random.default_rng(3)
    def at(s,beat):
        i=np.floor(beat);f=beat-i;return(i+(f/.5*(.5+s.sw) if f<.5 else .5+s.sw+(f-.5)/.5*(.5-s.sw)))*s.b
    def hit(s,k,beat,m=0,d=1,v=.8,pan=None,g=1):
        if isinstance(m,str):m=midi(m)
        v2=np.clip(v*(1+s.r.normal()*.06),.1,1.1);t=s.at(beat%(s.bars*4))+s.r.normal()*s.hum;y=inst(k,m,d*s.b,min(1,v2));a,p,w=MIX[k];p=p if pan is None else pan
        i=(int(t*SR)+np.arange(len(y)))%s.n;q=y*a*v2*g;np.add.at(s.L,i,q*np.cos((p+1)*np.pi/4)*1.2);np.add.at(s.Rr,i,q*np.sin((p+1)*np.pi/4)*1.2);np.add.at(s.W,i,q*w)
    def line(s,k,bar,txt,v=.8,oct=0,g=1,leg=1):
        t=bar*4
        for q in txt.replace('|',' ').split():
            n,d=q.split(':');d=float(d)
            if n!='r':s.hit(k,t,midi(n)+12*oct,d*leg,v*(1.08 if t%4==0 else .94 if t%1 else 1),g=g)
            t+=d
        assert abs((t-bar*4)%4)<1e-6,(txt,t-bar*4)
    def render(s,name,wet=.9,room=1.0,lufs=-18.5):
        n=int(room*1.4*SR);a=np.arange(n)/SR;q=np.random.default_rng(5);F=np.fft.rfft(np.pad(s.W,(0,0)));out=[]
        for i,x in enumerate((s.L,s.Rr)):
            ir=lp(q.standard_normal(n),5200)*np.exp(-a/(room*.21));ir[:int(.011*SR)]=0
            for d,g in((.013+.004*i,.5),(.021-.003*i,.4),(.034+.005*i,.3),(.047,.22)):ir[int(d*SR)]+=g*6
            ir/=np.sqrt((ir**2).sum());h=np.zeros(s.n);np.add.at(h,np.arange(n)%s.n,ir);out.append(x+wet*np.fft.irfft(F*np.fft.rfft(h),s.n))
        y=np.stack(out,1);
        # take out what no phone can play, a little glue, one loudness for all pieces
        Y=np.fft.rfft(y,axis=0);fr=np.fft.rfftfreq(s.n,1/SR);Y*=(fr**4/(fr**4+64.**4))[:,None]**.5*(1-.42/(1+(fr/105.)**4))[:,None]*(1+.62*fr**2/(fr**2+2300.**2))[:,None]*(1-.30*fr**4/(fr**4+7000.**4))[:,None]*(1-.22*np.exp(-((np.log2(np.maximum(fr,1)/330))**2)/.8))[:,None];y=np.fft.irfft(Y,s.n,axis=0)
        y*=.24/np.sqrt((y**2).mean());y=np.tanh(y*1.15)/1.15
        ex=int(.35*SR);z=np.concatenate([y,y[:ex]]);w='/tmp/cm_'+name+'.wav'
        def write(z):
            p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-',w],stdin=subprocess.PIPE);p.communicate(z.astype('<f4').tobytes())
        write(z);e=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',w,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr;I=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1])
        k=10**((lufs-I)/20);k=min(k,.89/np.abs(z).max());write(z*k);os.makedirs(ROOT,exist_ok=True)
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',w,'-c:a','libmp3lame','-b:a','112k','-ar','44100',os.path.join(ROOT,name+'.mp3')],check=True)
        seg=[20*np.log10(np.sqrt((y[int(i*s.n/8):int((i+1)*s.n/8)]**2).mean())*k) for i in range(8)]
        print(name,f'{s.n/SR:.1f} s, was {I:.1f} LUFS, peak {np.abs(z).max()*k:.2f}, parts',' '.join(f'{q:.1f}' for q in seg),f"{os.path.getsize(os.path.join(ROOT,name+'.mp3'))//1024} KB");return{'a':.15,'b':round(.15+s.n/SR,6)}
Qual={'maj7':[0,4,7,11],'m7':[0,3,7,10],'7':[0,4,7,10],'6':[0,4,7,9],'m6':[0,3,7,9],'m7b5':[0,3,6,10],'dim':[0,3,6,9],'sus':[0,5,7,10],'':[0,4,7],'m':[0,3,7],'add9':[0,4,7,14]}
def chord(c):
    m=re.match(r'([A-G][#b]?)(.*)$',c);return midi(m[1]+'3')%12,Qual[m[2]]
def voice(c,lo,n=4):
    r,q=chord(c);out=[];m=lo
    while len(out)<n:
        if(m-r)%12 in[x%12 for x in q]:out.append(m)
        m+=1
    return out
def root(c,lo=28):
    r,_=chord(c);m=lo
    while m%12!=r:m+=1
    return m
def fifth(c):
    return chord(c)[1][2]
def bars(txt): # one entry a bar; "Gm7,C7" shares it
    return [b.split(',') for b in txt.split()]
def at(ch,bar,beat):
    c=ch[bar%len(ch)];return c[int(beat/4*len(c))]
def check(name,mel,ch,start=0):
    # long notes on strong beats should belong to the chord
    t=0;bad=[]
    for q in mel.replace('|',' ').split():
        n,d=q.split(':');d=float(d)
        if n!='r' and t%2==0 and d>=1:
            r,qq=chord(at(ch,int(t//4),t%4))
            if(midi(n)-r)%12 not in[x%12 for x in qq]:bad.append((int(t//4)+1,t%4,n,at(ch,int(t//4),t%4)))
        t+=d
    if bad:print(' ',name,'outside the chord:',bad)

def drums(s,b,full,kick=(0,1,2,3),clap=(1,3),hats=1,g=1):
    for t in kick:s.hit('kick',b*4+t,0,1,.95 if t%1==0 else .7,g=g)
    for t in clap:s.hit('clap',b*4+t,0,1,.85,g=g);s.hit('snare',b*4+t,0,1,.55,g=g*.8)
    if hats:
        for i in range(16):
            if i%4!=0:s.hit('hat',b*4+i*.25,0,1,.9 if i%4==2 else .42)
        if full:s.hit('ohat',b*4+.5,0,1,.55);s.hit('ohat',b*4+2.5,0,1,.6)
def fill(s,b,n='A2 F2 D2'):
    L=n.split()
    for i in range(8):s.hit('tom',b*4+2+i*.25,L[(i//3)%len(L)],1,.5+.06*i);s.hit('snare',b*4+2+i*.25,0,1,.25+.07*i)

def menu(): # the hangar at night: a pad that breathes, glass, a pulse somewhere in the walls
    A=bars('Em Em C C Am Am B7 B7');B=bars('G D Em C Am Em F#m7b5 B7');ch=A+B+A;s=Song(80,24,0,.008)
    ma='E5:3 D5:1 | B4:4 | C5:3 B4:1 | G4:4 | A4:2 C5:2 | E5:3 D5:1 | D#5:2 F#5:2 | B4:3 r:1'
    mb='B4:1 D5:1 G5:2 | F#5:1.5 E5:.5 D5:2 | E5:1 B4:1 G4:2 | C5:1 E5:1 G5:2 | A5:1.5 G5:.5 E5:2 | G5:2 B4:2 | C5:2 A4:2 | B4:2 D#5:2'
    check('menu A',ma,A);check('menu B',mb,B)
    for b in range(24):
        sec=b//8;c=at(ch,b,0);r=root(c,40);v=voice(c,64,4)
        for m in voice(c,52,4):s.hit('pad',b*4,m,4,.55 if sec!=1 else .75)
        if b%2==0:s.hit('drone',b*4,r,8,.6,g=.8);s.hit('bell',b*4,r+24,2,.35)
        for i in range(16):
            if sec==0 and b<2 and i%2:continue
            s.hit('arp',b*4+i*.25,v[[0,2,1,3,2,1,3,2][i%8]]+(12 if i%8>4 else 0),.25,.42 if i%4==0 else .26,.4 if i%2 else -.4,.75)
        for t in(0,1.5,3):s.hit('sbass',b*4+t,r-12 if r>43 else r,.45,.45,g=.6)
        for t in(1,3):s.hit('tick',b*4+t,0,1,.7)
        if sec:s.hit('kick',b*4,0,1,.45,g=.7);s.hit('kick',b*4+2.5,0,1,.32,g=.7);s.hit('clap',b*4+2,0,1,.3,g=.6)
        if b%4==3:s.hit('glass',b*4+2,v[2]+12,1,.6);s.hit('glass',b*4+2.5,v[1]+12,1,.5);s.hit('glass',b*4+3,v[3]+12,1,.45)
    s.hit('boom',0,0,1,.45);s.hit('rise',28,0,4,.4);s.hit('boom',32,0,1,.6);s.hit('boom',64,0,1,.45)
    s.line('strl',2,'B4:4 | r:4 | G4:4 | r:4 | A4:4 | F#4:3 r:1',.4,0,.8);s.line('lead',8,mb,.5,0,.65);s.line('strl',8,mb,.8,0,1.2);s.line('strl',16,ma,.75,0,1.3);s.line('glass',16,ma,.55,1,.9)
    return s.render('menu',1.1,1.8,-20)

def run1(): # the Rust Flats: one gear, all the way
    A=bars('Am Am F F Dm Dm E7 E7');B=bars('Am G F E7 Dm Am Bb E7');ch=A+A+B+A+B+A;s=Song(124,48,0,.0015)
    ma='A4:1.5 C5:.5 E5:2 | D5:.5 C5:.5 B4:1 A4:2 | C5:1.5 A4:.5 F4:2 | A4:1 C5:1 F5:2 | D5:1.5 F5:.5 A5:2 | G5:.5 F5:.5 E5:1 D5:2 | E5:1.5 D5:.5 B4:2 | G#4:1 B4:1 E5:2'
    mb='E5:2 A4:1 C5:1 | D5:2 B4:1 G4:1 | C5:1.5 A4:.5 C5:1 F5:1 | E5:2 G#4:2 | F5:1.5 E5:.5 D5:1 A4:1 | C5:1 E5:1 A5:2 | D5:1 F5:1 Bb4:2 | B4:1 D5:1 E5:2'
    check('run1 A',ma,A);check('run1 B',mb,B);G=[1,0,.55,.8,.9,0,.6,.75,1,0,.55,.8,.7,.85,0,.7]
    for b in range(48):
        sec=b//8;c=at(ch,b,0);r=root(c,33);v=voice(c,64,4);brk=sec==3
        for i,g in enumerate(G):
            if g and not(brk and i%4):s.hit('acid' if sec in(1,2,4) else 'sbass',b*4+i*.25,r+(12 if i in(3,11) else fifth(c) if i==13 else 0),.22,g*(.5+.10*min(sec,4)) if sec in(1,2,4) else g*.9,g=.9)
        if sec>=1 and not brk:
            for i in range(16):s.hit('arp',b*4+i*.25,v[[0,1,2,3,1,2,3,2][i%8]]+(12 if b%2 and i>=8 else 0),.25,.7 if i%4==0 else .42,.38 if i%2 else -.38,.7)
        if brk:
            for m in voice(c,53,4):s.hit('pad',b*4,m,4,.8,g=1.3)
            s.hit('tai',b*4,'D2',1,.9);s.hit('tai',b*4+1.5,'D2',1,.5);s.hit('tai',b*4+3,'F2',1,.7)
            for t in(0,.75,1.5,2.5,3.25):s.hit('clang',b*4+t,'A4',1,.32)
            if b%8>=4:drums(s,b,0,(0,2),(),1,.7)
        else:drums(s,b,sec>=2,(0,1,2,3) if b%4!=3 else(0,1,2,3,3.5));s.hit('clang',b*4+(1.75 if b%2 else .75),'E5',1,.42);s.hit('clang',b*4+3.25,'A4',1,.34)
        if sec in(2,4,5):
            for t in(0,1.5,3):
                for m in voice(c,60,3):s.hit('stab',b*4+t,m,.4,.7,g=.8)
        if b%8==0:s.hit('crash',b*4,0,1,.8);s.hit('boom',b*4,0,1,.6)
        if b%8==7:fill(s,b)
    for b in(7,15,31,39):s.hit('rise',b*4,0,4,.7)
    s.line('lead',8,ma,.6,0,.8);s.line('lead',16,mb,.85);s.line('strl',16,mb,.7,0,1.1);s.line('strl',24,ma,.8,0,1.5);s.line('bell',24,ma,.4,0,.7);s.line('lead',32,mb,.9);s.line('brass',32,mb,.75,-1,.9);s.line('strl',32,mb,.75,1,1);s.line('lead',40,ma,.85);s.line('brass',40,ma,.6,-1,.7)
    return s.render('run1',.75,.95)

def run2(): # Cryo-9: glass over a slow undertow, drums that skip
    A=bars('Bm Bm G G Em Em F#7 F#7');B=bars('Bm A G D Em Bm C#m7b5 F#7');ch=A+A+B+A+B+A;s=Song(118,48,.02,.002)
    ma='F#4:3 B4:1 | D5:2 B4:1 C#5:1 | B4:3 D5:1 | G4:2 B4:1 A4:1 | E5:3 D5:1 | B4:2 G4:2 | C#5:2 E5:2 | A#4:3 r:1'
    mb='B4:1 D5:1 F#5:2 | E5:1.5 D5:.5 C#5:2 | B4:1 D5:1 G5:2 | F#5:1.5 E5:.5 D5:2 | E5:1 G5:1 B4:2 | D5:1.5 C#5:.5 B4:2 | G5:2 E5:1 C#5:1 | C#5:2 A#4:2'
    check('run2 A',ma,A);check('run2 B',mb,B)
    for b in range(48):
        sec=b//8;c=at(ch,b,0);r=root(c,35);v=voice(c,66,4);brk=sec==3
        for t,d in((0,1.4),(1.5,.9),(2.5,1.3)):s.hit('reese',b*4+t,r-12 if r>42 else r,d,.8 if sec else .55,g=.95)
        for m in voice(c,54,4):s.hit('pad',b*4,m,4,.55 if not brk else .8,g=.9 if not brk else 1.3)
        for i in range(16):
            if sec==0 and b<4 and i%2:continue
            if i in(5,13) and b%2:continue
            s.hit('glass' if i%4==0 else 'arp',b*4+i*.25,v[[0,3,1,2,3,0,2,1][i%8]]+(12 if i%8 in(3,6) else 0),.25,.62 if i%4==0 else .40,.45 if i%2 else -.35,.85)
        if not brk:
            for t in((0,.75,2.5) if b%2==0 else(0,1.75,2.25,3.5)):s.hit('kick',b*4+t,0,1,.95 if t==0 else .75)
            for t in(1,3):s.hit('clap',b*4+t,0,1,.85);s.hit('snare',b*4+t,0,1,.6)
            if sec:
                s.hit('snare',b*4+1.75,0,1,.22);s.hit('snare',b*4+3.75 if b%2 else b*4+2.25,0,1,.25)
                for i in range(16):s.hit('hat',b*4+i*.25,0,1,.85 if i%4==2 else .38 if i%2 else .55)
        else:
            s.hit('tai',b*4,'B1',1,.8);s.hit('tai',b*4+2.5,'B1',1,.5);s.hit('tick',b*4+1,0,1,.9);s.hit('tick',b*4+3,0,1,.9)
            if b%8>=4:
                for i in range(8):s.hit('hat',b*4+i*.5,0,1,.6)
        if b%4==0:s.hit('bell',b*4,r+24,2,.6)
        if b%8==0:s.hit('crash',b*4,0,1,.7);s.hit('boom',b*4,0,1,.75)
        if b%8==7:fill(s,b,'B2 F#2 D2')
    for b in(7,15,31,39):s.hit('rise',b*4,0,4,.6)
    s.line('strl',8,ma,.6,0,1);s.line('lead',16,mb,.75,0,.9);s.line('strl',16,mb,.8,0,1.2);s.line('flute',24,ma,.8,0,1.5);s.line('choir',24,ma,.6,0,.8);s.line('lead',32,mb,.85);s.line('strl',32,mb,.8,1,1.2);s.line('choir',32,mb,.7,0,.8);s.line('strl',40,ma,.85,0,1.4);s.line('lead',40,ma,.6,0,.7)
    return s.render('run2',.95,1.3)

def run3(): # Cinder: iron, guitars, war drums
    A=bars('Cm Cm Ab Ab Fm Fm G7 G7');B=bars('Cm Bb Ab G7 Fm Cm Db G7');ch=A+A+B+A+B+A;s=Song(128,48,0,.002)
    ma='C4:1.5 Eb4:.5 G4:2 | G4:1 F4:1 Eb4:2 | C5:1.5 Bb4:.5 Ab4:2 | Eb4:2 Ab4:2 | F4:1.5 Ab4:.5 C5:2 | C5:1 Bb4:1 Ab4:2 | B4:2 D5:1 F5:1 | D5:1 B4:1 G4:2'
    mb='G4:1 C5:1 Eb5:2 | D5:1.5 C5:.5 Bb4:2 | C5:1 Eb5:1 Ab5:2 | G5:1.5 F5:.5 D5:2 | F5:1 C5:1 Ab4:2 | G4:1 C5:1 Eb5:2 | F5:1.5 Eb5:.5 Db5:2 | D5:2 B4:2'
    check('run3 A',ma,A);check('run3 B',mb,B);G=[1,.6,.7,1,.6,.7,1,.6,.7,1,.6,.7,1,.7,.9,.7]
    for b in range(48):
        sec=b//8;c=at(ch,b,0);r=root(c,36);brk=sec==3
        for i,g in enumerate(G):
            if brk and i%4:continue
            s.hit('chug',b*4+i*.25,r,.22,g*.95,-.2,.75);
            if i%2==0:s.hit('sbass',b*4+i*.25,r-12 if r>40 else r,.3,g*.8,g=.75)
        if not brk:
            for t in((0,.75,1.5,2.5) if b%2==0 else(0,.75,1.5,2,2.75,3.5)):s.hit('mkick',b*4+t,0,1,1 if t==0 else .85);s.hit('kick',b*4+t,0,1,.45)
            for t in(1,3):s.hit('snare',b*4+t,0,1,.95);s.hit('clap',b*4+t,0,1,.4)
            for i in range(8):s.hit('hat',b*4+i*.5,0,1,.8 if i%2 else .5)
        s.hit('tai',b*4,'C2',1,.9);s.hit('tai',b*4+1.5,'C2',1,.55);s.hit('tai',b*4+2.5,'Eb2',1,.65);s.hit('tai',b*4+3.5,'C2',1,.45)
        s.hit('clang',b*4+1,'C5' if b%2 else 'G4',1,.55);s.hit('clang',b*4+2.75,'Eb5',1,.38)
        if sec>=1:
            for t in((0,2.5) if not brk else(0,)):
                for m in voice(c,55,3):s.hit('choir',b*4+t,m,1.4 if not brk else 4,.65,g=.85 if not brk else 1.1)
        if sec in(2,4,5):
            for t in(0,1.5,3):s.hit('stab',b*4+t,voice(c,60,3)[int(t)%3],.4,.75,g=.8)
        if b%8==0:s.hit('crash',b*4,0,1,.9);s.hit('boom',b*4,0,1,.8);s.hit('braam',b*4,r-12 if r>40 else r,1,.6,g=.6)
        if b%8==7:fill(s,b,'C3 G2 C2')
    for b in(15,31,39):s.hit('rise',b*4,0,4,.8)
    s.line('brass',8,ma,.8);s.line('brass',16,mb,.85,-1,.95);s.line('lead',16,mb,.8);s.line('strl',16,mb,.7,0,1);s.line('strl',24,ma,.8,1,1.4);s.line('brass',24,ma,.5,0,.7);s.line('gtr',32,mb,.8,-1,.9);s.line('lead',32,mb,.85);s.line('brass',32,mb,.8,0,.9);s.line('brass',40,ma,.9,0,1);s.line('strl',40,ma,.8,1,1.1)
    return s.render('run3',.8,1.05)

def boss(): # something very large that will not go around
    A=bars('Dm Dm Bb Bb Gm Gm A7 A7');B=bars('Dm C Bb A7 Gm Dm Eb A7');ch=A+B+A+B+A;s=Song(146,40,0,.0015)
    ma='D5:1 F5:1 A5:1.5 G5:.5 | F5:1 E5:1 D5:2 | D5:1 F5:1 Bb5:2 | Bb5:1 F5:1 D5:2 | G5:1.5 A5:.5 Bb5:2 | Bb5:1 G5:1 D5:2 | E5:1 G5:1 A5:2 | C#5:2 E5:2'
    mb='A4:1 D5:1 F5:2 | E5:1.5 D5:.5 C5:2 | D5:1 F5:1 Bb5:2 | A5:1.5 G5:.5 E5:2 | G5:1 D5:1 Bb4:2 | F5:1 A5:1 D5:2 | G5:1.5 F5:.5 Eb5:2 | E5:2 C#5:2'
    check('boss A',ma,A);check('boss B',mb,B)
    for b in range(40):
        sec=b//8;c=at(ch,b,0);r=root(c,38);half=sec==2;v=voice(c,62,4)
        for i in range(16):
            g=1 if i%4==0 else .85 if i%4==3 else .6
            if half and i not in(0,3,6,8,11,14):continue
            s.hit('chug',b*4+i*.25,r+(1 if i==14 and c=='Dm' else 0),.2,g,-.22,.8);s.hit('acid',b*4+i*.25,r-12 if r>40 else r,.2,g*.62,.1,.75)
        if not half:
            for i in range(8):s.hit('mkick',b*4+i*.5,0,1,1 if i%2==0 else .8)
            if b%2:s.hit('mkick',b*4+3.25,0,1,.8);s.hit('mkick',b*4+3.75,0,1,.85)
            for t in(1,3):s.hit('snare',b*4+t,0,1,1);s.hit('clap',b*4+t,0,1,.5)
            for i in range(8):s.hit('hat' if i%2 else 'ohat',b*4+i*.5,0,1,.55)
        else:s.hit('mkick',b*4,0,1,1);s.hit('mkick',b*4+1.5,0,1,.8);s.hit('snare',b*4+2,0,1,1);s.hit('tai',b*4,'D2',1,1);s.hit('tai',b*4+2.75,'F2',1,.7);s.hit('tai',b*4+3.5,'D2',1,.8)
        for t in((0,1.5,3) if not half else(0,)):
            for m in voice(c,55,4):s.hit('choir',b*4+t,m,.9 if not half else 4,.8,g=.95)
        for i in range(16):s.hit('arp',b*4+i*.25,v[[0,1,2,1,3,2,1,2][i%8]]+(12 if i>=12 else 0),.25,.55 if i%4==0 else .34,.4 if i%2 else -.4,.55)
        if b%4==0:s.hit('boom',b*4,0,1,.9);s.hit('crash',b*4,0,1,.8);s.hit('braam',b*4,r-12 if r>40 else r,1,.8,g=.7)
        if b%8==7:fill(s,b,'D3 A2 D2')
    for b in(7,15,23,31):s.hit('rise',b*4,0,4,.8)
    s.line('brass',0,ma,.8,-1,.9);s.line('lead',8,mb,.85);s.line('brass',8,mb,.85,-1,1);s.line('strl',16,ma,.9,0,1.5);s.line('brass',16,ma,.8,-1,.9);s.line('lead',24,mb,.9);s.line('gtr',24,mb,.8,-1,.9);s.line('strl',24,mb,.8,1,1.1);s.line('brass',32,ma,1,0,1);s.line('lead',32,ma,.8);s.line('strl',32,ma,.8,1,1)
    return s.render('boss',.75,1,-17.5)

if __name__=='__main__':
    want=sys.argv[1:] or['menu','run1','run2','run3','boss'];os.makedirs(ROOT,exist_ok=True);p=os.path.join(ROOT,'loops.json');o=json.load(open(p)) if os.path.exists(p) else{}
    for w in want:o[w]=globals()[w]()
    json.dump(o,open(p,'w'))
