import bpy,math,random,sys,json
from mathutils import Vector
A=dict(a.split('=') for a in sys.argv[1:]); W=int(A.get('w',800)); H=int(A.get('h',500)); SPP=int(A.get('spp',24)); OUT=A.get('out','/tmp/s.png')
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; random.seed(7)
def lin(h): return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/255/12.92 for i in (1,3,5))+(1,)
M={}
def mat(h,r=.55,coat=0,em=0):
    k=(h,r,coat,em)
    if k in M: return M[k]
    m=bpy.data.materials.new(h); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=lin(h); b.inputs['Roughness'].default_value=r; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.08; b.inputs['Specular IOR Level'].default_value=.3
    if em: b.inputs['Emission Color'].default_value=lin(h); b.inputs['Emission Strength'].default_value=em
    M[k]=m; return m
BASE=A.get('base','#FFC20A'); G=mat(A.get('bg',BASE),.8); WHT=mat('#FFFFFF',.35,.5); BLK=mat('#17130A',.4,.4); GRY=mat('#4A4438',.5)
def fin(o,m,par=None,bev=0,seg=3):
    o.data.materials.append(m)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=seg; b.limit_method='ANGLE'
    if o.type=='MESH': 
        for p in o.data.polygons: p.use_smooth=True
        w=o.modifiers.new('n','WEIGHTED_NORMAL'); w.keep_sharp=True
    if par: o.parent=par
    return o
def box(x,y,z,sx,sy,sz,m,par=None,bev=.04,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z),rotation=rot); o=bpy.context.object; o.scale=(sx,sy,sz); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); return fin(o,m,par,bev)
def cyl(x,y,z,r,h,m,par=None,rot=(0,0,0),bev=.03,v=64):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,location=(x,y,z),rotation=rot,vertices=v); return fin(bpy.context.object,m,par,bev)
def sph(x,y,z,s,m,par=None,rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1,location=(x,y,z),segments=64,ring_count=32,rotation=rot); o=bpy.context.object; o.scale=s; o.data.materials.append(m); bpy.ops.object.shade_smooth(); o.parent=par; return o
def empty(x,y,z,rot=(0,0,0),s=1):
    e=bpy.data.objects.new('e',None); S.collection.objects.link(e); e.location=(x,y,z); e.rotation_euler=rot; e.scale=(s,s,s); return e
def rr(cx,cy,hx,hy,r,n=8):
    p=[]
    for a0,sx,sy in ((0,1,1),(90,-1,1),(180,-1,-1),(270,1,-1)):
        for i in range(n+1):
            a=math.radians(a0+90*i/n); p.append((cx+sx*(hx-r)+r*math.cos(a),cy+sy*(hy-r)+r*math.sin(a)))
    return p
def slab(polys,z0,z1,m,bev=.05,par=None,loc=(0,0,0),rot=(0,0,0)):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; h=(z1-z0)/2; c.extrude=h-bev; c.bevel_depth=bev; c.bevel_resolution=3; c.offset=-bev
    for p in polys:
        s=c.splines.new('POLY'); s.points.add(len(p)-1); s.use_cyclic_u=True
        for q,(x,y) in zip(s.points,p): q.co=(x,y,0,1)
    o=bpy.data.objects.new('c',c); S.collection.objects.link(o); o.location=(loc[0],loc[1],loc[2]+z0+h); o.rotation_euler=rot; c.materials.append(m); o.parent=par; return o
