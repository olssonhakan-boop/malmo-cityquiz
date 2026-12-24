from folk import *
def geo(o,m,bev=.012):
    o.data.materials.append(m)
    if bev: b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=2
    return o
def box(c,s,m,bev=.012,rz=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=c,rotation=(0,0,rz));o=bpy.context.object;o.scale=s;bpy.ops.object.transform_apply(location=False,rotation=False);return geo(o,m,bev)
def prisma(pts,y0,y1,m,bev=.01):
    n=len(pts);v=[(x,y0,z) for x,z in pts]+[(x,y1,z) for x,z in pts];fa=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    me=bpy.data.meshes.new('p');me.from_pydata(v,[],fa);me.update();import bmesh;b=bmesh.new();b.from_mesh(me);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(me);b.free()
    o=bpy.data.objects.new('p',me);bpy.context.collection.objects.link(o);return geo(o,m,bev)
def svarv(c,prof,m,seg=48):
    v=[];n=len(prof)
    for r,z in prof:
        for k in range(seg): a=2*math.pi*k/seg;v.append((c[0]+r*math.cos(a),c[1]+r*math.sin(a),c[2]+z))
    fa=[(i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k) for i in range(n-1) for k in range(seg)]
    me=bpy.data.meshes.new('s');me.from_pydata(v,[],fa);me.update();me.polygons.foreach_set('use_smooth',np.ones(len(fa),bool));o=bpy.data.objects.new('s',me);bpy.context.collection.objects.link(o);me.materials.append(m);e=o.modifiers.new('e','EDGE_SPLIT');e.split_angle=.7;return o
def tegel(namn,a,b,fog,skala=1.0):
    m=mat(namn,a,ra=.9,korn=.3,skala=60,glans=.1);N=m.node_tree.nodes;L=m.node_tree.links;bs=N['Principled BSDF']
    g=N.new('ShaderNodeNewGeometry');s=N.new('ShaderNodeSeparateXYZ');L.new(g.outputs['Position'],s.inputs[0]);ad=N.new('ShaderNodeMath');L.new(s.outputs[0],ad.inputs[0]);L.new(s.outputs[1],ad.inputs[1]);c=N.new('ShaderNodeCombineXYZ');L.new(ad.outputs[0],c.inputs[0]);L.new(s.outputs[2],c.inputs[1])
    t=N.new('ShaderNodeTexBrick');t.inputs['Color1'].default_value=lin(a);t.inputs['Color2'].default_value=lin(b);t.inputs['Mortar'].default_value=lin(fog);t.inputs['Scale'].default_value=1;t.inputs['Brick Width'].default_value=.15*skala;t.inputs['Row Height'].default_value=.055*skala;t.inputs['Mortar Size'].default_value=.006;t.inputs['Mortar Smooth'].default_value=.4;L.new(c.outputs[0],t.inputs['Vector']);L.new(t.outputs[0],bs.inputs['Base Color'])
    bu=N.new('ShaderNodeBump');bu.invert=True;bu.inputs['Strength'].default_value=.5;bu.inputs['Distance'].default_value=.008;L.new(t.outputs[1],bu.inputs['Height']);L.new(bu.outputs[0],bs.inputs['Normal']);return m
def sten():
    m=mat('gatsten',(.66,.62,.57),ra=.85,korn=.3,skala=30,glans=.2);N=m.node_tree.nodes;L=m.node_tree.links;bs=N['Principled BSDF']
    g=N.new('ShaderNodeNewGeometry');t=N.new('ShaderNodeTexBrick');t.inputs['Color1'].default_value=lin((.74,.69,.63));t.inputs['Color2'].default_value=lin((.62,.59,.56));t.inputs['Mortar'].default_value=lin((.47,.44,.41));t.inputs['Scale'].default_value=1;t.inputs['Brick Width'].default_value=.21;t.inputs['Row Height'].default_value=.15;t.inputs['Mortar Size'].default_value=.013;t.inputs['Mortar Smooth'].default_value=.6
    no=N.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=5;mx=N.new('ShaderNodeVectorMath');mx.operation='MULTIPLY_ADD';mx.inputs[1].default_value=(.05,.05,0);L.new(g.outputs['Position'],no.inputs['Vector']);L.new(no.outputs[1],mx.inputs[0]);L.new(g.outputs['Position'],mx.inputs[2]);L.new(mx.outputs[0],t.inputs['Vector']);L.new(t.outputs[0],bs.inputs['Base Color'])
    bu=N.new('ShaderNodeBump');bu.invert=True;bu.inputs['Strength'].default_value=.8;bu.inputs['Distance'].default_value=.02;L.new(t.outputs[1],bu.inputs['Height']);L.new(bu.outputs[0],bs.inputs['Normal']);return m
