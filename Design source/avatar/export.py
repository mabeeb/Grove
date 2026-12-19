"""Everything the live avatar needs, as one compact file. Shapes only: the skin under the clothes is never written out."""
import base64, zlib, struct
from hair import *
bpy.ops.wm.read_factory_settings(use_empty=True)
import look; 
OUT="/tmp/av/live/"; blob=bytearray(); head={"meshes":{},"states":{},"morphs":{},"lines":{}}
def put(a):
    while len(blob)%4: blob.append(0)
    o=len(blob); blob.extend(a.tobytes()); return [o,a.size,{"uint16":"H","int16":"h","uint8":"B","float32":"f","int8":"b"}[str(a.dtype)]]
R=1.8
def q(p): return np.clip(np.round(np.asarray(p)/R*32767),-32767,32767).astype(np.int16)
def yup(p): p=np.asarray(p,dtype=float).reshape(-1,3); return np.stack([p[:,0],p[:,2],-p[:,1]],1)
f=Figure("female"); V0=f.V.copy(); fit=f.fit
def keepfaces():
    out=[]; me=f.body.data; return None
# body faces, and the control points that everything else follows
neck=f.J["neck"][1]
body=[]; 
arm=np.maximum(f.armL,f.armR); knee=max(f.J["l-knee"][1],f.J["r-knee"][1]); ank=f.J["l-ankle"][1]
for fc,g in zip(f.F,f.G):
    if g!="body": continue
    c=V0[fc].mean(0)
    if c[1]>neck-.75 and abs(c[0])<1.3: ok=c[1]>neck+.05 or (abs(c[0])<.85 and c[1]>neck-.42)
    elif arm[fc].mean()>.6:
        sg=1 if c[0]>0 else -1; S=f.J[("l" if sg>0 else "r")+"-shoulder"]; E=f.J[("l" if sg>0 else "r")+"-elbow"]; ok=(c-S)@(E-S)/((E-S)@(E-S))>.3
    else: ok=ank-.6<c[1]<knee+1.1
    if ok: body.append(fc)
tights=sorted({i for fc,g in zip(f.F,f.G) if g=="helper-tights" for i in fc}); eyes={s:sorted({i for fc,g in zip(f.F,f.G) if g==f"helper-{s}-eye" for i in fc}) for s in"lr"}
bv=sorted({i for fc in body for i in fc}); ctl=bv+[i for i in tights if i not in set(bv)]+eyes["l"]+eyes["r"]; ix={o:n for n,o in enumerate(ctl)}
uvs={}; cu=[]; ci=[]
for fc in body:
    for i,u in zip(fc,UV[id(fc)]): cu.append(u); 
quads=np.array([[ix[i] for i in (fc if len(fc)==4 else fc+[fc[-1]])] for fc in body],dtype=np.uint16); U=np.array([ (UV[id(fc)] if len(fc)==4 else UV[id(fc)]+[UV[id(fc)][-1]]) for fc in body]).reshape(-1,2)
head["body"]={"n":len(bv),"quads":put(quads.ravel()),"uv":put(np.round(U*65535).astype(np.uint16).ravel()),"lips":put((f.lips[bv]*255).astype(np.uint8))}
head["eyes"]={"l":[ix[eyes["l"][0]],len(eyes["l"])],"r":[ix[eyes["r"][0]],len(eyes["r"])]}
# where the limbs end: to shade and to fold
base=V0[ctl]*.1; head["states"]["female-average"]=put(q(base).ravel())
print("control",len(ctl),"body",len(bv),"quads",len(quads))
def small(d):
    d=d*.1; m=np.abs(d).max(1)>6e-5; i=np.nonzero(m)[0].astype(np.uint16); return {"i":put(i),"d":put(np.clip(np.round(d[m]/.06*32767),-32767,32767).astype(np.int16).ravel())}
for sex in("female","male"):
    for ph in PHYS:
        if (sex,ph)==("female","average"): continue
        g=Figure(sex,ph,lite=True); head["states"][f"{sex}-{ph}"]=put(q(g.V[ctl]*.1).ravel())
