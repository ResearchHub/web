"""Side-view brain: folds from a labyrinth pattern, lit like a relief. Writes brain.png (grey + alpha)."""
import numpy as np
from scipy.ndimage import gaussian_filter as G, distance_transform_edt as edt, zoom
from PIL import Image, ImageDraw
import sys
W,H=700,560
BIAS=float(sys.argv[1]) if len(sys.argv)>1 else .34
TH=-.35;OFF=float(sys.argv[4]) if len(sys.argv)>4 else 4.4
SEED=int(sys.argv[2]) if len(sys.argv)>2 else 11
OUT=sys.argv[3] if len(sys.argv)>3 else 'reddit-ad/src/brain.png'
def cr(pts,closed=True,n=24):
    p=np.array(pts,float);N=len(p);o=[]
    for i in range(N if closed else N-1):
        g=lambda k:p[k%N] if closed else p[min(max(k,0),N-1)]
        a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for t in np.linspace(0,1,n,endpoint=False):
            o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return [tuple(x) for x in o]
def mask(pts):
    im=Image.new('L',(W,H));ImageDraw.Draw(im).polygon(cr(pts),fill=255);return np.array(im)/255.
def line(pts,w):
    im=Image.new('L',(W,H));ImageDraw.Draw(im).line(cr(pts,False),fill=255,width=w,joint='curve');return np.array(im)/255.
# facing left
cere=mask([(62,262),(72,190),(120,122),(200,72),(300,46),(405,48),(505,80),(585,140),(632,215),(640,285),(612,335),(560,352),(500,352),(440,372),(380,402),(300,420),(225,414),(178,384),(168,350),(130,338),(84,312)])
cb=mask([(452,384),(510,362),(580,356),(616,378),(606,430),(556,470),(492,474),(446,446),(436,412)])
stem=mask([(392,396),(440,384),(462,420),(474,480),(480,540),(440,545),(420,490),(400,440)])
sylv=line([(166,344),(230,322),(310,296),(390,268),(450,236)],7)
cent=line([(372,50),(356,110),(372,160),(344,214),(338,262)],5)
po=line([(566,118),(540,170),(556,214)],5)
rng=np.random.default_rng(SEED)
u=rng.normal(size=(H,W))
fix=np.clip(G(np.clip(sylv+cent+po,0,1),2.0)*2.0,0,1)
edge=G(edt(cere>.5),2.0)*cere
s1,s2=6.0,9.4
for k in range(220):
    d=G(u,s1)-G(u,s2)
    u=np.tanh(d/ (d.std()+1e-9)*1.5+BIAS)
    u=u*(1-fix)-fix
    if k<200:u+=rng.normal(size=u.shape)*.12*(1-k/200)
# distance into each fold, from a smooth (sub-pixel) crease edge
u=G(u,1.2)
big_u=zoom(u,2,order=3);sd=zoom(G(edt(big_u>TH)-edt(big_u<=TH),1.6),.5,order=1)/2
q=np.clip((sd+OFF)/8.6,0,1);fold=q*q*(3-2*q);fold=fold**.7
dome=np.sqrt(np.clip(edge/95,0,1)*(2-np.clip(edge/95,0,1)))
h_c=dome*50+fold*15*np.clip(edge/7,0,1)
# cerebellum: fine curved leaves
yy,xx=np.mgrid[0:H,0:W]
rr=np.hypot((xx-445)*.62,(yy-400)*1.0+ (xx-445)*.12)
leaf=(.5+.5*np.cos(rr*2*np.pi/10.5))**.6
e2=G(edt(cb>.5),1.5)*cb;d2=np.sqrt(np.clip(e2/45,0,1)*(2-np.clip(e2/45,0,1)))
h_b=d2*30+leaf*5*np.clip(e2/5,0,1)
e3=G(edt(stem>.5),2)*stem;d3=np.sqrt(np.clip(e3/26,0,1)*(2-np.clip(e3/26,0,1)));h_s=d3*26
def shade(h,f,crease):
    z=G(h,1.0);gy,gx=np.gradient(z)
    n=np.dstack([-gx,-gy,np.ones_like(z)*1.15]);n/=np.linalg.norm(n,axis=2,keepdims=True)
    L=np.array([-.5,-.68,.62]);L/=np.linalg.norm(L)
    dif=np.clip((n*L).sum(2),0,1)
    hv=L+np.array([0,0,1]);hv/=np.linalg.norm(hv)
    sp=np.clip((n*hv).sum(2),0,1)**26
    ao=np.clip(1-(G(z,9)-z)/11,.25,1.12)
    return np.clip(.10+.86*dif*ao*crease+.22*sp,0,1)
img=np.zeros((H,W));al=np.zeros((H,W))
# the outline dips where a crease reaches it
cere2=np.clip(G(((edge-3.0*(1-np.clip(fold*1.3,0,1)))>.4).astype(float),1.0)*1.0,0,1)
for m,h,f,c in [(stem,h_s,1,1),(cb,h_b,leaf,.55+.45*leaf),(cere2,h_c,fold,.30+.70*np.clip(fold*1.25,0,1))]:
    s=shade(h,f,c)
    if m is cb: s*=.86
    if m is stem: s*=.8
    # contact shadow from the part above
    img=img*(1-m)+s*m;al=np.maximum(al,m)
under=np.clip(G(cere,10)*1.4,0,1)*(1-cere);img*=1-.55*under
big=lambda a:np.clip(zoom(a,3,order=3),0,1)
a=G(big(al),1.4);a=np.clip((a-.5)*2.2+.5,0,1)
Image.fromarray((np.dstack([big(img),a])*255).astype('uint8'),'LA').save(OUT)
