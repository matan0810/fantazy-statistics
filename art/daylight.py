"""The light look's pictures: the same trophies in daylight, on a transparent ground with a
shadow of their own, so they stand on the page itself. Writes src/assets/art/light/.

    SP=64 python art/daylight.py                    # all of them, a few minutes
    SP=64 python art/daylight.py podium:euro hero   # some
"""
import os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
from studio import *
import trophies as t
from placemedals import place_medal
HERE=os.path.dirname(os.path.abspath(__file__))
OUT=os.path.join(HERE,'../src/assets/art/light')
Q=float(os.environ.get('Q','1')); SP=int(os.environ.get('SP','64'))
N=lambda n:int(n*Q)
def env():
    h,w=256,512
    y=np.linspace(1,-1,h)[:,None]*np.ones((1,w))      # +1 up
    a=np.linspace(-180,180,w,endpoint=False)[None]*np.ones((h,1))  # 0 = behind the viewer
    e=np.full((h,w),0.62)+0.30*np.clip(y,0,1)
    def strip(c,hw,v,soft=6,lo=-1,hi=1):
        nonlocal e
        d=np.abs((a-c+180)%360-180); m=np.clip((hw+soft-d)/soft,0,1)*np.clip((y-lo)/.12,0,1)*np.clip((hi-y)/.12,0,1)
        e=e*(1-m)+v*m
    # dark flags give the metal its edges; the bright boxes its light
    for c,hw,v in ((-62,13,.035),(58,17,.05),(-128,20,.06),(122,16,.05),(178,22,.2)): strip(c,hw,v,9,-.6,.86)
    strip(-32,13,3.4,8,-.2,.8); strip(30,5,2.4,5,-.3,.8); strip(-95,8,2.2,8,-.1,.7); strip(92,8,2.0,8,-.1,.7)
    # what a flat disc shows the viewer: light above, shade below, so the relief reads
    m=np.clip((30-np.abs(a))/14,0,1); v=.16+1.25*np.clip((y+.10)/.42,0,1)**1.3; e=e*(1-m)+v*m
    m=np.clip((y-.86)/.08,0,1); e=e*(1-m)+1.7*m
    col=e[...,None]*np.array([1.0,.965,.90])
    return col.astype(np.float32)
def envmap():
    # mitsuba: the map's up is +Y; ours is +Z, and its middle looks to the viewer (-Y)
    return {'type':'envmap','bitmap':mi.Bitmap(env()),'to_world':T().rotate([0,0,1],180).rotate([1,0,0],90),'scale':1.0}
def shot(objs,cam,tgt,fov,W,H,spp,floor):
    s={'type':'scene','integrator':{'type':'path','max_depth':9,'hide_emitters':True},
       'sensor':{'type':'perspective','fov':fov,'fov_axis':'y','to_world':T().look_at(cam,tgt,[0,0,1]),
         'film':{'type':'hdrfilm','width':W,'height':H,'rfilter':{'type':'box'},'pixel_format':'rgba'},'sampler':{'type':'independent','sample_count':spp}},
       'env':envmap(),
       'sun':area([-5.2,-5.0,7.5],[0,0,1.2],1.1,1.1,16,(1,.95,.86))}
    n=0
    for c in objs:
        for o in (c.o if isinstance(c,Cup) else [c]): s[f'o{n}']=o; n+=1
    if floor: s['floor']={'type':'rectangle','to_world':T().scale([60,60,1]),'bsdf':{'type':'diffuse','reflectance':{'type':'rgb','value':[.80,.775,.73]}}}
    return np.array(mi.render(mi.load_dict(s),spp=spp))
def filmic(x):
    x=np.maximum(x,0); x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); x=np.clip(x,0,1)
    return np.where(x<=.0031308,12.92*x,1.055*x**(1/2.4)-.055)
