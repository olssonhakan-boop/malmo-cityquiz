# Modellering: former som smälter ihop (SDF) -> nät i Blender
import bpy, numpy as np, math
from skimage.measure import marching_cubes
from mathutils import Matrix, Vector
def rot(P,c,r):
    Q=P-np.array(c,np.float32)
    if r is None: return Q
    M=np.array(Matrix.Rotation(r[2],3,'Z')@Matrix.Rotation(r[1],3,'Y')@Matrix.Rotation(r[0],3,'X'),np.float32)
    return Q@M
def ell(P,c,r,ro=None):
    Q=rot(P,c,ro);r=np.array(r,np.float32);k0=np.sqrt(((Q/r)**2).sum(-1));k1=np.sqrt(((Q/r**2)**2).sum(-1))
    return k0*(k0-1)/np.maximum(k1,1e-6)
def kap(P,a,b,ra,rb=None):
    rb=ra if rb is None else rb;a=np.array(a,np.float32);b=np.array(b,np.float32);ab=b-a
    t=np.clip(((P-a)@ab)/max(ab@ab,1e-9),0,1);return np.linalg.norm(P-a-t[...,None]*ab,axis=-1)-(ra+(rb-ra)*t)
def lada(P,c,s,r=.01,ro=None):
    q=np.abs(rot(P,c,ro))-(np.array(s,np.float32)-r);return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def ihop(a,b,k=.02):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def bort(a,b,k=.01): return -ihop(-a,b,k)
def linje(P,pts,rad,k=.02):
    d=None
    for i in range(len(pts)-1):
        e=kap(P,pts[i],pts[i+1],rad[i],rad[i+1]);d=e if d is None else ihop(d,e,k)
    return d
def nat(namn,f,lo,hi,res,mat,farg=None,M=None):
    lo=np.array(lo,np.float32);hi=np.array(hi,np.float32);n=np.ceil((hi-lo)/res).astype(int)+1
    ax=[lo[i]+np.arange(n[i],dtype=np.float32)*res for i in range(3)]
    D=np.empty(n,np.float32)
    for i in range(0,n[0],24):
        g=np.stack(np.meshgrid(ax[0][i:i+24],ax[1],ax[2],indexing='ij'),-1);D[i:i+24]=f(g)
    v,t,_,_=marching_cubes(D,0,spacing=(res,)*3);v=v.astype(np.float32)+lo
    me=bpy.data.meshes.new(namn);me.from_pydata(v.tolist(),[],t[:,::-1].tolist());me.update()
    me.polygons.foreach_set('use_smooth',np.ones(len(t),bool))
    if farg is not None:
        c=np.ones((len(v),4),np.float32);c[:,:3]=np.array(farg(v),np.float32)**2.2
        a=me.color_attributes.new('Col','FLOAT_COLOR','POINT');a.data.foreach_set('color',c.ravel())
    ob=bpy.data.objects.new(namn,me);bpy.context.collection.objects.link(ob);me.materials.append(mat)
    if M is not None: ob.matrix_world=M
    return ob
def lin(c): return tuple(x**2.2 for x in c)+(1,)
def mat(namn,farg=None,ra=.55,sss=0,korn=.12,skala=260,vert=False,glans=.35,vav=False,metall=0):
    m=bpy.data.materials.new(namn);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;b=N['Principled BSDF']
    b.inputs['Roughness'].default_value=ra;b.inputs['Specular IOR Level'].default_value=glans;b.inputs['Metallic'].default_value=metall
    tc=N.new('ShaderNodeTexCoord');no=N.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=skala;no.inputs['Detail'].default_value=3;L.new(tc.outputs['Object'],no.inputs['Vector'])
    if vert: k=N.new('ShaderNodeVertexColor');k.layer_name='Col';ut=k.outputs[0]
    else: k=N.new('ShaderNodeRGB');k.outputs[0].default_value=lin(farg);ut=k.outputs[0]
    # lätt färgvariation, som lera/filt
    mx=N.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1
    mr=N.new('ShaderNodeMapRange');mr.inputs[1].default_value=.3;mr.inputs[2].default_value=.7;mr.inputs[3].default_value=.86;mr.inputs[4].default_value=1.1;L.new(no.outputs[0],mr.inputs[0])
    L.new(ut,mx.inputs[6]);L.new(mr.outputs[0],mx.inputs[7]);L.new(mx.outputs[2],b.inputs['Base Color'])
    bu=N.new('ShaderNodeBump');bu.inputs['Strength'].default_value=korn;bu.inputs['Distance'].default_value=.004;L.new(no.outputs[0],bu.inputs['Height']);L.new(bu.outputs[0],b.inputs['Normal'])
    if sss: b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=(1,.35,.2);b.inputs['Subsurface Scale'].default_value=.02
    return m
def ogonmat(iris):
    m=bpy.data.materials.new('oga');m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;b=N['Principled BSDF'];b.inputs['Roughness'].default_value=.06;b.inputs['Coat Weight'].default_value=0;b.inputs['Specular IOR Level'].default_value=.6
    tc=N.new('ShaderNodeTexCoord');sx=N.new('ShaderNodeSeparateXYZ');L.new(tc.outputs['Object'],sx.inputs[0])
    r=N.new('ShaderNodeValToRGB');r.color_ramp.interpolation='LINEAR';e=r.color_ramp.elements
    e[0].position=0;e[0].color=(.93,.89,.84,1);e[1].position=1;e[1].color=(.004,.003,.003,1)
    mk=lin(tuple(x*.45 for x in iris));lj=lin(iris)
    for p,c in((.765,(.93,.89,.84,1)),(.785,mk),(.84,lj),(.89,lj),(.905,(.004,.003,.003,1))): q=e.new(p);q.color=c
    mu=N.new('ShaderNodeMath');mu.operation='MULTIPLY';mu.inputs[1].default_value=-1;L.new(sx.outputs[1],mu.inputs[0]);L.new(mu.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color']);return m
def kula(namn,c,r,m,M=None,rikt=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32);o=bpy.context.object;o.name=namn;o.data.materials.append(m);bpy.ops.object.shade_smooth()
    T=Matrix.Translation(c)@(rikt or Matrix())@Matrix.Diagonal((*((r,)*3 if np.isscalar(r) else r),1));o.matrix_world=(M or Matrix())@T;return o
