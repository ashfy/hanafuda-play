#!/usr/bin/env python3
"""Hanafuda Play: membuat pet/{rubah,tanuki,kucing,parrot}.bin (model 3D untuk pet3d.js) dari bentuk rumus (SDF).
Acuan: gambar 4 sisi dari Zaenal (Gemini, 30 Des 2026). Satuan: 1 = 100 px di gambar; y=0 lantai, +z depan, x kanan layar.
Jalankan: pip install numpy scikit-image; python3 tools/pet-mesh.py
Isi berkas: 'PET1', jumlah bagian u32, lalu per bagian: nv, ni u32; per titik 16 bita: posisi i16x3 (/3000), bobot u8x4 (kaki),
normal i8x3, ao u8, topeng u8, isi 1 bita; lalu indeks u16 (dibulatkan ke 4 bita).
Bagian: 0 badan+kaki, 1 kepala, 2 telinga kiri, 3 telinga kanan, 4 ekor, 5 tali, 6 lonceng, 7 daun (tanuki).
Parrot: 2 & 3 sayap, 7 jambul, 8 paruh atas, 9 paruh bawah."""
import numpy as np, struct, os, sys
from skimage.measure import marching_cubes
V=lambda *a:np.array(a,float)
SP=0 # 0 rubah, 1 tanuki, 2 kucing, 3 parrot
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k):return -smin(-a,-b,k)
def ell(p,c,r):q=(p-V(*c))/V(*r);k0=np.linalg.norm(q,axis=-1);k1=np.linalg.norm(q/V(*r),axis=-1);return k0*(k0-1)/np.maximum(k1,1e-6)
def cone(p,a,b,ra,rb):
    a,b=V(*a),V(*b);ba=b-a;pa=p-a;h=np.clip((pa@ba)/(ba@ba),0,1);return np.linalg.norm(pa-h[...,None]*ba,axis=-1)-(ra+(rb-ra)*h)
def mir(p):q=p.copy();q[...,0]=np.abs(q[...,0]);return q
def body(p):
    q=mir(p)
    if SP==3:
        d=ell(p,(0,1.88,.0),(1.36,1.32,1.18));d=smin(d,cone(p,(0,2.6,-.05),(0,3.2,-.05),.98,.95),.4);d=smin(d,cone(p,(0,1.5,-.5),(0,1.15,-1.35),.72,.32),.45)
        for x,y in((0,2.0),(.36,2.16),(.7,2.34)):d=smin(d,cone(q,(x*.85,y+.4,.72-.2*x),(x,y,1.12-.34*x),.26,.07),.12)
        d=smin(d,cone(q,(.55,1.15,-.05),(.6,.62,-.1),.42,.25),.22)
        f=cone(q,(.6,.6,-.1),(.66,.16,-.1),.13,.14)
        for a,e in(((.62,.13,.0),(.52,.1,.52)),((.7,.13,.0),(.98,.1,.42)),((.66,.13,-.1),(.6,.1,-.62)),((.72,.13,-.1),(1.0,.1,-.4))):f=smin(f,cone(q,a,e,.13,.1),.08)
        return smax(smin(d,f,.08),-p[...,1],.04)
    d=ell(p,(0,1.95,-.15),(1.26,1.12,1.02));d=smin(d,ell(p,(0,1.9,-1.7),(1.16,1.04,1.06)),.7)
    d=smin(d,cone(p,(0,2.3,-.1),(0,3.1,-.1),1.0,.95),.4)
    # bulu dada
    for x,y,s in() if SP==2 else((0,1.3,.3),(.42,1.55,.25),(.78,1.9,.22)):d=smin(d,cone(q,(x*.8,y+.35,.62),(x,y-.06,1.0-.28*x),s,.07),.16)
    f=cone(q,(.7,1.75,.1),(.64,.4,.06),.6,.4);f=smin(f,ell(q,(.64,.28,.22),(.44,.29,.52)),.16);d=smin(d,f,.3)
    h=ell(q,(.76,1.5,-2.0),(.56,.82,.72));h=smin(h,cone(q,(.76,1.0,-2.15),(.72,.38,-2.15),.46,.36),.24);h=smin(h,ell(q,(.72,.27,-1.98),(.41,.28,.52)),.16);d=smin(d,h,.28)
    for zz,yy,xx in((.7,.25,.64),(-1.5,.24,.72)):
        for dx in(-.13,.13):d=smax(d,-cone(q,(xx+dx,yy+.1,zz-.02),(xx+dx,yy-.16,zz+.06),.03,.03),.05)
    return smax(d,-p[...,1],.06)
