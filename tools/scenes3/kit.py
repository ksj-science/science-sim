# 시작 화면 그림 도구(Blender Cycles). 배경·조명 = 실제 장소 사진(HDRI), 물건 = 스캔 모델 — 모두 Poly Haven CC0
import bpy, bmesh, math, os, random, sys
from mathutils import Vector as V, Matrix, Euler, noise
R = os.environ.get('ASSETS') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../.work/app/ph')
R = os.path.abspath(R)
rad = math.radians
def C(h):
    if not isinstance(h, str): return (*h[:3], 1)
    h = h.lstrip('#'); f = lambda c: c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4
    return (*[f(int(h[i:i+2], 16)/255) for i in (0, 2, 4)], 1)

def reset(samples=64, seed=1):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(seed); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles
    c.samples = samples; c.use_denoising = True; c.use_adaptive_sampling = True; c.adaptive_threshold = .02
    c.max_bounces = 12; c.transmission_bounces = 12; c.transparent_max_bounces = 16; c.volume_bounces = 0
    c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.sample_clamp_direct = 40
    s.render.resolution_x = s.render.resolution_y = 820; s.render.use_persistent_data = False
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    return s

# ---- 배경 ----
def world(name=None, deg=180, power=1, col=None, show=None, pitch=0, res=None, showpow=None, tint=None):
    """name=장소 사진, deg=카메라가 바라볼 방향(사진 가로 0~360), show=배경에만 쓸 색 또는 다른 사진"""
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; t = w.node_tree; N = t.nodes; L = t.links
    N.clear(); out = N.new('ShaderNodeOutputWorld')
    def bg(n, p, d, pt=0):
        b = N.new('ShaderNodeBackground'); b.inputs[1].default_value = p
        if n in HD() :
            e = N.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(f'{R}/{n}/{n}.hdr', check_existing=True)
            m = N.new('ShaderNodeMapping'); m.inputs['Rotation'].default_value = (rad(pt), 0, rad(90-d)); g = N.new('ShaderNodeTexCoord')
            L.new(g.outputs['Generated'], m.inputs[0]); L.new(m.outputs[0], e.inputs[0]); L.new(e.outputs[0], b.inputs[0])
        else: b.inputs[0].default_value = C(n)
        return b
    a = bg(name or col or '#888888', power, deg, pitch)
    if show is None and showpow is None: L.new(a.outputs[0], out.inputs[0]); return w
    b = bg(show or name, showpow if showpow is not None else power, deg, pitch)
    if tint and b.inputs[0].links:
        q = N.new('ShaderNodeMix'); q.data_type = 'RGBA'; q.blend_type = 'MULTIPLY'; q.inputs[0].default_value = 1; q.inputs[7].default_value = C(tint); k_ = b.inputs[0].links[0].from_socket; L.new(k_, q.inputs[6]); L.new(q.outputs[2], b.inputs[0])
    p = N.new('ShaderNodeLightPath'); x = N.new('ShaderNodeMixShader')
    L.new(p.outputs['Is Camera Ray'], x.inputs[0]); L.new(a.outputs[0], x.inputs[1]); L.new(b.outputs[0], x.inputs[2]); L.new(x.outputs[0], out.inputs[0]); return w
_hd = None
def HD():
    global _hd
    if _hd is None: _hd = {d for d in os.listdir(R) if os.path.exists(f'{R}/{d}/{d}.hdr')}
    return _hd

def cam(pos, look, fov=40, f=None, blur=0, roll=0):
    """blur = 조리개 반지름(클수록 배경이 흐림), f = 초점 맞출 곳"""
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); link(o); c.angle = rad(fov); c.clip_end = 5000; c.clip_start = .005
    o.location = pos; d = V(look)-V(pos); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); o.rotation_euler.rotate_axis('Z', rad(roll))
    if blur: c.dof.use_dof = True; c.dof.focus_distance = (V(f or look)-V(pos)).length; c.dof.aperture_fstop = max(.05, c.lens/1000/(2*blur))
    bpy.context.scene.camera = o; return o
def link(o): bpy.context.scene.collection.objects.link(o); return o
def sun(d=(-.4, .3, -1), p=3, col='#fff1dd', soft=2):
    l = bpy.data.lights.new('s', 'SUN'); l.energy = p; l.color = C(col)[:3]; l.angle = rad(soft); o = link(bpy.data.objects.new('s', l)); o.rotation_euler = V(d).to_track_quat('-Z', 'Y').to_euler(); return o
