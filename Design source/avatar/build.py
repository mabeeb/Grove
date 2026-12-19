import json, random, sys, os, hashlib
sys.path.insert(0,'/tmp/av')
from lib import *
from mathutils.bvhtree import BVHTree
W=json.load(open(ROOT+"rigs/default_weights.mhw"))["weights"]
D=.1  # dm -> m
def P(v): return Vector((v[0]*D,-v[2]*D,v[1]*D))
def rot(V,w,c,axis,deg):
    R=np.array(Matrix.Rotation(math.radians(deg),3,axis)); m=w>0
    Q=(V[m]-c)@R.T+c; V[m]=V[m]*(1-w[m,None])+Q*w[m,None]
AF="expression/units/african/"
def both(n,w): return [(n.replace("*",x),w) for x in "lr"]
def lr(n,w): return [(AF+n.replace("*",x),w) for x in("left","right")]
# a relaxed, friendly face
CALM=[(f"ears/{x}-ear-shape-round",.9) for x in "lr"]+lr("eye-*-closure",.09)+lr("eyebrows-*-inner-up",.30)+[("eyebrows/eyebrows-angle-up",.0)]
FEM=CALM+both("eyes/*-eye-scale-incr",.10)+both("eyes/*-eye-height2-incr",.04)+[("mouth/mouth-upperlip-volume-incr",.45),("mouth/mouth-lowerlip-volume-incr",.40),("chin/chin-width-decr",.7),("chin/chin-bones-decr",.5),("chin/chin-jaw-drop-decr",.3),("head/head-oval",.5),("nose/nose-scale-vert-decr",.15),("nose/nose-width2-decr",.35),("nose/nose-width3-decr",.25),("eyebrows/eyebrows-trans-up",.25)]+both("cheek/*-cheek-volume-incr",.25)+both("cheek/*-cheek-bones-incr",.3)+[(AF+"mouth-corner-puller",.14)]
MAS=[(f"ears/{x}-ear-shape-round",.9) for x in "lr"]+lr("eyebrows-*-inner-up",.5)+both("eyes/*-eye-scale-incr",.06)+[("mouth/mouth-lowerlip-volume-incr",.2),("mouth/mouth-upperlip-volume-incr",.2),("eyebrows/eyebrows-trans-up",.2),("head/head-oval",.2)]+both("cheek/*-cheek-volume-incr",.15)+[(AF+"mouth-corner-puller",.10)]
def order(lp):
    e=lp[0]; a=e.verts[0]; out=[a]; cur=e.verts[1]; left=set(lp)-{e}
    while cur is not a and left:
        out.append(cur); n=next((x for x in cur.link_edges if x in left),None)
        if n is None: break
        left.discard(n); cur=n.other_vert(cur)
    return out