def picture(name,objs,cam,tgt,fov,W,H,exp=.62,shadow=.85,size=None):
    A=shot(objs,cam,tgt,fov,W,H,SP,True); B=shot([],cam,tgt,fov,W,H,max(16,SP//3),True)
    M=np.clip(shot(objs,cam,tgt,fov,W,H,24,False)[...,3:],0,1)
    a=den(A[...,:3]); b=den(B[...,:3])
    r=np.clip(a.mean(2,keepdims=True)/np.maximum(b.mean(2,keepdims=True),1e-3),0,1)
    r=np.where(B[...,3:]>.5,r,1)
    sh=(1-r**(1/2.2))*shadow; sh=np.clip(sh-.012,0,1)
    ix=distance_transform_edt(M[...,0]<.97,return_distances=False,return_indices=True)
    a=a[ix[0],ix[1]]                      # the edge takes the object's own colour, never the floor's
    fl=B[...,3]>.99; top=fl.any(1).argmax() if fl.any() else 0
    sh*=np.clip((np.arange(H)-top-H*.01)/(H*.05),0,1)[:,None,None]   # nothing at the horizon
    yy=np.arange(H)[:,None,None]/H; xx=np.arange(W)[None,:,None]/W
    sh*=np.clip((1-yy)/.06,0,1)*np.clip(np.minimum(xx,1-xx)/.05,0,1)
    rgb=filmic(a*exp)*M+np.array([.20,.14,.08])*(1-M)
    al=M+(1-M)*sh
    Image.fromarray((np.dstack([rgb,al])*255).round().astype('uint8'),'RGBA')\
        .resize(size or (W,H),Image.LANCZOS).save(f'{OUT}/{name}.webp',quality=84,method=6,alpha_quality=90); print(name,flush=True)
def light_marble(seed,w=1024,h=1024):
    f=os.path.join(WORK,f'lm{seed}.png'); rng=np.random.default_rng(seed+20)
    def noise(o,sx,sy):
        z=np.zeros((h,w))
        for k in range(o):
            n=2**k; g=rng.random((sy*n+2,sx*n+2)).astype(np.float32); z+=(np.array(Image.fromarray(g).resize((w,h),Image.BICUBIC))-.5)/n**.9
        return z
    a=noise(6,3,2); b=noise(6,2,3); yy=np.linspace(0,1,h)[:,None]
    v=np.abs(np.sin((yy*2.0+a*1.6+np.linspace(0,1,w)[None]*.9)*np.pi*1.4)); v2=np.abs(np.sin((b*2.4+yy*.7)*np.pi*2))
    grey=np.exp(-v*7)*np.clip(.45+1.3*b,0,1)*.38; gold=np.exp(-v*38)*np.clip(.45+1.7*b,0,1)+.35*np.exp(-v2*60)*np.clip(.3+1.5*a,0,1)
    col=np.array([.93,.915,.885])*(1+.05*noise(4,3,3)[...,None]); col=col*(1-grey[...,None]*np.array([.42,.42,.40]))
    g=np.clip(gold,0,1)[...,None]; col=col*(1-g)+np.array([.44,.29,.11])*g
    s=np.clip(col,0,1); s=np.where(s<=.0031308,12.92*s,1.055*s**(1/2.4)-.055); Image.fromarray((s*255).astype('uint8')).save(f); return f
def lstone(seed): return {'type':'principled','base_color':{'type':'bitmap','filename':light_marble(seed)},'roughness':.22,'specular':.5}
# metals a shade deeper than in the dark, so they hold against a pale page
GOLD_L=[.90,.60,.24]; SILVER_L=[.74,.75,.78]; BR_L=[.66,.34,.18]
METAL={'ucl':SILVER_L,'world-cup':GOLD_L,'euro':SILVER_L,'ligat-haal':GOLD_L}
def podium(n,f,r):
    H=(1.95,1.38,1.02); o=[]
    for i,(x,h,rgb,sc,hw) in enumerate(((0,H[0],GOLD_L,.80,1.22),(-2.36,H[1],SILVER_L,.56,1.12),(2.36,H[2],BR_L,.53,1.12))):
        y=0. if i==0 else .16
        o+=[t.box(x,y,0,h-.05,hw,1.,lstone(3+i)),t.box(x,y,h-.05,h,hw+.012,1.012,twos(metal(rgb,.12)))]
        o.append(f(x=x,y=y,z=h,sc=sc,rot=r,rgb=METAL[n]) if i==0 else place_medal(n,f,rgb,x=x,y=y,z=h,sc=sc))
    o.append(area([-3,-14,7.5],[0,0,1.0],4.5,2.2,2.6,(1,.965,.90)))
    picture('podium-'+n,o,[0,-17,3.],[0,0,2.3],16.4,N(1500),N(920),exp=.74,size=(1500,920) if n=='ucl' else (1400,859))
def trophy(n,f,r): picture('trophy-'+n,[f(rot=r,rgb=METAL[n])],[0,-8.4,2.],[0,0,1.5],24.6,N(640),N(720),size=(640,720) if n=='ucl' else (520,585))
def fam(): return [t.ucl(rot=-10,rgb=SILVER_L),t.world_cup(x=1.72,y=1.7,rgb=GOLD_L),t.euro(x=-1.66,y=1.8,rot=-8,rgb=SILVER_L)]
def hero_masks(name,tgt,fov,W,H):
    # where each trophy is seen in the hero picture, for the page to light one of them; the big
    # cup stands in front of the other two. The camera is the dark look's too, and so are these
    alone=[np.clip(shot([o],[0,-9.2,1.5],tgt,fov,W,H,64,False)[...,3],0,1) for o in fam()]
    for i,n in enumerate(('ucl','world-cup','euro')):
        m=alone[i] if i==0 else alone[i]*(1-alone[0])
        im=np.zeros((H,W,4),'uint8'); im[...,3]=(m*255).round()
        Image.fromarray(im,'RGBA').save(f'{OUT}/../mask/{name}-{n}.webp',quality=60,method=6,alpha_quality=80)
HERO=([1.72,0,1.66],28,1600,900); PHONE=([.02,0,1.6],27,1000,960)
if __name__=='__main__':
    by={n:(n,f,r) for n,f,r in t.NEW}
    everything=[f'{k}:{n}' for k in ('trophy','medal','podium') for n in by]+['hero','hero-phone','hero-masks']
    for a in sys.argv[1:] or everything:
        k,_,n=a.partition(':')
        if k=='podium': podium(*by[n])
        if k=='trophy': trophy(*by[n])
        if k=='medal':
            for p,rgb in ((2,SILVER_L),(3,BR_L)): picture(f'medal-{n}-{p}',[place_medal(n,by[n][1],rgb)],[0,-8.4,2.],[0,0,1.56],22.4,N(480),N(720),size=(320,480))
        if k=='hero-phone': t0,f0,w,h=PHONE; picture('hero-phone',fam(),[0,-9.2,1.5],t0,f0,N(w),N(h))
        if k=='hero': t0,f0,w,h=HERO; picture('hero',fam(),[0,-9.2,1.5],t0,f0,N(w),N(h))
        if k=='hero-masks': hero_masks('hero',*HERO); hero_masks('hero-phone',*PHONE)
