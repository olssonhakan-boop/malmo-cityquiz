from huvud import *
def start(w,h,sp,proc=100):
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=sp;s.cycles.use_denoising=True;s.cycles.adaptive_threshold=.03;s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=proc;s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.render.image_settings.file_format='PNG'
    s.cycles.max_bounces=5;s.render.threads_mode='AUTO';return s
def ljus(e_sol=3.2,himmel=(.80,.88,1.0),st=.75):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(*himmel,1);w.node_tree.nodes['Background'].inputs[1].default_value=st
    l=bpy.data.lights.new('sol','SUN');l.energy=e_sol;l.angle=.25;l.color=(1,.93,.82);o=bpy.data.objects.new('sol',l);bpy.context.collection.objects.link(o);o.rotation_euler=(math.radians(48),math.radians(-8),math.radians(-38))
def kamera(pos,mot,lens):
    c=bpy.data.cameras.new('k');c.lens=lens;o=bpy.data.objects.new('k',c);bpy.context.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(mot)-Vector(pos)).to_track_quat('-Z','Y').to_euler();bpy.context.scene.camera=o
if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True);s=start(900,500,48);ljus()
    huvud(Matrix.Translation((-.32,0,0))@Matrix.Rotation(.45,4,'Z'),(.52,.335,.255),blick=(.1,0),nasa=1.12,brynb=.0105)
    huvud(Matrix.Translation((.32,0,0))@Matrix.Rotation(-.35,4,'Z'),(.90,.68,.55),iris=(.25,.42,.45),bryn=(.35,.22,.14),kind=.3)
    kamera((0,-2.6,.05),(0,0,-.03),75);s.render.filepath='/tmp/v.png'
    import time;t=time.time();bpy.ops.render.render(write_still=True);print('TID',time.time()-t)