def head(p):
    q=mir(p)
    if SP==3:
        d=ell(p,(0,4.62,-.05),(1.56,1.54,1.58));d=smin(d,ell(p,(0,3.98,.05),(1.62,1.0,1.5)),.5)
        for y0,x1,y1,r in((4.2,1.86,4.12,.3),(3.95,1.88,3.76,.3),(3.65,1.68,3.38,.28)):d=smin(d,cone(q,(1.3,y0,-.05),(x1,y1,-.15),r,.07),.16)
        return d
    return _head4(p)
def wingfn(s):
    # terlipat di sisi badan; bidangnya tegak (tipis di sumbu x)
    def f(p):
        q=p.copy();q[...,0]*=s;k=1.75
        w=lambda a,b,ra,rb:cone(np.stack([(q[...,0]-1.4)*k,q[...,1],q[...,2]],-1),a,b,ra*1.15,rb*1.2)/1.4
        d=ell(q,(1.3,2.36,-.28),(.4,.68,.74))
        for a,e,ra,rb in(((0,2.3,-.5),(-.02,1.22,-1.62),.36,.15),((0,2.2,-.35),(0,1.28,-1.18),.34,.16),((0,2.15,-.2),(.04,1.48,-.68),.33,.17),((0,2.2,-.05),(.08,1.74,-.2),.3,.17),((0,2.45,-.6),(-.06,1.75,-1.62),.33,.15),((0,2.55,-.55),(-.08,2.2,-1.3),.3,.15)):d=smin(d,w(a,e,ra,rb),.045)
        return d
    return f,(lambda p:np.full(p.shape[:-1],1.))
def crest(p):
    a=smin(cone(p,(0,5.95,-.12),(.02,6.6,-.45),.36,.31),cone(p,(.02,6.6,-.45),(.06,7.1,-.74),.31,.1),.12)
    b=cone(p,(.08,5.95,-.4),(.3,6.6,-1.28),.28,.13);c=cone(p,(.1,5.85,-.5),(.4,6.05,-1.46),.24,.11)
    return smin(smin(a,b,.05),c,.05)
def beak(p):
    q=p*V(.74,1,1);d=smin(cone(q,(0,4.42,1.2),(0,4.3,1.6),.42,.4),cone(q,(0,4.3,1.6),(0,3.92,1.72),.4,.32),.1);return smin(d,cone(q,(0,3.92,1.72),(0,3.46,1.72),.32,.05),.12)
def jaw(p):return smin(ell(p,(0,3.86,1.38),(.44,.26,.3)),cone(p,(0,3.8,1.42),(0,3.62,1.56),.24,.12),.1)
def _head4(p):
    q=mir(p)
    d=ell(p,(0,4.62,-.05),(1.78,1.62,1.74));d=smin(d,ell(p,(0,3.88,.05),(1.98,1.2,1.74)),.5)
    # moncong pendek dan lebar, seperti acuan (hanya menonjol +-0,4)
    d=smin(d,ell(p,(0,3.42,1.42),(.8,.46,.56)),.42)
    d=smin(d,ell(q,(.2,3.36,1.86),(.27,.2,.2)),.14)
    for y0,x1,y1,z1,r in((3.98,2.2,3.92,-.1,.42),(3.68,2.12,3.5,-.08,.4)) if SP==2 else((4.3,2.24,4.16,-.12,.36),(3.98,2.38,3.76,-.1,.38),(3.62,2.2,3.36,-.06,.36)):d=smin(d,cone(q,(1.6,y0,-.02),(x1,y1,z1),r,.07),.2)
    return smin(d,ell(p,(0,3.66,2.0),(.21,.14,.12)),.04)
