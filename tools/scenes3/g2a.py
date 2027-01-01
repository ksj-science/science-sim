from kit import *
S = {}
def s(i): return lambda f: S.__setitem__(i, f) or f
TB = lambda t='wood_table', k=3, sy=5: plane(10, tex(t, k), (0, .2, 0), sy=sy+2)
CLEAR = lambda: glass('#ffffff', 1.33, dens=.05, dcol='#8fd6f0')

@s('22-2-1-1-01')  # 톡 쏘는 탄산음료
def _():
    world('comfy_cafe', 215, 1.6); TB()
    a, w, z = tumbler(r=.5, h=1.5, fill=.8, liq=mat('#4a1606', .03, sss=.25, sssr=(1, .25, .06), trans=.55, ior=1.33, coat=1), taper=.86)
    random.seed(2); B = glass('#ffffff', .8); r = lambda h: .43+.07*h/1.5-.035
    for i in range(330):
        h = .12+1.06*random.random()**.8; t = random.uniform(-2.9, -.2); q = r(h); ball(random.uniform(.006, .02), mat('#ffdcb8', .1, emit=.25) if i < 4 else bpy.data.materials[-1] if 0 else B, (q*math.cos(t), q*math.sin(t), h), 12)
    F = mat('#ead0ae', .45)
    for i in range(240): t = random.uniform(0, 6.28); q = .44*(1-random.random()**2.5); ball(random.uniform(.012, .04), F, (q*math.cos(t), q*math.sin(t), z-.01), 12)
    for i, p in enumerate([(-.2, .05, 1.24), (.16, -.14, 1.23), (.1, .22, 1.25)]): ice(p, .26, seed=i+3)
    for i in range(18): t = random.uniform(-2.6, -.5); q = random.uniform(.05, .5); ball(random.uniform(.006, .016), B, (q*math.cos(t), q*math.sin(t), 1.5+random.random()**2*.45), 12)
    cam((.1, -4.1, 1.5), (0, 0, .92), 35, f=(0, -.45, .9), blur=.06)
@s('22-2-1-1-02')  # 물에 뜬 빙산
def _():
    world('kloofendal_43d_clear_puresky', 90, 1.5); sun((.5, .6, -.7), 3)
    o = blob([(0, 0, .35, .95, (1.1, .9, .8)), (-.5, 0, .85, .55), (.35, 0, 1.15, .42, (.8, .8, 1.5)), (0, 0, -.9, 1.5, (1.15, 1, .95)), (.5, 0, -1.9, 1.0), (-.5, 0, -1.7, .95), (0, 0, -2.5, .7)], None, .07)
    rough(o, .34, 1.1, 5); rough(o, .09, 4, 3, 2); fin(o, mat('#e8f5ff', .35, bump=.35, bs=5, sss=.35, sssr=(.35, .75, 1), col2='#bfe2f7', vs=1.5, coat=.3), smooth=False)
    def f(b):  # 앞쪽이 잘린 바다: 물속도 보임
        bmesh.ops.create_cube(b, size=1)
        for v in b.verts: v.co = V((v.co.x*60, v.co.y*40+18.0, v.co.z*8-4))
    bm(f, glass('#ffffff', 1.02, dens=.085, dcol='#1f9ad0'), smooth=False)
    w = water(60, .0, '#0e4f78', .07, .9, (0, 28.2), div=220, sy=60); plane(160, emis('#0b6da6', .5), (0, 30, -80.1), rot=(90, 0, 0))
    cam((0, -8.5, .55), (0, 0, -.55), 41)
