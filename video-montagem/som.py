import subprocess, sys, wave
import numpy as np
f=sys.argv[1];sr=48000;M0=9.42;V0=3.105;BT=.7685;DUR=23.6
a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-ss',str(M0),'-i',f,'-t',str(DUR),'-vn','-ac','2','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout,'float32').reshape(-1,2).copy()
n=int(DUR*sr);a=np.pad(a,((0,max(0,n-len(a))),(0,0)))[:n]
r=np.random.default_rng(4);fx=np.zeros((n,2))
def banda(x,lo,hi):
    X=np.fft.rfft(x);q=np.fft.rfftfreq(len(x),1/sr);X*=(1/(1+(lo/np.maximum(q,1))**6))*(1/(1+(q/hi)**6));y=np.fft.irfft(X,len(x));return y/np.abs(y).max()
def poe(t,y,g,pan=0):
    i=int(t*sr);y=y[:n-i];fx[i:i+len(y),0]+=y*g*(1-pan*.5);fx[i:i+len(y),1]+=y*g*(1+pan*.5)
def espada(sem):
    t=np.arange(int(.55*sr))/sr
    y=sum(g*np.sin(2*np.pi*q*sem*t*(1+.004*np.exp(-t*20)))*np.exp(-t*d) for q,g,d in ((2950,1,9),(4420,.8,11),(6130,.6,14),(8240,.45,18)))
    w=banda(r.normal(size=len(t)),2500,11000)*np.exp(-((t-.03)/.03)**2)*2.2
    y=y*(1-np.exp(-t*600))+w
    return y/np.abs(y).max()
def crocante():
    t=np.arange(int(.6*sr))/sr;y=np.zeros(len(t));base=banda(r.normal(size=len(t)),900,7500)
    for k in np.sort(r.uniform(0,.3,16))**1.2: y+=base*np.where(t>=k,np.exp(-(t-k)*r.uniform(70,160)),0)*r.uniform(.4,1)
    y+=base*np.exp(-t*45)*1.4
    return y/np.abs(y).max()
B=lambda b:V0+b*BT
for b,s,p in ((8,1,-.6),(8.75,1.09,.6),(9.5,.94,-.3),(10.5,1.16,.2)): poe(B(b)-.03,espada(s),.2,p)
poe(B(0),crocante(),.3);poe(B(13),crocante(),.24);poe(B(21.26),crocante(),.14)
y=a*.88+fx
y=np.tanh(y*1.02)/np.tanh(1.02)*.95
m=int(.004*sr);y[:m]*=np.linspace(0,1,m)[:,None];m=int(.9*sr);y[-m:]*=(np.linspace(1,0,m)**1.5)[:,None]
w=wave.open('som.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes((np.clip(y,-1,1)*32767).astype('<i2').tobytes());w.close()
print('pico',np.abs(y).max().round(3),'dur',len(y)/sr,'rms musica',np.sqrt((a**2).mean()).round(3),'rms fx',np.sqrt((fx[fx!=0]**2).mean()).round(3))
# confere: maior salto de energia no começo da virada
e=np.sqrt(np.convolve(a.mean(1)**2,np.ones(240)/240,'same'));i0=int(2.8*sr);d=e[i0:int(3.4*sr)];print('virada no video',(i0+int(np.argmax(d>d.max()*.5)))/sr,'esperado',V0)
