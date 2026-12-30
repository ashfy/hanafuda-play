#!/usr/bin/env python3
"""Hanafuda Play: membuat pet/{rubah,tanuki,kucing,parrot,naga,homura,kelinci,rusa,bangau,katak,kirin,komainu,momonga}.bin (model 3D untuk pet3d.js) dari bentuk rumus (SDF).
Acuan: gambar 4 sisi dari Zaenal (Gemini, 30 Des 2026). Satuan: 1 = 100 px di gambar; y=0 lantai, +z depan, x kanan layar.
Jalankan: pip install numpy scikit-image; python3 tools/pet-mesh.py
Isi berkas: 'PET1', jumlah bagian u32, lalu per bagian: nv, ni u32; per titik 16 bita: posisi i16x3 (/3000), bobot u8x4 (kaki),
normal i8x3, ao u8, topeng u8, isi 1 bita; lalu indeks u16 (dibulatkan ke 4 bita).
Bagian: 0 badan+kaki, 1 kepala, 2 telinga kiri, 3 telinga kanan, 4 ekor, 5 tali, 6 lonceng, 7 daun (tanuki).
Parrot: 2 & 3 sayap, 7 jambul, 8 paruh atas, 9 paruh bawah.
Naga: tanpa tali & lonceng; 5 sirip emas di punggung, 6 mutiara (pusat di 0,0,0), 7 emas di kepala (surai, tanduk, alis, kumis).
Homura: seperti parrot; ekor 5 pita (topeng = panjang 0..1, isi = lebar 0..1).
Kelinci: 7 palu mochi (pangkal gagang di 0,0,0), 8 lesung dan mochi.
Rusa: 7 tanduk, 8 daun maple.
Bangau: 2 & 3 sayap terlipat, 7 ranting pinus (topeng 1 = jarum), 8 & 9 paruh, 10 & 11 sayap terbuka; bulu = pita (topeng 0..0,45 putih, 0,5..0,95 hitam; isi = lebar).
Katak: 2 lengan pemegang payung, 3 lengan bebas (topeng 1 = tangan), 4 haori, 7 payung (sumbu y, puncak di 0,0,0; topeng = jarak dari pusat, isi 0 kertas, 0,5 topi, 1 bambu).
Kirin: badan, kepala, telinga = rusa; 7 tanduk, 8 surai (topeng = ujung); ekor topeng = ujung.
Komainu: 7 surai, jambul, alis (topeng & isi = koordinat ukiran pusar 0..1; 1,1 = polos), 8 lencana emas. Badan topeng 1 = ukiran kaki, ekor juga memakai pusar. Tali: topeng = warna untaian.
Momonga: 2 & 3 lengan turun + selaput, 7 bunga wisteria (topeng 0 daun, 0,5 tangkai, 1 kelopak), 8 & 9 lengan terbuka + selaput (topeng 0,5 tangan, 1 pinggiran; isi 1 = selaput), 10 & 11 telinga."""
import numpy as np, struct, os, sys
from skimage.measure import marching_cubes
V=lambda *a:np.array(a,float)
SP=0 # 0 rubah, 1 tanuki, 2 kucing, 3 parrot, 4 naga, 5 homura, 6 kelinci, 7 rusa, 8 bangau, 9 katak, 10 kirin (KR, geometri rusa), 11 komainu
KR=False
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k):return -smin(-a,-b,k)
def ell(p,c,r):q=(p-V(*c))/V(*r);k0=np.linalg.norm(q,axis=-1);k1=np.linalg.norm(q/V(*r),axis=-1);return k0*(k0-1)/np.maximum(k1,1e-6)
def cone(p,a,b,ra,rb):
    a,b=V(*a),V(*b);ba=b-a;pa=p-a;h=np.clip((pa@ba)/(ba@ba),0,1);return np.linalg.norm(pa-h[...,None]*ba,axis=-1)-(ra+(rb-ra)*h)