@s('22-2-1-1-03')  # 펄펄 끓는 물
def _():
    world('lythwood_room', 205, 1.3); cyl(1.1, .1, mat('#1a1a1d', .25, coat=1), (0, 0, 0), bev=.03); TB('granite_tile', 3)
    for k in range(6): tube([(x, y, .11) for x, y in [((.25+.12*k)*math.cos(a/20*6.28), (.25+.12*k)*math.sin(a/20*6.28)) for a in range(20)]], .028, emis('#ff2a04', 2.2), cyc=True)
    lathe([(0, 0), (.8, 0), (.86, .06), (.88, 1.05), (.91, 1.08), (.88, 1.1), (.84, 1.06), (.82, .08), (.78, .05), (0, .05)], glass('#ffffff', 1.16), loc=(0, 0, .15)); random.seed(1)
    w = lathe([(0, .046), (.78, .046), (.824, .08), (.836, .8), (.6, .8), (.35, .8), (.15, .8), (0, .8)], CLEAR(), loc=(0, 0, .15))
    B = glass('#ffffff', .76)
    for i in range(230): h = random.random()**.7; t = random.uniform(0, 6.28); q = .76*math.sqrt(random.random()); ball(.02+.065*h*random.uniform(.4, 1.3), B, (q*math.cos(t), q*math.sin(t), .24+h*.7), 20, sc=(1, 1, .85))
    for i in range(70): t = random.uniform(0, 6.28); q = .74*math.sqrt(random.random()); ball(random.uniform(.04, .1), glass('#ffffff', 1.1), (q*math.cos(t), q*math.sin(t), .95), 20, sc=(1, 1, .7))
    for k in (-1, 1): tube([(k*.88, 0, 1.0), (k*1.1, 0, 1.02), (k*1.1, 0, .82), (k*.88, 0, .8)], .045, mat('#d0d4d8', .2, 1))
    steam((.0, .1, 1.85), (.8, .5, .85), 3)
    cam((0, -4.6, 1.75), (0, 0, .85), 37, f=(0, -.8, .7), blur=.04)
@s('22-2-1-1-04')  # 얼어붙은 물과 얼지 않은 바다
def _():
    world('small_harbour_sunset', 200, 1.2); sun((-.4, .8, -.5), .9, '#ffd2a0')
    water(60, -.12, '#16475c', .05, 1.1, (0, 20), sy=56); random.seed(6); I = mat('#dff0fb', .12, bump=.3, bs=5, sss=.3, sssr=(.3, .7, 1), coat=.6, col2='#9cc9e2', vs=1.2)
    for i in range(46):
        x, y = random.uniform(-4.5, .9), random.uniform(-2.6, 7); 
        if x > -.1+.4*math.sin(y*1.3): continue
        n = random.randint(5, 8); R_ = random.uniform(.45, .95); P = [(R_*random.uniform(.75, 1.1)*math.cos(6.28*k/n), R_*random.uniform(.75, 1.1)*math.sin(6.28*k/n)) for k in range(n)]
        o = mesh([(a, b, 0) for a, b in P]+[(a, b, .16) for a, b in P], [list(range(n))[::-1], list(range(n, 2*n))]+[(k, (k+1) % n, n+(k+1) % n, n+k) for k in range(n)], I, False, loc=(x, y, -.16+random.uniform(0, .05)), rot=(random.uniform(-3, 3), random.uniform(-3, 3), 0)); mod(o, 'BEVEL', width=.03, segments=2)
    add('ocean_buoy', (1.35, 2.3, -.75), 3.1, (4, -7, 20), by='z')
    cam((-.1, -4.6, 1.5), (.1, 1, .55), 44, f=(0, 1, 0), blur=.01)
@s('22-2-1-2-01')  # 무인도
def _():
    world('kloofendal_48d_partly_cloudy_puresky', 60, 1.5); sun((.5, .5, -.9), 3.2)
    g = plane(16, tex('coast_sand_01', 6), (0, 3, -1.02), 160)
    for v in g.data.vertices: d = math.hypot(v.co.x*.85, v.co.y*1.2); v.co.z += 1.35*math.exp(-(d/2.5)**2)+noise.fractal(v.co*.7, 1, 2, 4)*.09
    water(120, -.42, '#04505f', .05, .7, (0, 40), div=260, bs=2)
    add('island_tree_01', (-.35, 3.5, .15), 3.6, (0, 0, 40), pick='LOD0', by='z', drop='branch'); add('coast_land_rocks_02', (1.6, 3.2, -.25), 1.5, (0, 0, 60))
    add('treasure_chest', (.75, 1.35, .02), .8, (0, 0, -25)); b = group([lathe([(0, 0), (.1, 0), (.12, .03), (.12, .3), (.04, .42), (.04, .52), (.03, .52), (.03, .42), (.1, .29), (.1, .04), (0, .03)], glass('#c8f0d8', 1.2)), cyl(.033, .08, mat('#a97b4c', .9), (0, 0, .48))], (-.35, .75, .16), (80, 0, 35), 1.3)
    cam((0, -4.8, 1.3), (0, 2, 1.12), 45)