class Figure:
    def __init__(s,sex,phys="average",extra=(),lite=False,fit=None):
        s.sex=sex; V,F,G=figure(sex,phys); s.F=F; s.G=G
        for n,w in(FEM if sex=="female" else MAS): target(V,n,w)
        for n,w in extra: target(V,n,w)
        target(V,"expression/units/african/mouth-corner-puller",.46)
        s.J={}; js={}
        for f,g in zip(F,G):
            if g.startswith('joint'): js.setdefault(g[6:],set()).update(f)
        def joints(): s.J={k:V[list(v)].mean(0) for k,v in js.items()}
        joints()
        # the helper meshes (clothes) carry no weights: each point follows the nearest skin
        bodyset=sorted({i for f,g in zip(F,G) if g=="body" for i in f}); extra=sorted({i for f,g in zip(F,G) if g.startswith("helper-tights") for i in f})
        from mathutils.kdtree import KDTree
        kd=KDTree(len(bodyset)); [kd.insert(V[i],i) for i in bodyset]; kd.balance(); near={i:[(j,1/(d+.02)) for _,j,d in kd.find_n(V[i],4)] for i in extra}
        def wt(names):
            w=np.zeros(len(V))
            for n in names:
                for i,x in W.get(n,[]): w[i]+=x
            for i,nb in near.items(): w[i]=sum(w[j]*k for j,k in nb)/sum(k for _,k in nb)
            # a few points in the source carry no weight at all: give them what their neighbours have
            if not hasattr(s,'nb'):
                s.nb=[set() for _ in range(len(V))]
                for fc,gg in zip(F,G):
                    if gg=="body" or gg.startswith("helper-tights"):
                        for q,i in enumerate(fc): s.nb[i].update((fc[q-1],fc[(q+1)%len(fc)]))
                s.ni=[i for i,x in enumerate(s.nb) if len(x)>2]
            for _ in range(2):
                fix=[(i,np.median([w[j] for j in s.nb[i]])) for i in s.ni]
                for i,m in fix:
                    if abs(w[i]-m)>.12: w[i]=m
            return np.clip(w,0,1)
        for sd,sg in(("L",1),("R",-1)):
            l=sd.lower(); hand=["wrist."+sd]+[f"metacarpal{i}.{sd}" for i in(1,2,3,4)]+[f"finger{i}-{j}.{sd}" for i in range(1,6) for j in(1,2,3)]
            low=["lowerarm01."+sd,"lowerarm02."+sd]+hand; arm=["upperarm01."+sd,"upperarm02."+sd]+low
            wa=wt(arm); wl=wt(low); setattr(s,"arm"+sd,wa)
            rot(V,wa,s.J[l+"-shoulder"],'Z',-sg*(27 if sex=="female" else 24)); joints()
            rot(V,wl,s.J[l+"-elbow"],'X',14); joints()
            rot(V,wl,s.J[l+"-elbow"],'Z',-sg*8); joints()
            leg=["upperleg01."+sd,"upperleg02."+sd,"lowerleg01."+sd,"lowerleg02."+sd,"foot."+sd]+[f"toe{i}-{j}.{sd}" for i in range(1,6) for j in(1,2,3)]
            rot(V,wt(leg),s.J[l+"-upper-leg"],'Z',-sg*2.2); joints()
        # every figure is the same height in the picture
        body=sorted({i for f,g in zip(F,G) if g=="body" for i in f}); lo,hi=V[body][:,1].min(),V[body][:,1].max()
        if fit: hi,lo=fit
        s.fit=(hi,lo); k=17.0/(hi-lo); V[:]=V*k; V[:,1]-=lo*k; joints(); s.V=V
        if lite: return
        lips=np.zeros(len(V))
        for n in("mouth-upperlip-volume-incr","mouth-lowerlip-volume-incr"):
            T=np.zeros_like(V); target(T,"mouth/"+n); d=np.linalg.norm(T,axis=1); lips=np.maximum(lips,d/d.max())
        s.lips=np.clip(lips*1.6,0,1)
        s.root=bpy.data.objects.new(sex,None); bpy.context.collection.objects.link(s.root); s.parts={}
        neck=s.J["neck"][1]; knee=max(s.J["l-knee"][1],s.J["r-knee"][1]); ank=max(s.J["l-ankle"][1],s.J["r-ankle"][1]); arm=np.maximum(s.armL,s.armR); sh=s.J["l-shoulder"]; el=s.J["l-elbow"]
        def shown(f):
            c=V[f].mean(0)
            if c[1]>neck-.75 and abs(c[0])<1.3: return True
            if arm[f].mean()>.6:
                sg=1 if c[0]>0 else -1; S=s.J[("l" if sg>0 else "r")+"-shoulder"]; E=s.J[("l" if sg>0 else "r")+"-elbow"]; return (c-S)@(E-S)/((E-S)@(E-S))>.3
            return ank-.6<c[1]<knee+1.1
        s.full,_=mesh(sex+"whole",V,[f for f,g in zip(F,G) if g=="body"]); dg=bpy.context.evaluated_depsgraph_get(); s.bvh=BVHTree.FromObject(s.full,dg); bpy.data.objects.remove(s.full)
        s.body=s.add("body",[f for f,g in zip(F,G) if g=="body" and shown(f)],sub=1)
        a=s.body.data.color_attributes.new("lips",'FLOAT_COLOR','POINT')
        for n,i in enumerate(s.used): a.data[n].color=(s.lips[i],)*3+(1,)
        for sd in"lr":
            s.add(f"eye{sd}",[f for f,g in zip(F,G) if g==f"helper-{sd}-eye"],sub=2)
        s.hc=P((s.J["head"]+s.J["head-2"])/2)+Vector((0,-.005,0)); s.brows()
    def add(s,name,faces,sub=1):
        ob,s.used=mesh(s.sex+name,s.V,faces,sub=sub); ob.parent=s.root; s.parts[name]=ob; return ob
    def obj(s,name,me):
        ob=bpy.data.objects.new(s.sex+name,me); bpy.context.collection.objects.link(ob); ob.parent=s.root; s.parts[name]=ob; return ob
    def tubes(s,name,paths,res=2,bevel=1.0):
        cu=bpy.data.curves.new(s.sex+name,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=res; cu.use_fill_caps=True
        for pts in paths:
            sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1)
            for q,(p,r) in zip(sp.points,pts): q.co=(*p,1); q.radius=r*bevel
            sp.use_smooth=True
        return s.obj(name,cu)
    def front(s,x,z):
        h=s.bvh.ray_cast(Vector((x,-1,z)),Vector((0,1,0))); return h[0],h[1]
    def proxy(s,name,path,scale=1.0):
        j=json.load(open(path)); pts=[P(sum(w*s.V[i] for w,i in zip(ws,ix))+np.array(o)*scale) for ws,ix,o in zip(j["weights"],j["ref_vIdxs"],j["offsets"])]
        raw=j["faces"]; uv=j["uvs"][0]; k=0; F=[];U=[]
        while k<len(raw):
            t=raw[k]; k+=1; n=4 if t&1 else 3; f=raw[k:k+n]; k+=n
            if t&2: k+=1
            if t&8: U.append([(uv[2*q],uv[2*q+1]) for q in raw[k:k+n]]); k+=n
            if t&16: k+=1
            if t&32: k+=n
            if t&64: k+=1
            if t&128: k+=n
            F.append(f)
        me=bpy.data.meshes.new(name); me.from_pydata(pts,[],F); lay=me.uv_layers.new(name="uv")
        for p,u in zip(me.polygons,U):
            p.use_smooth=True
            for li,x in zip(p.loop_indices,u): lay.data[li].uv=x
        return s.obj(name,me)
    def brows(s):
        d="/tmp/av/pp/npm/x/package/public/data/proxies/"
        n="eyebrow001" if s.sex=="female" else "eyebrow002"; s.browtex=f"{d}eyebrows/{n}/textures/{n}.png"; s.proxy("brows",f"{d}eyebrows/{n}/{n}.json")
        n="eyelashes02" if s.sex=="female" else "eyelashes01"; m=n[0].upper()+n[1:] if n=="eyelashes01" else n; s.lashtex=f"{d}eyelashes/{m}/textures/{n}.png"; s.proxy("lashes",f"{d}eyelashes/{m}/{m}.json")
    def oldbrows(s):
        rnd=random.Random(3); paths=[]
        for sg,l in((1,"l"),(-1,"r")):
            e=P(s.J[l+"-eye"]); 
            for k in range(230):
                u=rnd.random(); x=sg*(.0105+.037*u); z=e.z+.0205+.0055*math.sin(min(1,u*1.35)*math.pi*.62)-.0065*max(0,u-.62)/.38+(rnd.random()-.5)*(.0062*(1-.72*u))
                a,n=s.front(x,z)
                if not a: continue
                d=Vector((sg*(.35+.9*u),0,.75-1.15*u)).normalized()*.0062; b,n2=s.front(x+d.x,z+d.z)
                if not b: continue
                paths.append([(a+n*.0002,.00035),((a+b)/2+n*.0012,.00032),(b+n2*.0006,.00008)])
        s.tubes("brows",paths,1)
    # ---- clothes, cut from the close-fitting helper mesh around the body
    def cloth(s,name,top,bottom,sleeve=None,loose=.012,legs=None,soft=12,hang=None,skirt=None,bell=0,wide=0):
        """top/bottom: heights in metres. sleeve: share of the arm kept (0 shoulder .. 1 wrist), None: no arms."""
        F=[f for f,g in zip(s.F,s.G) if g=="helper-tights"]; used=sorted({i for f in F for i in f}); ix={o:n for n,o in enumerate(used)}
        bm=bmesh.new(); arm=bm.verts.layers.float.new("arm"); vs=[bm.verts.new(P(s.V[i])) for i in used]
        for n,i in enumerate(used): vs[n][arm]=max(s.armL[i],s.armR[i])
        for f in F:
            try: bm.faces.new([vs[ix[i]] for i in f])
            except ValueError: pass
        def cut(co,no,only=None):
            fs=[f for f in bm.faces if only is None or only(f)]; geom=list({v for f in fs for v in f.verts})+list({e for f in fs for e in f.edges})+fs
            r=bmesh.ops.bisect_plane(bm,geom=geom,plane_co=co,plane_no=no,clear_outer=False,clear_inner=False)
            dead=[f for f in bm.faces if (only is None or only(f)) and (f.calc_center_median()-co).dot(no)>1e-6]
            bmesh.ops.delete(bm,geom=dead,context='FACES')
        def isarm(sg): return lambda f: f.calc_center_median().x*sg>0 and sum(v[arm] for v in f.verts)/len(f.verts)>.5
        for sg,l in((1,"l"),(-1,"r")):
            sh,el,ha=(P(s.J[l+"-"+k]) for k in("shoulder","elbow","hand"))
            if sleeve is None: continue
            if sleeve<.5: co=sh+(el-sh)*sleeve*2; no=(el-sh).normalized()
            else: co=el+(ha-el)*(sleeve-.5)*2; no=(ha-el).normalized()
            cut(co,no,isarm(sg))
        if top is not None: cut(Vector((0,0,top+.024)),Vector((0,-.48,1)).normalized(), lambda f: sum(v[arm] for v in f.verts)/len(f.verts)<.5)
        if sleeve is None: bmesh.ops.delete(bm,geom=[f for f in bm.faces if sum(v[arm] for v in f.verts)/len(f.verts)>.5],context='FACES')
        cut(Vector((0,0,bottom)),Vector((0,0,-1)), lambda f: sum(v[arm] for v in f.verts)/len(f.verts)<.5)
        bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.0004); bm.normal_update()
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        # tidy any pinholes, then remember where the edges of the garment are
        small=[e for e in bm.edges if e.is_boundary]; loops=[]; seen=set()
        for e in small:
            if e in seen: continue
            lp=[];st=[e]
            while st:
                x=st.pop()
                if x in seen: continue
                seen.add(x); lp.append(x)
                for v in x.verts: st+= [y for y in v.link_edges if y.is_boundary and y not in seen]
            loops.append(lp)
        tiny=[e for lp in loops if sum(e.calc_length() for e in lp)<.14 for e in lp]
        if tiny: bmesh.ops.holes_fill(bm,edges=tiny)
        if bell or wide:
            for sg,l in((1,"l"),(-1,"r")):
                sh,el,ha=(P(s.J[l+"-"+k]) for k in("shoulder","elbow","hand")); hp,kn,ak=(P(s.J[l+"-"+k]) for k in("upper-leg","knee","ankle"))
                for v in bm.verts:
                    if bell and v.co.x*sg>0 and v[arm]>.35:
                        q,t=min((((v.co-(p0+(p1-p0)*max(0,min(1,(v.co-p0).dot(p1-p0)/(p1-p0).length_squared)))).length,(k+max(0,min(1,(v.co-p0).dot(p1-p0)/(p1-p0).length_squared)))/2) for k,(p0,p1) in enumerate(((sh,el),(el,ha))))); ax=sh+(el-sh)*t*2 if t<.5 else el+(ha-el)*(t-.5)*2; d=v.co-ax; g=bell*max(0,t-.12)**1.2; down=Vector((0,0,-1)); v.co+=d.normalized()*g*(.55+.75*max(0,d.normalized().dot(down)))+down*g*.35
                    if wide and v.co.x*sg>0 and v.co.z<hp.z-.12:
                        t=min(1,(hp.z-.12-v.co.z)/(hp.z-ak.z-.12)); ax=kn+(ak-kn)*((kn.z-v.co.z)/(kn.z-ak.z)) if v.co.z<kn.z else hp+(kn-hp)*((hp.z-v.co.z)/(hp.z-kn.z)); d=Vector((v.co.x-ax.x,v.co.y-ax.y,0)); v.co+=d.normalized()*wide*t
        if skirt:
            hem,flare=skirt; big=[lp for lp in loops if sum(e.calc_length() for e in lp)>.5 and abs(sum(e.verts[0].co.x for e in lp)/len(lp))<.06]; lp=min(big,key=lambda l:sum(e.verts[0].co.z for e in l)/len(l)); ring=order(lp); c=sum((v.co for v in ring),Vector())/len(ring); z0=c.z; rows=max(6,int((z0-hem)/.016)); hull=[]
            if "wall" not in s.parts: s.wall()
            dg=bpy.context.evaluated_depsgraph_get(); bv=BVHTree.FromObject(s.parts["wall"],dg); ang=[math.atan2(v.co.x-c.x,v.co.y-c.y) for v in ring]; r0=[math.hypot(v.co.x-c.x,v.co.y-c.y) for v in ring]; prev=list(ring); need=list(r0)
            for j in range(1,rows+1):
                z=z0+(hem-z0)*j/rows; t=j/rows; hit=[]
                for a in ang:
                    d=Vector((math.sin(a),math.cos(a),0)); h=bv.ray_cast(Vector((c.x,c.y,z))+d*.30,-d); hit.append(min(.26,(h[0]-Vector((c.x,c.y,z))).length) if h[0] else 0)
                n=len(ang); w=max(1,n//9); hit=[max(hit[(i+k)%n]*math.cos(k/n*6.283) for k in range(-w,w+1)) for i in range(n)]
                gr=flare/max(1,sum(1 for q in range(1,rows+1) if z0+(hem-z0)*q/rows<.74)) if z<.74 else 0; need=[max(r+gr*(1+.6*math.sin(ang[i]*7+1.3)),hit[i]+.012) for i,r in enumerate(need)]; need=[(need[i-1]+need[i]*2+need[(i+1)%n])/4 for i in range(n)]
                row=[bm.verts.new(Vector((c.x+math.sin(a)*r,c.y+math.cos(a)*r,z))) for a,r in zip(ang,need)]
                for i in range(n): bm.faces.new([prev[i],prev[(i+1)%n],row[(i+1)%n],row[i]])
                prev=row
            bmesh.ops.recalc_face_normals(bm,faces=bm.faces); loops=[l for l in loops if l is not lp]; st=prev[0]; ne=[bm.edges.get([prev[i],prev[(i+1)%len(prev)]]) for i in range(len(prev))]; loops.append(ne)
        bm.verts.index_update()
        me=bpy.data.meshes.new(s.sex+name); bm.to_mesh(me); s.loops=[lp for lp in loops if sum(e.calc_length() for e in lp)>=.14]; s.loops=[[v.index for v in order(lp)] for lp in s.loops]; bm.free()
        for p in me.polygons: p.use_smooth=True
        ob=s.obj(name,me)
        m=ob.modifiers.new("soft","SMOOTH"); m.factor=.5; m.iterations=soft
        vg=ob.vertex_groups.new(name="loose"); zt=top if top is not None else 9
        for v in me.vertices: vg.add([v.index],min(1,max(.3,(zt-v.co.z)/.10)) if abs(v.co.x)<.2 else 1,'REPLACE')
        m=ob.modifiers.new("loose","DISPLACE"); m.strength=loose; m.mid_level=0; m.vertex_group="loose"
        m=ob.modifiers.new("sub","SUBSURF"); m.levels=m.render_levels=1 if hang else 2
        if hang: ob=s.hang(ob,name,top,bottom,hang)
        return ob
    def hang(s,ob,name,top,bottom,opt):
        sc=bpy.context.scene; dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); me.name=s.sex+name+"2"; bpy.data.objects.remove(ob); ob=s.obj(name,me); ob.parent=None
        key=hashlib.md5((str(opt.get("v2",""))+name+str((top,bottom,sorted(opt.items())))+str([tuple(round(x,4) for x in v.co) for v in list(me.vertices)[::7]])).encode()).hexdigest(); cache=f"/tmp/av/cache/{key}.json"
        if "wall" not in s.parts: s.wall()
        pin=ob.vertex_groups.new(name="pin"); bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); edge={v.index for e in bm.edges if e.is_boundary for v in e.verts}; bm.free()
        from mathutils.kdtree import KDTree
        low=[me.vertices[i].co for i in edge if ((abs(me.vertices[i].co.x)>.2 and me.vertices[i].co.z>.74) or opt["pin"]=="waist") and me.vertices[i].co.z<(top or 9)-.2] or [Vector((9,9,9))]; kd=KDTree(len(low)); [kd.insert(c,i) for i,c in enumerate(low)]; kd.balance()
        for v in me.vertices:
            w=0
            if opt["pin"]=="top" and v.co.z+.48*v.co.y>top+.024-.035 and abs(v.co.x)<.16: w=1
            if opt["pin"]=="waist" and v.co.z>top-.035: w=1
            if opt.get("cuff") and v.co.z<(top or 9)-.2 and (opt["pin"]=="waist" or (abs(v.co.x)>.2 and v.co.z>.74)) and kd.find(v.co)[2]<.04: w=1
            if w: pin.add([v.index],w,'REPLACE')
        c=ob.modifiers.new("cloth","CLOTH"); st=c.settings; st.quality=8; st.mass=opt.get("mass",.22); st.tension_stiffness=st.compression_stiffness=opt.get("stiff",18); st.shear_stiffness=6; st.bending_stiffness=opt.get("bend",.12); st.vertex_group_mass="pin"; st.pin_stiffness=1; st.shrink_min=opt.get("grow",-.04); st.air_damping=2
        c.collision_settings.collision_quality=3; c.collision_settings.distance_min=.003; c.point_cache.frame_start=1; c.point_cache.frame_end=opt.get("frames",45); sc.frame_start=1; sc.frame_end=c.point_cache.frame_end
        if os.path.exists(cache):
            q=json.load(open(cache)); m2=bpy.data.meshes.new(name); m2.from_pydata(q["v"],[],q["f"])
        else:
            for fr in range(1,sc.frame_end+1): sc.frame_set(fr)
            dg=bpy.context.evaluated_depsgraph_get(); m2=bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); os.makedirs("/tmp/av/cache",exist_ok=True); json.dump({"v":[list(v.co) for v in m2.vertices],"f":[list(p.vertices) for p in m2.polygons]},open(cache,"w"))
        bpy.data.objects.remove(ob); sc.frame_set(1); ob=s.obj(name,m2); bm=bmesh.new(); bm.from_mesh(m2); bm.verts.ensure_lookup_table(); left={e for e in bm.edges if e.is_boundary}; s.loops=[]
        while left:
            e=left.pop(); st=[e]; lp=[]
            while st:
                x=st.pop(); lp.append(x)
                for v in x.verts:
                    for y in v.link_edges:
                        if y in left: left.discard(y); st.append(y)
            s.loops.append([v.index for v in order(lp)])
        bm.free()
        for p in m2.polygons: p.use_smooth=True
        m=ob.modifiers.new("soft2","SMOOTH"); m.factor=.5; m.iterations=1
        return ob
    def wall(s):
        am=np.maximum(s.armL,s.armR); el=s.J["l-elbow"][1]; w,_=mesh("wall",s.V,[f for f,g in zip(s.F,s.G) if g=="body" and not(am[f].mean()>.5 and s.V[f].mean(0)[1]<s.J["l-hand"][1]+.15)],sub=0); s.parts["wall"]=w; w.modifiers.new("c","COLLISION"); w.collision.thickness_outer=.004; w.collision.cloth_friction=6; w.collision.damping=.6
    def shoes(s):
        for sd in"LR":
            l=sd.lower(); an=P(s.J[l+"-ankle"]); sg=1 if sd=="L" else -1
            fs=[f for f,g in zip(s.F,s.G) if g=="body" and all(s.V[i][1]*D<an.z+.012 and s.V[i][0]*sg>0 for i in f)]
            ob,_=mesh("sh",s.V,fs,sub=0); me=ob.data; xs=[v.co for v in me.vertices]; y0,y1=min(c.y for c in xs),max(c.y for c in xs)
            bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
            for v in bm.verts: v.co.y=v.co.y-(.012*max(0,(.5-(v.co.y-y0)/(y1-y0)))*2)
            bm.to_mesh(me); bm.free(); bpy.data.objects.remove(ob); up=s.obj("shoe"+sd,me)
            m=up.modifiers.new("d0","DISPLACE"); m.strength=.009; m.mid_level=0
            m=up.modifiers.new("r","REMESH"); m.mode='VOXEL'; m.voxel_size=.004; m.use_smooth_shade=True
            m=up.modifiers.new("s","SMOOTH"); m.iterations=26; m.factor=.5
            m=up.modifiers.new("d","DISPLACE"); m.strength=.006; m.mid_level=0
    # ---- hair
    def dirs(s,n,seed=1,margin=0):
        """Evenly spread points on the scalp: (point, normal, azimuth from the front, elevation)."""
        out=[]; g=math.pi*(3-math.sqrt(5)); r=random.Random(seed)
        for i in range(n):
            z=1-2*(i+.5)/n; a=g*i; d=Vector((math.cos(a)*math.sqrt(1-z*z),math.sin(a)*math.sqrt(1-z*z),z))
            az=abs(math.degrees(math.atan2(d.x,-d.y))); el=math.degrees(math.asin(d.z))
            if el<s.hairline(az)+margin: continue
            h=s.bvh.ray_cast(s.hc+d*.4,-d)
            if h[0] and (h[0]-s.hc).length<.16: out.append((h[0],h[1],az,el,d))
        return out
    @staticmethod
    def hairline(az): return float(np.interp(az,[0,24,40,56,70,92,112,180],[33,31.5,28,14,-5,-13,-28,-40]))