def mir(p):q=p.copy();q[...,0]=np.abs(q[...,0]);return q
def body(p):
    q=mir(p)
    if SP==12:
        d=ell(p,(0,1.85,.0),(1.34,1.36,1.14));d=smin(d,cone(p,(0,2.4,.0),(0,3.3,.06),1.0,.86),.35);d=smin(d,cone(q,(.7,1.1,-.02),(.78,.42,-.02),.52,.32),.2)
        f=ell(q,(.8,.17,.16),(.34,.19,.44))
        for x in(.6,.8,1.0):f=smin(f,cone(q,(.8,.14,.3),(x,.11,.56),.13,.12),.04)
        return smax(smin(d,f,.05),-p[...,1],.04)
    if SP==11:
        d=ell(p,(0,2.25,-.08),(1.3,1.08,1.08));d=smin(d,ell(p,(0,2.2,-1.75),(1.24,1.0,1.08)),.6);d=smin(d,cone(p,(0,2.4,-.05),(0,3.3,-.05),1.05,1.0),.35)
        f=cone(q,(.78,1.8,.05),(.8,.45,.05),.56,.43);f=smin(f,ell(q,(.8,.27,.22),(.47,.29,.56)),.14);d=smin(d,f,.24)
        h=ell(q,(.78,1.65,-1.98),(.56,.82,.72));h=smin(h,cone(q,(.78,1.0,-2.15),(.78,.42,-2.12),.46,.39),.22);h=smin(h,ell(q,(.78,.26,-1.94),(.44,.28,.54)),.14);d=smin(d,h,.24)
        for zz,yy in((.74,.26),(-1.44,.25)):
            for dx in(-.2,0,.2):d=smax(d,-cone(q,(.8+dx,yy+.12,zz-.04),(.8+dx,yy-.16,zz+.05),.028,.028),.05)
        return smax(d,-p[...,1],.05)
    if SP==9:
        d=ell(p,(0,2.05,.08),(1.3,1.36,1.24));d=smin(d,cone(p,(0,2.6,.0),(0,3.3,.0),1.0,.9),.3)
        f=cone(q,(.68,1.2,-.05),(.72,.36,-.02),.5,.36);f=smin(f,ell(q,(.78,.17,.2),(.42,.2,.45)),.12);d=smin(d,f,.2)
        for x,z in((.5,.6),(.82,.7),(1.12,.52)):d=smin(d,cone(q,(.78,.14,.25),(x,.12,z),.13,.14),.06)
        return smax(d,-p[...,1],.04)
    if SP==8:
        d=ell(p,(0,1.92,-.3),(.96,.98,1.08));d=smin(d,ell(p,(0,2.0,-1.0),(.72,.66,.85)),.45);d=smin(d,cone(p,(0,2.3,.0),(0,2.85,.2),.72,.36),.3)
        d=smin(d,cone(q,(.46,1.25,-.25),(.56,.9,-.25),.38,.2),.16)
        f=cone(q,(.58,.95,-.25),(.6,.18,-.25),.115,.125)
        for a,e in(((.58,.13,-.2),(.48,.09,.28)),((.62,.13,-.2),(.92,.09,.14)),((.58,.13,-.2),(.26,.09,.12)),((.6,.13,-.25),(.62,.09,-.62))):f=smin(f,cone(q,a,e,.12,.075),.06)
        return smax(smin(d,f,.05),-p[...,1],.04)
    if SP==7:
        d=ell(p,(0,2.2,.0),(1.0,.98,1.0));d=smin(d,ell(p,(0,2.18,-1.65),(1.02,.92,1.12)),.55);d=smin(d,cone(p,(0,2.4,.06),(0,3.6,.1),.74,.6),.2)
        f=cone(q,(.52,1.95,.06),(.56,1.05,.05),.43,.3);f=smin(f,cone(q,(.56,1.05,.05),(.56,.24,.05),.29,.235),.12);f=smin(f,cone(q,(.56,.2,.06),(.56,.12,.12),.25,.27),.06);d=smin(d,f,.16)
        h=ell(q,(.6,1.85,-2.0),(.48,.72,.66));h=smin(h,cone(q,(.6,1.4,-2.15),(.58,.9,-2.32),.35,.26),.16);h=smin(h,cone(q,(.58,.9,-2.32),(.57,.24,-2.15),.26,.23),.12);h=smin(h,cone(q,(.57,.2,-2.14),(.57,.12,-2.08),.25,.27),.06);d=smin(d,h,.18)
        for zz in(.35,-1.85):d=smax(d,-cone(q,(.56,.0,zz+.02),(.56,.22,zz-.02),.03,.02),.03)
        return smax(d,-p[...,1],.04)
    if SP==5:
        d=ell(p,(0,1.92,.0),(1.14,1.28,1.1));d=smin(d,cone(p,(0,2.5,-.05),(0,3.3,-.05),.9,.85),.4);d=smin(d,cone(p,(0,1.6,-.4),(0,1.22,-1.15),.7,.34),.45)
        for x,y,z in((0,1.92,1.12),(.3,2.1,1.06),(.58,2.3,.92),(.8,2.52,.72)):d=smin(d,cone(q,(x*.85,y+.5,z-.32),(x,y,z),.25,.06),.1)
        d=smin(d,cone(q,(.48,1.15,-.05),(.52,.7,-.08),.42,.27),.2)
        f=cone(q,(.52,.7,-.08),(.56,.18,-.1),.14,.13)
        for a,e in(((.54,.14,.0),(.44,.1,.52)),((.6,.14,.0),(.86,.1,.42)),((.56,.14,-.1),(.5,.1,-.6)),((.52,.14,.0),(.2,.1,.36))):f=smin(f,cone(q,a,e,.14,.09),.08)
        return smax(smin(d,f,.07),-p[...,1],.04)
    if SP==3:
        d=ell(p,(0,1.88,.0),(1.36,1.32,1.18));d=smin(d,cone(p,(0,2.6,-.05),(0,3.2,-.05),.98,.95),.4);d=smin(d,cone(p,(0,1.5,-.5),(0,1.15,-1.35),.72,.32),.45)
        for x,y in((0,2.0),(.36,2.16),(.7,2.34)):d=smin(d,cone(q,(x*.85,y+.4,.72-.2*x),(x,y,1.12-.34*x),.26,.07),.12)
        d=smin(d,cone(q,(.55,1.15,-.05),(.6,.62,-.1),.42,.25),.22)
        f=cone(q,(.6,.6,-.1),(.66,.16,-.1),.13,.14)
        for a,e in(((.62,.13,.0),(.52,.1,.52)),((.7,.13,.0),(.98,.1,.42)),((.66,.13,-.1),(.6,.1,-.62)),((.72,.13,-.1),(1.0,.1,-.4))):f=smin(f,cone(q,a,e,.13,.1),.08)
        return smax(smin(d,f,.08),-p[...,1],.04)
    if SP==4:
        d=ell(p,(0,1.85,-.02),(1.16,1.26,1.2));d=smin(d,ell(p,(0,1.62,-1.65),(1.1,.92,1.12)),.6);d=smin(d,cone(p,(0,2.2,.06),(0,3.7,-.02),1.0,.8),.4)
        f=cone(q,(.74,1.75,.08),(.82,.4,.08),.55,.36);f=smin(f,ell(q,(.82,.25,.24),(.42,.28,.5)),.14);d=smin(d,f,.22)
        h=ell(q,(.8,1.35,-1.98),(.52,.78,.72));h=smin(h,cone(q,(.8,.95,-2.12),(.8,.38,-2.12),.44,.35),.22);h=smin(h,ell(q,(.82,.25,-1.94),(.41,.28,.5)),.14);d=smin(d,h,.22)
        for zz in(.24,-1.94):
            for dx,dz in((-.24,.42),(0,.5),(.24,.42)):d=smin(d,cone(q,(.82+dx,.17,zz+dz-.06),(.82+dx*1.1,.1,zz+dz+.1),.1,.05),.03)
        return smax(d,-p[...,1],.05)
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
    if SP==12:
        d=ell(p,(0,4.9,.25),(1.56,1.3,1.46));d=smin(d,ell(p,(0,4.12,.35),(1.64,.98,1.42)),.5);d=smin(d,ell(p,(0,3.86,1.55),(.7,.42,.55)),.32);d=smin(d,ell(p,(0,4.02,2.0),(.24,.17,.17)),.1)
        for y0,x1,y1,rr in((4.0,1.84,3.98,.28),(3.75,1.78,3.62,.28),(3.5,1.55,3.32,.28)):d=smin(d,cone(q,(1.2,y0,.2),(x1,y1,.0),rr,.06),.13)
        return d
    if SP==11:
        d=ell(p,(0,4.7,.05),(1.6,1.32,1.42));d=smin(d,ell(p,(0,3.95,.12),(1.62,.88,1.42)),.45);d=smin(d,ell(p,(0,3.72,1.32),(.78,.46,.6)),.3);d=smin(d,ell(q,(.24,3.72,1.75),(.3,.22,.2)),.12);d=smin(d,ell(p,(0,4.05,1.82),(.24,.17,.18)),.07)
        for y0,x1,y1,rr in((4.1,1.86,4.12,.28),(3.85,1.84,3.72,.28),(3.6,1.62,3.38,.28)):d=smin(d,cone(q,(1.25,y0,.3),(x1,y1,.3),rr,.07),.12)
        return d
    if SP==9:
        d=ell(p,(0,4.42,.12),(1.88,1.24,1.5));d=smin(d,ell(p,(0,4.62,.95),(1.35,.66,1.05)),.35);d=smin(d,ell(p,(0,3.98,.75),(1.4,.72,1.0)),.3)
        return smin(d,np.linalg.norm(q-V(1.2,5.36,.66),axis=-1)-.64,.2)
    if SP==8:
        d=ell(p,(0,5.12,.16),(1.34,1.2,1.3));d=smin(d,ell(p,(0,4.62,.2),(1.32,.8,1.2)),.45);return smin(d,cone(p,(0,4.0,.16),(0,2.75,.18),.46,.52),.34)
    if SP==7:
        d=ell(p,(0,4.88,-.02),(1.58,1.34,1.5));d=smin(d,ell(p,(0,4.12,.08),(1.62,.98,1.46)),.5);d=smin(d,ell(p,(0,3.74,1.4),(.68,.42,.64)),.36);d=smin(d,ell(p,(0,3.96,1.9),(.3,.2,.2)),.14)
        for y0,x1,y1,rr in() if KR else((3.95,1.72,3.78,.3),(3.65,1.55,3.42,.3)):d=smin(d,cone(q,(1.2,y0,-.05),(x1,y1,-.32),rr,.06),.14)
        return d
    if SP==5:
        d=ell(p,(0,4.52,-.1),(1.5,1.42,1.42));d=smin(d,ell(p,(0,3.98,-.02),(1.52,.84,1.34)),.5)
        for y0,x1,y1,r in((4.35,1.74,4.36,.28),(4.1,1.8,4.02,.28),(3.85,1.64,3.68,.26)):d=smin(d,cone(q,(1.25,y0,-.2),(x1,y1,-.45),r,.05),.14)
        return d
    if SP==3:
        d=ell(p,(0,4.62,-.05),(1.56,1.54,1.58));d=smin(d,ell(p,(0,3.98,.05),(1.62,1.0,1.5)),.5)
        for y0,x1,y1,r in((4.2,1.86,4.12,.3),(3.95,1.88,3.76,.3),(3.65,1.68,3.38,.28)):d=smin(d,cone(q,(1.3,y0,-.05),(x1,y1,-.15),r,.07),.16)
        return d
    if SP==4:
        d=ell(p,(0,4.98,-.08),(1.82,1.46,1.66));d=smin(d,ell(p,(0,4.26,.05),(1.74,1.02,1.56)),.5)
        d=smin(d,ell(p,(0,3.88,1.55),(1.02,.52,.74)),.3);d=smin(d,ell(p,(0,4.16,1.98),(.62,.32,.38)),.2);d=smin(d,ell(q,(.26,4.26,2.22),(.19,.16,.16)),.1)
        d=smax(d,-ell(q,(.27,4.3,2.4),(.075,.055,.1)),.04)
        return d
    return _head4(p)
def zs(x,y):
    # titik di permukaan depan kepala
    z=np.linspace(2.6,-.5,600);P=np.stack([np.full(600,x),np.full(600,y),z],-1);h=head(P)<0;return z[np.argmax(h)] if h.any() else .6
def flat(p,a,e,ra,rb,k=1.):
    # daun gemuk: menggembung di tengah, runcing di ujung
    q=p*V(k,1,1);a=V(*a)*V(k,1,1);e=V(*e)*V(k,1,1);ba=e-a;t=np.clip(((q-a)@ba)/(ba@ba),0,1)
    R=np.where(t<.35,.78+.22*np.sin(t/.35*np.pi/2),np.cos(np.clip((t-.35)/.65,0,1)*np.pi/2)**.85)*(ra-rb)+rb
    return (np.linalg.norm(q-a-t[...,None]*ba,axis=-1)-R)*.8
def curve(C,k):
    # Catmull-Rom lewat titik-titik C
    C=np.array(C,float);K=[]
    for e in np.linspace(0,1,k):
        x=e*(len(C)-1);i0=min(int(x),len(C)-2);f=x-i0;g=lambda j:C[min(max(j,0),len(C)-1)];a,b,c,d=g(i0-1),g(i0),g(i0+1),g(i0+2);K.append(.5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3))
    return np.array(K)
def chain(p,C,k=9):
    # C: (x,y,z,jari2) sepanjang lengkung halus
    K=curve(C,k);d=np.full(p.shape[:-1],9.)
    for i in range(k-1):d=np.minimum(d,cone(p,K[i,:3],K[i+1,:3],K[i,3],K[i+1,3]))
    return d
def gold(p):
    q=mir(p);d=np.full(p.shape[:-1],9.)
    for a,e,r in(((0,6.05,.95),(0,7.15,.35),.4),((0,6.3,.3),(0,7.15,-.55),.44),((0,6.25,-.35),(0,6.75,-1.6),.46),((0,5.85,-.95),(0,5.95,-2.3),.46),((0,5.25,-1.3),(0,5.05,-2.5),.45),((0,4.55,-1.4),(0,4.15,-2.4),.43),((0,3.95,-1.3),(0,3.4,-2.05),.38),((0,3.45,-1.05),(0,2.85,-1.55),.32)):d=smin(d,flat(p,a,e,r,.05,1.15),.04)
    for a,e,r in(((.2,6.1,.75),(.66,6.95,.3),.32),((.28,6.2,.2),(.7,6.8,-.5),.32)):d=smin(d,flat(q,a,e,r,.05),.03)
    # surai pipi: tiga daun lebar yang agak pipih
    for a,e,r in(((1.35,5.1,-.2),(2.28,5.3,-.55),.36),((1.4,4.6,-.15),(2.36,4.5,-.55),.38),((1.3,4.1,-.1),(2.16,3.68,-.5),.35)):
        P=q-V(*a);n=V(.42,0,.9);n/=np.linalg.norm(n);P=P+(P@n)[...,None]*n*.55;d=smin(d,flat(P,(0,0,0),V(*e)-V(*a),r,.05),.03)
    B=[(.64,5.3),(.92,5.5),(1.25,5.54),(1.56,5.38)];Z=[zs(*b)-.02 for b in B];W=[.15,.19,.18,.06]
    b=chain(q,[(*B[i],Z[i],W[i]) for i in range(4)],10)
    for x,y,dx in((.86,5.52,-.03),(1.1,5.58,.05),(1.36,5.52,.14)):b=smin(b,cone(q,(x,y,zs(x,y)-.05),(x+dx,y+.24,zs(x,y+.15)),.15,.04),.06)
    d=np.minimum(d,b)
    a=smin(chain(q,[(.92,6.05,-.12,.24),(1.2,6.66,-.32,.21),(1.52,7.1,-.68,.2),(1.62,7.62,-1.02,.17)]),chain(q,[(1.12,6.5,-.28,.18),(1.14,6.9,-.27,.17),(1.06,7.22,-.32,.14)],5),.08)
    return np.minimum(d,smin(a,ell(q,(.9,6.12,-.2),(.3,.16,.3)),.08))