class M_: pass
def material():
    m=M_();m.ram=mat('karm',(.93,.90,.84),ra=.6,korn=.05);m.glas=mat('glas',(.42,.53,.60),ra=.12,korn=0,glans=.8);m.varm=mat('varm',(.98,.80,.48),ra=.4,korn=0);b=m.varm.node_tree.nodes['Principled BSDF'];b.inputs['Emission Color'].default_value=(1,.62,.25,1);b.inputs['Emission Strength'].default_value=.5
    m.tak=mat('tak',(.42,.45,.48),ra=.7,korn=.25,skala=40);m.takr=mat('takr',(.66,.38,.29),ra=.8,korn=.3,skala=40);m.sten=mat('stenlist',(.86,.80,.71),ra=.85,korn=.2,skala=70);m.kop=mat('koppar',(.47,.64,.58),ra=.6,korn=.2,skala=50)
    m.t1=tegel('t1',(.71,.45,.36),(.62,.38,.31),(.78,.68,.60));m.t2=tegel('t2',(.76,.56,.42),(.70,.50,.38),(.84,.75,.66));m.puts=mat('puts',(.90,.78,.56),ra=.9,korn=.25,skala=35);m.puts2=mat('puts2',(.72,.80,.78),ra=.9,korn=.25,skala=35);return m
def fonster(x,y,z,w,h,m,varm=False,bage=False):
    box((x,y-.02,z),(w+.09,.05,h+.09),m.ram,.012);box((x,y-.036,z),(w,.04,h),m.varm if varm else m.glas,0)
    box((x,y-.058,z),(.022,.02,h),m.ram,.004);box((x,y-.058,z+h*.14),(w,.02,.022),m.ram,.004);box((x,y-.06,z-h/2-.06),(w+.16,.10,.04),m.sten,.008)
    if bage: box((x,y-.045,z+h/2+.08),(w+.16,.07,.05),m.sten,.01)
def rad(x0,x1,n,y,z,w,h,m,lys=()):
    for i in range(n): fonster(x0+(x1-x0)*(i+.5)/n,y,z,w,h,m,i in lys,True)
def trappgavel(xc,w,y,z,m,mt,steg=5,sh=.20):
    p=[(xc-w/2,z)]
    for i in range(steg): x=w/2*(1-i/steg);p+=[(xc-x,z+sh*(i+1)),(xc-w/2*(1-(i+1)/steg)*1.0-(0 if i<steg-1 else .10),z+sh*(i+1))]
    v=p[1:];p=p+[(2*xc-a,b) for a,b in reversed(p)];return prisma(p,y,y+.22,mt,.01)
def torn(x,y,z,R,m,tm):
    svarv((x,y,z),[(0,0),(R*1.14,0),(R*1.14,.06),(R*1.05,.08),(R*1.12,.22),(R*1.06,.42),(R*.78,.66),(R*.42,.84),(R*.30,.92),(R*.36,.96),(R*.36,1.0),(R*.27,1.02),(R*.27,1.22),(R*.38,1.24),(R*.36,1.32),(R*.20,1.46),(R*.05,1.60),(.012,1.95),(0,1.96)],tm);kula('kula',(x,y,z+1.93),.035,mat('guldk',(.90,.72,.36),ra=.3,metall=1,korn=0))