@s('22-2-1-2-02')  # 소금에 섞인 모래
def _():
    world('lythwood_room', 205, 1.5); TB(); random.seed(4)
    A = [box(1, 1, 1, m, bev=.12) for m in (mat('#ffffff', .25, sss=.2, trans=.3), mat('#f2f4f6', .3, sss=.2))]; B = [ico(1, mat(c, .8), sub=1) for c in ('#a5713c', '#7d5127', '#c79a62', '#5b4330')]
    def pile(o, n, R_, H, x0=0, y0=0, sz=.016):
        for i in range(n):
            r = R_*math.sqrt(random.random()); t = random.uniform(0, 6.28); z = H*max(0, 1-r/R_)**1.1; copy(random.choice(o), (x0+r*math.cos(t), y0+r*math.sin(t), z+sz*.5), [random.uniform(0, 360) for _ in '123'], sz*random.uniform(.6, 1.3))
    lathe([(0, .0), (.74, 0), (.72, .03), (0, .6)], mat('#dccdb5', .9, bump=.6, bs=40, col2='#b18c5d', vs=14)); pile(B, 3600, .84, .61); pile(A, 9500, .84, .62); pile(A+B, 420, 1.5, 0)
    for o in A+B: o.location = (0, 0, -50)
    add('wooden_spoon', (.85, -.5, .02), 1.1, (0, 0, 60)); add('wooden_bowl_02', (-1.15, .95, 0), .95, (0, 0, 20))
    cam((0, -3.3, 1.45), (0, 0, .3), 36, f=(0, -.4, .3), blur=.035)
@s('22-2-1-2-03')  # 볍씨 고르기
def _():
    world('suburban_garden', 120, 1.3); TB('wood_table_worn' if os.path.exists(R+'/wood_table_worn') else 'dark_wood'); random.seed(7)
    lathe([(0, 0), (.75, 0), (1.05, .3), (1.16, .62), (1.13, .65), (1.07, .61), (.96, .32), (.7, .08), (0, .07)], mat('#e9e2d2', .25, coat=.8, bump=.05), 128)
    lathe([(0, .07), (.7, .075), (.96, .32), (1.035, .5), (0, .5)], glass('#ffffff', 1.33, dens=.1, dcol='#d8e6c8'), 128)
    def seed_():
        o = ball(1, mat('#d9ab52', .6, bump=.3, bs=18, vary=.3, vs=3), (0, 0, -50), 20, sc=(.03, .03, .085)); return o
    G = seed_()
    for i in range(1500): r = .72*math.sqrt(random.random()); t = random.uniform(0, 6.28); copy(G, (-.95+r*math.cos(t), -.55+r*math.sin(t), .05+random.random()*.5*max(0, 1-r/.74)**.8), (90+random.uniform(-25, 25), 0, random.uniform(0, 360)))
    for i in range(60): copy(G, (random.gauss(.1, .5), random.gauss(-1.15, .12), .03), (90, 0, random.uniform(0, 360)))
    for o in list(bpy.data.objects):
        if o.name.startswith('m') and o.type == 'MESH' and len(o.data.vertices) > 800: o.location.x += .42; o.location.y += .45
    for i in range(16):  # 벼 이삭
        x = 1.05+i*.035; P = [(x, .9-i*.03, .03), (x+.2, .2, .07+.01*i), (x+.05, -.6-.03*i, .05)]; tube(P, .008, mat('#c9b25c', .7))
        for k in range(12): t = .5+k*.042; p = V(P[0]).lerp(V(P[1]), t*2) if t < .5 else V(P[1]).lerp(V(P[2]), t*2-1); copy(G, p+V((random.uniform(-.05, .05), 0, .02)), (90+random.uniform(-10, 10), 0, random.uniform(-25, 25)))
    cam((0, -3.5, 2.5), (.05, -.05, .25), 36, f=(0, -.2, .4), blur=.02)