def ridge(p):
    d=np.full(p.shape[:-1],9.)
    for a,e,r in(((0,3.0,-.62),(0,2.98,-1.35),.3),((0,2.45,-.85),(0,2.72,-1.5),.3),((0,2.3,-1.2),(0,2.78,-1.9),.3),((0,2.3,-1.65),(0,2.68,-2.35),.29),((0,2.1,-2.05),(0,2.4,-2.75),.27)):d=smin(d,flat(p,a,e,r,.04,1.4),.05)
    return d
def wingfn(s):
    # terlipat di sisi badan; bidangnya tegak (tipis di sumbu x)
    def f(p):
        q=p.copy();q[...,0]*=s;k=1.75
        if SP==8:return ell(q,(.88,2.32,-.5),(.2,.6,.62))
        w=lambda a,b,ra,rb:cone(np.stack([(q[...,0]-1.4)*k,q[...,1],q[...,2]],-1),a,b,ra*1.15,rb*1.2)/1.4
        d=ell(q,(1.3,2.36,-.28),(.4,.68,.74))
        if SP==5:w0=w;w=lambda a,b,ra,rb:w0(a,(b[0],a[1]+(b[1]-a[1])*1.12,a[2]+(b[2]-a[2])*1.32),ra,rb*.8)
        for a,e,ra,rb in(((0,2.3,-.5),(-.02,1.22,-1.62),.36,.15),((0,2.2,-.35),(0,1.28,-1.18),.34,.16),((0,2.15,-.2),(.04,1.48,-.68),.33,.17),((0,2.2,-.05),(.08,1.74,-.2),.3,.17),((0,2.45,-.6),(-.06,1.75,-1.62),.33,.15),((0,2.55,-.55),(-.08,2.2,-1.3),.3,.15)):d=smin(d,w(a,e,ra,rb),.045)
        return d
    return f,(lambda p:np.full(p.shape[:-1],1.))
def antler(p):
    q=mir(p);a=chain(q,[(.8,5.85,.12,.23),(1.08,6.4,.0,.2),(1.5,6.85,-.25,.19),(1.66,7.3,-.45,.185),(1.62,7.75,-.55,.15)],14)
    a=smin(a,chain(q,[(1.0,6.25,.04,.17),(.8,6.55,.2,.16),(.76,6.85,.24,.13)],7),.09);a=smin(a,chain(q,[(1.42,6.8,-.2,.16),(1.24,7.05,-.12,.14),(1.16,7.3,-.08,.12)],7),.08)
    return smin(a,ell(q,(.8,5.98,.1),(.29,.14,.28)),.06)
