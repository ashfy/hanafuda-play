#!/usr/bin/env python3
"""Hanafuda Play: membuat pet/rubah.bin (model 3D rubah untuk pet3d.js) dari bentuk rumus (SDF).
Acuan: gambar 4 sisi dari Zaenal (Gemini, 30 Des 2026). Satuan: 1 = 100 px di gambar; y=0 lantai, +z depan, x kanan layar.
Jalankan: pip install numpy scikit-image; python3 tools/pet-mesh.py
Isi berkas: 'PET1', jumlah bagian u32, lalu per bagian: nv, ni u32; per titik 16 bita: posisi i16x3 (/3000), bobot u8x4 (kaki),
normal i8x3, ao u8, topeng u8, isi 1 bita; lalu indeks u16 (dibulatkan ke 4 bita).
Bagian: 0 badan+kaki, 1 kepala, 2 telinga kiri, 3 telinga kanan, 4 ekor, 5 tali, 6 lonceng."""
import numpy as np, struct, os
from skimage.measure import marching_cubes
V=lambda *a:np.array(a,float)
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k):return -smin(-a,-b,k)
def ell(p,c,r):q=(p-V(*c))/V(*r);k0=np.linalg.norm(q,axis=-1);k1=np.linalg.norm(q/V(*r),axis=-1);return k0*(k0-1)/np.maximum(k1,1e-6)
def cone(p,a,b,ra,rb):
    a,b=V(*a),V(*b);ba=b-a;pa=p-a;h=np.clip((pa@ba)/(ba@ba),0,1);return np.linalg.norm(pa-h[...,None]*ba,axis=-1)-(ra+(rb-ra)*h)
def mir(p):q=p.copy();q[...,0]=np.abs(q[...,0]);return q
def body(p):
    q=mir(p)
    d=ell(p,(0,1.95,-.15),(1.12,1.12,.98));d=smin(d,ell(p,(0,1.88,-1.75),(1.0,1.0,1.02)),.7)
    d=smin(d,cone(p,(0,2.3,-.1),(0,3.1,-.1),.85,.8),.4)
    # bulu dada
    for x,y,s in((0,1.35,.3),(.42,1.62,.24),(.72,2.0,.2)):d=smin(d,cone(q,(x*.8,y+.35,.62),(x,y-.12,.86-.25*x),s,.05),.12)
    f=cone(q,(.66,1.7,.1),(.62,.36,.06),.52,.36);f=smin(f,ell(q,(.63,.26,.24),(.4,.27,.5)),.14);d=smin(d,f,.28)
    h=ell(q,(.72,1.5,-2.0),(.52,.8,.72));h=smin(h,cone(q,(.72,1.0,-2.15),(.7,.36,-2.15),.42,.32),.22);h=smin(h,ell(q,(.7,.25,-1.98),(.38,.26,.5)),.14);d=smin(d,h,.25)
    # jari
    for zz,yy,xx in((.72,.24,.63),(-1.5,.23,.7)):
        for dx in(-.12,.12):d=smax(d,-cone(q,(xx+dx,yy+.1,zz-.04),(xx+dx,yy-.16,zz+.06),.035,.035),.05)
    return smax(d,-p[...,1],.06)
def head(p):
    q=mir(p)
    d=ell(p,(0,4.75,-.1),(1.83,1.5,1.68));d=smin(d,ell(p,(0,3.9,.05),(1.88,1.1,1.6)),.55)
    d=smin(d,ell(p,(0,3.42,1.35),(.62,.42,.82)),.4)
    d=smin(d,ell(q,(.2,3.3,1.98),(.26,.2,.24)),.1)
    for y0,y1,x1,z1,r in((4.3,4.25,2.16,-.2,.42),(3.95,3.83,2.24,-.18,.42),(3.62,3.42,2.08,-.12,.38)):d=smin(d,cone(q,(1.45,y0,.02),(x1,y1,z1),r,.1),.16)
    return smin(d,ell(p,(0,3.64,2.16),(.2,.14,.13)),.03)
def earfn(s):
    B=V(s*1.22,5.35,-.3);T=V(s*1.93,7.62,-.42);u=(T-B);L=np.linalg.norm(u);u/=L
    c=V(-s*.32,0,1.);c-=c@u*u;c/=np.linalg.norm(c);b=np.cross(u,c)
    def loc(p):q=p-B;return q@u/L,q@b,q@c
    def sh(p,k=1.,cc=0.,t0=0.,t1=1.):
        t,x,z=loc(p);tt=np.clip((t-t0)/(t1-t0),0,.9999);w=np.where(tt<.28,.8+.12*np.sin(tt/.28*np.pi/2),.92*(1-np.maximum(0,(tt-.28)/.72)**1.75))*k+.015
        dd=w*.56;f=(np.sqrt((x/w)**2+((z-cc)/dd)**2)-1)*np.minimum(w,dd)
        return np.maximum(f,np.maximum((t0-t)*L,(t-t1)*L))
    cav=lambda p:sh(p,.7,.42,.1,.86)
    def f(p):
        d=smax(sh(p),-cav(p),.07)
        t,x,z=loc(p);P=np.stack([t*L,x*s,z],-1)
        for a,e in(((.45,-.55,.12),(.95,-.12,.34)),((.75,-.52,.1),(1.25,-.16,.32)),((.2,-.45,.15),(.6,.02,.42))):d=smin(d,cone(P,a,e,.16,.03),.05)
        return d
    return f,cav
