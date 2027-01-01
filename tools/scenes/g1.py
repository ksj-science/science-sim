from kit import *
S = {}
def s(i): return lambda f: S.__setitem__(i, f) or f

@s('22-1-2-2-01')  # 눈밭의 흰 토끼와 갈색 토끼
def _():
    world('winter_lake_01', 40, 1.3); sun((.5, .6, -.5), 1.2, '#ffe6c8', 4)
    g = plane(14, mat('#f3f7fc', .85, bump=.5, bs=14, sss=.06, sssr=(.6, .8, 1)), (0, 3, -.06), 160); rough(g, .09, .8, 5)
    rabbit('#f6f4f0', (-.72, .25, 0), 28, 1); rabbit('#7a4f2e', (.72, 0, 0), -28, 1)
    cam((0, -5.2, 1.25), (0, 0, .78), 33, blur=.03)
@s('22-1-3-1-01')  # 차가 우러나는 뜨거운 물
def _():
    world('lythwood_room', 205, 1.5)
    plane(10, tex('wood_table', 3), (0, .2, 0), sy=7)
    a, w, z = tumbler(r=.5, h=1.15, fill=.82, liq=TEA('#d07a22'), taper=.88)
    bag = blob([(0, 0, .5, .15, (1, .5, 1.3))], mat('#8a5a30', .9, bump=.4, bs=30)); bag.location = (.05, 0, .0)
    tube([(.05, 0, .66), (.05, 0, 1.1), (.3, -.35, 1.19), (.45, -.38, .8)], .008, mat('#f5f1e6', .9)); box(.17, .012, .2, mat('#c5382c', .7), (.46, -.385, .7), .004, (0, 8, 10))
    steam((.0, .1, 1.6), (.42, .3, .75), 2.2)
    add('tea_set_01', (-1.1, .9, 0), .85, (0, 0, 25), pick='teapot', by='max'); add('lemon', (.95, .45, 0), .36, (0, 0, 60))
    cam((.1, -4.2, 1.55), (.02, 0, .78), 35, f=(0, -.4, .7), blur=.06)
@s('22-1-3-1-02')  # 뜨거운 달걀을 찬물에
def _():
    world('lythwood_room', 205, 1.6)
    plane(10, tex('wood_table', 3), (0, .2, 0), sy=7)
    lathe([(0, 0), (.5, 0), (.8, .18), (1.02, .62), (1.05, .64), (1.07, .62), (.84, .14), (.52, -.03), (0, -.03)], glass('#ffffff', 1.16), loc=(0, 0, .03))
    lathe([(0, .02), (.5, .02), (.79, .19), (.955, .48), (.94, .47), (0, .47)], glass('#ffffff', 1.33, dens=.06, dcol='#7fd0ee'), loc=(0, 0, .03))
    eg = lambda l, r, c: ball(1, mat(c, .45, bump=.06, bs=60, sss=.05), l, 64, rot=r, sc=(.235, .235, .31))
    eg((-.25, -.1, .36), (70, 0, 30), '#e2b48e'); eg((.27, -.05, .35), (80, 0, -40), '#efd0b2'); eg((.02, .34, .36), (70, 0, 100), '#d8a47c')
    for i, p in enumerate([(-.55, .25, .47), (.6, .25, .47), (0, -.52, .46), (.5, -.35, .47), (-.5, -.4, .46), (.18, .6, .47)]): ice(p, .24, seed=i)
    steam((-.05, .1, 1.0), (.55, .35, .65), 2)
    cam((0, -3.9, 2.2), (0, 0, .36), 34, f=(0, -.3, .4), blur=.05)
@s('22-1-3-2-01')  # 뜨거운 모래와 시원한 바다
def _():
    world('secluded_beach', 190, 1.5); sun((.35, .7, -.9), 2.5)
    g = plane(7, tex('coast_sand_01', 3), (0, .2, -.07), 120, sy=5); rough(g, .1, .9, 5)
    add('lifebuoy', (-.62, .15, .0), 1.35, (64, 0, 22)); add('rubber_duck_toy', (.72, -.35, 0), .72, (0, 0, 35))
    add('coast_land_rocks_02', (2.4, 1.6, -.1), 1.6, (0, 0, 40))
    cam((0, -4.7, 1.25), (0, 0, .72), 38, f=(0, -.1, .5), blur=.025)
