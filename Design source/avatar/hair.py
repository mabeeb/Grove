from look import *
from mathutils import noise
def black(rough=.55,sheen=.15): return mat("hair",(.0075,.0055,.005),rough,0,.35,sheen)
def shell(f,name,height,margin=0,seed=0,bump=0,freq=60,sub=96):
    """A cap that follows the scalp: height(az,el) in metres above the skin."""
    n=sub; vs=[];keep=[];idx={}
    for i in range(n+1):
        el=90-i*(90+48)/n
        for j in range(2*n):
            a=math.pi*2*j/(2*n); d=Vector((math.sin(a)*math.cos(math.radians(el)),-math.cos(a)*math.cos(math.radians(el)),math.sin(math.radians(el))))
            az=abs(math.degrees(math.atan2(d.x,-d.y))); h=f.bvh.ray_cast(f.hc+d*.4,-d)[0]
            if h is None or (h-f.hc).length>.17: idx[i,j]=None; continue
            e=el-f.hairline(az)-margin; edge=min(1,max(0,e/9)); t=height(az,el)*math.sqrt(edge) if e>0 else -.004
            p=h+d*(t+bump*edge*noise.noise((h+Vector((seed,0,0)))*freq)); idx[i,j]=len(vs); vs.append(p); keep.append(e>-5)
    fs=[]
    for i in range(n):
        for j in range(2*n):
            q=[idx[i,j],idx[i+1,j],idx[i+1,(j+1)%(2*n)],idx[i,(j+1)%(2*n)]]
            if None in q or not all(keep[k] for k in q): continue
            fs.append(q)
    me=bpy.data.meshes.new(name); me.from_pydata(vs,[],fs); me.validate()
    for p in me.polygons: p.use_smooth=True
    return f.obj(name,me)
def curls(f,name,pts,size,seed=1,turns=1.6):
    r=random.Random(seed); paths=[]
    for p,n in pts:
        a=n.orthogonal().normalized(); a.rotate(Matrix.Rotation(r.random()*6.28,3,n)); b=n.cross(a); s=size*(.7+.6*r.random()); ph=r.random()*6.28; path=[]
        tilt=(n+a*(r.random()-.5)*.9+b*(r.random()-.5)*.9).normalized()
        for k in range(9):
            t=k/8; w=ph+t*turns*6.28; path.append((p+a*math.cos(w)*s+b*math.sin(w)*s+tilt*(t*s*1.5-s*.3),.0011*(1-.5*t)))
        paths.append(path)
    return f.tubes(name,paths,0)
def low(f):
    o=shell(f,"hair",lambda az,el:.0035,bump=.0016,freq=420,sub=170); setmat(o,black(.8,.4)); return [o]
def afro(f,size=1.0):
    def h(az,el): return size*(.062+.016*math.sin(math.radians(max(0,el)))+.008*(az>90))*min(1,max(.25,(el+42)/70))
    o=shell(f,"hair",h,bump=.011,freq=34,sub=90); setmat(o,black(.9,.35))
    r=random.Random(5); me=o.data; fs=[p for p in me.polygons]; pts=[]
    for _ in range(int(5200*size)): p=r.choice(fs); pts.append((p.center.copy(),p.normal.copy()))
    c=curls(f,"curls",pts,.0062,2); setmat(c,black(.7,.3)); return [o,c]
def puff(f):
    out=[shell(f,"hair",lambda az,el:.004,bump=.0012,freq=300,sub=150)]; setmat(out[0],black(.5,.3))
    d=Vector((0,.42,1)).normalized(); top=f.bvh.ray_cast(f.hc+d*.4,-d)[0]; R=.066; c=top+d*R*.86; r=random.Random(9); pts=[]
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=R*.93,location=c); b=bpy.context.object; b.name="puffball"; me=b.data
    b2=f.obj("puffball",me); b2.location=c; bpy.data.objects.remove(b); out.append(b2); setmat(b2,black(.9))
    for i in range(2300):
        z=r.uniform(-1,1); a=r.random()*6.28; n=Vector((math.cos(a)*math.sqrt(1-z*z),math.sin(a)*math.sqrt(1-z*z),z)); pts.append((c+n*R*(1+.08*noise.noise(n*4)),n))
    out.append(curls(f,"curls",pts,.0062,3)); setmat(out[-1],black(.7,.3))
    band=[]; u=d.orthogonal().normalized(); v=d.cross(u); q=top+d*.003
    band.append([(q+(u*math.cos(t/24*6.283)+v*math.sin(t/24*6.283))*.027,.0062) for t in range(25)]); o=f.tubes("band",band,3); setmat(o,mat("band",lin("#F97316"),.5)); out.append(o); return out
