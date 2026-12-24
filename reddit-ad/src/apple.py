"""A glossy apple, ray-marched. Writes apple-red.png and apple-blue.png (same apple, two colours)."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
N=1100
yy,xx=np.mgrid[0:N,0:N];u=(xx/(N-1)-.5)*2.5;v=-(yy/(N-1)-.5)*2.5
cam=np.array([0,.62,4.6]);fw=-cam/np.linalg.norm(cam);rt=np.cross(fw,[0,1,0]);rt/=np.linalg.norm(rt);up=np.cross(rt,fw)
ro=cam+u[...,None]*rt+v[...,None]*up;rd=np.broadcast_to(fw,ro.shape)
def sd(p):
    x,y,z=p[...,0],p[...,1],p[...,2]
    a=np.arctan2(z,x);r=np.hypot(x,z)
    r=r/(1+.022*np.cos(5*a+.4)*np.clip(.3-y,0,1.2))          # five soft lobes near the base
    k=1-.235*np.log1p(np.exp((.05-y)*5))/5*1.35                         # narrower at the base
    r=r/k
    return (np.sqrt((r-.43)**2+((y+.03)*(.83+.09*np.tanh(y*3)))**2+1e-9)-.62)*.62
t=np.full((N,N),2.6);
for _ in range(150):
    d=sd(ro+rd*t[...,None]);t+=np.where(t<8,d,0)
p=ro+rd*t[...,None];hit=(np.abs(sd(p))<.004)&(t<7.5)
e=.0015;n=np.stack([sd(p+e*np.eye(3)[i])-sd(p-e*np.eye(3)[i]) for i in range(3)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9
norm=lambda a:np.array(a,float)/np.linalg.norm(a)
L=norm([-.55,.75,.65]);F=norm([.9,.1,.5]);V=-fw
dif=np.clip((n@L)*.75+.25,0,1);fill=np.clip(n@F,0,1);fres=np.clip(1-(n@V),0,1)**3
H=norm(L+V);spec=np.clip(n@H,0,1)**90;soft=np.clip(n@H,0,1)**14
# a window reflected on the skin
R=2*(n@V)[...,None]*n-V;wx,wy=R@norm([.8,0,.62]),R[...,1]
W=R@norm([-.62,.55,.56]);uu=R@norm([.67,0,.74]);vv=R[...,1]
win=((W>.80)&(np.abs(uu-(-.0))<.40)).astype(float);win=G(win,3)
a=np.arctan2(p[...,2],p[...,0]);rng=np.random.default_rng(3)
streak=sum(rng.normal()*np.cos(k*a+rng.uniform(0,7)+.6*np.sin(p[...,1]*3)) for k in range(18,70))/7.5
r=np.hypot(p[...,0],p[...,2]);y=p[...,1]
cav=np.clip(1-r/.36,0,1)*(y>0)                                 # the hollow round the stem
ao=1-.75*np.clip(cav,0,1)**.8
under=(.42+.58*(lambda q:q*q*(3-2*q))(np.clip((y+.95)/1.25,0,1)))
speck=np.zeros((N,N))
for _ in range(230):
    i,j=rng.integers(0,N,2);speck[max(i-1,0):i+2,max(j-1,0):j+2]=1
speck=G(speck,.9)
def paint(base,light,dark,cavc):
    b,l,d,c=[np.array(v,float)/255 for v in (base,light,dark,cavc)]
    m=np.clip(.5+.28*streak,0,1)[...,None]
    col=b*(1-.38*m)+l*.38*m
    cc=np.clip(cav*2.2+ .10*streak*(cav>0),0,1)[...,None];col=col*(1-cc)+c*cc
    sh=np.clip(dif*ao*under,0,1)[...,None]
    out=d*(1-sh)+col*sh*1.08
    out+=col*(fill*.22)[...,None]+ (np.array([1,.97,.94])*(win*.42+spec*.5+soft*.10)[...,None])+col*(fres*.35)[...,None]
    out+=(speck*.16*dif)[...,None]
    out=np.clip(out,0,1)**.95
    return np.dstack([out,G(hit.astype(float),1.0)])
def stem(im):
    s=Image.new('RGBA',(N,N));from PIL import ImageDraw;d=ImageDraw.Draw(s)
    ts=np.linspace(0,1,60);base=(N*.5,N*.305)
    for t0 in ts:
        x=base[0]+70*t0**1.8;yv=base[1]-205*t0;w=11+9*max(0,(t0-.8)/.2)+5*(1-t0)
        for q in np.linspace(-1,1,15):
            c=np.array([92,58,34])*(1.25-.65*(q+1)/2)
            d.ellipse([x+q*w-3,yv-5,x+q*w+3,yv+5],fill=tuple(int(v) for v in np.clip(c,0,255))+(255,))
    im.alpha_composite(s);return im
for name,c in {'red':((226,24,40),(255,98,60),(74,4,28),(206,150,60)),'blue':((38,92,255),(92,190,255),(10,14,92),(120,200,190))}.items():
    stem(Image.fromarray((paint(*c)*255).astype('uint8'),'RGBA')).save(f'reddit-ad/src/apple-{name}.png')
