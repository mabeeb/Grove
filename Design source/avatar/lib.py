import bpy, math, numpy as np, bmesh
from mathutils import Vector, Matrix
ROOT="/tmp/av/mh/makehuman/data/"
UV={}
def load_obj(path):
    V=[];F=[];G=[];g=None;T=[]
    for l in open(path):
        p=l.split()
        if not p: continue
        if p[0]=='vt': T.append((float(p[1]),float(p[2])))
        elif p[0]=='v': V.append(list(map(float,p[1:4])))
        elif p[0]=='g': g=p[1]
        elif p[0]=='f': F.append([int(x.split('/')[0])-1 for x in p[1:]]);G.append(g);UV[id(F[-1])]=[T[int(x.split('/')[1])-1] for x in p[1:]]
    return np.array(V),F,G
def target(V,name,w=1.0):
    for l in open(ROOT+"targets/"+name+".target"):
        p=l.split()
        if len(p)==4 and p[0][0]!='#': V[int(p[0])]+=w*np.array(list(map(float,p[1:])))
PHYS={"slim":[("averagemuscle-minweight",1.0)],"average":[("averagemuscle-averageweight",.8),("maxmuscle-averageweight",.2)],
 "athletic":[("maxmuscle-averageweight",.62),("averagemuscle-averageweight",.38)],"strong":[("maxmuscle-averageweight",.45),("maxmuscle-maxweight",.42),("averagemuscle-averageweight",.13)],"full":[("averagemuscle-maxweight",2.1),("averagemuscle-averageweight",-1.1)]}
BASE=None
def figure(sex,phys="average"):
    global BASE
    if BASE is None: BASE=load_obj(ROOT+"3dobjs/base.obj")
    V,F,G=BASE; V=V.copy()
    target(V,f"macrodetails/african-{sex}-young")
    for n,w in PHYS[phys]: target(V,f"macrodetails/universal-{sex}-young-{n}",w)
    return V,F,G
def mesh(name,V,F,smooth=True,sub=1):
    """MakeHuman is Y up in decimetres: to Blender's Z up, metres."""
    used=sorted({i for f in F for i in f}); ix={o:n for n,o in enumerate(used)}
    me=bpy.data.meshes.new(name); me.from_pydata([(V[i][0]/10,-V[i][2]/10,V[i][1]/10) for i in used],[],[[ix[i] for i in f] for f in F]); me.update()
    ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth=smooth
    if F and id(F[0]) in UV and len(me.polygons)==len(F):
        lay=me.uv_layers.new(name='uv')
        for p,f in zip(me.polygons,F):
            for li,uv in zip(p.loop_indices,UV[id(f)]): lay.data[li].uv=uv
    if sub: m=ob.modifiers.new("s","SUBSURF"); m.levels=m.render_levels=sub
    return ob,used