BS="bodyshapes/bodyshapes-elvs-fem-"
# more shapes for a grown woman; the app offers these only from 18
for ph,bs,ex in(("hourglass","slim",[(BS+"neat-hourglass",1.3),("hip/hip-scale-horiz-incr",.2)]),("curvy","average",[(BS+"full-hourglass",1.25),("hip/hip-scale-horiz-incr",.55),("buttocks/buttocks-volume-incr",.35)]),("pear","average",[(BS+"triangle",1.3),("hip/hip-scale-horiz-incr",.75),("buttocks/buttocks-volume-incr",.4)]),("apple","full",[(BS+"apple",1.2)]),("plus","full",[(BS+"full-hourglass",1.2),("hip/hip-scale-horiz-incr",.75),("buttocks/buttocks-volume-incr",.5),("universal",0)][:3])):
    g=Figure("female",ph if ph in PHYS else bs,extra=ex,lite=True); head["states"][f"female-{ph}"]=put(q(g.V[ctl]*.1).ravel())
T={
 "face":{"round":[("head/head-round",.75),("head/head-fat-incr",.25)],"square":[("head/head-square",.7)],"long":[("head/head-rectangular",.55),("head/head-scale-vert-incr",.35)],"heart":[("head/head-invertedtriangular",.75)],"oval":[("head/head-oval",.5)],"diamond":[("head/head-diamond",.7)]},
 "chin":{"pointed":[("chin/chin-triangle",.7),("chin/chin-width-decr",.5)],"wide":[("chin/chin-width-incr",.75),("chin/chin-bones-incr",.5)],"strong":[("chin/chin-prominent-incr",.6),("chin/chin-height-incr",.45),("chin/chin-bones-incr",.35)],"short":[("chin/chin-height-decr",.7),("chin/chin-jaw-drop-decr",.5)],"dimple":[("chin/chin-cleft-incr",1.0)]},
 "nose":{"broad":[("nose/nose-width1-incr",.35),("nose/nose-width2-incr",.5),("nose/nose-width3-incr",.5),("nose/nose-volume-incr",.3)],"slim":[("nose/nose-width2-decr",.6),("nose/nose-width3-decr",.7),("nose/nose-point-width-decr",.4)],"button":[("nose/nose-scale-vert-decr",.6),("nose/nose-point-up",.5),("nose/nose-volume-incr",.25)],"long":[("nose/nose-scale-vert-incr",.6),("nose/nose-greek-incr",.3)]},
 "lips":{"full":[("mouth/mouth-upperlip-volume-incr",.7),("mouth/mouth-lowerlip-volume-incr",.7),("mouth/mouth-lowerlip-height-incr",.4),("mouth/mouth-upperlip-height-incr",.4)],"slim":[("mouth/mouth-upperlip-volume-decr",.6),("mouth/mouth-lowerlip-volume-decr",.6),("mouth/mouth-upperlip-height-decr",.4)],"wide":[("mouth/mouth-scale-horiz-incr",.7)],"small":[("mouth/mouth-scale-horiz-decr",.6)]},
 "eyes":{"big":both("eyes/*-eye-scale-incr",.4)+both("eyes/*-eye-height2-incr",.3),"narrow":both("eyes/*-eye-height2-decr",.5)+both("eyes/*-eye-height1-decr",.3),"almond":both("eyes/*-eye-corner2-up",.8)+both("eyes/*-eye-height3-decr",.3),"hooded":both("eyes/*-eye-eyefold-concave",.0)+both("eyes/*-eye-eyefold-convex",.9)+both("eyes/*-eye-eyefold-down",.5)},
 "chest":{"small":[("breast/female-young-averagemuscle-averageweight-mincup-averagefirmness",.65)],"full":[("breast/female-young-averagemuscle-averageweight-maxcup-maxfirmness",.50)],"fuller":[("breast/female-young-averagemuscle-averageweight-maxcup-maxfirmness",.85)]},
 "x":{"blink":lr("eye-*-closure",1.0),"smile":[(AF+"mouth-corner-puller",.55)]+both("cheek/*-cheek-volume-incr",.2)},
}
for g,o in T.items():
    head["morphs"][g]={}
    for n,ex in o.items():
        try: v=Figure("female","average",extra=ex,lite=True,fit=fit).V
        except FileNotFoundError as e: print("missing",g,n,e); continue
        head["morphs"][g][n]=small((v-V0)[ctl])