@s('22-2-2-1-01')  # 땅을 끝까지 파면?
def _():
    world('meadow_2', 150, 1.1); sun((.5, .5, -.9), 2.5)
    g = plane(9, tex('forest_floor', 4), (0, 2, 0), 220)
    for v in g.data.vertices:
        d = math.hypot(v.co.x, (v.co.y+1.7)*1.25); w = noise.noise(v.co*2)*.08; v.co.z += -9*max(0, min(1, (1.0+w-d)/.22))+.28*math.exp(-((d-1.28)/.24)**2)*(1+.6*noise.noise(v.co*4))+noise.fractal(v.co*2.5, 1, 2, 4)*.04
    b = bmesh.new(); b.from_mesh(g.data); bmesh.ops.delete(b, geom=[f for f in b.faces if min(v.co.z for v in f.verts) < -1.1], context='FACES'); b.to_mesh(g.data); b.free()
    w = lathe([(1.06-.03*i-(.02 if i % 2 else 0), .05-.3*i) for i in range(20)], mat('#6b4427', .95, bump=1, bs=5, col2='#a3552b', vs=3), loc=(0, .3, 0), sc=(1, .8, 1)); rough(w, .09, 3, 4); add('ladder_sectioned_01', (.25, .78, -2.2), 3.3, (8, 0, 12), pick='ladder_section_01', by='z')
    add('rusted_spade_01', (1.3, .55, -.28), 2.4, (-6, 12, 20), by='z'); h = blob([(0, 0, 0, .6, (1.2, .9, .55)), (.4, .1, -.05, .4), (-.4, -.05, -.08, .4)], tex('brown_mud_03', 1) if 0 else mat('#5f3e24', .95, bump=1, bs=6, col2='#3f2817', vs=5), .05, loc=(-1.75, .7, .02)); rough(h, .16, 3.5, 5)
    add('rock_moss_set_01', (-1.5, -.85, -.05), .5, pick='rock01'); cam((0, -3.5, 3.0), (0, .35, -.25), 42)
@s('22-2-2-2-01')  # 금빛 돌
def _():
    world('photo_studio_loft_hall', 170, 1.5); TB('dark_wood'); random.seed(3)
    G = mat('#d9ab3c', .2, 1, bump=.12, bs=18, col2='#b98d35', vs=3); base = add('namaqualand_boulder_02', (-.05, .1, -.05), 1.9, (0, 0, 15))
    for i in range(34):
        q = .1+.3*random.random()**1.6; x, y = random.gauss(-.05, .38), random.gauss(-.05, .2); z = .62-.35*abs(x)-.25*abs(y)+random.uniform(-.1, .12); box(q, q, q, G, (x, y, z), q*.04, [random.uniform(0, 90) for _ in '123'], 2)
    add('magnifying_glass_01', (.5, -1.02, .16), 1.0, (-78, 0, 62)); area((-2, -2.5, 3), (0, 0, .5), 1, 90, '#fff0d8')
    for i in range(14): q = random.uniform(.03, .08); box(q, q, q, G, (random.gauss(-.2, .5), random.uniform(-.95, -.6), q/2), q*.05, (0, 0, random.uniform(0, 90)), 2)
    cam((0, -3.6, 1.35), (.05, 0, .42), 36, f=(0, -.3, .5), blur=.04)
@s('22-2-2-2-02')  # 구멍 난 검은 돌
def _():
    world('secluded_beach', 190, 1.5); sun((.4, .7, -.8), 2.6); g = plane(8, tex('coast_sand_01', 3), (0, 1, -.1), 120, sy=6); rough(g, .12, .8, 5)
    def rock(loc, sc, seed, n):
        import numpy as np
        o = ico(1, mat('#5b5c60', .85, bump=.6, bs=30, col2='#3a3b3f', vs=4), loc, 7, sc=sc); rough(o, .35, 1.1, 4, seed); d = o.data; k = len(d.vertices); a = np.empty(k*3, np.float32); d.vertices.foreach_get('co', a); a = a.reshape(-1, 3); r = np.random.default_rng(seed); u = a/np.linalg.norm(a, axis=1)[:, None]; h = np.zeros(k, np.float32)
        for i in range(n): c = r.normal(size=3); c /= np.linalg.norm(c); w = .03+.1*r.random()**2.2; x = np.arccos(np.clip(u@c, -1, 1))/w; h = np.minimum(h, np.where(x < 1, -np.sqrt(np.clip(1-x*x, 0, 1))*w*1.7, 0))
        a += u*h[:, None]; d.vertices.foreach_set('co', a.ravel()); d.update(); return o
    rock((0, .1, .62), (.98, .85, .75), 3, 330); rock((-1.35, .85, .22), .42, 8, 200); rock((1.25, -.35, .15), .3, 11, 160); cam((0, -4.3, 1.4), (0, 0, .58), 36, f=(0, -.6, .6), blur=.03)