@s('22-1-6-1-01')  # 빨대로 마시는 음료
def _():
    world('st_blaize_cafe_01', 330, 1.5)
    box(6, 3, .12, tex('wood_table', 2), (0, .6, -.06))
    tumbler(r=.46, h=1.35, fill=.8, liq=mat('#ff9416', .05, sss=.35, sssr=(1, .5, .1), coat=.6))
    for i, p in enumerate([(-.16, .1, 1.1), (.17, -.1, 1.12), (.04, .2, 1.1)]): ice(p, .22, seed=i)
    for i in range(7): tube([(-.12+j*.0, 0, .1) for j in range(1)]+[(.2, 0, 1.5), (.25, 0, 1.72)], .045, mat('#f4f4f4', .3, coat=.5)) if i == 0 else None
    M = [mat('#e8352e', .3, coat=.5), mat('#ffffff', .3, coat=.5)]; P = lambda t: V((.08, 0, 1.0)).lerp(V((.25, 0, 1.72)), t/.7) if t < .7 else V((.25, 0, 1.72)).lerp(V((.62, 0, 1.93)), (t-.7)/.3)
    for i in range(12): a, b = P(i/12), P((i+1)/12); tube([a, b], .047, M[i % 2], sm=False)
    lathe([(0, 0), (.24, .0), (.26, .03), (.24, .06), (0, .06)], mat('#ffb347', .35, sss=.05, bump=.1, bs=40), loc=(-.44, -.1, 1.38), rot=(80, 0, 15))
    add('food_lime_01', (.92, -.1, 0), .4, (0, 0, 30)); add('food_lime_01', (1.15, .35, 0), .38, (0, 20, 130))
    cam((.15, -4.2, 1.35), (.1, 0, .97), 36, f=(0, -.4, .9), blur=.05)
@s('22-1-6-1-02')  # 올라갈수록 커지는 공기 방울
def _():
    world(col='#0f6f96', power=.5, show='#06415e', showpow=1)
    w = plane(40, glass('#ffffff', 1.33, 0, bump=.9, bs=1.4), (0, 4, 4.3)); area((0, 2, 8), (0, 1, 0), 5, 1600, '#dff6ff')
    random.seed(3); M = glass('#ffffff', .75)
    for i in range(70):
        t = random.random()**.8; z = -1+t*4.6; r = .025+.17*t**1.6*random.uniform(.5, 1.15); ball(r, M, (random.gauss(0, .1+.42*t), random.gauss(0, .25), z), 32, sc=(1, 1, .86-.1*t))
    for i in range(9): x = random.uniform(-3, 3); cyl(.14, 9, vol('#dff8ff', .09, 1, 0, .1, fall=False), (x-1.2, 2.5+random.random()*2, -2), r2=.5, rot=(0, 14, 0)).visible_shadow = False
    g = plane(16, tex('coast_sand_01', 4), (0, 4, -1.3), 100); rough(g, .4, .5); 
    for n, l, z_ in (('rock_moss_set_01', (-1.9, 1.5, -1.5), 2.2), ('coast_land_rocks_02', (2.4, 2.4, -1.4), 3.2)): add(n, l, z_, pick='rock01' if 'moss' in n else None)
    cube = box(30, 14, 9, None, (0, 5, 0), 0); v = bpy.data.materials.new('w'); v.use_nodes = True; N = v.node_tree.nodes; N.clear(); o = N.new('ShaderNodeOutputMaterial'); a = N.new('ShaderNodeVolumeAbsorption'); a.inputs[0].default_value = C('#3fb4d8'); a.inputs[1].default_value = .14; v.node_tree.links.new(a.outputs[0], o.inputs[1]); fin(cube, v, (0, 5, 0), smooth=False)
    cam((0, -5.2, .7), (0, 0, 1.25), 42, blur=.01)