def area(pos, look, size=1, p=50, col='#ffffff', vis=False):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = p; l.size = size; l.color = C(col)[:3]; o = link(bpy.data.objects.new('a', l)); o.location = pos
    o.rotation_euler = (V(look)-V(pos)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = vis; return o
def spot(pos, look, ang=40, p=200, col='#ffffff', soft=.3, r=.05):
    l = bpy.data.lights.new('p', 'SPOT'); l.energy = p; l.spot_size = rad(ang); l.spot_blend = soft; l.color = C(col)[:3]; l.shadow_soft_size = r
    o = link(bpy.data.objects.new('p', l)); o.location = pos; o.rotation_euler = (V(look)-V(pos)).to_track_quat('-Z', 'Y').to_euler(); return o
def point(pos, p=20, col='#ffd9a0', r=.05):
    l = bpy.data.lights.new('p', 'POINT'); l.energy = p; l.color = C(col)[:3]; l.shadow_soft_size = r; o = link(bpy.data.objects.new('p', l)); o.location = pos; return o

# ---- 재질 ----
def mat(col='#cccccc', rough=.5, metal=0, bump=0, bs=20, sss=0, emit=0, ecol=None, trans=0, ior=1.45, coat=0, vary=0, vs=5, alpha=1, sheen=0, aniso=0, col2=None, sssr=(1, .3, .15), detail=6):
    m = bpy.data.materials.new('m'); m.use_nodes = True; T = m.node_tree; N = T.nodes; L = T.links; b = N['Principled BSDF'] if 'Principled BSDF' in N else next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    I = b.inputs; I['Base Color'].default_value = C(col); I['Roughness'].default_value = rough; I['Metallic'].default_value = metal; I['IOR'].default_value = ior
    I['Transmission Weight'].default_value = trans; I['Coat Weight'].default_value = coat; I['Alpha'].default_value = alpha; I['Sheen Weight'].default_value = sheen; I['Anisotropic'].default_value = aniso; I['Coat Roughness'].default_value = .05
    if sss: I['Subsurface Weight'].default_value = 1; I['Subsurface Scale'].default_value = sss; I['Subsurface Radius'].default_value = sssr
    if emit: I['Emission Color'].default_value = C(ecol or col); I['Emission Strength'].default_value = emit
    if bump or vary or col2:
        g = N.new('ShaderNodeTexCoord')
    if bump:
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bs; n.inputs['Detail'].default_value = detail; u = N.new('ShaderNodeBump'); u.inputs['Strength'].default_value = min(1, bump); u.inputs['Distance'].default_value = .02*max(1, bump)
        L.new(g.outputs['Object'], n.inputs['Vector']); L.new(n.outputs[0], u.inputs['Height']); L.new(u.outputs[0], I['Normal'])
    if col2 or vary:
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = vs; n.inputs['Detail'].default_value = 8; n.inputs['Roughness'].default_value = .6; L.new(g.outputs['Object'], n.inputs['Vector'])
        r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .65; c = C(col); d = C(col2) if col2 else tuple(x*(1-vary) for x in c[:3])+(1,)
        r.color_ramp.elements[0].color = d; r.color_ramp.elements[1].color = c; L.new(n.outputs[0], r.inputs[0]); L.new(r.outputs[0], I['Base Color'])
    return m
def glass(col='#ffffff', ior=1.5, rough=0, dens=0, dcol=None, bump=0, bs=6, shadow=.85):
    """유리·물. 그림자는 밝게, dens=속 색 짙기(dcol)"""
    m = bpy.data.materials.new('g'); m.use_nodes = True; T = m.node_tree; N = T.nodes; L = T.links; N.clear()
    o = N.new('ShaderNodeOutputMaterial'); g = N.new('ShaderNodeBsdfGlass'); g.inputs['Color'].default_value = C(col); g.inputs['IOR'].default_value = ior; g.inputs['Roughness'].default_value = rough
    t = N.new('ShaderNodeBsdfTransparent'); c = C(dcol or col); t.inputs[0].default_value = tuple(x*shadow for x in c[:3])+(1,); p = N.new('ShaderNodeLightPath'); x = N.new('ShaderNodeMixShader')
    L.new(p.outputs['Is Shadow Ray'], x.inputs[0]); L.new(g.outputs[0], x.inputs[1]); L.new(t.outputs[0], x.inputs[2]); L.new(x.outputs[0], o.inputs[0])
    if dens: a = N.new('ShaderNodeVolumeAbsorption'); a.inputs[0].default_value = C(dcol or col); a.inputs[1].default_value = dens; L.new(a.outputs[0], o.inputs[1])
    if bump:
        k = N.new('ShaderNodeTexCoord'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bs; n.inputs['Detail'].default_value = 4; u = N.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .05
        L.new(k.outputs['Object'], n.inputs[0]); L.new(n.outputs[0], u.inputs['Height']); L.new(u.outputs[0], g.inputs['Normal'])
    return m
def emis(col='#ffffff', p=5):
    m = bpy.data.materials.new('e'); m.use_nodes = True; N = m.node_tree.nodes; N.clear(); o = N.new('ShaderNodeOutputMaterial'); e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = C(col); e.inputs[1].default_value = p; m.node_tree.links.new(e.outputs[0], o.inputs[0]); return m
def vol(col='#ffffff', dens=1, ns=3, lo=.45, hi=.75, emit=0, ecol='#ff8030', fall=True, absorb=None, stretch=(1, 1, 1), an=.3):
    """연기·김·불빛 덩어리(물체 모양 안쪽, 가장자리로 갈수록 옅어짐)"""
    m = bpy.data.materials.new('v'); m.use_nodes = True; T = m.node_tree; N = T.nodes; L = T.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); p = N.new('ShaderNodeVolumePrincipled')
    p.inputs['Color'].default_value = C(col); p.inputs['Anisotropy'].default_value = an; k = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = ns; n.inputs['Detail'].default_value = 6; n.inputs['Distortion'].default_value = .6; r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = lo; r.inputs[2].default_value = hi
    L.new(k.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs[0]); L.new(n.outputs[0], r.inputs[0]); last = r.outputs[0]
    if fall:
        ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L.new(k.outputs['Object'], ln.inputs[0]); f = N.new('ShaderNodeMapRange'); f.inputs[1].default_value = 1; f.inputs[2].default_value = .3; L.new(ln.outputs['Value'], f.inputs[0])
        x = N.new('ShaderNodeMath'); x.operation = 'MULTIPLY'; L.new(last, x.inputs[0]); L.new(f.outputs[0], x.inputs[1]); last = x.outputs[0]
    d = N.new('ShaderNodeMath'); d.operation = 'MULTIPLY'; d.inputs[1].default_value = dens; L.new(last, d.inputs[0]); L.new(d.outputs[0], p.inputs['Density'])
    if emit: e = N.new('ShaderNodeMath'); e.operation = 'MULTIPLY'; e.inputs[1].default_value = emit; L.new(last, e.inputs[0]); L.new(e.outputs[0], p.inputs['Emission Strength']); p.inputs['Emission Color'].default_value = C(ecol)
    L.new(p.outputs[0], o.inputs[1]); return m
def img(path, rough=.6, emit=0, metal=0, bumpimg=None, bd=.02, uv=True):
    m = bpy.data.materials.new('i'); m.use_nodes = True; T = m.node_tree; N = T.nodes; L = T.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); i = N.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(path, check_existing=True); L.new(i.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: L.new(i.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    if bumpimg: j = N.new('ShaderNodeTexImage'); j.image = bpy.data.images.load(bumpimg, check_existing=True); j.image.colorspace_settings.name = 'Non-Color'; u = N.new('ShaderNodeBump'); u.inputs['Distance'].default_value = bd; L.new(j.outputs[0], u.inputs['Height']); L.new(u.outputs[0], b.inputs['Normal'])
    return m
def tex(name, scale=1, disp=False):
    """Poly Haven 재질. scale = 무늬 되풀이 횟수(클수록 잘게)"""
    with bpy.data.libraries.load(f'{R}/{name}/{name}.blend') as (a, b): b.materials = list(a.materials)[:1] if name not in a.materials else [name]
    m = b.materials[0].copy(); T = m.node_tree
    if scale != 1:
        g = T.nodes.new('ShaderNodeTexCoord'); mp = T.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,)*3; T.links.new(g.outputs['UV'], mp.inputs[0])
        for n in T.nodes:
            if n.type == 'TEX_IMAGE':
                for l in list(n.inputs[0].links): T.links.remove(l)
                T.links.new(mp.outputs[0], n.inputs[0])
    return m

# ---- 모양 ----
def fin(o, m=None, loc=(0, 0, 0), rot=(0, 0, 0), sc=1, smooth=True):
    if m:
        o.data.materials.clear(); o.data.materials.append(m)
    o.location = loc; o.rotation_euler = [rad(a) for a in rot]; o.scale = (sc,)*3 if isinstance(sc, (int, float)) else sc
    if smooth and o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
    return o
def mesh(vs, fs, m=None, smooth=True, **k):
    d = bpy.data.meshes.new('m'); d.from_pydata(vs, [], fs); d.update(); return fin(link(bpy.data.objects.new('m', d)), m, smooth=smooth, **k)
def bm(fn, m=None, smooth=True, **k):
    b = bmesh.new(); fn(b); d = bpy.data.meshes.new('m'); b.to_mesh(d); b.free(); return fin(link(bpy.data.objects.new('m', d)), m, smooth=smooth, **k)
def ball(r=1, m=None, loc=(0, 0, 0), seg=64, **k): return bm(lambda b: bmesh.ops.create_uvsphere(b, u_segments=seg, v_segments=seg//2, radius=r, calc_uvs=True) if b.loops.layers.uv.new() else 0, m, loc=loc, **k)
def ico(r=1, m=None, loc=(0, 0, 0), sub=4, **k): return bm(lambda b: bmesh.ops.create_icosphere(b, subdivisions=sub, radius=r), m, loc=loc, **k)
def box(x, y, z, m=None, loc=(0, 0, 0), bev=.02, rot=(0, 0, 0), seg=3, **k):
    def f(b):
        b.loops.layers.uv.new(); bmesh.ops.create_cube(b, size=1, calc_uvs=True)
        for v in b.verts: v.co = V((v.co.x*x, v.co.y*y, v.co.z*z))
        if bev: bmesh.ops.bevel(b, geom=b.edges[:]+b.verts[:], offset=min(bev, x/2.1, y/2.1, z/2.1), segments=seg, affect='EDGES', profile=.5)
    return bm(f, m, loc=loc, rot=rot, **k) if not bev else shade(bm(f, m, loc=loc, rot=rot, **k))
def shade(o, a=35):
    try:
        bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=rad(a)); o.select_set(False)
    except Exception: pass
    return o
def cyl(r, h, m=None, loc=(0, 0, 0), r2=None, seg=64, bev=0, rot=(0, 0, 0), **k):
    r2 = r if r2 is None else r2; b = min(bev, h/2.1, r*.9) if bev else 0
    P = [(0, 0), (r-b, 0)] + ([(r-b+b*math.sin(a), b-b*math.cos(a)) for a in (rad(30), rad(60), rad(90))] if b else [(r, 0)]) + ([(r2-b+b*math.cos(a), h-b+b*math.sin(a)) for a in (0, rad(30), rad(60), rad(90))] if b else [(r2, h)]) + [(0, h)]
    return shade(lathe(P, m, seg, loc=loc, rot=rot, **k))
def lathe(P, m=None, seg=96, loc=(0, 0, 0), smooth=True, **k):
    """P = [(반지름, 높이)…]를 돌려 만든 그릇·컵"""
    vs, fs, R_ = [], [], []
    for r, z in P:
        if r < 1e-6: vs.append((0, 0, z)); R_.append([len(vs)-1]*seg)
        else: R_.append([len(vs)+i for i in range(seg)]); vs += [(r*math.cos(2*math.pi*i/seg), r*math.sin(2*math.pi*i/seg), z) for i in range(seg)]
    for a, b in zip(R_, R_[1:]):
        for i in range(seg):
            j = (i+1) % seg; q = [a[i], a[j], b[j], b[i]]; q = [x for n, x in enumerate(q) if x not in q[:n]]
            if len(q) > 2: fs.append(q)
    return mesh(vs, fs, m, loc=loc, smooth=smooth, **k)
def tube(P, r=.02, m=None, cyc=False, rr=None, res=8, sm=True, **k):
    """점들을 잇는 부드러운 관. rr = 점마다 굵기 배수"""
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 5; c.use_fill_caps = True; c.resolution_u = res
    s = c.splines.new('NURBS' if sm else 'POLY'); s.points.add(len(P)-1); s.use_cyclic_u = cyc
    for i, p in enumerate(P): s.points[i].co = (*p, 1); s.points[i].radius = rr[i] if rr else 1
    if sm: s.order_u = min(4, len(P)); s.use_endpoint_u = not cyc
    for s_ in c.splines: s_.use_smooth = True
    return fin(link(bpy.data.objects.new('t', c)), m, **k)
def plane(s=20, m=None, loc=(0, 0, 0), div=0, rot=(0, 0, 0), sy=None, **k):
    def f(b):
        b.loops.layers.uv.new(); bmesh.ops.create_grid(b, x_segments=max(1, div), y_segments=max(1, div), size=.5, calc_uvs=True)
        for v in b.verts: v.co.x *= s; v.co.y *= sy or s
    return bm(f, m, loc=loc, rot=rot, **k)
def catcher(s=60, z=0):
    """사진 속 땅에 그림자만 드리우는 바닥"""
    o = plane(s, loc=(0, 0, z)); o.is_shadow_catcher = True; return o
def mod(o, t, **k):
    x = o.modifiers.new(t, t)
    for a, b in k.items(): setattr(x, a, b)
    return x
def sub(o, n=2): mod(o, 'SUBSURF', levels=n, render_levels=n); return o
def rough(o, amp=.1, sc=2, oc=4, seed=0, fn=None, ax=None):
    """울퉁불퉁하게(바위·얼음·빵). fn(v) = 세기 배수"""
    off = V((seed*7.3, seed*3.1, seed*5.7)); d = o.data; ns = [v.normal.copy() for v in d.vertices]
    for v, n in zip(d.vertices, ns):
        h = noise.fractal(v.co*sc+off, 1, 2, oc, noise_basis='PERLIN_ORIGINAL')*amp*(fn(v.co) if fn else 1); v.co += (V(ax) if ax else n)*h
    d.update(); return o
def blob(E, m=None, res=.05, th=.6, **k):
    """여러 공을 매끈하게 이어 붙인 덩어리. E = [(x,y,z,r) 또는 (x,y,z,r,(sx,sy,sz),(rx,ry,rz))]"""
    d = bpy.data.metaballs.new('b'); d.resolution = d.render_resolution = res; d.threshold = th; o = link(bpy.data.objects.new('b', d))
    for e in E:
        x = d.elements.new(type='ELLIPSOID' if len(e) > 4 else 'BALL'); x.co = e[:3]; x.radius = e[3]*1.35
        if len(e) > 4: x.size_x, x.size_y, x.size_z = e[4]
        if len(e) > 5: x.rotation = Euler([rad(a) for a in e[5]]).to_quaternion()
    bpy.context.view_layer.update(); g = bpy.context.evaluated_depsgraph_get(); q = bpy.data.meshes.new_from_object(o.evaluated_get(g)); bpy.data.objects.remove(o)
    return fin(link(bpy.data.objects.new('b', q)), m, **k)
def copy(o, loc=None, rot=None, sc=None):
    n = o.copy(); link(n)
    for c in o.children: 
        x = copy(c); x.parent = n; x.matrix_parent_inverse = c.matrix_parent_inverse.copy()
    if loc is not None: n.location = loc
    if rot is not None: n.rotation_euler = [rad(a) for a in rot]
    if sc is not None: n.scale = (sc,)*3 if isinstance(sc, (int, float)) else sc
    return n
def group(os_, loc=(0, 0, 0), rot=(0, 0, 0), sc=1):
    e = link(bpy.data.objects.new('e', None))
    for o in os_:
        if o.parent is None: o.parent = e
    e.location = loc; e.rotation_euler = [rad(a) for a in rot]; e.scale = (sc,)*3 if isinstance(sc, (int, float)) else sc; return e

def add(name, loc=(0, 0, 0), size=1, rot=(0, 0, 0), pick=None, by='max', drop=None, mats=None):
    """스캔 모델 놓기: 바닥 가운데를 loc에, 가장 긴 변(by='z'면 높이)을 size로. pick = 그 이름이 든 것만"""
    with bpy.data.libraries.load(f'{R}/{name}/{name}.blend') as (a, b): b.objects = list(a.objects)
    O = [o for o in b.objects if o]; 
    for o in O: link(o)
    bpy.context.view_layer.update()
    K = [o for o in O if o.type in ('MESH', 'CURVE') and not o.hide_render and not o.name.startswith(('wdg', 'hlp')) and 'LOD' not in o.name.upper().replace('LOD0', '')]
    if pick is not None: K = [o for o in K if any(p in o.name for p in ([pick] if isinstance(pick, str) else pick))]
    if drop: K = [o for o in K if not any(p in o.name for p in ([drop] if isinstance(drop, str) else drop))]
    lo = V((1e9,)*3); hi = -lo; g = bpy.context.evaluated_depsgraph_get()
    for o in K:
        for c in o.evaluated_get(g).bound_box:
            p = o.matrix_world @ V(c); lo = V(map(min, lo, p)); hi = V(map(max, hi, p))
    for o in K: w = o.matrix_world.copy(); o.parent = None; o.matrix_world = w
    for o in O:
        if o not in K: bpy.data.objects.remove(o)
    d = hi-lo; s = size/(max(d) if by == 'max' else d['xyz'.index(by)]); c = V(((lo.x+hi.x)/2, (lo.y+hi.y)/2, lo.z))
    e = link(bpy.data.objects.new(name, None))
    for o in K: o.matrix_world = Matrix.Translation(-c) @ o.matrix_world; w = o.matrix_world.copy(); o.parent = e; o.matrix_parent_inverse = Matrix(); o.matrix_basis = w
    if mats:
        for o in K: o.data.materials.clear(); o.data.materials.append(mats)
    e.location = loc; e.rotation_euler = [rad(a) for a in rot]; e.scale = (s,)*3; return e

def fur(o, n=20000, l=.08, col='#ffffff', r=.0012, child=6, clump=.3, rough_=.01, seed=1, root=None, brush=(0, 0, 0), hv=None):
    """털. hv = 길이 배수를 담은 꼭짓점 그룹 만드는 함수(v→0~1)"""
    bpy.context.view_layer.objects.active = o; mod(o, 'PARTICLE_SYSTEM'); p = o.particle_systems[-1]; s = p.settings; p.seed = seed
    s.type = 'HAIR'; s.count = n; s.hair_length = l; s.use_advanced_hair = True; s.child_type = 'INTERPOLATED'; s.rendered_child_count = s.child_percent = child; s.clump_factor = clump; s.roughness_1 = rough_; s.roughness_2 = rough_
    s.hair_step = 4; s.render_step = s.display_step = 4; s.root_radius = r/.01; s.tip_radius = .1; s.radius_scale = .01; s.normal_factor = .02; s.object_align_factor = brush; s.factor_random = .006; s.length_random = .4
    if hv:
        g = o.vertex_groups.new(name='h')
        for v in o.data.vertices: g.add([v.index], hv(v.co), 'REPLACE')
        p.vertex_group_density = 'h'; p.vertex_group_length = 'h'
    h = bpy.data.materials.new('h'); h.use_nodes = True; N = h.node_tree.nodes; N.clear(); ot = N.new('ShaderNodeOutputMaterial'); b = N.new('ShaderNodeBsdfHairPrincipled'); b.parametrization = 'COLOR'; b.inputs['Color'].default_value = C(col); b.inputs['Roughness'].default_value = .4; b.inputs['Random Roughness'].default_value = .3; h.node_tree.links.new(b.outputs[0], ot.inputs[0])
    o.data.materials.append(h); s.material = len(o.data.materials); return o

# ---- 자주 쓰는 물건 ----
def tumbler(loc=(0, 0, 0), r=.4, h=1.2, fill=.75, liq=None, t=.03, taper=.85, base=.07, gl=None, top=None):
    """유리컵(속에 액체). 돌려주는 값: (컵, 액체, 액체 높이)"""
    b = r*taper; g = gl or glass('#ffffff', 1.16); rin = lambda z: b-t+(r-b)*z/h
    a = lathe([(0, 0), (b-.02, 0), (b, .02), (r, h-.008), (r-t/2, h), (r-t, h-.008), (rin(base+.03), base+.03), (rin(base)-.03, base), (0, base)], g, loc=loc)
    z = base+(h-base)*fill; w = None
    if liq: e = .004; w = lathe([(0, base-e), (rin(base)-.03, base-e), (rin(base+.03)+e, base+.03), (rin(z)+e, z), (rin(z)-.012, z-.006), (0, z-.006)], liq, loc=loc)
    return a, w, loc[2]+z
def ice(loc, s=.2, rot=None, m=None, seed=0):
    random.seed(seed+int(loc[0]*991)); o = box(s, s, s, m or glass('#f4fbff', 1.31, .02, bump=.25, bs=9), loc=loc, bev=s*.16, rot=rot or [random.uniform(0, 90) for _ in range(3)]); return o
TEA = lambda c='#c9691a': mat(c, .04, sss=.5, sssr=(1, .45, .12), coat=.8, trans=.35, ior=1.33)
def steam(loc, s=(.25, .25, .6), dens=2.5, ns=2.2): o = ico(1, vol('#ffffff', dens, ns, .48, .72, stretch=(1, 1, .8)), loc=loc, sub=3, sc=s); return o
def drops(o, n=300, r=.02, m=None, seed=3, zlo=-1e9, zhi=1e9, face=None):
    """겉면에 맺힌 물방울"""
    random.seed(seed); bpy.context.view_layer.update(); g = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(g); q = e.to_mesh(); P = list(q.polygons); m = m or glass('#ffffff', 1.33); B = ico(1, m, sub=2); W = o.matrix_world; rt = W.to_3x3().normalized(); ws = [p.area for p in P]; k = 0
    while k < n:
        p = random.choices(P, ws)[0]; vs = [q.vertices[i].co for i in p.vertices]; a = [random.random() for _ in vs]; s = sum(a); c = W @ sum((v*(x/s) for v, x in zip(vs, a)), V()); nn = (rt @ p.normal).normalized()
        k += 1
        if not zlo <= c.z <= zhi or (face and nn.dot(V(face)) < 0): continue
        x = r*random.choice((.25, .35, .4, .5, .7, 1, 1)) * random.uniform(.7, 1.1); d = copy(B, c+nn*x*.15, sc=(x, x*random.uniform(.9, 1.3), x*.55)); d.rotation_euler = nn.to_track_quat('Z', 'Y').to_euler()
    bpy.data.objects.remove(B)
def stars(n=1500, r=900, seed=2, zlo=-.2, size=1, p=6, milky=None):
    random.seed(seed); T = [emis(c, p) for c in ('#ffffff', '#cfe0ff', '#fff0d0', '#ffd9b0')]; B = [ico(1, t, sub=1) for t in T]
    for i in range(n):
        while 1:
            d = V((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized()
            if d.z > zlo: break
        copy(random.choice(B), d*r, sc=size*r*.0006*(.35+random.random()**6*3))
    for b in B: bpy.data.objects.remove(b)

T_ = os.path.join(R, '_nasa')   # 지구 사진(NASA, 퍼블릭 도메인)
def earth(r=1, loc=(0, 0, 0), rot=(0, 0, 0), night=0, clouds=.8, bump=.01):
    m = img(f'{T_}/earth.jpg', .55, bumpimg=f'{T_}/topo.png', bd=bump*r); a = ball(r, m, loc, 128, rot=rot); O = [a]
    c = bpy.data.materials.new('cl'); c.use_nodes = True; T = c.node_tree; N = T.nodes; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); i = N.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f'{T_}/clouds.jpg', check_existing=True); i.image.colorspace_settings.name = 'Non-Color'
    x = N.new('ShaderNodeMath'); x.operation = 'MULTIPLY'; x.inputs[1].default_value = clouds; T.links.new(i.outputs[0], x.inputs[0]); T.links.new(x.outputs[0], b.inputs['Alpha']); b.inputs['Base Color'].default_value = (1, 1, 1, 1); b.inputs['Roughness'].default_value = .9
    if clouds: O.append(ball(r*1.008, c, loc, 128, rot=(rot[0], rot[1], rot[2]+20)))
    h = bpy.data.materials.new('at'); h.use_nodes = True; T = h.node_tree; N = T.nodes; N.clear(); o = N.new('ShaderNodeOutputMaterial'); e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = C('#5aa8ff'); t = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader'); l = N.new('ShaderNodeLayerWeight'); l.inputs[0].default_value = .35; p = N.new('ShaderNodeMath'); p.operation = 'POWER'; p.inputs[1].default_value = 3.2
    q = N.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; q.inputs[1].default_value = .55; T.links.new(l.outputs['Facing'], p.inputs[0]); T.links.new(p.outputs[0], q.inputs[0]); T.links.new(q.outputs[0], mx.inputs[0]); T.links.new(t.outputs[0], mx.inputs[1]); T.links.new(e.outputs[0], mx.inputs[2]); T.links.new(mx.outputs[0], o.inputs[0]); O.append(ball(r*1.015, h, loc, 128)); return a
def moon(r=1, loc=(0, 0, 0), rot=(0, 0, 0), seed=4, n=420, sub_=7, bump=1):
    import numpy as np
    o = ico(1, mat('#a9a49c', .95, bump=.25, bs=60, col2='#5d5a57', vs=1.7), loc=loc, sub=sub_, rot=rot, sc=r); d = o.data; k = len(d.vertices); a = np.empty(k*3, np.float32); d.vertices.foreach_get('co', a); a = a.reshape(-1, 3); g = np.random.default_rng(seed); h = np.zeros(k, np.float32)
    for i in range(n):
        c = g.normal(size=3); c /= np.linalg.norm(c); w = .018+.16*g.random()**6; x = np.arccos(np.clip(a@c, -1, 1))/w; z = np.where(x < 1, (x*x-1)*.55+.22, .22*np.exp(-((x-1)/.28)**2)); h += np.where(x < 2.2, z, 0)*w*.16
    a *= (1+h*bump)[:, None]; d.vertices.foreach_set('co', a.ravel()); d.update(); return o
def rabbit(col, loc=(0, 0, 0), rot=0, sc=1, eye='#1a0f0a', ear='#e8b4a8', n=26000):
    m = mat(col, .9); I = mat(ear, .7, sss=.05)
    b = blob([(0, .1, .42, .5, (1, 1.15, .95)), (0, .42, .4, .44, (1, 1, .95)), (0, -.28, .5, .33, (.95, .9, 1.1)), (0, -.48, .82, .27, (.92, 1.05, .95)), (0, -.68, .76, .16, (.95, 1, .85)), (.27, .38, .22, .28, (.7, 1.2, .9)), (-.27, .38, .22, .28, (.7, 1.2, .9)),
              (.14, -.42, .14, .12, (.9, 1.6, .9)), (-.14, -.42, .14, .12, (.9, 1.6, .9)), (.28, .2, .07, .12, (1, 2.4, .8)), (-.28, .2, .07, .12, (1, 2.4, .8)), (0, .8, .3, .17), (.11, -.6, .84, .1), (-.11, -.6, .84, .1)], m, .035)
    fur(b, n, .075, col, .0011, 7, .25, .006, brush=(0, .03, -.02)); O = [b]
    for k in (-1, 1):
        e = ball(1, m, (k*.13, -.38, 1.27), 32, rot=(-16, k*13, k*-8), sc=(.085, .05, .31)); fur(e, 5000, .03, col, .0009, 5, .2); O.append(e); O.append(ball(1, I, (k*.137, -.425, 1.26), 32, rot=(-16, k*13, k*-8), sc=(.052, .03, .25)))
        O.append(ball(.05, mat(eye, .03, coat=1), (k*.205, -.585, .87), 32)); 
        for j in range(4): O.append(tube([(k*.06, -.83, .75-.01*j), (k*.2, -.88, .76-.03*j+.03), (k*.38, -.84, .74-.05*j+.03)], .0022, mat('#f4f0ea', .4), sm=True))
    O.append(ball(1, mat('#c98a85', .35, sss=.03), (0, -.845, .795), 24, sc=(.032, .02, .022))); return group(O, loc, (0, 0, rot), sc)
def water(s=60, z=0, col='#0b3d4f', amp=.03, sc=1.2, loc=(0, 0), ripple=None, div=0, clear=False, sy=None, rough_=.02, bump=.35, bs=3):
    """수면. ripple=(x,y,파장,진폭,감쇠)"""
    m = glass('#ffffff', 1.33, 0, bump=bump, bs=bs) if clear else mat(col, rough_, ior=1.33, bump=bump, bs=bs)
    o = plane(s, m, (loc[0], loc[1], z), div=div or 200, sy=sy)
    for v in o.data.vertices:
        h = noise.fractal(V((v.co.x, v.co.y, 0))*sc, 1, 2, 3)*amp
        for r in (ripple or []): d = math.hypot(v.co.x-r[0], v.co.y-r[1]); h += r[3]*math.cos(d/r[2]*2*math.pi)*math.exp(-d*r[4])
        v.co.z += h
    o.data.update(); return o
def petals(n, L, W, m, loc=(0, 0, 0), up=30, cup=.25, rot0=0):
    O = []
    for i in range(n):
        vs, fs = [], []; U, K = 8, 7
        for a in range(U+1):
            t = a/U; w = W*math.sin(math.pi*min(.97, t*.8+.12))**.8
            for b in range(K): x = (b/(K-1)-.5)*2; vs.append((x*w/2, t*L, cup*L*(t*t*.6)+abs(x)**2*w*.25))
        for a in range(U):
            for b in range(K-1): q = a*K+b; fs.append((q, q+1, q+K+1, q+K))
        O.append(sub(mesh(vs, fs, m, rot=(up, 0, rot0+360*i/n)), 1))
    return group(O, loc)
def grass(n=60, area_=(3, 2), loc=(0, 0, 0), size=.5, name='grass_medium_01', keep=None, seed=5):
    """풀 모델을 여기저기 심기"""
    random.seed(seed); e = add(name, (0, 0, 0), 1, pick='LOD0' if name != 'grass_medium_01' else None); K = [o for o in e.children if max(o.dimensions) < 1e3]; sz = size
    for o in K: o.parent = None
    for i in range(n):
        o = random.choice(K[1:] if len(K) > 3 else K); p = (loc[0]+random.uniform(-1, 1)*area_[0], loc[1]+random.uniform(-1, 1)*area_[1], loc[2])
        if keep and not keep(*p[:2]): continue
        c = o.copy(); link(c); c.matrix_world = Matrix.Translation(p) @ Matrix.Rotation(random.uniform(0, 6.28), 4, 'Z') @ Matrix.Scale(sz*random.uniform(.7, 1.3), 4)
    for o in K: bpy.data.objects.remove(o)