MP=np.array([[0,1],[.18,.5],[.5,.74],[.42,.3],[.96,.3],[.6,-.02],[.72,-.32],[.2,-.3],[.06,-.32],[.05,-.8]],float);MP=np.concatenate([MP,MP[::-1][:-1]*V(-1,1)])
def maple(p,c,R,rot):
    x,y,z=[(p-V(*c))[...,i] for i in range(3)];k,j=np.cos(rot),np.sin(rot);x,y=(x*k+y*j)/R,(-x*j+y*k)/R;d=np.full(x.shape,9.);sg=np.ones(x.shape);n=len(MP)
    for i in range(n):
        a,b=MP[i],MP[i-1];ex,ey=b-a;wx,wy=x-a[0],y-a[1];t=np.clip((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1);d=np.minimum(d,np.hypot(wx-ex*t,wy-ey*t))
        c1=y>=a[1];c2=y<b[1];c3=ex*wy>ey*wx;sg=np.where((c1&c2&c3)|(~c1&~c2&~c3),-sg,sg)
    return smax((d*sg-.05)*R*.9,np.abs(z+.12*(x*x+y*y)*R)-.055,.05)
def leaves(p):return np.minimum(np.minimum(maple(p,(-1.12,7.14,.02),.46,-.25),maple(p,(-1.82,6.55,.0),.38,.35)),maple(p,(1.84,6.62,.05),.48,-.4))
KM=[([(0,6.0,.7,.3),(0,6.4,.3,.44),(0,6.5,-.2,.4),(0,6.8,-.5,.22),(0,7.2,-.45,.035)],0),([(.42,5.95,.6,.26),(.62,6.25,.12,.4),(.74,6.3,-.38,.35),(.92,6.5,-.74,.2),(.98,6.85,-.74,.035)],1),
 ([(0,6.1,-.4,.42),(0,6.15,-1.0,.44),(0,6.35,-1.42,.25),(0,6.8,-1.55,.035)],0),([(.35,5.9,-.7,.38),(.52,5.5,-1.3,.42),(.5,5.4,-1.78,.24),(.5,5.72,-2.1,.035)],1),
 ([(0,5.6,-1.2,.42),(0,4.95,-1.58,.44),(0,4.45,-1.88,.25),(0,4.6,-2.24,.035)],0),([(.36,5.0,-1.25,.36),(.48,4.35,-1.45,.37),(.45,3.9,-1.62,.22),(.45,3.92,-1.98,.035)],1),
 ([(0,4.4,-1.35,.4),(0,3.75,-1.36,.36),(0,3.4,-1.42,.2),(0,3.3,-1.74,.03)],0)]
def surai(p):
    d=np.full(p.shape[:-1],9.);q=mir(p)
    for C,m in KM:d=smin(d,chain(q if m else p,C,18),.035)
    return d
KT=(0,4.15,-3.85)
def ujung(v,T,R):
    d=np.full(len(v),9.);q=mir(v)
    for t in T:d=np.minimum(d,np.linalg.norm(q-V(*t[:3]),axis=-1))
    return np.clip(1-d/R,0,1)
def tanduk(p):return smin(chain(p,[(0,5.72,.98,.4),(0,6.25,1.36,.32),(0,6.95,1.62,.21),(0,7.7,1.5,.045)],30),ell(p,(0,5.85,1.0),(.44,.2,.42)),.06)
def jambul(p):
    q=mir(p);d=smax(ell(p,(0,4.55,-.35),(1.84,1.78,1.3)),p[...,2]-(.2+.45*np.maximum(0,p[...,1]-5.7)),.08)
    d=smin(d,chain(p,[(0,5.98,.95,.12),(0,6.2,.62,.36),(0,6.25,.1,.44),(0,6.1,-.6,.3)],18),.05)
    d=smin(d,chain(q,[(.44,5.94,.9,.11),(.57,6.12,.58,.32),(.62,6.08,.05,.4),(.6,5.95,-.6,.3)],18),.04);d=smin(d,chain(q,[(.9,5.8,.74,.1),(1.06,5.93,.42,.28),(1.12,5.8,-.05,.36),(1.1,5.6,-.6,.3)],18),.04)
    # janggut di bawah dagu
    d=smin(d,chain(p,[(0,3.15,1.12,.3),(0,2.85,1.22,.32),(0,2.5,1.22,.04)],7),.04);d=smin(d,chain(q,[(.3,3.15,1.05,.3),(.36,2.9,1.12,.27),(.28,2.62,1.18,.05)],7),.04);d=smin(d,chain(q,[(.3,3.1,.7,.4),(1.1,3.15,.55,.42),(1.55,3.6,.1,.4)],7),.1)
    B=[(.48,4.98,.12),(.74,5.0,.2),(1.02,5.1,.2),(1.22,5.22,.13),(1.34,5.32,.04)];b=chain(q,[(x,y,zs(x,y)+.02,w) for x,y,w in B],20)
    for x,y,X,Y in((.8,5.08,.86,5.4),(1.02,5.16,1.14,5.4)):b=smin(b,cone(q,(x,y,zs(x,y)+.02),(X,Y,zs(X,Y)+.03),.15,.05),.05)
    return np.minimum(d,b)
def crest(p):
    if SP==5:
        A=(0,5.55,.92,.07)
        d=chain(p,[A,(.1,6.2,.42,.17),(.22,6.55,-.5,.2),(.18,7.08,-.98,.19),(.0,7.45,-.62,.17),(-.16,7.3,-.3,.14),(-.12,7.04,-.46,.13)],26)
        d=np.minimum(d,chain(p,[A,(-.1,6.15,.45,.12),(-.38,6.6,.0,.13),(-.62,6.86,.12,.11),(-.72,6.7,.38,.09),(-.62,6.56,.26,.09)],20))
        d=np.minimum(d,chain(p,[A,(.16,6.0,.2,.13),(.46,6.15,-.7,.18),(.72,6.6,-1.25,.13),(.74,6.98,-1.35,.03)],16))
        return np.minimum(d,chain(p,[(0,5.8,.3,.1),(.05,5.95,-.5,.14),(.08,5.95,-1.2,.13),(.1,6.3,-1.6,.03)],14))
    a=smin(cone(p,(0,5.95,-.12),(.02,6.6,-.45),.36,.31),cone(p,(.02,6.6,-.45),(.06,7.1,-.74),.31,.1),.12)
    b=cone(p,(.08,5.95,-.4),(.3,6.6,-1.28),.28,.13);c=cone(p,(.1,5.85,-.5),(.4,6.05,-1.46),.24,.11)
    return smin(smin(a,b,.05),c,.05)
def beak(p):
    if SP==8:q=p*V(.8,1,1);return smin(cone(q,(0,4.5,1.15),(0,4.42,1.6),.29,.22),cone(q,(0,4.42,1.6),(0,4.2,2.5),.2,.035),.08)
    if SP==5:q=p*V(.62,1,1);return smin(smin(cone(q,(0,4.02,1.0),(0,3.84,1.5),.31,.19),cone(q,(0,3.84,1.5),(0,3.56,1.8),.19,.02),.05),ell(q,(0,3.84,1.2),(.33,.13,.3)),.06)
    q=p*V(.74,1,1);d=smin(cone(q,(0,4.42,1.2),(0,4.3,1.6),.42,.4),cone(q,(0,4.3,1.6),(0,3.92,1.72),.4,.32),.1);return smin(d,cone(q,(0,3.92,1.72),(0,3.46,1.72),.32,.05),.12)
def jaw(p):return cone(p*V(.8,1,1),(0,4.27,1.2),(0,4.15,2.35),.17,.03) if SP==8 else ell(p,(0,3.68,1.14),(.34,.15,.36)) if SP==5 else smin(ell(p,(0,3.86,1.38),(.44,.26,.3)),cone(p,(0,3.8,1.42),(0,3.62,1.56),.24,.12),.1)
def _head4(p):
    q=mir(p)
    d=ell(p,(0,4.62,-.05),(1.78,1.62,1.74));d=smin(d,ell(p,(0,3.88,.05),(1.84 if SP==6 else 1.98,1.2,1.74)),.5)
    # moncong pendek dan lebar, seperti acuan (hanya menonjol +-0,4)
    d=smin(d,ell(p,(0,3.42,1.42),(.8,.46,.56)),.42)
    d=smin(d,ell(q,(.2,3.36,1.86),(.27,.2,.2)),.14)
    for y0,x1,y1,z1,r in((3.95,2.0,3.9,-.2,.34),(3.66,2.04,3.54,-.18,.34),(3.38,1.86,3.18,-.14,.32)) if SP==6 else ((3.98,2.2,3.92,-.1,.42),(3.68,2.12,3.5,-.08,.4)) if SP==2 else((4.3,2.24,4.16,-.12,.36),(3.98,2.38,3.76,-.1,.38),(3.62,2.2,3.36,-.06,.36)):d=smin(d,cone(q,(1.6,y0,-.02),(x1,y1,z1),r,.07),.2)
    return smin(d,ell(p,(0,3.66,2.0),(.21,.14,.12)),.04)
def bent(p):
    # telinga kanan yang terlipat ke luar
    q=(p-V(0,0,-.35))*V(1,1,1.7);return chain(q,[(1.16,5.3,0,.34),(1.22,6.0,0,.44),(1.42,6.75,0,.5),(1.9,7.1,.1,.52),(2.36,6.75,.3,.54),(2.5,6.2,.42,.3)],26)*.75
def bentc(p):q=(p-V(0,0,-.0))*V(1,1,1.3);return chain(q,[(1.2,5.75,0,.2),(1.28,6.2,.05,.27),(1.5,6.6,.1,.26),(1.8,6.7,.12,.12)],14)
def earfn(s):
    if SP==11:
        return (lambda p:chain((p-V(s*1.05,0,0))*V(s*1.15,1,.72)+V(1.05,0,0),[(1.0,5.72,-.02,.28),(1.45,6.08,.0,.28),(1.95,5.98,.08,.36),(2.32,5.5,.14,.42),(2.46,5.0,.18,.2)],16)*.75),(lambda p:np.full(p.shape[:-1],1.))
    if SP==6 and s>0:return (lambda p:smax(bent(p),-bentc(p),.07)),bentc
    N4=SP in(4,7,12);B=V(s*1.12,5.45,.05) if SP==12 else V(s*1.4,5.62,-.45) if SP==4 else V(s*1.25,5.42,-.3) if N4 else V(s*1.2,5.2,-.35);T=V(*[(s*1.86,7.6,-.45),(s*1.66,6.56,-.45),(s*1.8,7.12,-.45),0,(s*2.42,6.36,-.6),0,(s*1.95,7.95,-.5),(s*2.62,5.92,-.45),0,0,0,0,(s*1.84,6.74,-.08)][SP]);u=(T-B);L=np.linalg.norm(u);u/=L
    c=V(s*.42,0,1.);c-=c@u*u;c/=np.linalg.norm(c);b=np.cross(u,c)
    def loc(p):q=p-B;return q@u/L,q@b,q@c
    def sh(p,k=1.,cc=0.,t0=-.14,t1=1.):
        t,x,z=loc(p);tt=np.clip((t-t0)/(t1-t0),0,.9999);w=(np.where(tt<.4,.9,.9*np.sqrt(np.maximum(0,1-np.maximum(0,(tt-.4)/.6)**2.3))) if SP==1 else np.where(tt<.45,.5+.46*np.sin(tt/.45*np.pi/2),.96*np.sqrt(np.maximum(0,1-np.maximum(0,(tt-.45)/.55)**2.4))) if SP==6 else np.where(tt<.3,.78+.2*np.sin(tt/.3*np.pi/2),.98*(1-np.maximum(0,(tt-.3)/.7)**2.3)**.72) if SP==12 else np.where(tt<.3,.6+.36*np.sin(tt/.3*np.pi/2),.96*(1-np.maximum(0,(tt-.3)/.7)**1.9)))*k+.03
        dd=w*.66;f=(np.sqrt((x/w)**2+((z-cc)/dd)**2)-1)*np.minimum(w,dd)
        return np.maximum(f,np.maximum((t0-t)*L,(t-t1)*L))
    if SP==6:
        s0=sh;sh=lambda p,k=1.,cc=0.,t0=-.12,t1=1.:s0(p,k*.68,cc*.7,t0,t1)
    if N4:
        s0=sh;sh=lambda p,k=1.,cc=0.,t0=-.3,t1=1.:s0(p,k*(.44 if SP==4 else .7 if SP==12 else .5),cc*.44,t0,t1)
    cav=lambda p:sh(p,.74,.5,.1,.9)
    fl=() if N4 or SP==6 else (((.35,.45,.17),(.8,.12,.4)),((.6,.42,.15),(1.02,.16,.38)),((.12,.38,.18),(.5,.0,.45))) if SP==1 else (((.5,.55,.18),(1.05,.1,.42)),((.85,.52,.16),(1.4,.16,.4)),((.25,.45,.2),(.7,-.02,.48)))
    def f(p):
        d=smax(sh(p),-cav(p),.07)
        t,x,z=loc(p);P=np.stack([t*L,x*s,z],-1)
        for a,e in fl:d=smin(d,cone(P,a,e,.17,.04),.06)
        return d
    return f,cav
TP=np.array([(0,2.15,-2.3),(0,2.6,-3.0),(0,3.25,-3.3),(0,4.1,-3.3),(0,4.65,-3.55),(0,5.0,-4.15)]);TR=[.4,.82,1.02,.9,.6,.08]
def tail(p):
    if SP==12:
        q=p*V(.62,1,1);d=chain(q,[(0,1.05,-.95,.32),(0,1.05,-1.55,.46),(0,1.6,-2.0,.52),(0,2.5,-2.05,.55),(0,3.2,-2.3,.58),(0,3.4,-2.8,.54),(0,3.0,-3.12,.44),(0,2.78,-3.2,.26)],30)
        m=mir(p)
        for a,e in(((.4,1.6,-2.4),(.55,2.15,-2.72)),((.45,2.4,-2.5),(.6,2.95,-2.72)),((.0,2.0,-2.45),(0,2.55,-2.75))):d=smin(d,cone(m,a,e,.26,.05),.1)
        return d
    if KR:
        d=smin(cone(p,(0,2.55,-2.4),(0,3.0,-2.8),.26,.34),ell(p,(0,3.25,-3.0),(.44,.5,.5)),.15);q=mir(p)
        for C in([(0,3.2,-3.1,.42),(0,3.35,-3.55,.36),(0,3.75,-3.72,.22),(0,4.2,-3.8,.03)],[(0,3.4,-2.95,.36),(0,3.7,-3.05,.2),(0,3.95,-3.0,.03)],[(0,3.0,-3.25,.34),(0,2.85,-3.55,.18),(0,2.88,-3.85,.03)]):d=smin(d,chain(p,C,16),.05)
        return smin(d,chain(q,[(.2,3.2,-3.0,.32),(.4,3.45,-3.2,.17),(.5,3.75,-3.3,.03)],12),.05)
    if SP==11:
        d=smin(cone(p,(0,2.6,-2.45),(0,3.1,-2.8),.35,.5),ell(p,(0,3.3,-2.85),(.5,.72,.66)),.15);q=mir(p)
        for C in([(0,3.5,-2.75,.55),(0,4.05,-2.55,.42),(0,4.45,-2.72,.24),(0,4.95,-2.62,.03)],[(0,3.4,-3.1,.45),(0,3.75,-3.38,.22),(0,4.15,-3.42,.03)]):d=smin(d,chain(p,C,16),.05)
        return smin(d,chain(q,[(.2,3.3,-2.9,.36),(.38,3.75,-2.95,.2),(.42,4.2,-2.95,.03)],7),.05)
    if SP==9: # haori: kulit tipis yang melebar ke bawah, terbuka di depan
        y=p[...,1];t=np.clip((3.45-y)/2.3,0,1);R=1.12+.5*t**.8;k=np.hypot(p[...,0]/R,(p[...,2]-.02)/(R*.92));d=np.abs((k-1)*R*.92)-.075
        d=smax(d,np.abs(y-2.28)-1.12,.05);o=np.abs(p[...,0])-(.55+.22*t);return smax(d,-np.maximum(o,-p[...,2]),.05)
    if SP==3:
        q=mir(p);k=1.7;z=np.stack([q[...,0],q[...,1]*1,q[...,2]],-1);d=cone(z,(0,1.3,-1.1),(0,.42,-2.95),.3,.13)
        for x,e in((.26,(.3,.5,-2.6)),(.42,(.52,.62,-2.15))):d=smin(d,cone(z,(x*.6,1.3,-1.1),e,.26,.12),.04)
        return d
    if SP==4:
        P=[(0,1.55,-2.2),(0,1.4,-2.95),(0,1.75,-3.5),(0,2.4,-3.6),(0,2.95,-3.45)];Q=[.68,.52,.42,.32,.22];d=chain(p,[(*a,b) for a,b in zip(P,Q)],16)
        for a,e,r in(((0,1.85,-2.55),(0,2.25,-3.0),.26),((0,1.85,-2.85),(0,2.55,-3.2),.22)):d=smin(d,flat(p,a,e,r,.04,1.4),.05)
        q=mir(p);f=flat(p,(0,3.0,-3.45),(0,4.35,-3.75),.44,.04)
        for a,e,r in(((.1,3.0,-3.45),(.5,3.85,-3.5),.3),((0,2.95,-3.55),(0,3.85,-4.2),.32),((0,2.95,-3.4),(0,3.7,-3.05),.3)):f=smin(f,flat(q,a,e,r,.04),.04)
        return smin(d,f,.05)
    if SP==6:
        c=p-V(0,2.75,-3.0);n=c/np.maximum(np.linalg.norm(c,axis=-1,keepdims=True),1e-6);b=np.sin(n[...,0]*8+1)*np.sin(n[...,1]*8)*np.sin(n[...,2]*8+2)
        return smin((np.linalg.norm(c,axis=-1)-.7-.07*b)*.85,cone(p,(0,2.3,-2.4),(0,2.6,-2.8),.3,.3),.1)
    if SP==7:return smin(chain(p,[(0,2.6,-2.45,.24),(0,2.95,-2.75,.3),(0,3.3,-2.92,.27),(0,3.68,-2.9,.06)],12),smin(cone(p,(0,3.0,-2.9),(0,2.98,-3.22),.22,.05),cone(p,(0,3.25,-3.0),(0,3.35,-3.28),.2,.05),.05),.08)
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
def full(p):return np.minimum.reduce([body(p),head(p),eL(p),eR(p),np.full(p.shape[:-1],9.) if SP in(5,8) else tail(p),p[...,1]+.0])
def ao(v,n):
    o=np.zeros(len(v))
    for i,s in enumerate((.12,.28,.5,.8)):o+=np.maximum(0,s-full(v+n*s))/s*(.36,.3,.22,.18)[i]
    return np.clip(1-o,0,1)
def build(sp,name):
    global SP,KR,eL,eR,cL,cR
    KR=sp==10;SP=7 if KR else sp;BD=sp in(3,5,8,9,12);WF=wingfn if BD and sp!=12 else earfn;eL,cL=WF(-1);eR,cR=WF(1)
    parts=[]
    def add(v,n,t,w=None,m=None,a=None,x=None):
        parts.append((v,n,t,np.zeros((len(v),4)) if w is None else w,np.zeros(len(v)) if m is None else m,ao(v,n) if a is None else a,np.zeros(len(v)) if x is None else x))
    sst=lambda a,b,x:(lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
    v,n,t=poly(body,(-1.8,-.1,-3.1),(1.8,3.7,1.6),.13)
    W=[]
    for fr in(1,0):
        for s in(-1,1):
            up=1-(sst(.55,1.0,v[:,1]) if BD else sst(.75,1.75,v[:,1]));side=sst(-.12,.12,v[:,0]*s);W.append(up*side*((sst(-1.1,-.75,v[:,2]) if fr else 1-sst(-1.1,-.75,v[:,2])) if not BD else float(fr)))
    W=np.stack(W,-1)
    if SP==11:
        # ukiran di belakang kaki, ikut bergerak bersama kakinya
        def ukir(p):
            q=mir(p);d=np.full(p.shape[:-1],9.)
            for z in(-.42,-2.55):d=np.minimum(d,smin(smin(chain(q,[(1.12,.62,z+.05,.17),(1.18,.95,z-.02,.2),(1.18,1.25,z-.14,.14),(1.16,1.62,z-.1,.03)],8),np.linalg.norm(q-V(1.17,.72,z+.12),axis=-1)-.19,.04),cone(q,(1.17,.98,z),(1.17,1.18,z+.24),.14,.04),.04))
            return d
        v2,n2,t2=poly(ukir,(-1.5,.3,-3.),(1.5,1.8,.2),.075);W2=np.stack([((v2[:,2]>-1.5) if fr else (v2[:,2]<-1.5))*(v2[:,0]*sd>0)*1. for fr in(1,0) for sd in(-1,1)],-1)
        m=np.r_[np.zeros(len(v)),np.ones(len(v2))];v,n,t,W=np.r_[v,v2],np.r_[n,n2],np.r_[t,t2+len(v)],np.r_[W,W2];add(v,n,t,W,m)
    else:add(v,n,t,W)
    add(*poly(head,(-2.8,2.4,-2.1),(2.8,6.7,2.6),.12 if SP in(4,7) else .145))
    def kubah(c,N_,R,h,rot=0,s=1,K=6,m=16):
        N_=V(*N_);N_/=np.linalg.norm(N_);U_=np.cross(V(0,1,0),N_);U_/=np.linalg.norm(U_);W_=np.cross(N_,U_);P=[];Q=[];T=[];mm=[];xx=[]
        for i in range(K+1):
            th=i/K*1.95
            for j in range(m):
                a=j/m*2*np.pi;e=U_*np.cos(a)+W_*np.sin(a);P.append(V(*c)+e*R*np.sin(th)+N_*h*np.cos(th));Q.append(e*np.sin(th)/R+N_*np.cos(th)/h);k=min(1,i/K*1.95/1.57);b=a*s+rot;mm.append(.5+.49*k*np.cos(b));xx.append(.5+.49*k*np.sin(b))
        for i in range(K):
            for j in range(m):a,b,c_,d=i*m+j,(i+1)*m+j,(i+1)*m+(j+1)%m,i*m+(j+1)%m;T+=[(a,b,c_),(a,c_,d)]
        P,Q,T=map(np.array,(P,Q,T));Q/=np.linalg.norm(Q,axis=1,keepdims=True)
        if (np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])*Q[T[:,0]]).sum()<0:T=T[:,::-1]
        return P,Q,T,np.array(mm),np.array(xx)
    def ribbon(C,k=22,m=12,up=(0,1,0),th=.1,cup=.18):
        K=curve(C,k);u=np.linspace(0,1,k);D=np.gradient(K[:,:3],axis=0);D/=np.linalg.norm(D,axis=1,keepdims=True);W=np.cross(D,V(*up));W/=np.linalg.norm(W,axis=1,keepdims=True);U=np.cross(W,D);P=[];N=[];T=[];mm=[];xx=[]
        for i in range(k):
            w=K[i,3];h=th*(1-.4*u[i])*min(1,w/.12)
            for j in range(m):a=j/m*2*np.pi;P.append(K[i,:3]+W[i]*w*np.cos(a)+U[i]*(h*np.sin(a)-cup*w*np.cos(a)**2));N.append(W[i]*np.cos(a)*h+U[i]*np.sin(a)*w);mm.append(u[i]);xx.append(.5+.5*np.cos(a))
        for i in range(k-1):
            for j in range(m):a,b,c,d=i*m+j,(i+1)*m+j,(i+1)*m+(j+1)%m,i*m+(j+1)%m;T+=[(a,b,c),(a,c,d)]
        P,N,T=map(np.array,(P,N,T));N/=np.linalg.norm(N,axis=1,keepdims=True)
        if (np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])*N[T[:,0]]).sum()<0:T=T[:,::-1]
        return P,N,T,np.array(mm),np.array(xx)
    def join(A):
        of=np.cumsum([0]+[len(x[0]) for x in A]);return [np.concatenate([x[i] for x in A]) for i in(0,1)]+[np.concatenate([x[2]+of[i] for i,x in enumerate(A)])]+[np.concatenate([x[i] for x in A]) for i in(3,4)]
    def bulu(a,b,w,black,up,bow=0,k=11,m=8,cup=.18):
        # satu helai: pangkal a, ujung b, lebar w; ujung membulat runcing
        a,b,U=V(*a),V(*b),V(*up);c=[(0,.55),(.25,.85),(.55,1.),(.78,.93),(.92,.6),(1.,.06)];C=[(*(a+(b-a)*t+U*bow*np.sin(t*np.pi)),w*q) for t,q in c];x=ribbon(C,k,m,up,.07,cup);return x[0],x[1],x[2],x[3]*.45+(.5 if black else 0),x[4]
    def tube(A,B_,ra,rb_,g,m=5):
        A,B_=V(*A),V(*B_);D=B_-A;D=D/np.linalg.norm(D);n1=np.cross(D,V(.3,.2,1));n1/=np.linalg.norm(n1);n2=np.cross(D,n1);P=[];N=[];T=[]
        for t,rr in((0,ra),(.75,(ra+rb_)/2+.004),(1,rb_*.3)):
            for j in range(m):w=j/m*2*np.pi;q=n1*np.cos(w)+n2*np.sin(w);P.append(A+(B_-A)*t+q*rr);N.append(q)
        for i in range(2):
            for j in range(m):a,b,c,d=i*m+j,(i+1)*m+j,(i+1)*m+(j+1)%m,i*m+(j+1)%m;T+=[(a,b,c),(a,c,d)]
        P,N,T=map(np.array,(P,N,T))
        if (np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])*N[T[:,0]]).sum()<0:T=T[:,::-1]
        return P,N,T,np.full(len(P),g),np.zeros(len(P))
    def put(A,s=1,a=None):
        v,n,t,m,x=join(A)
        if s<0:v=v*V(-1,1,1);n=n*V(-1,1,1);t=t[:,::-1]
        add(v,n,t,m=m,x=x,a=np.clip(.82+.12*n[:,1]+.1*n[:,2],0,1) if a is None else a)
    def lengan(s):
        if s<0:
            H=V(-2.05,2.75,.62);S_=lambda p:smin(cone(p,(-1.02,2.95,.0),(-1.75,2.2,.2),.34,.48),cone(p,(-1.75,2.2,.2),(-1.98,2.36,.42),.48,.42),.15)
            def T_(p):
                d=smin(cone(p,(-1.8,2.2,.25),H,.2,.26),np.linalg.norm(p-H,axis=-1)-.3,.1)
                for h in(-.2,.02,.24):d=smin(d,cone(p,H+V(.05,h,.2),H+V(.25,h+.03,.1),.13,.12),.04)
                return d
            lo,hi=(-2.7,1.4,-.7),(-.5,3.5,1.3)
        else:
            S_=lambda p:cone(p,(1.05,2.95,.0),(1.78,2.12,.08),.34,.47)
            def T_(p):
                d=cone(p,(1.7,2.2,.08),(2.0,1.6,.14),.22,.24)
                for x,z in((1.86,.34),(2.08,.26),(2.2,.06)):d=smin(d,cone(p,(2.0,1.58,.14),(x,1.28,z),.14,.13),.05)
                return d
            lo,hi=(.5,1.,-.7),(2.8,3.5,.9)
        g=lambda p:np.minimum(smax(S_(p),-(p@(V(-.75,.0,.35) if s<0 else V(.62,-.78,.05))-(0 if s<0 else -9)),.01) if 0 else S_(p),T_(p))
        v,n,t=poly(g,lo,hi,.08);add(v,n,t,m=(T_(v)<S_(v)).astype(float))
    def selaput(s,op):
        # lengan + selaput terbang. op: terentang
        if op:H=(2.12,3.5,.16);A=[(.8,2.85,.02,.4),(1.45,3.15,.06,.32),(1.95,3.42,.12,.24)];PL=[(.7,3.0),(2.02,3.42),(1.84,2.75),(1.62,1.95),(1.42,1.25),(1.1,.7),(.7,.9)];n0=1;n1=5
        else:H=(1.92,1.92,.24);A=[(.82,2.8,.0,.42),(1.35,2.42,.08,.4),(1.78,2.02,.18,.28)];PL=[(.9,2.5),(1.82,1.95),(1.72,1.5),(1.5,1.0),(1.22,.72),(.9,.9)];n0=1;n1=4
        PL=np.array(PL)
        def pd(p):
            x,y=p[...,0],p[...,1];d=np.full(x.shape,9.);o=np.full(x.shape,9.);sg=np.ones(x.shape)
            for i in range(len(PL)):
                a,b=PL[i],PL[(i+1)%len(PL)];ex,ey=b-a;wx,wy=x-a[0],y-a[1];t=np.clip((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1);l=np.hypot(wx-ex*t,wy-ey*t);d=np.minimum(d,l)
                if n0<=i<n1:o=np.minimum(o,l)
                c1=y>=a[1];c2=y<b[1];c3=ex*wy>ey*wx;sg=np.where((c1&c2&c3)|(~c1&~c2&~c3),-sg,sg)
            return d*sg,o
        zz=lambda p:p[...,2]-(-.02+.06*p[...,0])
        L_=lambda p:chain(p,A,22);T_=lambda p:np.minimum.reduce([ell(p,H,(.24,.22,.22))]+[cone(p,H,(H[0]+a,H[1]+b,H[2]+c),.13,.085) for a,b,c in(((.1,.3,.05),(.27,.2,.08),(.32,.02,.1),(-.08,.26,.12)) if op else ((.26,-.16,.02),(.16,-.26,.1),(.3,-.02,.1),(.02,-.24,.14)))])
        M_=lambda p:smax(pd(p)[0],np.abs(zz(p))-.05,.04);R_=lambda p:np.maximum(np.hypot(pd(p)[1],zz(p))-.1,0*zz(p)-9)
        g=lambda p:np.minimum(smin(L_(p),np.minimum(M_(p),R_(p)),.05),T_(p));v,n,t=poly(g,(.4,.3,-.7),(2.8,4.2,.9),.055)
        t_,l_,m_,r_=T_(v),L_(v),M_(v),R_(v);m=np.where(t_<np.minimum(l_,np.minimum(m_,r_)),.5,np.where(r_<l_,np.clip(.5+(m_-r_)/.08,0,1),0.));x=((np.minimum(m_,r_)<l_)&(t_>=np.minimum(l_,np.minimum(m_,r_))))*1.
        if s<0:v=v*V(-1,1,1);n=n*V(-1,1,1);t=t[:,::-1]
        add(v,n,t,m=m,x=x,a=np.clip(.86+.14*n[:,1],0,1))
    def wisteria():
        A=[];K=curve([(.98,5.82,1.2),(1.35,5.6,1.12),(1.68,5.2,.98),(1.86,4.7,.86),(1.92,4.15,.8)],14)
        def off(c):
            c=V(*c)
            for _ in range(6):c=c+grad(head,c[None])[0]*max(0,.12-head(c[None])[0])
            return c
        K=np.array([off(c) for c in K])
        for i in range(13):
            x=tube(K[i],K[i+1]+(K[i+1]-K[i])*.2,.05,.05,.5,6);A.append((x[0],x[1],x[2],np.full(len(x[0]),.5),x[4]))
        def kel(c,d,l,w,g):
            d=V(*d)/np.linalg.norm(d);q=lambda p:cone(p,c,c+d*l,w*.55,w) if g else cone(p,c,c+d*l,w,w*.4);v,n,t=poly(q,c-l-w-.05,c+l+w+.05,.065);A.append((v,n,t,np.full(len(v),g),np.zeros(len(v))))
        kel(K[0],(-.75,.35,.25),.3,.12,0.)
        for i in range(1,13,2):
            N_=grad(head,K[i][None])[0];D=K[min(i+1,13)]-K[i-1];D/=np.linalg.norm(D);S_=np.cross(N_,D);w=.2*(1-.045*i)
            for sd in(1,-1):kel(K[i]+N_*.06+D*.06*(sd>0)+S_*sd*.07,S_*sd*.85+D*.75+N_*.2,.2*(1-.03*i),w,1.)
        kel(K[13],(0,-1,.05),.16,.09,1.);x=join(A);add(x[0],x[1],x[2],m=x[3],x=x[4],a=np.ones(len(x[0])))
    def payung():
        A=[];NR=20;hub=lambda t:-.95*t**1.12
        for sd in(1,-1):
            K=7;M_=NR*4;P=[];N=[];T=[];mm=[]
            for i in range(K):
                t=i/(K-1)
                for j in range(M_):
                    w=j/M_*2*np.pi;q=(j%4)/4;sag=-.09*t*np.sin(q*np.pi)**1;rr=2.62*t*(1-.02*np.sin(q*np.pi));P.append((rr*np.cos(w),hub(t)+sag-(0 if sd>0 else .03),rr*np.sin(w)));mm.append(t)
            for i in range(K-1):
                for j in range(M_):a,b,c,d=i*M_+j,(i+1)*M_+j,(i+1)*M_+(j+1)%M_,i*M_+(j+1)%M_;T+=[(a,b,c),(a,c,d)]
            P,T=np.array(P),np.array(T);fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
            if (fn[:,1].sum())*sd<0:T=T[:,::-1];fn=-fn
            N=np.zeros_like(P)
            for k in range(3):np.add.at(N,T[:,k],fn)
            N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9);A.append((P,N,T,np.array(mm),np.zeros(len(P))))
        for i in range(NR):
            w=i/NR*2*np.pi;c,z=np.cos(w),np.sin(w);at_=lambda t,dy:(2.62*t*c,hub(t)+dy,2.62*t*z)
            x=tube(at_(.05,.0),at_(1.05,.0),.045,.05,1);A.append((x[0],x[1],x[2],np.full(len(x[0]),1.),np.ones(len(x[0]))))
            x=tube((.08*c,-1.45,.08*z),at_(.46,-.05),.032,.035,1,4);A.append((x[0],x[1],x[2],np.full(len(x[0]),.4),np.ones(len(x[0]))))
        v,n,t=poly(lambda p:cone(p,(0,.12,0),(0,-6.0,0),.085,.085),(-.2,-6.2,-.2),(.2,.3,.2),.06);A.append((v,n,t,np.zeros(len(v)),np.ones(len(v))))
        v,n,t=poly(lambda p:np.minimum(cone(p,(0,.0,0),(0,.22,0),.2,.15),cone(p,(0,-1.4,0),(0,-1.62,0),.17,.13)),(-.4,-2,-.4),(.4,.6,.4),.07);A.append((v,n,t,np.zeros(len(v)),np.full(len(v),.5)))
        x=join(A);add(x[0],x[1],x[2],m=x[3],x=x[4],a=np.clip(.86+.14*x[1][:,1],0,1))
    def wing8(s,op):
        A=[]
        if not op: # terlipat, bidang tegak: tebal ke arah x
            up=(1,.12,.1)
            for i,(y0,z0,y,z,w) in enumerate(((1.95,-.55,1.32,-1.45,.17),(2.0,-.6,1.36,-1.72,.17),(2.1,-.65,1.46,-1.94,.17),(2.2,-.7,1.6,-2.08,.16),(2.3,-.75,1.78,-2.14,.15))):A.append(bulu((.86-.012*i,y0,z0),(.84-.05*i,y,z),w,1,up,.05))
            for i,(y0,z0,y,z,w) in enumerate(((2.0,-.2,1.45,-.62,.2),(2.0,-.35,1.5,-.95,.2),(2.1,-.45,1.62,-1.22,.2),(2.2,-.5,1.78,-1.42,.19),(2.35,-.55,1.98,-1.52,.18))):A.append(bulu((.95,y0,z0),(.96-.02*i,y,z),w,0,up,.07))
            for i,(y0,z0,y,z,w) in enumerate(((2.35,-.05,1.78,-.3,.2),(2.35,-.2,1.82,-.62,.2),(2.4,-.3,1.95,-.9,.2),(2.5,-.35,2.12,-1.1,.19),(2.62,-.4,2.32,-1.16,.18))):A.append(bulu((1.0,y0,z0),(1.03-.02*i,y,z),w,0,up,.06))
            for i,(y0,z0,y,z,w) in enumerate(((2.7,-.02,2.14,-.12,.2),(2.7,-.12,2.2,-.42,.2),(2.75,-.2,2.36,-.66,.2),(2.8,-.25,2.56,-.8,.18))):A.append(bulu((.97,y0,z0),(1.07-.02*i,y,z),w,0,up,.05))
            v,n,t=poly(eR,(.5,1.5,-1.3),(1.3,3.1,.3),.07);A.append((v,n,t,np.zeros(len(v)),np.full(len(v),.5)))
        else: # terbuka ke samping, tebal ke arah z
            up=(0,.05,1);tips=((3.2,4.9),(3.42,4.42),(3.4,3.92),(3.24,3.44),(2.96,3.02),(2.6,2.68),(2.2,2.42),(1.78,2.22));n=len(tips)
            for i,(x,y) in enumerate(tips):
                e=i/(n-1);A.append(bulu((2.0-1.0*e,3.85-1.0*e,-.2-.015*i),(x,y,-.3-.02*i),.21,1,up,.04))
            for i in range(7):
                e=i/6;A.append(bulu((1.75-.85*e,3.75-.9*e,-.12-.01*i),(2.62-1.12*e,4.36-1.92*e+.0*i,-.14-.012*i),.2,0,up,.05))
            for i in range(6):
                e=i/5;A.append(bulu((1.45-.65*e,3.6-.75*e,-.06-.008*i),(2.2-.95*e,4.02-1.4*e,-.05-.01*i),.2,0,up,.05))
            for i in range(5):
                e=i/4;A.append(bulu((1.1-.4*e,3.35-.5*e,-.02-.008*i),(1.78-.72*e,3.68-1.0*e,.02-.01*i),.2,0,up,.05))
            v,n_,t=poly(lambda p:cone(p*V(1,1,1.3),(.6,2.85,-.16),(1.95,3.98,-.2),.3,.12),(.1,2.3,-.7),(2.3,4.4,.4),.09);A.append((v,n_,t,np.zeros(len(v)),np.full(len(v),.5)))
        put(A,s)
    for f,c in((eL,cL),(eR,cR)):
        if SP==9:lengan(-1 if f is eL else 1);continue
        if SP==12:selaput(-1 if f is eL else 1,0);continue
        if SP==8:wing8(-1 if f is eL else 1,0);continue
        if BD:
            add(*poly(f,(-1.8,.6,-2.6) if f is eL else (.4 if SP==8 else .8,.6,-2.6),(-.4 if SP==8 else -.8,3.3,.6) if f is eL else (1.8,3.3,.6),.075));continue
        lo=(-2.9,4.7,-1.5) if f is eL else (.0,4.7,-1.5);v,n,t=poly(f,(lo[0],4.4,-1.5) if SP in(7,11) else lo if SP!=6 else (lo[0]-.2*(f is eL),4.7,-1.5),(lo[0]+(3.4 if SP==6 else 2.9),8.3 if SP==6 else 7.9,1.1),.07 if SP in(4,7) else .1 if SP==6 else .11);add(v,n,t,m=np.clip(1-np.abs(c(v))/.16,0,1),x=np.clip(-c(v)/.2,0,1))
    if SP==8:
        A=[]
        for x,y,z,w,l in((0,1.12,-2.35,.24,0),(.26,1.2,-2.32,.22,0),(.5,1.36,-2.22,.21,0),(.7,1.58,-2.05,.19,0),(.13,1.45,-2.6,.22,1),(.4,1.6,-2.5,.21,1),(.62,1.86,-2.3,.18,1),(.0,1.85,-2.78,.22,2),(.26,1.98,-2.7,.2,2),(.48,2.2,-2.5,.17,2),(.12,2.36,-2.72,.17,3)):
            for sd in((1,) if x==0 else(1,-1)):
                h=2.3+.17*l;A.append((lambda q:(q[0],q[1],q[2],q[3]*.45+.5,q[4]))(ribbon([(x*sd*.25,2.05+.07*l,-1.35,w*.5),(x*sd*.55,h,-1.75-.06*l,w*.85),(x*sd*.85,h-.02+.1*(y-1.1),z*.72-.6,w),(x*sd,(h+y)/2+.1,z-.06,w*.95),(x*sd*1.02,y,z+.05,.02)],13,8,(0,1,0),.08,.2)))
        put(A)
    elif SP==5:
        A=[]
        for x0,x1,x2,y2,z2 in((0,0,0,.1,-3.15),(.16,.6,1.1,.16,-3.0),(-.16,-.6,-1.1,.16,-3.0),(.3,1.05,1.95,.3,-2.55),(-.3,-1.05,-1.95,.3,-2.55)):
            A.append(ribbon([(x0,1.55,-.9,.17),(x0+(x1-x0)*.5,1.2,-1.4,.24),(x1,.8,-1.95,.3),(x1+(x2-x1)*.62,y2+.34,z2+.5,.36),(x1+(x2-x1)*.92,y2+.06,z2+.1,.24),(x2,y2-.04,z2,.02)]))
        of=np.cumsum([0]+[len(x[0]) for x in A]);v,n=[np.concatenate([x[i] for x in A]) for i in(0,1)];add(v,n,np.concatenate([x[2]+of[i] for i,x in enumerate(A)]),m=np.concatenate([x[3] for x in A]),x=np.concatenate([x[4] for x in A]),a=np.clip(.75+.25*n[:,1],0,1))
    elif SP==12:
        v,n,t=poly(tail,(-1.3,.4,-3.9),(1.3,4.3,-.6),.1);add(v,n,t,m=np.clip(1.6-np.linalg.norm((v-V(0,3.0,-3.15))*V(.8,1,1),axis=1),0,1))
    elif SP==11:
        v,n,t=poly(tail,(-.9,1.9,-4.),(.9,5.2,-1.9),.09);A=[(v,n,t,np.ones(len(v)),np.ones(len(v)))]+[kubah((sd*.4,3.3,-2.85),(sd,.05,-.1),.46,.27,2.2,sd) for sd in(-1,1)]
        x=join(A);add(x[0],x[1],x[2],m=x[3],x=x[4])
    elif KR:
        v,n,t=poly(tail,(-.9,1.9,-4.4),(.9,4.6,-1.9),.08);add(v,n,t,m=ujung(v,[(0,4.2,-3.8),(0,3.95,-3.0),(0,2.88,-3.85)],.62))
    else:
      add(*poly(tail,(-2.,.9,-1.9),(2.,3.6,1.9),.085)) if SP==9 else add(*poly(tail,(-1.,.0,-3.3),(1.,1.9,-.6),.09)) if SP==3 else add(*poly(tail,(-.9,.6,-4.5),(.9,4.6,-1.6),.09)) if SP in(4,7) else add(*poly(tail,(-1.4,1.6,-5.),(1.4,5.4,-1.8),.14))
    def grid(fn,U,W_):
        u,w=np.meshgrid(np.arange(U),np.arange(W_),indexing='ij');P=fn(u/U*2*np.pi,w/W_*2*np.pi).reshape(-1,3);T=[]
        for i in range(U):
            for j in range(W_):a,b,c,d=i*W_+j,((i+1)%U)*W_+j,((i+1)%U)*W_+(j+1)%W_,i*W_+(j+1)%W_;T+=[(a,b,c),(a,c,d)]
        T=np.array(T);fnm=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);n=np.zeros_like(P)
        for k in range(3):np.add.at(n,T[:,k],fnm)
        return P,n/np.linalg.norm(n,axis=-1,keepdims=True),T
    def rope(a,b):
        dy=(.56 if SP==9 else .3 if SP==8 else .28) if BD else .5 if SP==7 else 0;q0=.14 if SP in(8,9) else .185 if BD else .16 if SP==7 else .235;r=q0*(1+.2*np.cos(2*b+16*a));R=((1.2 if SP==9 else .76 if SP==8 else 1.05 if SP==5 else 1.04 if SP==12 else 1.18) if BD else 1.0 if SP==7 else 1.24)+r*np.cos(b);return np.stack([R*np.sin(a),2.68+dy-(.27 if SP==8 else .08 if SP==9 else .2)*np.cos(a)+r*np.sin(b),(.24 if SP==8 else .06 if SP==9 else -.08)+R*np.cos(a)*1.02],-1)
    if SP!=4:
        P,N,T=grid(rope,144,14);
        if (N[0]*(P[0]-V(0,2.45,1.02))).sum()<0:N=-N;T=T[:,::-1]
        _a,_b=[g.reshape(-1) for g in np.meshgrid(np.arange(144)/144*2*np.pi,np.arange(14)/14*2*np.pi,indexing='ij')];add(P,N,T,m=.5+.5*np.cos(_b+8*_a),a=np.clip(.55+.35*np.cos(2*_b+16*_a)+.15*N[:,1],0,1))
        BC=V(0,2.72,1.42) if SP==9 else V(0,2.3,1.16) if SP==8 else V(0,2.5,1.24) if SP==7 else V(0,2.44,1.2) if SP==5 else V(0,2.42,1.14) if SP==12 else V(0,2.42,1.32) if SP==3 else V(0,1.98,1.5);f=lambda p:np.minimum(np.minimum(np.linalg.norm(p-BC,axis=-1)-.36,ell(p,BC,(.41,.06,.41))),cone(p,BC+V(0,.3,0),BC+V(0,.46,-.04),.07,.07));v,n,t=poly(f,BC-.55,BC+.65,.05);add(v,n,t,a=np.clip(.8+.3*n[:,1],0,1))
    else:
        add(*poly(ridge,(-.7,1.5,-3.),(.7,3.7,-.2),.08))
        v,n,t=poly(lambda p:np.linalg.norm(p,axis=-1)-.5,(-.6,)*3,(.6,)*3,.1);add(v,n,t,a=np.ones(len(v)))
        v,n,t=poly(gold,(-2.6,2.8,-2.6),(2.6,8.,2.4),.085);A=[(v,n,t,ao(v,n))]
        C=np.array([(.6,4.12,zs(.6,4.12)-.05),(.95,4.06,1.86),(1.4,3.78,1.78),(1.85,3.68,1.6),(2.16,3.86,1.5),(2.2,4.2,1.46)])
        for sd in(-1,1):
            k=28;u=np.linspace(0,1,k);K=curve(C,k)*V(sd,1,1);D=np.gradient(K,axis=0);D/=np.linalg.norm(D,axis=1,keepdims=True);N1=np.cross(D,V(0,0,1));N1/=np.linalg.norm(N1,axis=1,keepdims=True);N2=np.cross(D,N1);P=[];Nn=[];Tt=[];m=8
            for i,e in enumerate(u):
                for j in range(m):w=j/m*2*np.pi;nn=N1[i]*np.cos(w)+N2[i]*np.sin(w);P.append(K[i]+nn*(.085*(1-.55*e)*(1 if e<1 else .1)));Nn.append(nn)
            for i in range(k-1):
                for j in range(m):a,b,c,d=i*m+j,(i+1)*m+j,(i+1)*m+(j+1)%m,i*m+(j+1)%m;Tt+=[(a,b,c),(a,c,d)]
            P,Nn,Tt=map(np.array,(P,Nn,Tt))
            if (np.cross(P[Tt[:,1]]-P[Tt[:,0]],P[Tt[:,2]]-P[Tt[:,0]])*Nn[Tt[:,0]]).sum()<0:Tt=Tt[:,::-1]
            A.append((P,Nn,Tt,np.full(len(P),.95)))
        of=np.cumsum([0]+[len(x[0]) for x in A]);add(np.concatenate([x[0] for x in A]),np.concatenate([x[1] for x in A]),np.concatenate([x[2]+of[i] for i,x in enumerate(A)]),a=np.concatenate([x[3] for x in A]))
    if SP==9:payung()
    elif SP==12:
        wisteria();selaput(-1,1);selaput(1,1)
        for f,c,l in((eL,cL,-2.8),(eR,cR,.2)):v,n,t=poly(f,(l,4.6,-1.2),(l+2.6,7.4,1.3),.08);add(v,n,t,m=np.clip(1-np.abs(c(v))/.16,0,1),x=np.clip(-c(v)/.2,0,1))
    elif SP==8:
        A=[tube((.72,5.72,.5),(1.3,6.2,.35),.085,.06,0,7),tube((1.02,5.97,.42),(1.5,5.96,.4),.05,.04,0,6)]
        for c,d in(((1.3,6.2,.35),(.35,1,-.05)),((1.05,6.05,.42),(-.55,.85,.15)),((1.48,5.95,.4),(1,-.05,.1))):
            d=V(*d)/np.linalg.norm(d);e1=np.cross(d,V(0,0,1));e1/=np.linalg.norm(e1);e2=np.cross(d,e1)
            for i in range(17):
                th=.0 if i==0 else .5 if i<7 else 1.05;w=i*2*np.pi/(6 if i<7 else 10)+.3*(i>6);D=d*np.cos(th)+(e1*np.cos(w)+e2*np.sin(w))*np.sin(th);A.append(tube(c,V(*c)+D*(.5 if i<7 else .42),.03,.042,1))
        put(A);add(*poly(beak,(-.6,3.9,.6),(.6,5.,2.7),.06));add(*poly(jaw,(-.5,3.8,.8),(.5,4.6,2.6),.06));wing8(-1,1);wing8(1,1)
    elif BD:
        add(*(poly(crest,(-1.,5.3,-1.9),(1.,7.8,1.2),.05) if SP==5 else poly(crest,(-.5,5.4,-1.8),(.6,7.4,.4),.08)));add(*poly(beak,(-.7,3.2,.6),(.7,5.,2.3),.08));add(*poly(jaw,(-.6,3.3,.9),(.6,4.3,1.9),.08))
    if KR:
        add(*poly(tanduk,(-.7,5.3,.3),(.7,8.,2.1),.06));v,n,t=poly(surai,(-1.4,2.9,-2.5),(1.4,7.5,1.2),.085);add(v,n,t,m=ujung(v,[C[-1] for C,_ in KM],.6))
    elif SP==11:
        v,n,t=poly(jambul,(-2.2,2.3,-1.9),(2.2,6.9,1.9),.095);A=[(v,n,t,np.ones(len(v)),np.ones(len(v)))];O=V(0,4.45,-.35)
        for x,y,z,R in((1.68,5.12,.28,.36),(1.84,4.5,.36,.4),(1.84,3.82,.4,.42),(1.56,3.2,.6,.42),(.95,2.92,.92,.36)):
            for sd in(1,-1):A.append(kubah((x*sd,y,z),((x-.2)*sd,(y-4.4)*.5,.75+.6*(y<3.5)),R,.3,.6,sd))
        for i,(y,rg) in enumerate(((5.72,.34),(5.12,.4),(4.45,.42),(3.78,.42),(3.2,.38))):
            k=np.sqrt(max(.05,1-((y-4.55)/1.78)**2));o=.5*(i%2)
            for a in(np.arange(5)+o)*36:
                if a>150:continue
                for sd in((1,) if a==0 else(1,-1)):
                    w=np.radians(180-a);D=V(np.sin(w)*sd,0,np.cos(w));c=V(D[0]*1.8*k,y,-.35+D[2]*1.26*k)
                    if c[2]>-.05:continue
                    A.append(kubah(c,D*V(1,1,1.3)+V(0,(y-4.5)*.45,0),rg,.27,1.+i,sd,5,14))
        for sd in(1,-1):A.append(kubah((.66*sd,4.98,zs(.66,4.98)+.08),(.3*sd,.1,1),.19,.16,.5,sd,4,12))
        x=join(A);add(x[0],x[1],x[2],m=x[3],x=x[4]);z=zs(0,5.36);z2=zs(0,5.6);x=kubah((0,5.38,z-.02),(0,(z-z2)/.24,1),.32,.1);add(x[0],x[1],x[2],m=x[3],x=x[4],a=np.ones(len(x[0])))
    elif SP==7:add(*poly(antler,(-2.,5.6,-.9),(2.,8.1,.6),.075));add(*poly(leaves,(-2.4,5.9,-.4),(2.5,7.8,.4),.05))
    if SP==6:
        cyl=lambda p,c,ax,R,h:smax(np.linalg.norm(np.delete(p-V(*c),ax,-1),axis=-1)-R,np.abs((p-V(*c))[...,ax])-h,.08)
        v,n,t=poly(lambda p:np.minimum(cone(p,(0,-.5,0),(0,2.7,0),.13,.13),cyl(p,(0,2.75,.1),2,.52,.8)),(-.8,-.9,-1.),(.8,3.5,1.2),.09);add(v,n,t,a=np.clip(.8+.2*n[:,1],0,1))
        v,n,t=poly(lambda p:np.minimum(smax(cyl(p,(0,.5,0),1,.82-.12*np.cos((p[...,1]-.1)*3.2),.5),-ell(p,(0,1.15,0),(.68,.42,.68)),.06),ell(p,(0,.98,0),(.6,.32,.6))),(-1.2,-.1,-1.2),(1.2,1.5,1.2),.09);add(v,n,t,a=np.clip(.75+.3*n[:,1],0,1))
    if SP==1:add(*poly(leaf,(-1.3,5.3,.1),(1.2,7.1,1.7),.06))
    out=struct.pack('<4sI',b'PET1',len(parts));tv=tt=0
    for v,n,t,w,m,a,x in parts:
        assert len(v)<65536 and np.abs(v).max()*3000<32767*1.001
        b=np.zeros(len(v),dtype=[('p','<i2',3),('w','u1',4),('n','i1',3),('a','u1'),('m','u1'),('x','u1')]);b['p']=np.round(np.clip(v*3000,-32767,32767));b['w']=np.round(w*255);b['n']=np.round(n*127);b['a']=np.round(a*255);b['m']=np.round(m*255);b['x']=np.round(x*255)
        ix=t.astype('<u2').tobytes();out+=struct.pack('<II',len(v),t.size)+b.tobytes()+ix+b'\0'*(-len(ix)%4);tv+=len(v);tt+=len(t)
    o=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','pet',name+'.bin');open(o,'wb').write(out);print(name,'titik',tv,'segitiga',tt,'bita',len(out))

for k,n in enumerate(('rubah','tanuki','kucing','parrot','naga','homura','kelinci','rusa','bangau','katak','kirin','komainu','momonga')):
    if len(sys.argv)<2 or n in sys.argv[1:]:build(k,n)