TP=np.array([(0,2.15,-2.3),(0,2.55,-3.1),(0,3.3,-3.42),(0,4.15,-3.5),(0,4.75,-3.75),(0,5.05,-4.1)]);TR=[.32,.82,1.02,.86,.5,.06]
def tail(p):
    d=np.full(p.shape[:-1],9.)
    for i in range(5):d=np.minimum(d,cone(p,TP[i],TP[i+1],TR[i],TR[i+1])) if i==0 else smin(d,cone(p,TP[i],TP[i+1],TR[i],TR[i+1]),.25)
    q=mir(p)
    for a,e,r in(((.5,3.4,-3.6),(1.08,4.1,-3.75),.36),((.3,3.0,-4.1),(.45,3.75,-4.62),.36),((.3,4.2,-3.7),(.55,5.0,-3.95),.3),((.0,4.0,-4.0),(.0,4.7,-4.5),.3),((.4,2.8,-3.0),(.92,3.3,-2.75),.34)):d=smin(d,cone(q,a,e,r,.03),.1)
    return d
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
eL,cL=earfn(-1);eR,cR=earfn(1)
def full(p):return np.minimum.reduce([body(p),head(p),eL(p),eR(p),tail(p),p[...,1]+.0])
def ao(v,n):
    o=np.zeros(len(v))
    for i,s in enumerate((.12,.28,.5,.8)):o+=np.maximum(0,s-full(v+n*s))/s*(.36,.3,.22,.18)[i]
    return np.clip(1-o,0,1)
parts=[]
def add(v,n,t,w=None,m=None,a=None):
    parts.append((v,n,t,np.zeros((len(v),4)) if w is None else w,np.zeros(len(v)) if m is None else m,ao(v,n) if a is None else a))
sst=lambda a,b,x:(lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
v,n,t=poly(body,(-1.7,-.1,-3.1),(1.7,3.6,1.5),.13)
W=[]
for fr in(1,0):
    for s in(-1,1):
        up=1-sst(.75,1.75,v[:,1]);side=sst(-.12,.12,v[:,0]*s);W.append(up*side*(sst(-1.1,-.75,v[:,2]) if fr else 1-sst(-1.1,-.75,v[:,2])))
add(v,n,t,np.stack(W,-1))
add(*poly(head,(-2.6,2.5,-2.),(2.6,6.5,2.6),.15))
for f,c in((eL,cL),(eR,cR)):
    lo=(-2.6,4.9,-1.3) if f is eL else (.2,4.9,-1.3);v,n,t=poly(f,lo,(lo[0]+2.4,7.9,.8),.105);add(v,n,t,m=(np.abs(c(v))<.1).astype(float)*(f(v+n*.03)>-1))
add(*poly(tail,(-1.4,1.6,-5.),(1.4,5.4,-1.8),.14))
def grid(fn,U,W_):
    u,w=np.meshgrid(np.arange(U),np.arange(W_),indexing='ij');P=fn(u/U*2*np.pi,w/W_*2*np.pi).reshape(-1,3);T=[]
    for i in range(U):
        for j in range(W_):a,b,c,d=i*W_+j,((i+1)%U)*W_+j,((i+1)%U)*W_+(j+1)%W_,i*W_+(j+1)%W_;T+=[(a,b,c),(a,c,d)]
    T=np.array(T);fnm=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);n=np.zeros_like(P)
    for k in range(3):np.add.at(n,T[:,k],fnm)
    return P,n/np.linalg.norm(n,axis=-1,keepdims=True),T
def rope(a,b):
    r=.2*(1+.2*np.cos(3*b+15*a));R=1.12+r*np.cos(b);return np.stack([R*np.sin(a),2.72-.27*np.cos(a)+r*np.sin(b),-.12+R*np.cos(a)*1.02],-1)
P,N,T=grid(rope,90,12);
if (N[0]*(P[0]-V(0,2.45,1.02))).sum()<0:N=-N;T=T[:,::-1]
add(P,N,T,a=np.clip(.75+.25*N[:,1],0,1))
BC=V(0,1.98,1.36);f=lambda p:np.minimum(np.minimum(np.linalg.norm(p-BC,axis=-1)-.33,ell(p,BC,(.38,.06,.38))),cone(p,BC+V(0,.3,0),BC+V(0,.46,-.04),.07,.07));v,n,t=poly(f,BC-.5,BC+.6,.05);add(v,n,t,a=np.clip(.8+.3*n[:,1],0,1))
out=struct.pack('<4sI',b'PET1',len(parts));tv=tt=0
for v,n,t,w,m,a in parts:
    assert len(v)<65536 and np.abs(v).max()*3000<32767*1.001
    b=np.zeros(len(v),dtype=[('p','<i2',3),('w','u1',4),('n','i1',3),('a','u1'),('m','u1'),('x','u1')]);b['p']=np.round(np.clip(v*3000,-32767,32767));b['w']=np.round(w*255);b['n']=np.round(n*127);b['a']=np.round(a*255);b['m']=np.round(m*255)
    ix=t.astype('<u2').tobytes();out+=struct.pack('<II',len(v),t.size)+b.tobytes()+ix+b'\0'*(-len(ix)%4);tv+=len(v);tt+=len(t);print(len(v),len(t))
o=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','pet','rubah.bin');open(o,'wb').write(out);print('titik',tv,'segitiga',tt,'bita',len(out))