# ---------- the field: one pit per coin ----------
SX,SY=10.5,9.6; LV=5; ST=.62
MODE=A.get('mode','field'); FIELD=MODE in('field','mine','banner','card')
pits=[] if not FIELD else [(0,0)] if MODE=='card' else [(i*SX+(SX/2 if j%2 else 0),j*SY) for j in range(0,int(A.get('rows',4))) for i in range(-6,7)]
if MODE=='banner': pits=[(x,y) for x,y in pits if x>3-y*.12]
for l in range(LV): slab([[(-90,-30),(90,-30),(90,110),(-90,110)]]+[rr(x,y,3.7-l*.52,3.3-l*.47,.55) for x,y in pits],-(l+1)*ST,-l*ST,G,.06)
slab([[(-90,-30),(90,-30),(90,110),(-90,110)]],-(LV+1)*ST,-LV*ST,G,.05)
def star(n,R,r,o=90): return [((R if i%2==0 else r)*math.cos(math.radians(o+180*i/n)),(R if i%2==0 else r)*math.sin(math.radians(o+180*i/n))) for i in range(2*n)]
def circ(R,n=64,a0=0,a1=360): return [(R*math.cos(math.radians(a0+(a1-a0)*i/n)),R*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+(a1-a0<360))]
sym={'none':[],'bolt':[[(.12,.95),(-.6,-.12),(-.08,-.12),(-.2,-.95),(.6,.18),(.08,.18)]],'star':[star(5,.95,.42)],'ring':[circ(.85),circ(.42)],'tri':[star(3,.95,.475)],'plus':[[(-.28,.85),(.28,.85),(.28,.28),(.85,.28),(.85,-.28),(.28,-.28),(.28,-.85),(-.28,-.85),(-.28,-.28),(-.85,-.28),(-.85,.28),(-.28,.28)]],'dia':[[(0,.95),(.68,0),(0,-.95),(-.68,0)]],'bars':[[(-.8,-.7),(-.35,-.7),(-.35,.1),(-.8,.1)],[(-.22,-.7),(.22,-.7),(.22,.5),(-.22,.5)],[(.35,-.7),(.8,-.7),(.8,.9),(.35,.9)]],'hat':[[(x*.74,y*.74-.12) for x,y in circ(1,40,0,180)],[(-1,-.42),(1,-.42),(1,-.2),(-1,-.2)]]}
def coin(x,y,z,R,col,s,rz,ink,lift=0,name=None):
    e=empty(x,y,z,(0,0,rz)); 
    if name: e.name=name
    m=mat(col,.28,.8); t=(math.pi/2,0,0); d=.3*R
    slab([circ(R,128)],-d/2,d/2,m,.07*R,e,(0,0,0),t).location=(0,0,0)
    for sg in (1,-1):
        o=slab([circ(R*.97,128),circ(R*.8,128)],-.05*R,.05*R,m,.03*R,e,(0,0,0),t); o.location=(0,-sg*(d/2+.02*R),0)
        o=slab([[(px*R*.55*sg,py*R*.55) for px,py in p] for p in sym[s]],-.05*R,.05*R,ink,.02*R,e,(0,0,0),t); o.location=(0,-sg*(d/2+.03*R),0)
    return e
def crane(x,y,h,top):
    for sx in (-4.25,4.25):
        for sy in (-.75,.75): box(x+sx,y+sy*1.1,h/2,.24,.24,h,WHT,rot=(sy*.12,0,0))
        box(x+sx,y,.12,.7,2.6,.24,BLK); box(x+sx,y,h*.45,.16,1.4,.16,WHT)
    for sy in (-.28,.28): box(x,y+sy,h,9.1,.2,.42,WHT)
    box(x,y,h+.12,1.3,.95,.62,BLK,bev=.08); cyl(x,y,(h+top)/2,.045,h-top,BLK,bev=0,v=12); box(x,y,top+.08,.5,.34,.34,BLK,bev=.08)