def earfn(s):
    B=V(s*1.2,5.2,-.35);T=V(*[(s*1.86,7.6,-.45),(s*1.66,6.56,-.45),(s*1.8,7.12,-.45)][SP]);u=(T-B);L=np.linalg.norm(u);u/=L
    c=V(s*.42,0,1.);c-=c@u*u;c/=np.linalg.norm(c);b=np.cross(u,c)
    def loc(p):q=p-B;return q@u/L,q@b,q@c
    def sh(p,k=1.,cc=0.,t0=-.14,t1=1.):
        t,x,z=loc(p);tt=np.clip((t-t0)/(t1-t0),0,.9999);w=(np.where(tt<.4,.9,.9*np.sqrt(np.maximum(0,1-np.maximum(0,(tt-.4)/.6)**2.3))) if SP==1 else np.where(tt<.3,.6+.36*np.sin(tt/.3*np.pi/2),.96*(1-np.maximum(0,(tt-.3)/.7)**1.9)))*k+.03
        dd=w*.66;f=(np.sqrt((x/w)**2+((z-cc)/dd)**2)-1)*np.minimum(w,dd)
        return np.maximum(f,np.maximum((t0-t)*L,(t-t1)*L))
    cav=lambda p:sh(p,.74,.5,.1,.9)
    fl=(((.35,.45,.17),(.8,.12,.4)),((.6,.42,.15),(1.02,.16,.38)),((.12,.38,.18),(.5,.0,.45))) if SP==1 else (((.5,.55,.18),(1.05,.1,.42)),((.85,.52,.16),(1.4,.16,.4)),((.25,.45,.2),(.7,-.02,.48)))
    def f(p):
        d=smax(sh(p),-cav(p),.07)
        t,x,z=loc(p);P=np.stack([t*L,x*s,z],-1)
        for a,e in fl:d=smin(d,cone(P,a,e,.17,.04),.06)
        return d
    return f,cav
TP=np.array([(0,2.15,-2.3),(0,2.6,-3.0),(0,3.25,-3.3),(0,4.1,-3.3),(0,4.65,-3.55),(0,5.0,-4.15)]);TR=[.4,.82,1.02,.9,.6,.08]
def tail(p):
    if SP==3:
        q=mir(p);k=1.7;z=np.stack([q[...,0],q[...,1]*1,q[...,2]],-1);d=cone(z,(0,1.3,-1.1),(0,.42,-2.95),.3,.13)
        for x,e in((.26,(.3,.5,-2.6)),(.42,(.52,.62,-2.15))):d=smin(d,cone(z,(x*.6,1.3,-1.1),e,.26,.12),.04)
        return d
    if SP==2: # ekor bulat pendek
        d=cone(p,(0,2.35,-2.45),(0,2.75,-2.95),.3,.6);d=smin(d,ell(p,(0,2.85,-3.05),(.6,.68,.66)),.2);d=smin(d,cone(p,(0,3.1,-3.2),(0,3.5,-3.5),.5,.22),.2)
        q=mir(p)
        for a,e,r in(((.25,2.9,-3.3),(.4,3.25,-3.65),.3),((.3,3.1,-3.0),(.55,3.4,-3.15),.3),((0,2.9,-3.4),(0,3.1,-3.78),.3)):d=smin(d,cone(q,a,e,r,.07),.14)
        return d
    if SP==1:
        P=[(0,2.15,-2.3),(0,2.55,-3.0),(0,3.15,-3.3),(0,3.75,-3.4),(0,4.15,-3.6)];Q=[.4,.78,.98,.88,.55];d=cone(p,P[0],P[1],Q[0],Q[1])
        for i in range(1,4):d=smin(d,cone(p,P[i],P[i+1],Q[i],Q[i+1]),.35)
        q=mir(p)
        for a,e,r in(((.4,3.7,-3.5),(.62,4.55,-3.75),.42),((0,3.9,-3.7),(0,4.72,-4.05),.42),((.45,3.2,-3.4),(.98,3.95,-3.6),.4),((.4,2.7,-3.3),(.85,3.3,-3.7),.4)):d=smin(d,cone(q,a,e,r,.08),.2)
        return d
    d=np.full(p.shape[:-1],9.)
    for i in range(5):c=cone(p,TP[i],TP[i+1],TR[i],TR[i+1]);d=c if i==0 else smin(d,c,.35)
    q=mir(p)
    for a,e,r in(((.5,3.5,-3.4),(.98,4.35,-3.5),.4),((.3,4.3,-3.5),(.5,5.0,-3.75),.32),((0,3.9,-3.8),(0,4.6,-4.4),.35),((.4,2.7,-3.3),(.85,3.3,-3.7),.4)):d=smin(d,cone(q,a,e,r,.06),.22)
    return d