@s('22-1-6-2-01')  # 찌그러진 탁구공
def _():
    world('school_hall', 280, 1.6); area((-2, -2, 4), (0, 0, 0), 2, 90, '#fff4e2')
    plane(9, mat('#17509c', .42, bump=.04, bs=200), (0, 2, 0), sy=7); plane(9, mat('#f4f4f4', .5), (0, -.95, .002), sy=.09)
    M = mat('#ff8a1e', .38, bump=.03, bs=90)
    d = ico(.42, M, (-.05, -.1, .41), 6, rot=(0, 0, 0))
    c, r = V((.1, -.25, .3)), .42; n = c.normalized()
    for v in d.data.vertices:
        t = v.co.dot(n)-.3
        if t > 0: v.co -= n*t*2.0
        k = math.exp(-((v.co.dot(n)-.295)/.03)**2); v.co += n*k*.014*math.sin(5*math.atan2((v.co-n*.25).z, v.co.x))
    d.data.update(); ball(.42, mat('#ffffff', .4, sss=.12), (1.0, .95, .42)); ball(.42, mat('#ffffff', .4, sss=.12), (-1.35, 1.5, .42))
    p = bpy.data.objects; cyl(.95, .07, mat('#c3201f', .75, bump=.25, bs=240), (.95, 1.7, .25), bev=.02, rot=(-62, 14, 0)); box(.2, .62, .17, mat('#c89a5e', .5, vary=.3, vs=8), (.62, 1.15, .12), .05, (28, 0, -24))
    cam((0, -3.1, 1.1), (.05, 0, .46), 36, f=(0, -.4, .4), blur=.05)
@s('22-1-7-2-01')  # 밤새 도는 별
def _():
    world(col='#0a1430', power=.35, show='rogland_clear_night', showpow=.16, deg=120, pitch=25, tint='#6f92ff')
    random.seed(4); T = [emis(c, p) for c, p in (('#ffffff', 5), ('#bcd4ff', 4), ('#ffe3b0', 4), ('#8fb4ff', 2.4), ('#ffc690', 2.6))]; c = V((0, 60, 24))
    for i in range(190):
        r = .8+54*random.random()**.75; a = random.uniform(0, 6.28); L = rad(75); w = .018+.06*random.random()**5
        tube([(c.x+r*math.cos(a+L*k/22), c.y, c.z+r*math.sin(a+L*k/22)) for k in range(23)], w, random.choice(T), rr=[.3+.7*k/22 for k in range(23)])
    ball(.28, emis('#ffffff', 9), c)
    g = plane(70, mat('#0a0f12', 1), (0, 25, 0), 90); rough(g, 1.2, .12)
    for x, y, h, p in ((-7.5, 20, 13, 'a_LOD0'), (-11, 24, 11, 'b_LOD0'), (8.5, 22, 11.5, 'c_LOD0'), (12, 26, 13, 'a_LOD0')): add('fir_tree_01', (x, y, -.4), h, (0, 0, x*30), pick='fir_tree_01_'+p, by='z')
    sun((.2, .5, -.5), .25, '#8fb0ff')
    k = point((-2, 15, 1.5), 260, '#ffb65c', .3); t = mesh([(-1.6, 0, 0), (1.6, 0, 0), (0, 0, 2), (-1.6, 3, 0), (1.6, 3, 0), (0, 3, 2)], [(0, 1, 2), (4, 3, 5), (0, 2, 5, 3), (2, 1, 4, 5)], mat('#e8893a', .7, emit=1.2, ecol='#ff9b3c'), False, loc=(1.2, 16, -.3), rot=(0, 0, 25))
    cam((0, -6, 2.2), (0, 20, 10.2), 48)