def hus(m):
    y=11.2
    # vänster: tegelhus med torn
    box((-3.0,y+1.2,1.75),(3.0,2.4,3.5),m.t1);box((-3.0,y-.02,3.48),(3.14,.16,.14),m.sten);box((-3.0,y-.02,1.62),(3.04,.10,.08),m.sten)
    rad(-4.2,-1.95,4,y,2.62,.27,.62,m,(2,));rad(-4.2,-1.95,4,y,.98,.30,.72,m,(1,3))
    prisma([(-4.7,3.5),(-1.4,3.5),(-1.9,4.35),(-4.7,4.35)],y,y+2.2,m.tak);trappgavel(-2.72,1.25,y-.06,3.52,m,m.t1,5,.19);fonster(-2.72,y-.06,3.92,.22,.42,m,True,True)
    svarv((-1.52,y+.12,0),[(.48,0),(.48,3.75),(.54,3.78),(.54,3.9),(0,3.9)],m.t1);svarv((-1.52,y+.12,1.60),[(.50,0),(.50,.08)],m.sten)
    for z,v in((2.62,1),(.98,0),(3.38,0)):
        for a in(-.55,.18): fonster(-1.52+.50*math.sin(a),y+.12-.50*math.cos(a)+.03,z,.17,.50 if z<3 else .26,m,v and a>0)
    torn(-1.52,y+.12,3.88,.50,m,m.tak)
    # mitten längst bort: ljusa hus
    for x,w,h,c in((-.55,1.0,2.9,m.puts),(.42,1.0,3.25,m.puts2)):
        box((x,y+4,h/2),(w,1.4,h),c);prisma([(x-w/2-.05,h),(x+w/2+.05,h),(x,h+.75)],y+3.3,y+4.7,m.takr);rad(x-w/2+.05,x+w/2-.05,2,y+3.3,h-.55,.2,.42,m);rad(x-w/2+.05,x+w/2-.05,2,y+3.3,h-1.45,.2,.42,m,(1,))
    # höger: stort hus med trappgavel och torn
    box((2.95,y+.9,1.95),(2.9,2.4,3.9),m.t2);box((2.95,y-.32,3.88),(3.04,.16,.14),m.sten);box((2.95,y-.32,1.72),(2.94,.10,.08),m.sten)
    rad(1.85,4.2,4,y-.3,2.86,.28,.66,m,(0,3));rad(1.85,4.2,4,y-.3,1.02,.32,.76,m,(2,));trappgavel(2.72,1.55,y-.36,3.92,m,m.t2,6,.19);fonster(2.72,y-.36,4.36,.26,.46,m,False,True);prisma([(1.55,3.9),(4.6,3.9),(4.6,4.8),(2.0,4.8)],y-.2,y+2,m.takr)
    svarv((1.48,y-.05,0),[(.42,0),(.42,4.15),(.47,4.18),(.47,4.28),(0,4.28)],m.t2);svarv((1.48,y-.05,1.70),[(.44,0),(.44,.08)],m.sten)
    for z in(2.86,1.02,3.72):
        for a in(-.30,.42): fonster(1.48+.44*math.sin(a),y-.05-.44*math.cos(a)+.03,z,.15,.52 if z<3 else .28,m,z<2 and a<0)
    torn(1.48,y-.05,4.25,.43,m,m.kop)
def buske(c,r,m,n=260,sek=(1,1,1.05)):
    me=None;rg=np.random.default_rng(int(abs(c[0]*1000)));bpy.ops.mesh.primitive_uv_sphere_add(segments=8,ring_count=6,radius=1);bas=bpy.context.object;bas.data.materials.append(m);bpy.ops.object.shade_smooth()
    for i in range(n):
        v=rg.normal(size=3);v/=np.linalg.norm(v);p=np.array(c)+v*np.array(sek)*r*rg.uniform(.72,1.04);o=bas.copy();q=Vector(v+rg.normal(size=3)*.5).to_track_quat('X','Z').to_matrix().to_4x4();o.matrix_world=Matrix.Translation(p)@q@Matrix.Diagonal((r*.20,r*.105,r*.05,1));bpy.context.collection.objects.link(o)
    bas.matrix_world=Matrix.Translation(c)@Matrix.Scale(r*.75,4)
def kruka(x,y,s,m,gr,stam=.42):
    svarv((x,y,0),[(0,0),(.115*s,0),(.155*s,.24*s),(.175*s,.24*s),(.175*s,.30*s),(.15*s,.30*s),(.14*s,.26*s),(0,.26*s)],m)
    if stam: kropp(T(x,y,0),lambda P:linje(P,[(0,0,.25*s),(.012,0,(.25+stam/2)*s),(0,0,(.30+stam)*s)],[.020*s]*3,.01),(-.06,-.06,.2*s),(.08,.06,(.4+stam)*s),mat('stam',(.45,.33,.24),ra=.9),res=.006)
    buske((x,y,(.42+stam)*s),.21*s,gr)
def stand(x,y,m,f1,f2,rz=0):
    G=T(x,y,0,rz=rz);inv=set(bpy.data.objects)
    tr=mat('tra',(.72,.55,.38),ra=.8,korn=.4,skala=25);w=1.5
    for a in(-w/2,w/2):
        for b in(-.38,.38): box((a,b,.95),(.05,.05,1.9),tr)
    n=8
    for i in range(n):
        c=f1 if i%2==0 else f2;x0=-w/2-.08+(w+.16)*i/n;dx=(w+.16)/n
        kropp(Matrix(),lambda P:ihop(np.maximum(np.maximum(np.abs(P[...,2]-(2.18+.42*(P[...,1]-.45)))*.9-.012,np.abs(P[...,0]-x0-dx/2)-dx/2+.001),np.abs(P[...,1])-.52),np.maximum(np.maximum(np.abs(P[...,1]+.52)-.012,np.abs(P[...,0]-x0-dx/2)-dx/2+.001),np.maximum(P[...,2]-1.78,(1.64-np.sqrt(np.clip((dx/2)**2-(P[...,0]-x0-dx/2)**2,0,1))*.8)-P[...,2])),.01),(x0-.02,-.56,1.5),(x0+dx+.02,.56,2.26),c,res=.012)
    box((0,-.05,.42),(w,.75,.84),mat('duk',(.80,.72,.58),ra=.9,korn=.3,skala=90));rg=np.random.default_rng(4)
    for i,fc in enumerate(((.90,.72,.28),(.78,.28,.22),(.48,.60,.30))):
        X=-w/2+.27+i*.48;box((X,-.16,.90),(.44,.42,.12),tr,.01);fm=mat('frukt',fc,ra=.35,korn=.1)
        for a in range(5):
            for b in range(4): kula('f',(X-.16+.08*a+rg.uniform(-.01,.01),-.30+.09*b,.985+rg.uniform(0,.03)),.047,fm)
        for a in range(3): kula('f',(X-.08+.08*a,-.18,1.055),.047,fm)
    for o in set(bpy.data.objects)-inv: o.matrix_world=G@o.matrix_world