def evald(ob):
    dg=bpy.context.evaluated_depsgraph_get(); dg.update(); me=ob.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); return me,np.array(ob.matrix_world)
def part(name,obs,uvlay=False,ratio=None):
    P0=[];I=[];U=[];n=0
    for ob in obs if isinstance(obs,list) else [obs]:
        if ratio: m=ob.modifiers.new("dec","DECIMATE"); m.ratio=ratio
        me,mw=evald(ob); v=np.array([x.co for x in me.vertices])@mw[:3,:3].T+mw[:3,3]; tri=np.array([t.vertices for t in me.loop_triangles])
        if uvlay:
            lay=me.uv_layers[0].data; key={}; nv=[];nt=[]
            for t in me.loop_triangles:
                r=[]
                for vi,li in zip(t.vertices,t.loops):
                    uv=tuple(round(c,4) for c in lay[li].uv); k=(vi,uv)
                    if k not in key: key[k]=len(nv); nv.append(v[vi]); U.append(uv)
                    r.append(key[k])
                nt.append(r)
            v=np.array(nv); tri=np.array(nt)
        P0.append(yup(v)); I.append(tri+n); n+=len(v)
    p=np.concatenate(P0); i=np.concatenate(I); e={"p":put(q(p).ravel()),"i":put(i.astype(np.uint16 if n<65536 else np.uint32).ravel())}; assert n<65536,(name,n)
    if uvlay: e["uv"]=put(np.round(np.clip(np.array(U),0,1)*65535).astype(np.uint16).ravel())
    head["meshes"][name]=e; print(name,n,len(i))
# brows and lashes
d="/tmp/av/pp/npm/x/package/public/data/proxies/"; tex={}
for n in("001","002","004","006","008","010"):
    import os
    p=f"{d}eyebrows/eyebrow{n}/"
    if os.path.exists(p+f"eyebrow{n}.json"): part("brow"+n,f.proxy("b"+n,p+f"eyebrow{n}.json"),True); tex["brow"+n]=p+f"textures/eyebrow{n}.png"
part("lashes",f.proxy("ls",d+"eyelashes/eyelashes02/eyelashes02.json"),True); tex["lashes"]=d+"eyelashes/eyelashes02/textures/eyelashes02.png"
# clothes
hip=P(f.J["pelvis"]).z; nk=P(f.J["neck"]).z-.005; kn=P(f.J["l-knee"]).z; an=P(f.J["l-ankle"]).z
from mathutils.kdtree import KDTree
def cl(name,*a,collar=None,**k):
    o=f.cloth(name,*a,**k); lp=f.loops
    # the same garment as a single layer, to know where its edges end up
    su=o.modifiers.get("sub")
    if su: su.show_viewport=su.show_render=False
    me,_=evald(o); pts=[[me.vertices[i].co.copy() for i in l] for l in lp]
    if su: su.show_viewport=su.show_render=True; su.levels=1
    kd=KDTree(sum(len(l)*4 for l in pts)); n=0
    for l in pts:
        for i,p in enumerate(l):
            for t in range(4): kd.insert(p.lerp(l[(i+1)%len(l)],t/4),n); n+=1
    kd.balance(); part(name,o); m2,_=evald(o); v=[x.co for x in m2.vertices]; head["meshes"][name]["edge"]=put(np.array([min(255,int(kd.find(c)[2]/.08*255)) for c in v],dtype=np.uint8))
    if collar:
        top=max(pts,key=lambda l:sum(p.z for p in l)/len(l)); c=sum(top,Vector())/len(top); m=36; ring=[]
        for q in range(m+1):
            a=q/m*2*math.pi; d=Vector((math.sin(a),-math.cos(a),0)); best=max(top,key=lambda p:(Vector((p.x-c.x,p.y-c.y,0)).normalized()).dot(d)); ring.append(best.copy())
        for _ in range(6): ring=[(ring[(q-1)%m]+ring[q%m]*2+ring[(q+1)%m])/4 for q in range(m)]; ring.append(ring[0])
        lines(name+"-collar",[[(p+Vector((0,0,.001))+(c-p).normalized()*.001,collar) for p in ring]])
