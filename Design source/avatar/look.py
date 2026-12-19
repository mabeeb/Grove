from build import *
def mat(name,color,rough=.6,sss=0,spec=.4,sheen=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes["Principled BSDF"]; i=b.inputs
    i["Base Color"].default_value=(*color,1); i["Roughness"].default_value=rough; i["Specular IOR Level"].default_value=spec
    if sss: i["Subsurface Weight"].default_value=sss; i["Subsurface Radius"].default_value=(1,.35,.2); i["Subsurface Scale"].default_value=.012
    if sheen: i["Sheen Weight"].default_value=sheen; i["Sheen Roughness"].default_value=.4
    return m
def lin(h): h=h.lstrip('#'); return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/255/12.92 for i in(0,2,4))
TEX="/tmp/av/pp/npm/x/package/public/data/"
def img(path,alpha=False):
    im=bpy.data.images.load(path,check_existing=True); return im
def hairtex(name,path,color=(.012,.008,.006)):
    m=mat(name,color,.6,0,.2); t=m.node_tree; a=t.nodes.new("ShaderNodeTexImage"); a.image=img(path); a.interpolation='Cubic'; t.links.new(a.outputs["Alpha"],t.nodes["Principled BSDF"].inputs["Alpha"]); return m
def skin(name,hexs,lip,sex="female"):
    """Colour: the official texture's natural shading, moved to the chosen tone. Detail: pores, fine lines and mottling."""
    m=mat(name,lin(hexs),.5,.12,.42); t=m.node_tree; N=t.nodes.new; L=t.links.new; b=t.nodes["Principled BSDF"]
    src=f"{TEX}skins/young_african_{sex}/textures/young_darkskinned_{sex}_diffuse.png"; tx=N("ShaderNodeTexImage"); tx.image=img(src); tx.interpolation='Cubic'
    import numpy as np
    px=np.array(tx.image.pixels[:]).reshape(tx.image.size[1],tx.image.size[0],4)[...,:3]; lum=px.mean(2); ref=np.median(px[(lum>.2)&(lum<.75)],axis=0); refl=[((c+.055)/1.055)**2.4 for c in ref]
    dv=N("ShaderNodeMix"); dv.data_type='RGBA'; dv.blend_type='DIVIDE'; dv.inputs[0].default_value=1; dv.inputs[7].default_value=(*refl,1); L(tx.outputs["Color"],dv.inputs[6])
    soft=N("ShaderNodeMix"); soft.data_type='RGBA'; soft.inputs[0].default_value=.8; soft.inputs[6].default_value=(1,1,1,1); L(dv.outputs[2],soft.inputs[7])
    mu=N("ShaderNodeMix"); mu.data_type='RGBA'; mu.blend_type='MULTIPLY'; mu.inputs[0].default_value=1; mu.inputs[6].default_value=(*lin(hexs),1); L(soft.outputs[2],mu.inputs[7])
    tc=N("ShaderNodeTexCoord")
    def noise(scale,detail,rough=.5):
        n=N("ShaderNodeTexNoise"); n.inputs["Scale"].default_value=scale; n.inputs["Detail"].default_value=detail; n.inputs["Roughness"].default_value=rough; L(tc.outputs["Object"],n.inputs["Vector"]); return n.outputs["Fac"]
    mot=N("ShaderNodeMapRange"); mot.inputs[3].default_value=.80; mot.inputs[4].default_value=1.16; mot.inputs[1].default_value=.3; mot.inputs[2].default_value=.7; L(noise(95,6,.65),mot.inputs[0])
    m2=N("ShaderNodeMix"); m2.data_type='RGBA'; m2.blend_type='MULTIPLY'; m2.inputs[0].default_value=1; L(mu.outputs[2],m2.inputs[6]); L(mot.outputs[0],m2.inputs[7])
    a=N("ShaderNodeVertexColor"); a.layer_name="lips"; lm=N("ShaderNodeMath"); lm.operation='MULTIPLY'; lm.inputs[1].default_value=.5; L(a.outputs[0],lm.inputs[0])
    mx=N("ShaderNodeMix"); mx.data_type='RGBA'; mx.inputs[7].default_value=(*lin(lip),1); L(lm.outputs[0],mx.inputs[0]); L(m2.outputs[2],mx.inputs[6]); L(mx.outputs[2],b.inputs["Base Color"])
    vo=N("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value=620; L(tc.outputs["Object"],vo.inputs["Vector"])
    pore=N("ShaderNodeMapRange"); pore.inputs[1].default_value=.0; pore.inputs[2].default_value=.55; L(vo.outputs["Distance"],pore.inputs[0])
    b1=N("ShaderNodeBump"); b1.inputs["Strength"].default_value=.34; b1.inputs["Distance"].default_value=.00045; L(pore.outputs[0],b1.inputs["Height"])
    b2=N("ShaderNodeBump"); b2.inputs["Strength"].default_value=.30; b2.inputs["Distance"].default_value=.0012; L(noise(210,8,.7),b2.inputs["Height"]); L(b1.outputs[0],b2.inputs["Normal"]); L(b2.outputs[0],b.inputs["Normal"])
    ro=N("ShaderNodeMapRange"); ro.inputs[1].default_value=.35; ro.inputs[2].default_value=.65; ro.inputs[3].default_value=.40; ro.inputs[4].default_value=.64; L(noise(60,4),ro.inputs[0]); L(ro.outputs[0],b.inputs["Roughness"]); return m
def eye(fig,l,plain=None):
    e=P(fig.J[l+"-eye"]); ob=fig.parts["eye"+l]; c=sum((v.co for v in ob.data.vertices),Vector())/len(ob.data.vertices); r=max((v.co-c).length for v in ob.data.vertices)
    m=mat("eye",(.9,.88,.85),.12,0,.6); t=m.node_tree; tc=t.nodes.new("ShaderNodeTexCoord"); d=t.nodes.new("ShaderNodeVectorMath"); d.operation='DISTANCE'; d.inputs[1].default_value=c+Vector((-.06*r*(1 if l=="l" else -1),-r,0)); t.links.new(tc.outputs["Object"],d.inputs[0])
    cr=t.nodes.new("ShaderNodeValToRGB"); mr=t.nodes.new("ShaderNodeMath"); mr.operation='DIVIDE'; mr.inputs[1].default_value=r; t.links.new(d.outputs["Value"],mr.inputs[0]); t.links.new(mr.outputs[0],cr.inputs[0])
    el=cr.color_ramp.elements; el[0].position=.20; el[0].color=(.004,.003,.003,1); el[1].position=.24; el[1].color=(*lin("#5a3015"),1)
    for p,c2 in((.44,lin("#33190b")),(.52,lin("#1c0e07")),(.56,lin("#f3ece4"))): n=el.new(p); n.color=(*c2,1)
    t.links.new(cr.outputs[0],t.nodes["Principled BSDF"].inputs["Base Color"]); return m
def shoe(color):
    m=mat("shoe",color,.5); t=m.node_tree; tc=t.nodes.new("ShaderNodeTexCoord"); sp=t.nodes.new("ShaderNodeSeparateXYZ"); cr=t.nodes.new("ShaderNodeValToRGB"); cr.color_ramp.interpolation='CONSTANT'
    t.links.new(tc.outputs["Object"],sp.inputs[0]); t.links.new(sp.outputs["Z"],cr.inputs[0]); e=cr.color_ramp.elements; e[0].color=(.86,.87,.86,1); e[1].position=.021; e[1].color=(*color,1); n=e.new(.084); n.color=(.86,.87,.86,1)
    t.links.new(cr.outputs[0],t.nodes["Principled BSDF"].inputs["Base Color"]); return m
def setmat(ob,m): ob.data.materials.clear(); ob.data.materials.append(m)
def stage(w=360,h=720,samples=24):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=samples; s.cycles.use_denoising=True; s.render.film_transparent=True; s.view_settings.view_transform='AgX' if False else 'Standard'
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.image_settings.color_mode='RGBA'; s.cycles.max_bounces=4; s.render.threads_mode='AUTO'; s.render.use_persistent_data=True
    cam=bpy.data.cameras.new("c"); co=bpy.data.objects.new("c",cam); bpy.context.collection.objects.link(co); cam.lens=85; s.camera=co
    for n,loc,e,sz,col in(("key",(-1.6,-3,2.9),95,1.6,(1,.96,.9)),("fill",(2.4,-2.4,1.5),38,2.4,(.88,.97,1)),("rimL",(-1.8,2,2.2),85,.9,(.75,1,.95)),("rimR",(1.8,2,2.2),85,.9,(1,.93,.85))):
        l=bpy.data.lights.new(n,"AREA"); l.energy=e; l.size=sz; l.color=col; lo=bpy.data.objects.new(n,l); lo.location=loc; bpy.context.collection.objects.link(lo); lo.rotation_euler=(Vector((0,0,1.0))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    wd=bpy.data.worlds.new("w"); s.world=wd; wd.use_nodes=True; wd.node_tree.nodes["Background"].inputs[0].default_value=(.86,.95,.94,1); wd.node_tree.nodes["Background"].inputs[1].default_value=.55
    return co
def aim(co,frame):
    if frame=="full": co.location=(0,-5.9,1.05); t=Vector((0,0,.90)); co.data.lens=107
    else: co.location=(.0,-2.2,1.62); t=Vector((0,0,1.545)); co.data.lens=118
    co.rotation_euler=(t-Vector(co.location)).to_track_quat('-Z','Y').to_euler()
def shoot(path): bpy.context.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