@s('22-1-7-2-02')  # 생일 케이크와 밤하늘 별자리
def _():
    world(col='#1b2a5c', power=.6, show='rogland_clear_night', showpow=.28, deg=245, pitch=22, tint='#6f92ff'); area((-2.5, -3, 3.2), (0, 0, .5), 1.5, 60, '#ffd9a8')
    plane(9, tex('dark_wood', 3), (0, 1, 0), sy=5); add('strawberry_chocolate_cake', (0, 0, .09), 1.9, (0, 0, 20)); cyl(1.15, .07, mat('#f4efe6', .2, coat=1), (0, 0, .02), bev=.03)
    for i in range(7):
        a = i/7*6.28; x, y = .48*math.cos(a), .48*math.sin(a); c = ('#ff7aa2', '#7ac8ff', '#ffe27a')[i % 3]; cyl(.032, .5, mat(c, .4, sss=.03, emit=.15), (x, y, .62)); ball(1, emis('#ffcf70', 26), (x, y, 1.2), 24, sc=(.028, .028, .075)); tube([(x, y, 1.1), (x, y, 1.15)], .006, mat('#222222')); point((x, y-.02, 1.24), 4.5, '#ffb050', .03)
    st = [(-1.9, 2.35), (-1.25, 2.75), (-.55, 2.6), (.05, 3.0), (.75, 2.85), (1.15, 3.3), (1.8, 3.15), (-.2, 3.55), (.35, 2.35)]; E = [(0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 6), (3, 7), (4, 8)]; P = [V((x*2.5, 14, z*2.3-2.0)) for x, z in st]
    for p in P: ball(.13, emis('#eaf2ff', 14), p, 24)
    for a, b in E: tube([P[a], P[b]], .022, emis('#8fb8ff', 1.6), sm=False)
    cam((0, -4.6, 1.75), (0, 0, 1.32), 42, f=(0, -.4, .8), blur=.012)
@s('22-1-7-2-03')  # 날마다 바뀌는 달
def _():
    world(col='#05070f', power=.08, show='rogland_clear_night', showpow=.13, deg=245, pitch=32, tint='#6f92ff')
    X = (-3.1, -1.98, 0, 1.98, 3.1); A = (128, 88, 40, -52, -110)
    for i, (x, a) in enumerate(zip(X, A)):
        r = (.44, .52, .95, .52, .44)[i]; z = (-.95, .25, .55, .25, -.95)[i]; o = moon(r, (x*.86, 0, z), (0, 0, 40*i), sub_=7 if i == 2 else 6, n=260)
        L = bpy.data.lights.new('s', 'SUN'); L.energy = 5.5; L.angle = .01; l = link(bpy.data.objects.new('s', L)); d = V((-math.sin(rad(a)), math.cos(rad(a)), 0)); l.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        c = bpy.data.collections.new(f'c{i}'); bpy.context.scene.collection.children.link(c); c.objects.link(o); l.light_linking.receiver_collection = c; l.light_linking.blocker_collection = c
    for x, h, p in ((-4.2, 2.3, 'a_LOD0'), (4.3, 2.1, 'b_LOD0')): add('fir_tree_01', (x, 3, -3.3), h*1.6, pick='fir_tree_01_'+p, by='z')
    cam((0, -9, 0), (0, 0, .1), 41)
@s('22-1-7-2-04')  # 개기 일식
def _():
    world('belfast_sunset', 200, .12, show='belfast_sunset', showpow=.16); c = V((0, 100, 42)); random.seed(2)
    ball(7.2, emis('#000000', 0), c-V((0, 2, 0)), 96)
    m = bpy.data.materials.new('co'); m.use_nodes = True; T = m.node_tree; N = T.nodes; L = T.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); g = N.new('ShaderNodeTexCoord'); ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L.new(g.outputs['Object'], ln.inputs[0]); nv = N.new('ShaderNodeVectorMath'); nv.operation = 'NORMALIZE'; L.new(g.outputs['Object'], nv.inputs[0]); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 3.2; n.inputs['Detail'].default_value = 5; L.new(nv.outputs[0], n.inputs[0])
    r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = 7; r.inputs[2].default_value = 24; r.inputs[3].default_value = 1; r.inputs[4].default_value = 0; L.new(ln.outputs['Value'], r.inputs[0]); p = N.new('ShaderNodeMath'); p.operation = 'POWER'; p.inputs[1].default_value = 4; L.new(r.outputs[0], p.inputs[0]); q = N.new('ShaderNodeMapRange'); q.inputs[1].default_value = .3; q.inputs[2].default_value = .7; q.inputs[3].default_value = .25; q.inputs[4].default_value = 1.9; L.new(n.outputs[0], q.inputs[0]); x = N.new('ShaderNodeMath'); x.operation = 'MULTIPLY'; L.new(p.outputs[0], x.inputs[0]); L.new(q.outputs[0], x.inputs[1])
    e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = C('#e8f0ff'); y = N.new('ShaderNodeMath'); y.operation = 'MULTIPLY'; y.inputs[1].default_value = 5; L.new(x.outputs[0], y.inputs[0]); L.new(y.outputs[0], e.inputs[1]); t = N.new('ShaderNodeBsdfTransparent'); a = N.new('ShaderNodeAddShader'); L.new(e.outputs[0], a.inputs[0]); L.new(t.outputs[0], a.inputs[1]); L.new(a.outputs[0], o.inputs[0])
    plane(60, m, c, rot=(90, 0, 0)); ball(.75, emis('#ffffff', 120), c+V((5.2, -2.5, 5.0))); stars(120, 900, 3, .1, 1.3, 5)
    for x, y, h in ((-9, 24, 10), (11, 30, 12)): add('island_tree_02', (x, y, -.3), h, (0, 0, x*9), pick='island_tree_02_LOD0')
    cam((0, -4, 1.7), (0, 60, 19.5), 50); return dict(con=1.08)
