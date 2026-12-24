import sys;from prov import *;from torg import *
B=int(sys.argv[1]);sp=int(sys.argv[2])
bpy.ops.wm.read_factory_settings(use_empty=True);s=start(B,round(B*844/390),sp);s.view_settings.look='AgX - Base Contrast';ljus(3.4,(.86,.90,1.0),.85)
s.view_settings.exposure=.12
fl=bpy.data.lights.new('fyll','AREA');fl.energy=330;fl.size=5;fl.color=(1,.90,.78);fo=bpy.data.objects.new('fyll',fl);bpy.context.collection.objects.link(fo);fo.location=(-1.5,-7,3.2);fo.rotation_euler=(Vector((0,0,1.1))-fo.location).to_track_quat('-Z','Y').to_euler()
m=material();bpy.ops.mesh.primitive_plane_add(size=60,location=(0,10,0));bpy.context.object.data.materials.append(sten())
hus(m);sockel(.05,4.5,m);staty(T(.05,4.5,2.09,s=1.12))
gr=mat('blad',(.42,.55,.36),ra=.7,korn=.1,sss=.1);ter=mat('terra',(.75,.46,.34),ra=.85,korn=.3,skala=60)
stand(-2.05,3.6,m,mat('d1',(.52,.66,.56),ra=.9,korn=.3,skala=120),mat('d2',(.95,.91,.82),ra=.9,korn=.3,skala=120),.12)
stand(2.25,3.9,m,mat('d3',(.80,.45,.36),ra=.9,korn=.3,skala=120),mat('d4',(.95,.91,.82),ra=.9,korn=.3,skala=120),-.12)
for x,y,k,h in((-1.0,2.9,1.0,.42),(1.12,2.8,1.05,.46),(-.62,3.2,.7,0),(.80,3.1,.7,0)): kruka(x,y,k,ter,gr,h)
kvinna(T(-1.05,.05,0,rz=.18));man(T(-.37,.42,0,rz=.10,s=1.04));farbror(T(.40,.0,0,rz=-.05));tjej(T(1.07,.32,0,rz=-.16,s=.97))
c=bpy.data.cameras.new('k');c.sensor_fit='HORIZONTAL';c.lens=36*10/2.95;c.shift_y=-.03;c.clip_end=200;o=bpy.data.objects.new('k',c);bpy.context.collection.objects.link(o);o.location=(0,-10,1.45);o.rotation_euler=(math.pi/2,0,0);s.camera=o
s.render.film_transparent=True;s.render.image_settings.color_mode='RGBA';bpy.ops.wm.save_as_mainfile(filepath='scen.blend')
for vad in sys.argv[3:]:
    for o in bpy.data.objects:
        st=o.get('staty',0)
        if o.type=='MESH': o.hide_render={'allt':False,'bak':bool(st),'staty':not st}[vad]
    s.render.filepath=f'ut_{vad}.png';bpy.ops.render.render(write_still=True)