def staty(G):
    fore=set(bpy.data.objects);H=G@T(-.03,-.01,1.395,rz=.12,ry=-.15,rx=.02);bm=mat('brons',(.44,.56,.50),ra=.4,korn=.35,skala=35,glans=.6,metall=.35)
    huvud(H,(.5,.5,.5),leende=1.15,nasa=.95,oppen=1.15)
    def har(P):
        d=skalle(P,.024);d=ihop(d,ell(P,(-.05,-.07,.215),(.135,.125,.065),(0,.25,0)),.05);an=np.minimum(ell(P,(0,-.26,-.045),(.180,.215,.205)),lada(P,(0,-.05,-.30),(.4,.40,.25),.03));return bort(d,an,.02)+.005*np.sin(P[...,0]*70+40*P[...,1]+25*P[...,2])
    nat('har',har,(-.24,-.27,-.25),(.24,.27,.33),.005,bm,None,H)
    arm=[[(-.20,0,1.10),(-.42,-.05,.98),(-.315,-.225,.90)],[(.20,0,1.10),(.46,-.03,.92),(.385,-.215,.87)]]
    def f(P):
        d=ell(P,(0,0,.98),(.212,.140,.20));d=ihop(d,ell(P,(0,0,.74),(.180,.135,.16)),.09);d=ihop(d,armar(P,arm,(.078,.064,.052)),.03)
        d=ihop(d,linje(P,[(-.07,0,.66),(-.085,-.03,.36),(-.055,.0,.09)],[.098,.080,.062],.02),.03);d=ihop(d,linje(P,[(.08,0,.66),(.36,-.10,.55),(.60,-.10,.33)],[.098,.080,.062],.02),.03)
        d=ihop(d,ihop(ell(P,(-.075,-.08,.035),(.056,.12,.05)),ell(P,(-.06,.0,.06),(.05,.06,.06)),.03),.01);d=ihop(d,ell(P,(.665,-.135,.33),(.055,.075,.12),(-.35,.55,0)),.02)
        k=np.sqrt((np.sqrt(P[...,0]**2+P[...,1]**2)-.115)**2+((P[...,2]-1.115)*.7)**2)-.018;return ihop(d,k,.01)
    kropp(G,f,(-.55,-.33,-.01),(.80,.2,1.22),bm,res=.0065)
    hand(G@ram((-.315,-.225,.90),(.5,-.6,-.2),(.8,.5,-.2)),(.5,.5,.5),.8,1);hand(G@ram((.385,-.215,.87),(-.4,-.7,-.2),(-.8,.4,-.2)),(.5,.5,.5),.8,-1)
    A=G@T(.02,-.245,.88,ry=.10)
    def dr(P):
        x=P[...,0];b=.008*np.abs(np.mod(x/.026,1)-.5)*4
        d=lada(P,(0,.01,0),(.155,.080,.170),.004)-b*(np.abs(x)<.15)
        d=np.minimum(d*.6,lada(P,(-.205,0,0),(.062,.092,.195),.02));d=np.minimum(d,lada(P,(.205,0,0),(.058,.092,.190),.02))
        for i in range(9): d=np.minimum(d,lada(P,(-.235,-.095,-.15+.0375*i),(.026,.012,.0135),.004))
        for i in range(5):
            for j in range(3): d=np.minimum(d,np.linalg.norm(P-np.array((.185+.022*j,-.094,-.10+.05*i),np.float32),axis=-1)-.0095)
        return d
    kropp(A,dr,(-.29,-.13,-.22),(.29,.12,.22),bm,res=.0042)
    for o in set(bpy.data.objects)-fore: o.data.materials.clear();o.data.materials.append(bm);o['staty']=1
def sockel(x,y,m):
    st=mat('granit',(.76,.72,.66),ra=.85,korn=.35,skala=45)
    for s,z,h in((2.2,.10,.2),(1.7,.30,.2),(1.02,.48,.16),(.80,1.20,1.36),(.96,1.93,.12),(.72,2.04,.12)): box((x,y,z),(s,s,h),st,.02)
    box((x,y-.405,1.25),(.44,.02,.26),mat('skylt',(.72,.58,.34),ra=.35,metall=.8,korn=.1),.008)