@s('22-1-7-2-05')  # 망원경과 토성
def _():
    world(col='#22346c', power=.7, show='rogland_clear_night', showpow=.3, deg=235, pitch=18, tint='#6f92ff')
    g = plane(30, tex('grass_ground', 8), (0, 8, 0), 60); rough(g, .25, .4); sun((.3, .8, -.6), .9, '#a9c4ff', 5); area((-3, -3, 3), (0, 0, 1.3), 1.5, 45, '#ffe2b8')
    W = mat('#eef1f4', .25, coat=1); K = mat('#1a1c20', .35); Mt = mat('#9aa3ad', .25, 1)
    d = V((.55, .45, .62)).normalized(); q = d.to_track_quat('Z', 'Y').to_euler(); r = [math.degrees(a) for a in q]; c = V((-.35, 0, 1.55)); at = lambda t: c+d*t
    cyl(.2, 1.9, W, at(-.9), rot=r, bev=.01); cyl(.235, .38, K, at(.85), rot=r, bev=.015); cyl(.215, .1, K, at(-.98), rot=r, bev=.01); cyl(.085, .4, Mt, at(-1.35), rot=r, bev=.01); cyl(.06, .2, K, at(-1.52), rot=r, bev=.01); cyl(.12, .02, glass('#bfe0ff'), at(1.18), rot=r)
    n = d.cross(V((1, 0, 0))).normalized()*-1; f = at(-.5)+V((-.19, -.12, .2)); cyl(.045, .5, K, f, rot=r, bev=.01); cyl(.1, .32, Mt, c-V((0, 0, .36)), bev=.02); box(.26, .2, .2, K, c-V((0, 0, .1)), .03)
    for a in (90, 210, 330): b = V((math.cos(rad(a))*.75, math.sin(rad(a))*.75, 0)); tube([c-V((0, 0, .32)), c-V((0, 0, .32))+(b-V((0, 0, 1.2)))*.97], .04, Mt, sm=False); tube([c-V((0, 0, .32))+(b-V((0, 0, 1.2)))*.5, c-V((0, 0, .32))+(b-V((0, 0, 1.2)))], .055, K, sm=False)
    sc = V((1.75, 9, 5.15)); m = bpy.data.materials.new('sa'); m.use_nodes = True; T = m.node_tree; N = T.nodes; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); g_ = N.new('ShaderNodeTexCoord'); w = N.new('ShaderNodeTexWave'); w.bands_direction = 'Z'; w.inputs['Scale'].default_value = .9; w.inputs['Distortion'].default_value = .5; rp = N.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = C('#c79a5e'); rp.color_ramp.elements[1].color = C('#f3dcae'); T.links.new(g_.outputs['Object'], w.inputs[0]); T.links.new(w.outputs[0], rp.inputs[0]); T.links.new(rp.outputs[0], b.inputs['Base Color']); T.links.new(rp.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .9
    R0 = (-2, 20, 0); ball(1, m, sc, 96, rot=R0, sc=(.95, .95, .87)); random.seed(5); x = 1.2
    while x < 2.15:
        h = random.uniform(.012, .05); 
        if not 1.77 < x < 1.86: k = random.uniform(.5, 1); lathe([(x, 0), (x+h, 0)], mat('#e0c692', .8, emit=.75*k, alpha=.45+.5*k), 128, loc=sc, rot=R0)
        x += h+.004
    cam((0, -5.6, 1.2), (.2, 0, 1.95), 44, f=c, blur=.004)