# daun: U ujung ke tangkai, N menghadap depan-atas
LC=V(-.12,6.14,.78);LU=V(1.05,.5,-.18);LU/=np.linalg.norm(LU);LN=V(0,.72,.7);LN-=LN@LU*LU;LN/=np.linalg.norm(LN);LV=np.cross(LN,LU)
def leaf(p):
    q=p-LC;u,v,n=q@LU,q@LV,q@LN;n=n+.16*u*u+.3*v*v-.1*np.abs(v);t=np.clip((u+.85)/1.6,0,1);w=.5*np.sin(np.pi*t**.85)**.75
    d=smax(np.maximum(np.abs(v)-w,np.abs(u+.05)-.82)*.8,np.abs(n)-.055,.06)
    return smin(d,cone(p,LC+.62*LU+.0*LN,LC+1.02*LU+.2*LN,.06,.085),.06)
def grad(f,p,e=.012):
    g=np.stack([f(p+V(*(e*np.eye(3)[i])))-f(p-V(*(e*np.eye(3)[i]))) for i in range(3)],-1);return g/np.maximum(np.linalg.norm(g,axis=-1,keepdims=True),1e-9)
def poly(f,lo,hi,h):
    ax=[np.arange(lo[i],hi[i]+h,h) for i in range(3)];G=np.stack(np.meshgrid(*ax,indexing='ij'),-1)
    v,t,_,_=marching_cubes(f(G),0,spacing=(h,)*3,allow_degenerate=False);v=v+V(*lo)
    for _ in range(3):v=v-np.clip(f(v),-.05,.05)[:,None]*grad(f,v)
    # gabung titik kembar
    k=np.round(v/(h*.28)).astype(int);_,i,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);v=v[i];t=inv.reshape(-1)[t];t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    n=grad(f,v);a=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);
    if (a*n[t[:,0]]).sum()<0:t=t[:,::-1]
    return v,n,t
def full(p):return np.minimum.reduce([body(p),head(p),eL(p),eR(p),tail(p),p[...,1]+.0])
def ao(v,n):
    o=np.zeros(len(v))
    for i,s in enumerate((.12,.28,.5,.8)):o+=np.maximum(0,s-full(v+n*s))/s*(.36,.3,.22,.18)[i]
    return np.clip(1-o,0,1)