cols=['#FF2E7E','#2457FF','#FFFFFF','#8A2BFF','#FF4B1F','#00B36B','#17130A','#13B9E6']; ss=['bolt','star','tri','plus','dia','bars','ring']; k=0
MAIN=pits[0] if MODE=='card' else pits[6] if MODE in('field','mine') else None; FLO=-LV*ST
for n,(x,y) in enumerate(pits):
    if (x,y)==MAIN and MODE in('mine','card'):
        CC=(float(A.get('cx',1.0)),float(A.get('cy',-25.5)),float(A.get('cz',14.5))); e=coin(x,y,.55,2.5,'#FFFFFF','none',0,BLK,name='maincoin'); d=Vector(CC)-Vector((x,y,.55)); e.rotation_euler=(math.atan2(d.z,math.hypot(d.x,d.y)) *-1,0,math.atan2(d.x,-d.y)); crane(x,y,5.0,3.0); continue
    if (x,y)==MAIN and MODE=='banner': pass
    elif (x,y)==MAIN: coin(x,y,.55,2.5,'#FFFFFF','hat',.18,BLK,name='maincoin'); crane(x,y,5.0,3.05); continue
    if y>48 and abs(x)>42: continue
    c=cols[(n*3+n//13*4)%8]; s=ss[(n*4+n//13*2)%7]; z=[-1.35,-.2,.5,-1.0][(n*7)%4]; coin(x,y,z,1.75+.25*((n*5)%3)/2,c,s,[.35,-.3,.1,-.5,.5][n%5],mat('#17130A',.4) if c=='#FFFFFF' else WHT)
    crane(x,y,4.0,z+1.9)
# rubble, one mesh
vs=[];fs=[]
for i in range(700 if pits and MODE!='card' else 60 if pits else 0):
    x,y=random.choice(pits); a=random.random()*math.tau; q=random.choice((0,0,1,2,5)); z=random.uniform(.1,.34)
    if q==0: px,py,pz=x+math.cos(a)*random.uniform(4.1,5),y+math.sin(a)*random.uniform(3.7,4.5),0
    elif q==5: px,py,pz=x+math.cos(a)*random.uniform(.4,1.2),y+math.sin(a)*random.uniform(.4,1.0),FLO
    else: px,py,pz=x+random.choice((-1,1))*(3.7-q*.52+.27),y+random.uniform(-2.2,2.2),-q*ST
    n=len(vs); r=random.random()*3; w2=z*random.uniform(.7,1.2)
    for X,Y,Z in ((-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0),(-.8,-.8,1),(.8,-.8,1),(.8,.8,1),(-.8,.8,1)): vs.append((px+(X*math.cos(r)-Y*math.sin(r))*z/2,py+(X*math.sin(r)+Y*math.cos(r))*w2/2,pz+Z*z))
    fs+=[tuple(n+k for k in f) for f in ((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7))]
me=bpy.data.meshes.new('r'); me.from_pydata(vs,[],fs); me.materials.append(G); S.collection.objects.link(bpy.data.objects.new('r',me))
def truck(x,y,rz,s=1,load=True,name=None):
    e=empty(x,y,0,(0,0,rz),s)
    if name: e.name=name
    for wx in (-.85,.95):
        for wy in (-.62,.62): cyl(wx,wy,.42,.42,.36,BLK,e,(math.pi/2,0,0),.07); cyl(wx,wy*1.3,.42,.2,.05,WHT,e,(math.pi/2,0,0),.02)
    box(0,0,.62,2.7,.95,.28,BLK,e); box(1.05,.0,1.1,.75,1.25,.85,WHT,e,.1); box(1.4,0,1.22,.1,1.05,.42,BLK,e,.03)
    box(-.42,0,1.18,1.95,1.5,.6,WHT,e,.08); box(-.42,0,1.36,1.7,1.25,.32,BLK,e,.02); box(.75,0,1.72,.8,1.5,.09,WHT,e,.03)
    if load:
        for i in range(16): t=random.uniform(.24,.46); box(-.42+random.uniform(-.65,.6),random.uniform(-.42,.42),1.55+random.uniform(0,.24),t,t,t,G,e,.03,(random.random(),random.random(),random.random()))
    return e
if MODE=='banner': truck(10.7,4.8,3.14,1.05); truck(18,-4.6,0,1.05); truck(5,14.3,0,1); truck(16,14.3,3.1,1)
if MODE in('field','mine'):
    truck(25,-4.5,3.1,1.05); truck(31,4.8,0,1); truck(-31,4.7,3.1,1); truck(33,14.2,3.1,1); truck(-33,14.3,0,1); truck(-5.4,-4.7,.0,1.05); truck(-14.5,-4.55,.05,1.05); truck(-10.7,4.8,3.14,1); truck(3.4,4.9,0,1); truck(15.5,4.7,3.1,1); truck(-2,14.3,0,1); truck(13,14.2,0,1); truck(-19,14.3,3.1,1); truck(22,14.4,0,1); truck(-8,24,0,1)
# ---------- the foreman ----------
def foreman(x,y,s,rz):
    e=empty(x,y,0,(0,0,rz),s)
    for sx in (-.27,.27): box(sx,0,.42,.36,.42,.72,BLK,e,.1); box(sx,-.09,.1,.42,.62,.2,BLK,e,.08)
    box(0,0,1.28,1.12,.72,1.15,BLK,e,.2,(0,0,0)); box(0,-.02,1.3,1.17,.77,.17,WHT,e,.05); 
    for sx in (-.31,.31): box(sx,-.02,1.52,.15,.78,.6,WHT,e,.05)
    box(0,0,2.38,1.2,1.02,.92,WHT,e,.26); box(0,-.47,2.33,.92,.16,.5,BLK,e,.09)
    for sx in (-.2,.2): box(sx,-.565,2.35,.12,.04,.24,mat(BASE,.4,0,1.2),e,.03)
    hy=mat(BASE,.3,.8); sph(0,.02,2.74,(.74,.72,.56),hy,e); c=cyl(0,-.08,2.76,.88,.09,hy,e,bev=.04); box(0,.02,3.22,.2,1.0,.2,hy,e,.08)
    cyl(0,-.72,2.97,.2,.16,BLK,e,(math.pi/2-.2,0,0),.03); cyl(0,-.81,2.98,.145,.03,mat('#FFFFFF',.3,0,3),e,(math.pi/2-.2,0,0),.0)
    box(-.72,-.02,1.32,.3,.34,.95,BLK,e,.13,(0,.14,0)); sph(-.8,-.04,.8,(.17,.17,.17),WHT,e)
    box(.72,-.2,1.42,.3,.32,.62,BLK,e,.13,(.7,-.1,0)); box(.66,-.62,1.32,.27,.62,.27,BLK,e,.11,(.25,0,.35)); sph(.52,-.88,1.42,(.16,.16,.16),WHT,e)
    box(.3,-.98,1.56,.62,.07,.8,WHT,e,.03,(-.35,0,.12)); box(.3,-1.02,1.93,.26,.07,.1,BLK,e,.02,(-.35,0,.12))
    for i in range(4): box(.3,-1.03+.03*i,1.75-.12*i,.42,.02,.045,GRY,e,.0,(-.35,0,.12))
if MODE in('field','mine'): foreman(float(A.get('fx',6.7)),float(A.get('fy',-6.6)),float(A.get('fs',1.55)),-.32)
if MODE=='pfp':
    foreman(0,0,1,-.34); box(0,9,10,80,.2,60,G,bev=0)
if MODE=='pot':
    e=empty(-1.6,0,0); prof=[(0,.12),(1.5,.12),(2.0,.5),(2.35,1.3),(2.3,2.2),(2.1,2.7),(2.3,2.95),(2.3,3.12),(2.0,3.12),(1.85,2.8),(1.95,2.0),(0,1.9)]
    c=bpy.data.meshes.new('p'); N=96; c.from_pydata([(r*math.cos(2*math.pi*k/N),r*math.sin(2*math.pi*k/N),z) for r,z in prof for k in range(N)],[],[(a*N+k,a*N+(k+1)%N,(a+1)*N+(k+1)%N,(a+1)*N+k) for a in range(len(prof)-1) for k in range(N)]); o=bpy.data.objects.new('p',c); S.collection.objects.link(o); c.materials.append(BLK); o.parent=e
    for q in c.polygons: q.use_smooth=True
    u=o.modifiers.new('s','SUBSURF'); u.levels=2; u.render_levels=2
    for a in range(3): cyl(-1.6+1.6*math.cos(a*2.09+.5),1.6*math.sin(a*2.09+.5),.12,.26,.5,WHT)
    for i in range(110):
        r=random.uniform(0,1.75); a=random.random()*math.tau; t=random.uniform(.3,.55); box(-1.6+r*math.cos(a),r*math.sin(a),2.75+(1.75-r)*.55*random.random(),t,t,t,G,bev=.04,rot=(random.random()*3,random.random()*3,random.random()*3))
    for i,(x,y,z,c1,s1,rz) in enumerate([(-2.5,-1.0,3.55,'#FF2E7E','star',.3),(-1.2,-.6,4.05,'#2457FF','bolt',-.25),(-.4,-1.1,3.45,'#FFFFFF','plus',-.5)]): coin(x,y,z,.78,c1,s1,rz,BLK if c1=='#FFFFFF' else WHT)
    foreman(3.0,-.9,1.3,-.55); truck(-7.0,-.4,.1,1.3); 
    for i in range(26): t=random.uniform(.12,.4); a=random.random()*math.tau; box(-1.6+2.9*math.cos(a)*random.uniform(1,1.4),-.4+2.3*math.sin(a)*random.uniform(1,1.3),t/2,t,t,t,G,bev=.03,rot=(0,0,a))
# ---------- light, camera ----------
def sun(rot,e,ang,col):
    l=bpy.data.lights.new('s','SUN'); l.energy=e; l.angle=ang; l.color=lin(col)[:3]; o=bpy.data.objects.new('s',l); o.rotation_euler=rot; S.collection.objects.link(o)
sun((math.radians(48),math.radians(8),math.radians(-52)),3.1,.09,'#FFF6E4')
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=lin(A.get('sky','#FFD873')); w.node_tree.nodes['Background'].inputs[1].default_value=.72
cam=bpy.data.cameras.new('c'); cam.lens=float(A.get('lens',46)); co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); co.location=(float(A.get('cx',1.0)),float(A.get('cy',-25.5)),float(A.get('cz',14.5))); t=Vector((float(A.get('tx',1.0)),float(A.get('ty',4)),float(A.get('tz',1.2)))); co.rotation_euler=(t-co.location).to_track_quat('-Z','Y').to_euler(); S.camera=co; cam.shift_y=float(A.get('shift',.13))

if MODE in('mine','card'):
    from bpy_extras.object_utils import world_to_camera_view as wc
    S.render.resolution_x=W; S.render.resolution_y=H; bpy.context.view_layer.update(); e=bpy.data.objects['maincoin']; P=[wc(S,co,e.matrix_world@Vector((2.5*.79*math.cos(k/16*math.pi),-.375,2.5*.79*math.sin(k/16*math.pi)))) for k in range(32)]
    print('FACE',[round(v*100,2) for v in (min(q.x for q in P),1-max(q.y for q in P),max(q.x for q in P)-min(q.x for q in P),max(q.y for q in P)-min(q.y for q in P))],flush=True)
S.render.engine='CYCLES'; C=S.cycles; C.samples=SPP; C.use_adaptive_sampling=True; C.adaptive_threshold=.03; C.use_denoising=True; C.denoiser='OPENIMAGEDENOISE'; C.max_bounces=5; C.diffuse_bounces=3
S.render.resolution_x=W; S.render.resolution_y=H; S.render.film_transparent=False; S.view_settings.view_transform='Standard'; S.render.image_settings.file_format='PNG'; S.render.threads_mode='AUTO'
if 'spin' in A:
    n=int(A['spin']); x0,y0,x1,y1=map(float,A['crop'].split(',')); S.render.use_border=True; S.render.use_crop_to_border=True; S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=x0,x1,1-y1,1-y0
    e=bpy.data.objects['maincoin']; r0=e.rotation_euler.z
    for i in range(n): e.rotation_euler.z=r0+math.pi*i/n; S.render.filepath=f'{OUT}{i:02d}.png'; bpy.ops.render.render(write_still=True)
else: S.render.filepath=OUT; bpy.ops.render.render(write_still=True)
