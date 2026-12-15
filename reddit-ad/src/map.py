"""A head drawn as an island on a contour map, its middle left uncharted. Writes map.png (1080×1350)."""
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter as G,distance_transform_edt as edt
S=2;W,H=1080*S,1350*S
HEAD=[(.04,-.5),(.2,-.47),(.33,-.38),(.4,-.22),(.4,-.05),(.34,.1),(.27,.2),(.25,.32),(.27,.48),(.31,.66),(.12,.7),(-.05,.66),(-.05,.48),(-.08,.3),(-.16,.25),(-.215,.205),(-.235,.155),(-.24,.115),(-.225,.09),(-.25,.065),(-.248,.03),(-.268,0),(-.322,-.04),(-.285,-.13),(-.262,-.195),(-.278,-.25),(-.262,-.335),(-.2,-.42),(-.1,-.48)]
def cr(p,n=40):
    p=np.array(p,float);N=len(p);o=[]
    for i in range(N):
        a,b,c,d=p[i-1],p[i],p[(i+1)%N],p[(i+2)%N]
        for t in np.linspace(0,1,n,endpoint=False):o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(o)
cx,cy,K=462*S,900*S,1080*S
pts=cr(HEAD)*K+[cx,cy]
im=Image.new('L',(W,H));ImageDraw.Draw(im).polygon([tuple(q) for q in pts],fill=255);land=np.array(im)>127
rng=np.random.default_rng(7)
f=4;h,w=H//f,W//f
def noise(s):
    z=G(rng.normal(size=(h,w)),s);return z/z.std()
n=noise(34)*.62+noise(17)*.30+noise(8)*.10
up=lambda a:np.array(Image.fromarray(a.astype('float32')).resize((W,H),Image.BICUBIC))
n=G(up(n),5)
# a gently wandering coast: the profile stays a profile
wob=G(up(noise(4)),3)*2.2*S
di=edt(land);do=edt(~land);sd=di-do+wob*.6;land=sd>0;di=np.where(land,di,0)
z=np.clip(di/(150*S),0,1)**.6*1.5+n*.62*np.clip(di/(60*S),0,1)
z=G(z,4)
# the uncharted middle
yy,xx=np.mgrid[0:H,0:W];ux,uy=cx+.06*K,cy-.235*K
ang=np.arctan2(yy-uy,xx-ux);R=(165+14*np.sin(3*ang+.5)+10*np.sin(5*ang+2))*S
un=np.hypot((xx-ux)/1.22,yy-uy)/R       # 1 at its edge
fade=np.clip((un-1.0)/.28,0,1)
col=lambda s:np.array([int(s[i:i+2],16) for i in (1,3,5)],float)
tint=[col(c) for c in('#f7dfa0','#ffcf57','#ffb03f','#fb8552','#ee5a68','#d83a7c')]
k=np.clip((z-.1)/2.3,0,.999)*len(tint);i=k.astype(int)
img=np.array(tint)[i]
gy,gx=np.gradient(G(z,3));sh=np.clip(1+ (gx*.7+gy*.9)*-26*S,.80,1.15);img*=sh[...,None]
# contour lines
def lines(z,step,wpx):
    q=z/step;g=np.hypot(*np.gradient(q))+1e-6;d=np.abs(q-np.round(q))/g;return np.clip(wpx*S-d+.5,0,1)
ink=col('#2b2275');thin=lines(z,.115,.55);thick=lines(z,.575,1.25)
a=np.clip(thin*.5+thick*.8,0,.95)[...,None];img=img*(1-a)+ink*a
paper=col('#fffaf2');img=img*fade[...,None]+paper*(1-fade[...,None])
# sea, with the old engravers' lines round the coast
sea=np.ones((H,W,3))*col('#3971ff');s2=np.clip(-sd,0,None)
for j,dv in enumerate([16,36,60,88,122]):
    q=np.clip(1.3*S-np.abs(s2-dv*S)+.5,0,1)*(.75-.13*j)*np.clip((yy-300*S)/(90*S),0,1)*np.clip((1235*S-yy)/(110*S),0,1);sea=sea*(1-q[...,None])+col('#f4ede0')*q[...,None]
sea*=(1-.10*np.clip(s2/(600*S),0,1))[...,None]
m=np.clip(sd+.5,0,1)[...,None];img=sea*(1-m)+img*m
c=np.clip(2.6*S-np.abs(sd)+.5,0,1)[...,None];img=img*(1-c)+ink*c
Image.fromarray(np.clip(img,0,255).astype('uint8')).resize((1080,1350),Image.LANCZOS).save('reddit-ad/src/map.png')
print(ux/S,uy/S)