def strands(f,count,length,radius,seed,wobble,plait):
    """Braids and locs: each starts on the scalp, bends down, and is pushed out of the head and shoulders."""
    r=random.Random(seed); paths=[]; pts=f.dirs(count*2,seed,margin=1.5); r.shuffle(pts); step=.0075
    for p,n,az,el,d in pts[:count]:
        L=length*(.86+.28*r.random())*(1 if az>50 else .93); pos=p-n*.002; out=Vector((d.x,d.y,0)); out=out.normalized() if out.length>.01 else Vector((0,1,0))
        # hair above the face is laid back and to the side
        if az<60: s=1 if p.x>=0 else -1; out=(Vector((s*(.9 if abs(p.x)<.05 else .7),.75,0))).normalized()
        v=(n*.8+Vector((0,0,.15))+out*.35).normalized(); path=[(pos.copy(),radius)]; k=int(L/step); ph=r.random()*6.28
        for i in range(k):
            t=i/k; g=min(1,.16+i*.05); v=(v*(1-g*.42)+Vector((0,0,-1))*g*.42+out*.10*max(0,1-i/9)).normalized(); pos=pos+v*step
            near,nn,_,dist=f.bvh.find_nearest(pos,.09)
            if near is not None:
                inside=(pos-near).dot(nn)<0; gap=radius*1.5+.0035+(.012 if pos.z<f.hc.z-.1 else 0)
                if inside or dist<gap: pos=near+nn*gap
            rr=radius*(1+(.17*abs(math.sin(i*1.35+ph)) if plait else .13*noise.noise(Vector((ph,i*.5,0)))))*(1-.35*max(0,t-.8)/.2)
            path.append((pos+Vector((math.sin(i*.35+ph),math.cos(i*.3+ph),0))*wobble*t,rr))
        paths.append(path)
    return f.tubes("strands",paths,2)
def braids(f):
    o=shell(f,"hair",lambda az,el:.0045,sub=120); setmat(o,black(.6)); s=strands(f,230,.36,.0041,4,.0012,True); setmat(s,black(.42,.1)); return [o,s]
def locs(f):
    o=shell(f,"hair",lambda az,el:.006,bump=.002,freq=120,sub=120); setmat(o,black(.8)); s=strands(f,120,.235,.0066,8,.0025,False); setmat(s,mat("locs",(.016,.0085,.005),.8,0,.25,.35)); return [o,s]
def cornrows(f):
    o=shell(f,"hair",lambda az,el:.0012,sub=120); setmat(o,black(.8)); paths=[]
    for k in range(-7,8):
        x=k/7.0; path=[]
        for i in range(150):
            a=math.radians(-60+i*(60+122)/149); d=Vector((math.sin(x*1.32),math.sin(a)*math.cos(x*1.32),math.cos(a)*math.cos(x*1.32)))
            az=abs(math.degrees(math.atan2(d.x,-d.y))); el=math.degrees(math.asin(max(-1,min(1,d.normalized().z))))
            if el<f.hairline(az)+.6:
                if path and a>0: break
                path=[]; continue
            if 70<az<118 and el<2: path=[]; continue
            h=f.bvh.ray_cast(f.hc+d.normalized()*.4,-d.normalized())
            if h[0]: path.append((h[0]+h[1]*.0016,.0052))
        if len(path)>6:
            path=[(p,r*min(1,.25+.75*q/9)) for q,(p,r) in enumerate(path)]
            p,rr=path[-1]; L=20-abs(k)
            for j in range(L): p=p+Vector((0,.0012 if j<3 else -.0006,-.0085)); path.append((p.copy(),.0048*(1-.45*j/L)))
            paths.append(path)
    s=f.tubes("rows",paths,2); setmat(s,black(.45,.1)); return [o,s]
def cloth_mat(hexs,hex2=None):
    m=mat("wrap",lin(hexs),.7,0,.3,.4)
    if hex2: pattern(m,hexs,hex2,"#FFF3D6",34)
    return m
def pattern(m,a,b,c,scale):
    """A bold wax-print of our own: rings and petals."""
    t=m.node_tree; tc=t.nodes.new("ShaderNodeTexCoord"); vo=t.nodes.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value=scale; vo.inputs["Randomness"].default_value=.25; t.links.new(tc.outputs["Object"],vo.inputs["Vector"])
    cr=t.nodes.new("ShaderNodeValToRGB"); cr.color_ramp.interpolation='CONSTANT'; e=cr.color_ramp.elements; e[0].color=(*lin(c),1); e[1].position=.16; e[1].color=(*lin(b),1)
    for p,k in((.30,a),(.42,c),(.47,b),(.60,a)): n=e.new(p); n.color=(*lin(k),1)
    t.links.new(vo.outputs["Distance"],cr.inputs[0]); t.links.new(cr.outputs[0],t.nodes["Principled BSDF"].inputs["Base Color"])