def lines(name,paths):
    n=[len(p) for p in paths]; a=yup([c for p in paths for c,_ in p]); r=np.array([r for p in paths for _,r in p]); head["lines"][name]={"n":put(np.array(n,dtype=np.uint16)),"p":put(q(a).ravel()),"r":put(np.clip(r/.02*65535,0,65535).astype(np.uint16))}; print(name,len(n),len(a))
import time; t0=time.time()

def suit(src,names):
    """Official MakeHuman clothes (CC0): split into separate garments, keeping their own fold maps."""
    o=f.proxy(src,f"{d}clothes/{src}/{src}.json"); me=o.data; bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); left=set(bm.faces); comps=[]
    while left:
        st=[left.pop()]; c=[]
        while st:
            x=st.pop(); c.append(x)
            for e in x.edges:
                for y in e.link_faces:
                    if y in left: left.discard(y); st.append(y)
        comps.append(c)
    info=[(len(c),sum(x.calc_center_median().z for x in c)/len(c)) for c in comps]; print(src,[(n,round(z,2)) for n,z in info])
    for name,test in names.items():
        keep={x.index for c,(n,z) in zip(comps,info) if (test(z) if test.__code__.co_argcount==1 else test(z,n)) for x in c}; b2=bm.copy(); b2.faces.ensure_lookup_table(); bmesh.ops.delete(b2,geom=[x for x in b2.faces if x.index not in keep],context='FACES'); m2=bpy.data.meshes.new(name); b2.to_mesh(m2); 
        bd={v.index for e in b2.edges if e.is_boundary for v in e.verts}; ed=[(e.verts[0].co.copy(),e.verts[1].co.copy()) for e in b2.edges if e.is_boundary]; b2.free()
        for p in m2.polygons: p.use_smooth=True
        q=f.obj(name,m2); mm=q.modifiers.new("s","SUBSURF"); mm.levels=1 if len(m2.polygons)<3000 else 0; part(name,q,True)
        kd=KDTree(len(ed)*4); k=0
        for a,b in ed:
            for t in range(4): kd.insert(a.lerp(b,t/4),k); k+=1
        kd.balance(); e=head["meshes"][name]; pos=get_p(e); e["edge"]=put(np.array([min(255,int(kd.find((x,-z,y))[2]/.08*255)) for x,y,z in pos],dtype=np.uint8))
def get_p(e): o,n,_=e["p"]; return np.frombuffer(bytes(blob[o:o+n*2]),dtype=np.int16).reshape(-1,3)/32767*R
suit("male_casualsuit06",{"tee":lambda z:z>hip+.1,"jeans":lambda z:z<=hip+.1}); suit("male_casualsuit02",{"longsleeve":lambda z:z>hip+.1})
mid=lambda z:z>hip+.05
suit("male_casualsuit03",{"shirt":mid}); suit("male_casualsuit05",{"jacket":lambda z,n:z>hip+.05 and n!=308,"jacketshirt":lambda z,n:n==308}); suit("male_elegantsuit01",{"suitjacket":lambda z,n:n>3000,"suittrousers":lambda z,n:n<3000}); suit("male_worksuit01",{"overalls":lambda z,n:n!=1048,"worktee":lambda z,n:n==1048}); suit("female_elegantsuit01",{"kneeskirt":lambda z:z<hip+.05})
# collars, from the neckline of the garment they belong to
def ring_of(name,M=64):
    e=head["meshes"][name]; pos=get_p(e); ed=np.frombuffer(bytes(blob[e["edge"][0]:e["edge"][0]+e["edge"][1]]),dtype=np.uint8); c=Vector((0,-f.J["neck"][2]*.1,0)); near=[(x,-z,y) for (x,y,z),q_ in zip(pos,ed) if q_<3 and y>nk-.09 and abs(x)<.13]; out=[]
    for k in range(M+1):
        a=k/M*2*math.pi; d=Vector((math.sin(a),math.cos(a))); best=max(near,key=lambda p:Vector((p[0]-c.x,p[1]-c.y)).normalized().dot(d)); out.append(Vector(best))   # starts at the back
    for _ in range(5): out=[(out[(i-1)%M]+out[i%M]*2+out[(i+1)%M])/4 for i in range(M)]; out.append(out[0].copy())
    return out,c
