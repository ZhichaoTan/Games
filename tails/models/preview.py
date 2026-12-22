"""Quick Blender/Cycles pictures of a mesh (vertex colours + eyes), several views on one sheet."""
import bpy, numpy as np, math, os
from mathutils import Vector
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.75, 0.85, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.75
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.cycles.device = 'CPU'; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
    sc.cycles.max_bounces = 4
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = 3.6; l.angle = 0.12; l.color = (1, 0.93, 0.82); lo = bpy.data.objects.new('sun', l); lo.rotation_euler = (math.radians(48), math.radians(8), math.radians(35)); sc.collection.objects.link(lo)
    return sc
TB = lambda v: np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)   # Y up / Z forward -> Blender Z up / -Y forward
def add_mesh(name, v, f, col=None, nrm=None, rough=0.75, sss=0.0, spec=0.3):
    me = bpy.data.meshes.new(name); me.from_pydata(TB(v).tolist(), [], f.tolist()); me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    if nrm is not None: me.normals_split_custom_set_from_vertices(TB(nrm).tolist())
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = spec
    if col is not None:
        if np.ndim(col) == 1: b.inputs['Base Color'].default_value = (*[float(c) ** 2.2 for c in col], 1)
        else:
            at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); c = np.concatenate([np.clip(col, 0, 1) ** 2.2, np.ones((len(col), 1))], 1).astype(np.float32); at.data.foreach_set('color', c.ravel())
            n = m.node_tree.nodes.new('ShaderNodeVertexColor'); n.layer_name = 'Col'; m.node_tree.links.new(n.outputs[0], b.inputs['Base Color'])
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (0.05, 0.02, 0.01)
    me.materials.append(m); return ob
def ball(name, c, r, col, rough=0.05, n=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=n * 2, ring_count=n, radius=r, location=(c[0], -c[2], c[1])); o = bpy.context.object; bpy.ops.object.shade_smooth()
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*[x ** 2.2 for x in col], 1); b.inputs['Roughness'].default_value = rough; o.data.materials.append(m); return o
def ground():
    bpy.ops.mesh.primitive_plane_add(size=20); o = bpy.context.object; m = bpy.data.materials.new('g'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.35, 0.5, 0.22, 1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1; o.data.materials.append(m)
VIEWS = {'q': (32, 12, 3.2, 0.45), 'side': (90, 5, 3.4, 0.42), 'front': (0, 6, 2.6, 0.5), 'back': (180 - 28, 22, 3.4, 0.42), 'face': (24, 8, 1.35, None), 'faceF': (0, 2, 1.35, None), 'top': (120, 60, 3.6, 0.4), 'rear': (180, 18, 3.0, 0.42), 'faceS': (80, 4, 1.35, None)}
def sheet(path, views=('q', 'side', 'front', 'back'), size=(560, 460), head=(0, .62, .55), lens=60, cols=2, samples=24):
    from PIL import Image
    sc = bpy.context.scene; sc.cycles.samples = samples; cam = bpy.data.cameras.new('c'); cam.lens = lens; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
    sc.render.resolution_x, sc.render.resolution_y = size; ims = []
    for v in views:
        az, el, d, h = VIEWS[v]; t = Vector((head[0], -head[2], head[1])) if h is None else Vector((0, -0.05, h)); a, e = math.radians(az), math.radians(el)
        # az 0 = looking at the face (the animal looks to -Y in Blender); 90 = its left side
        co.location = t + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * d
        co.rotation_euler = (t - co.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = '/tmp/_v.png'; bpy.ops.render.render(write_still=True); ims.append(Image.open('/tmp/_v.png').convert('RGB').copy())
    W, H = size; rows = -(-len(ims) // cols); S = Image.new('RGB', (W * cols, H * rows))
    for i, im in enumerate(ims): S.paste(im, ((i % cols) * W, (i // cols) * H))
    S.save(path)