def headwrap(f):
    def h(az,el): 
        k=max(0,math.sin(math.radians(el+25))); return .014+.052*k*k+.011*(az>100)+.0032*math.sin(el*.42+az*.12)
    o=shell(f,"hair",h,margin=-7,bump=.004,freq=22,sub=110); m=cloth_mat("#C2410C","#134E4A"); setmat(o,m); out=[o]
    paths=[]
    for z,rr,tw in((0,.0165,0),(.02,.0145,1.2)):
        path=[]
        for i in range(73):
            a=i/72*6.283; az=abs(math.degrees(math.atan2(math.sin(a),math.cos(a)))); el=f.hairline(az)+6+z*260-(az>120)*6; d=Vector((math.sin(a)*math.cos(math.radians(el)),-math.cos(a)*math.cos(math.radians(el)),math.sin(math.radians(el))))
            q=f.bvh.ray_cast(f.hc+d*.4,-d)[0]; path.append((q+d*(.010+z*.55),rr*(1+.10*math.sin(a*9+tw))))
        paths.append(path)
    b=f.tubes("wraps",paths,4); setmat(b,m); out.append(b)
    # the knot, above the forehead
    d=Vector((.18,-.62,.75)).normalized(); q=f.bvh.ray_cast(f.hc+d*.4,-d)[0]+d*.045; kn=[]
    for s in(1,-1): kn.append([(q+Vector((s*.006,0,0))+Vector((s*.052*math.sin(t/10*2.6),-.012*math.sin(t/10*3.1),.05*math.sin(t/10*3.14)*(.9 if s>0 else 1.1))),.0135*(1-.35*abs(t/10-.45))) for t in range(11)])
    k=f.tubes("knot",kn,4); setmat(k,m); out.append(k); return out
def hijab(f,color="#0F766E"):
    """A sports hijab: close round the face, over the neck and shoulders."""
    n=150; top=f.bvh.ray_cast(f.hc+Vector((0,0,.4)),Vector((0,0,-1)))[0].z-.002; bot=P(f.J["neck"]).z-.10; rows=150; R=np.zeros((rows+1,n)); cy=f.hc.y+.008
    for i in range(rows+1):
        z=top-(top-bot)*i/rows
        for j in range(n):
            a=2*math.pi*j/n; d=Vector((math.sin(a),-math.cos(a),0)); h=f.bvh.ray_cast(Vector((0,cy,z))+d*.6,-d)[0]
            R[i,j]=(h-Vector((0,cy,z))).length if h else 0
    for i in range(1,rows+1): R[i]=np.maximum(R[i],R[i-1]*(1.0 if i>rows*.56 else .985) if i>rows*.35 else 0)
    lim=.235; R=np.minimum(R,lim)
    for _ in range(14): R=(R+np.roll(R,1,1)+np.roll(R,-1,1)+np.vstack([R[:1],R[:-1]])+np.vstack([R[1:],R[-1:]]))/5
    vs=[(0,cy,top+.013)]; fs=[]; fc=P(f.J["mouth"]).z; ez=P(f.J["l-eye"]).z
    for i in range(rows+1):
        z=top-(top-bot)*i/rows
        for j in range(n):
            a=2*math.pi*j/n; r=R[i,j]+.010+.016*max(0,i/rows-.62)/.38+.0026*max(0,min(1,(i/rows-.56)/.12))*(math.sin(z*260+2.6*math.cos(a)+1.3*math.sin(2*a))+.6*math.sin(z*410-2.1*math.cos(a+1)))+.0015*math.sin(a*9+z*40)*(i>rows*.5); vs.append((math.sin(a)*r,cy-math.cos(a)*r,z))
    cz=(ez+fc)/2+.012
    for i in range(rows):
        for j in range(n):
            q=[1+i*n+j,1+(i+1)*n+j,1+(i+1)*n+(j+1)%n,1+i*n+(j+1)%n]; c=sum((Vector(vs[k]) for k in q),Vector())/4
            fs.append(q)
    fs+=[[0,1+j,1+(j+1)%n] for j in range(n)]
    me=bpy.data.meshes.new("hijab"); me.from_pydata(vs,[],fs); me.validate()
    for p in me.polygons: p.use_smooth=True
    o=f.obj("hair",me); m=o.modifiers.new("s","SMOOTH"); m.iterations=6; m=o.modifiers.new("t","SOLIDIFY"); m.thickness=.005; m.offset=1; m=o.modifiers.new("u","SUBSURF"); m.levels=m.render_levels=1; setmat(o,mat("hijab",lin(color),.7,0,.3,.4)); return [o]
STYLES={"low":low,"afro":afro,"puff":puff,"cornrows":cornrows,"braids":braids,"locs":locs,"headwrap":headwrap,"hijab":hijab}