def build(sp,name):
    global SP,eL,eR,cL,cR
    SP=sp;eL,cL=(wingfn if sp==3 else earfn)(-1);eR,cR=(wingfn if sp==3 else earfn)(1)
    parts=[]
    def add(v,n,t,w=None,m=None,a=None,x=None):
        parts.append((v,n,t,np.zeros((len(v),4)) if w is None else w,np.zeros(len(v)) if m is None else m,ao(v,n) if a is None else a,np.zeros(len(v)) if x is None else x))
    sst=lambda a,b,x:(lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
    v,n,t=poly(body,(-1.8,-.1,-3.1),(1.8,3.7,1.6),.13)
    W=[]
    for fr in(1,0):
        for s in(-1,1):
            up=1-(sst(.55,1.0,v[:,1]) if SP==3 else sst(.75,1.75,v[:,1]));side=sst(-.12,.12,v[:,0]*s);W.append(up*side*((sst(-1.1,-.75,v[:,2]) if fr else 1-sst(-1.1,-.75,v[:,2])) if SP!=3 else float(fr)))
    add(v,n,t,np.stack(W,-1))
    add(*poly(head,(-2.8,2.4,-2.1),(2.8,6.6,2.6),.145))
    for f,c in((eL,cL),(eR,cR)):
        if SP==3:
            add(*poly(f,(-1.8,.8,-2.1) if f is eL else (.8,.8,-2.1),(-.8,3.3,.6) if f is eL else (1.8,3.3,.6),.075));continue
        lo=(-2.9,4.7,-1.5) if f is eL else (.0,4.7,-1.5);v,n,t=poly(f,lo,(lo[0]+2.9,7.9,1.1),.11);add(v,n,t,m=np.clip(1-np.abs(c(v))/.16,0,1),x=np.clip(-c(v)/.2,0,1))
    add(*poly(tail,(-1.,.0,-3.3),(1.,1.9,-.6),.09)) if SP==3 else add(*poly(tail,(-1.4,1.6,-5.),(1.4,5.4,-1.8),.14))
    def grid(fn,U,W_):
        u,w=np.meshgrid(np.arange(U),np.arange(W_),indexing='ij');P=fn(u/U*2*np.pi,w/W_*2*np.pi).reshape(-1,3);T=[]
        for i in range(U):
            for j in range(W_):a,b,c,d=i*W_+j,((i+1)%U)*W_+j,((i+1)%U)*W_+(j+1)%W_,i*W_+(j+1)%W_;T+=[(a,b,c),(a,c,d)]
        T=np.array(T);fnm=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);n=np.zeros_like(P)
        for k in range(3):np.add.at(n,T[:,k],fnm)
        return P,n/np.linalg.norm(n,axis=-1,keepdims=True),T
    def rope(a,b):
        dy=.28 if SP==3 else 0;q0=.185 if SP==3 else .235;r=q0*(1+.2*np.cos(2*b+16*a));R=(1.18 if SP==3 else 1.24)+r*np.cos(b);return np.stack([R*np.sin(a),2.68+dy-.2*np.cos(a)+r*np.sin(b),-.08+R*np.cos(a)*1.02],-1)
    P,N,T=grid(rope,144,14);
    if (N[0]*(P[0]-V(0,2.45,1.02))).sum()<0:N=-N;T=T[:,::-1]
    _a,_b=[g.reshape(-1) for g in np.meshgrid(np.arange(144)/144*2*np.pi,np.arange(14)/14*2*np.pi,indexing='ij')];add(P,N,T,a=np.clip(.55+.35*np.cos(2*_b+16*_a)+.15*N[:,1],0,1))
    BC=V(0,2.42,1.32) if SP==3 else V(0,1.98,1.5);f=lambda p:np.minimum(np.minimum(np.linalg.norm(p-BC,axis=-1)-.36,ell(p,BC,(.41,.06,.41))),cone(p,BC+V(0,.3,0),BC+V(0,.46,-.04),.07,.07));v,n,t=poly(f,BC-.55,BC+.65,.05);add(v,n,t,a=np.clip(.8+.3*n[:,1],0,1))
    if SP==3:
        add(*poly(crest,(-.5,5.4,-1.8),(.6,7.4,.4),.08));add(*poly(beak,(-.7,3.2,.6),(.7,5.,2.3),.08));add(*poly(jaw,(-.6,3.3,.9),(.6,4.3,1.9),.08))
    if SP==1:add(*poly(leaf,(-1.3,5.3,.1),(1.2,7.1,1.7),.06))
    out=struct.pack('<4sI',b'PET1',len(parts));tv=tt=0
    for v,n,t,w,m,a,x in parts:
        assert len(v)<65536 and np.abs(v).max()*3000<32767*1.001
        b=np.zeros(len(v),dtype=[('p','<i2',3),('w','u1',4),('n','i1',3),('a','u1'),('m','u1'),('x','u1')]);b['p']=np.round(np.clip(v*3000,-32767,32767));b['w']=np.round(w*255);b['n']=np.round(n*127);b['a']=np.round(a*255);b['m']=np.round(m*255);b['x']=np.round(x*255)
        ix=t.astype('<u2').tobytes();out+=struct.pack('<II',len(v),t.size)+b.tobytes()+ix+b'\0'*(-len(ix)%4);tv+=len(v);tt+=len(t)
    o=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','pet',name+'.bin');open(o,'wb').write(out);print(name,'titik',tv,'segitiga',tt,'bita',len(out))

for k,n in enumerate(('rubah','tanuki','kucing','parrot')):
    if len(sys.argv)<2 or n in sys.argv[1:]:build(k,n)