@s('22-2-2-2-03')  # 바위를 쪼개는 풀
def _():
    world('hilly_terrain_01', 100, 1.5); sun((.4, .6, -.8), 3); M = tex('rock_boulder_dry', 2); random.seed(3)
    for k in (-1, 1):
        o = blob([(k*.78, 0, .45, .75, (1, .95, .95)), (k*.95, .1, .2, .7)], None, .04)
        for v in o.data.vertices: e = .06+.05*noise.noise(V((0, v.co.y*3, v.co.z*3)))*3+.04*v.co.z; v.co.x -= k*.27; v.co.x = k*max(e if k > 0 else .07-.06*noise.noise(V((0, v.co.y*3, v.co.z*3)))*3+.04*v.co.z, k*v.co.x)
        fin(o, mat('#9a8f80', .95, bump=.9, bs=7, col2='#6e6558', vs=2.5)); rough(o, .1, 2.2, 5)
    add('dandelion_01', (0, -.25, .98), .95, (0, 0, 20), pick='dandelion_01_a_LOD0'); add('dandelion_01', (.02, .2, .95), .65, (0, 0, 120), pick='dandelion_01_c_LOD0')
    for i in range(3): tube([(0, -.3-.05*i, 1.0), (.03*i, -.4, .6), (-.04+.05*i, -.5, .25)], .008, mat('#6b5233', .9))
    g = plane(9, tex('grass_ground', 4), (0, 2, 0), 60); grass(150, (3.5, 2.6), (0, 1.2, -.02), 2.2, keep=lambda x, y: abs(x) > 1.5 or y > 1.0)
    cam((0, -4.2, 1.7), (0, 0, .72), 36, f=(0, -.3, .9), blur=.03)
@s('22-2-2-3-01')  # 퍼즐 같은 두 대륙
def _():
    world(col='#05070f', power=.04, show='#03050c', showpow=.6); stars(700, 400, 9, -1, .9, 8); sun((.45, .75, -.25), 4.5, '#ffffff', .5); earth(1.55, (0, 0, 0), (10, 0, 295), clouds=.3, bump=.02); cam((0, -7, 0), (0, 0, 0), 32)
@s('22-2-2-3-02')  # 화산
def _():
    world('belfast_sunset', 200, .22); g = plane(44, mat('#2b2624', .95, bump=1, bs=.8, col2='#14110f', vs=.5), (0, 20, -1), 320)
    for v in g.data.vertices:
        x, y = v.co.x, v.co.y+2; d = math.hypot(x, y); h = 9.5*math.exp(-d/5.2); h = min(h, 6.6+.1*noise.noise(v.co)) if d > .1 else 5.6; h -= 1.3*math.exp(-(d/.9)**2); a = math.atan2(y, x); v.co.z += h*(1+.11*noise.noise(V((math.cos(a)*4, math.sin(a)*4, d*.25))))+noise.fractal(v.co*.5, 1, 2, 5)*.5*min(1, d/3)
    bpy.context.view_layer.update(); T = bpy.context.evaluated_depsgraph_get(); random.seed(5); L = mat('#ff5a10', .6, emit=2.2, ecol='#ff2600')
    for a0, n in ((-90, 42), (-112, 30), (-66, 34), (-82, 22), (-128, 24)):
        a = rad(a0); P = []
        for k in range(n):
            r = .75+k*.24; a += random.uniform(-.07, .07); x, y = r*math.cos(a), 18+r*math.sin(a); h = g.ray_cast(V((x, y-20, 40)), V((0, 0, -1))); P.append((x, y, h[1].z-1+.02))
        tube(P, .13, L, rr=[1.2-.9*k/n for k in range(n)])
    for i in range(300): a = random.uniform(-.55, .55); v = random.uniform(2, 5.2); t = random.random(); x = math.sin(a)*v*t*1.25; z = 5.5+math.cos(a)*v*t*1.6-2.4*t*t; ball(random.uniform(.02, .07), emis('#ff6a18', 7) if i == 0 else bpy.data.materials['e'], (x, 18+random.uniform(-.5, .5), z), 8)
    ico(1, vol('#4a3f3c', 1.6, 1.8, .42, .62, emit=.0), loc=(.6, 19, 10.2), sc=(4.2, 2.6, 4.4)); ico(1, vol('#ff8040', 1.3, 2.2, .4, .6, emit=3, ecol='#ff5a18'), loc=(0, 18, 7), sc=(1.1, 1, 2.1)); point((0, 17, 6.5), 5000, '#ff6a20', .6)
    cam((0, -6, 1.8), (0, 18, 5.4), 43)