def strip(name,rows,closed,thick=.0022):
    n=len(rows[0]); vs=[p for r in rows for p in r]; fs=[[j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i] for j in range(len(rows)-1) for i in range(n-1)]; me=bpy.data.meshes.new(name); me.from_pydata(vs,[],fs); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.0002); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth=True
    o=f.obj(name,me); m=o.modifiers.new("t","SOLIDIFY"); m.thickness=thick; m.offset=0; m=o.modifiers.new("u","SUBSURF"); m.levels=1; part(name,o)
def front(k,M): return min(1,abs(k/M-.5)*2*1.0)   # 0 at the front, 1 at the back
def collar(name,of,stand,fall,gap,out=.012,M=64):
    """A folded collar: up, over, and down again; open by `gap` at the front."""
    r,c=ring_of(of,M); ks=[k for k in range(M//2+1,M+M//2)]; idx=[(k%M) for k in ks]   # from just past the front, round the back, to the front again
    prof=[(0,0),(.5,.0),(1,.001),(1.04,.004),(.75,.008),(.35,.011),(1-1-fall/stand,out)] if fall else [(0,0),(.4,0),(.8,-.001),(1,-.0015)]; rows=[]
    for h,o in prof:
        row=[]
        for k in idx:
            p=r[k]; d=Vector((p.x-c.x,p.y-c.y,0)).normalized(); fr=front(k,M); tilt=(1-fr)**3; row.append(p+Vector((0,0,h*stand*(1-.25*tilt)))+d*(o-.004*max(0,h)*(1 if not fall else 1))+Vector((0,-.012*tilt*(o/out if fall else 0),-.016*tilt*(o/out if fall else 0))))
        rows.append(row)
    s1=1 if rows[0][0].x>0 else -1
    for row in rows: row[0]=row[0]+Vector((s1*gap,0,0)); row[-1]=row[-1]-Vector((s1*gap,0,0))
    strip(name,rows,False)
collar("polocollar","tee",.026,.018,.004); collar("standcollar","longsleeve",.034,0,.003); 
def hood(name,of,M=64):
    r,c=ring_of(of,M); rows=[]; Q=14
    for j in range(Q+1):
        a=j/Q*2*math.pi; row=[]
        for k in range(M+1):
            p=r[k]; d=Vector((p.x-c.x,p.y-c.y,0)).normalized(); b=front(k%M if k<M else 0,M)**1.0; b=1 if k in(0,M) else b; w=.013+.034*b**1.6; h=.015+.030*b**1.3; ctr=p+d*(w*.75)+Vector((0,0,h*.35-.030*b**2)); ctr.y+=.018*b**3
            row.append(ctr+d*math.cos(a)*w+Vector((0,0,math.sin(a)*h*(1 if math.sin(a)>0 else 1.2+.5*b)))+Vector((0,0,.004*math.sin(k*.9)*b*(math.sin(a)>0))))
        rows.append(row)
    strip(name,rows,True,.001)
hood("hood","longsleeve"); r,c=ring_of("longsleeve"); m=32
lines("hoodstrings",[[(r[m+sg*3]+Vector((sg*(.006+.004*math.sin(t*.8)),-.016-.010*min(1,t/5)-.0012*t,-.004-.0105*t)),.0021 if t<15 else .0030) for t in range(17)] for sg in(1,-1)])
import time; t0=time.time()
wr=[("dress",dict(top=nk,bottom=hip+.10,sleeve=.34,loose=.010,soft=14,skirt=(kn-.045,.17),collar=.0038,hang=dict(v2=1,pin="top",grow=-.02,bend=.25,frames=50))),
 ("maxidress",dict(top=nk,bottom=hip+.10,sleeve=.40,loose=.011,soft=14,skirt=(an+.045,.15),collar=.0038,hang=dict(v2=1,pin="top",grow=-.02,bend=.25,frames=50))),
 ("kaftan",dict(top=nk,bottom=hip+.02,sleeve=.95,loose=.020,soft=22,skirt=(kn+.10,.045),hang=dict(v2=6,cuff=1,pin="top",grow=-.03,bend=.4,frames=45))),
 ("boubou",dict(top=nk,bottom=hip+.12,sleeve=.80,loose=.024,soft=22,bell=.17,skirt=(an+.05,.15),collar=.0045,hang=dict(v2=5,pin="top",grow=-.02,bend=.3,frames=50))),
 ("agbada",dict(top=nk-.004,bottom=hip+.16,sleeve=.93,loose=.060,soft=26,bell=.46,skirt=(kn-.17,.20),collar=.0055,hang=dict(v2=5,pin="top",grow=-.02,bend=.5,frames=45)))]
for n_,k in wr: cl(n_,k.pop("top"),k.pop("bottom"),k.pop("sleeve"),**k); print("t",n_,round(time.time()-t0))
collar("kaftancollar","kaftan",.032,0,.003)
cl("longskirt",hip+.07,hip+.0,None,.006,soft=8,skirt=(an+.05,.13),hang=dict(v2=1,pin="waist",grow=-.02,bend=.3,frames=50)); cl("widetrousers",hip+.06,an+.0,None,.010,soft=10,wide=.055,hang=dict(v2=1,pin="waist",grow=-.02,bend=.3,frames=40)); print("t",round(time.time()-t0))
for n_,z in(("leather","shoes01"),): o=f.proxy(n_,d+f"clothes/{z}/{z}.json"); o.modifiers.new("s","SUBSURF").levels=1; part(n_,o,True)
cl("leggings",hip+.06,an+.025,None,.005,soft=6); cl("capri",hip+.06,kn-.10,None,.005,soft=6)
cl("joggers",hip+.06,an+.03,None,.022,soft=20,hang=dict(pin="waist",grow=-.06,cuff=1,bend=.5,mass=.3)); cl("shorts",hip+.06,kn+.05,None,.026,soft=22); print("t",time.time()-t0)
sh6=f.proxy("sh6",d+"clothes/shoes06/shoes06.json"); sh6.modifiers.new("s","SUBSURF").levels=1; part("shoes",sh6,True)
# joints for accessories (control-space metres, y up)
def yj(n): v=f.J[n]*.1; return [round(float(c),4) for c in v]
head["joints"]={k:yj(k) for k in("neck","head","head-2","l-eye","r-eye","mouth","l-hand","r-hand","l-elbow","r-elbow","l-ankle","r-ankle","pelvis","l-shoulder","l-knee") if k in f.J}; head["hc"]=[f.hc.x,f.hc.z,-f.hc.y]
# hair as lines
def lines(name,paths):
    n=[len(p) for p in paths]; a=yup([c for p in paths for c,_ in p]); r=np.array([r for p in paths for _,r in p]); head["lines"][name]={"n":put(np.array(n,dtype=np.uint16)),"p":put(q(a).ravel()),"r":put(np.clip(r/.02*65535,0,65535).astype(np.uint16))}; print(name,len(n),len(a))
cap={}
def grab(name):
    real=Figure.tubes
    def t(s,nm,paths,res=2,bevel=1.0): cap.setdefault(name,{})[nm]=paths; return real(s,nm,paths,res,bevel)
    return t
for st in("cornrows","braids","locs","headwrap"):
    old=Figure.tubes; Figure.tubes=grab(st); STYLES[st](f); Figure.tubes=old
    for nm,p in cap[st].items(): lines(st+"-"+nm,p)
def h(az,el): 
    k=max(0,math.sin(math.radians(el+25))); return .014+.052*k*k+.011*(az>100)+.0032*math.sin(el*.42+az*.12)
part("wrapcap",shell(f,"wc",h,margin=-7,bump=.004,freq=22,sub=64))
hj=hijab(f)[0]; hj.modifiers.remove(hj.modifiers["u"]); hj.modifiers.remove(hj.modifiers["t"]); hj.modifiers["s"].iterations=3; part("hijab",hj,ratio=.6)
# the scalp: a smooth cap that ignores the ears, for short hair and afro
N=64; vs=[];idx={}
def rr(a,el):
    d=Vector((math.sin(a)*math.cos(math.radians(el)),-math.cos(a)*math.cos(math.radians(el)),math.sin(math.radians(el)))); h=f.bvh.ray_cast(f.hc+d*.4,-d)[0]; return (h-f.hc).length if h else .1
for i in range(N+1):
    el=90-i*(90+50)/N
    for j in range(2*N):
        a=math.pi*2*j/(2*N); az=math.degrees(a); az=360-az if az>180 else az; sg=1 if a<=math.pi else -1
        if 62<az<128 and el<24: k=(az-62)/66; r=min(rr(a,el),rr(sg*math.radians(62),el)*(1-k)+rr(sg*math.radians(128),el)*k+.002)
        else: r=rr(a,el)
        if r>.165 or el<f.hairline(az)-9: continue
        d=Vector((math.sin(a)*math.cos(math.radians(el)),-math.cos(a)*math.cos(math.radians(el)),math.sin(math.radians(el)))); idx[i,j]=len(vs); vs.append(f.hc+d*(r+.0004))
fs=[[idx[k] for k in((i,j),(i+1,j),(i+1,(j+1)%(2*N)),(i,(j+1)%(2*N)))] for i in range(N) for j in range(2*N) if all(k in idx for k in((i,j),(i+1,j),(i+1,(j+1)%(2*N)),(i,(j+1)%(2*N))))]
me=bpy.data.meshes.new("cap"); me.from_pydata(vs,[],fs); o=f.obj("cap",me); m=o.modifiers.new("s","SMOOTH"); m.iterations=4; part("cap",o)
# soft shade in the folds of the face, the ears and the neck
import random as rd
r=rd.Random(1); rays=[]
while len(rays)<96:
    v=Vector((r.uniform(-1,1),r.uniform(-1,1),r.uniform(-1,1)))
    if .05<v.length<1: rays.append(v.normalized())
wh,_=mesh("whole",f.V,[fc for fc,g in zip(f.F,f.G) if g=="body"],sub=0); nr={}; 
used=sorted({i for fc,g in zip(f.F,f.G) if g=="body" for i in fc}); nrm={i:v.normal.copy() for i,v in zip(used,wh.data.vertices)}; ao=[]
for i in bv:
    n=nrm[i]; p=P(f.V[i])+n*.0012; tot=hit=0
    for d in rays:
        c=d.dot(n)
        if c<=0: d=-d; c=-c
        tot+=c; h=f.bvh.ray_cast(p,d,.14); hit+=c*(1-h[3]/.14)**.5 if h[0] else 0
    ao.append(1-hit/tot)
pos={o:n for n,o in enumerate(bv)}; nb=[set() for _ in bv]
for fc in body:
    for q,i in enumerate(fc): nb[pos[i]].update((pos[fc[q-1]],pos[fc[(q+1)%len(fc)]]))
ao=[max(.22,a) for a in ao]
for _ in range(2): ao=[a*.4+.6*sum(ao[j] for j in n)/len(n) for a,n in zip(ao,nb)]
bpy.data.objects.remove(wh); head["body"]["ao"]=put((np.clip(ao,0,1)*255).astype(np.uint8)); print("ao",min(ao),sum(ao)/len(ao))
json.dump(head,open(OUT+"head.json","w"),separators=(",",":")); open(OUT+"avatar.bin","wb").write(blob); json.dump(tex,open(OUT+"tex.json","w"))
print("bytes",len(blob),"packed",len(zlib.compress(bytes(blob),9)))
