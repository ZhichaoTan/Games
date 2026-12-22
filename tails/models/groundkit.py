"""Ground pictures (road, land): a real little landscape of pebbles, straw, leaves is built, seen from straight above in Blender, and saved as a picture that repeats.
   colour = how it looks under an even white sky; alpha = height (for small bumps of light). Files: assets/<world>-road.webp, assets/<world>-land.webp (512 x 512)."""
import numpy as np, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from propkit import *
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
def tnoise(u, v, cells, octaves=4, seed=0, pers=.5):
    """noise that repeats every 1 in u and v"""
    s = 0; a = 1; t = 0
    for k in range(octaves):
        n = cells * 2 ** k; g = np.random.default_rng(seed + 31 * k).random((n, n)); x, y = u * n, v * n; i, j = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = x - i, y - j; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); q = lambda b, c: g[(j + b) % n, (i + c) % n]
        s = s + a * ((q(0, 0) * (1 - fx) + q(0, 1) * fx) * (1 - fy) + (q(1, 0) * (1 - fx) + q(1, 1) * fx) * fy); t += a; a *= pers
    return s / t
def floor(size, height, color, n=260):
    """the ground itself: height(u, v) and color(u, v, h) with u, v in 0..1 (must repeat)"""
    g = np.arange(n) / n; U, W = np.meshgrid(g, g); u, v = U.ravel(), W.ravel(); h = height(u, v); c = color(u, v, h); i = np.arange(n * n).reshape(n, n); a = np.append(i, i[:, :1], 1); f = []; x = (u - .5) * size; z = (v - .5) * size; P = np.stack([x, h, z], 1); E = P.reshape(n, n, 3); E = np.concatenate([E, E[:, :1] + [size, 0, 0]], 1); E = np.concatenate([E, E[:1] + [0, 0, size]], 0); Cc = np.asarray(c, F).reshape(n, n, 3); Cc = np.concatenate([Cc, Cc[:, :1]], 1); Cc = np.concatenate([Cc, Cc[:1]], 0); m = n + 1; k = np.arange(m * m).reshape(m, m); q = k[:-1, :-1].ravel(); f = np.concatenate([np.stack([q, q + m, q + 1], 1), np.stack([q + 1, q + m, q + m + 1], 1)]); o = Mesh(E.reshape(-1, 3), f, (1, 1, 1), nn=np.tile(V(0, 1, 0), (m * m, 1))); o.c = np.clip(Cc.reshape(-1, 3), 0, 1).astype(F); return o
def scatter(size, n, make, height, seed=0, sink=.3, tilt=20):
    """n copies: make(r) -> Mesh; each is put at a random place on height(u, v)"""
    r = np.random.default_rng(seed); o = []
    for _ in range(n): m = make(r); u, v = r.random(2); y = float(height(np.array([u]), np.array([v]))[0]); hh = m.v[:, 1].max(); o.append(m.turn(r.normal() * tilt * .4, r.uniform(0, 360), r.normal() * tilt * .4).move((u - .5) * size, y - hh * sink, (v - .5) * size))
    return join(*o)
def bake_ground(name, size, meshes, res=512, samples=48, sat=1.0, hi=None, q=82):
    import bpy; t0 = time.time(); m = join(*meshes); sc = bpy.data.scenes[0]; [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]
    me = bpy.data.meshes.new('g'); v = m.v[:, [0, 2, 1]] * [1, -1, 1]; me.vertices.add(len(v)); me.vertices.foreach_set('co', v.astype(np.float32).ravel()); f = m.f[:, ::1]; me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.astype(np.int32).ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 3, dtype=np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(f), bool)); ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.concatenate([lin(m.c), np.ones((len(v), 1))], 1).astype(np.float32).ravel()); me.update(calc_edges=True); me.validate()
    mat = bpy.data.materials.new('g'); mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear(); at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'Col'; df = nt.nodes.new('ShaderNodeBsdfDiffuse'); ou = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(at.outputs['Color'], df.inputs['Color']); nt.links.new(df.outputs[0], ou.inputs[0]); me.materials.append(mat)
    for i in (-1, 0, 1):
        for j in (-1, 0, 1): o = bpy.data.objects.new(f'g{i}{j}', me); o.location = (i * size, j * size, 0); sc.collection.objects.link(o)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = size; co = bpy.data.objects.new('c', cam); co.location = (0, 0, 20); sc.collection.objects.link(co); sc.camera = co; w = bpy.data.worlds.new('w') if not sc.world else sc.world; sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
    sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3; sc.render.resolution_x = sc.render.resolution_y = res; sc.render.resolution_percentage = 100; sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'; sc.render.film_transparent = False; tmp = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.cache'); os.makedirs(tmp, exist_ok=True); sc.render.filepath = f'{tmp}/{name}_c.png'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 3
    try: bpy.ops.render.render(write_still=True)
    except Exception as e: sc.cycles.use_denoising = False; bpy.ops.render.render(write_still=True)
    nt.nodes.clear(); ge = nt.nodes.new('ShaderNodeNewGeometry'); se = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); em = nt.nodes.new('ShaderNodeEmission'); ou = nt.nodes.new('ShaderNodeOutputMaterial'); lo = float(np.percentile(m.v[:, 1], 1)); up = float(m.v[:, 1].max() if hi is None else hi); mr.inputs[1].default_value = lo; mr.inputs[2].default_value = up; nt.links.new(ge.outputs['Position'], se.inputs[0]); nt.links.new(se.outputs['Z'], mr.inputs[0]); nt.links.new(mr.outputs[0], em.inputs['Color']); nt.links.new(em.outputs[0], ou.inputs[0]); sc.cycles.samples = 8; sc.cycles.use_denoising = False; sc.view_settings.view_transform = 'Raw'; sc.render.filepath = f'{tmp}/{name}_h.png'; bpy.ops.render.render(write_still=True)
    from PIL import Image
    a = np.asarray(Image.open(f'{tmp}/{name}_c.png').convert('RGB'), F) / 255; h = np.asarray(Image.open(f'{tmp}/{name}_h.png').convert('L')); g = a.mean(2, keepdims=True); a = np.clip(g + (a - g) * sat, 0, 1); im = np.dstack([(a * 255 + .5).astype(np.uint8), np.maximum(h, 4)]); p = f'{OUT}/{name}.webp'; Image.fromarray(im).save(p, quality=q, alpha_quality=60, method=6, exact=True); print(name, os.path.getsize(p) // 1024, 'KB', round(time.time() - t0, 1), 's', flush=True)
