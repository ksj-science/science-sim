from kit import *
from g2b import TB, NIGHT, rose
S = {}
def s(i): return lambda f: S.__setitem__(i, f) or f
def battery(loc, rot, sc=1, c='#1f6fd6'): return group([cyl(.2, 1.0, mat(c, .3, .3, coat=.6), bev=.02), cyl(.202, .26, mat('#e0a53a', .25, .8), (0, 0, .76), bev=.02), cyl(.19, .03, mat('#c9ced4', .25, 1), (0, 0, 1.0), bev=.01), cyl(.07, .07, mat('#d5dade', .2, 1), (0, 0, 1.02), bev=.015), cyl(.17, .02, mat('#c9ced4', .25, 1), (0, 0, -.012), bev=.005)], loc, rot, sc)
def bulb(loc, sc=1, rot=(0, 0, 0), on=True, p=18):
    O = [lathe([(.13, 0), (.15, .1), (.25, .32), (.33, .52), (.34, .66), (.29, .83), (.17, .94), (0, .98)], glass('#ffffff', 1.1)), cyl(.14, .05, mat('#c5cad0', .25, 1), (0, 0, -.04), bev=.01), cyl(.06, .05, mat('#3a3d42', .4), (0, 0, -.38), bev=.01)]
    P = [(.135*math.cos(a*.5), .135*math.sin(a*.5), -.03-.3*a/50) for a in range(51)]; O += [tube(P, .016, mat('#b9bec5', .25, 1)), cyl(.125, .32, mat('#a9aeb5', .3, 1), (0, 0, -.35)), cyl(.03, .2, glass('#ffffff', 1.1), (0, 0, .05))]
    w = mat('#8a8f96', .3, 1); O += [tube([(k*.03, 0, .1), (k*.05, 0, .4), (k*.13, 0, .55)], .006, w) for k in (-1, 1)]; f = [(-.13+.26*i/60, .022*math.cos(i*1.2), .55+.03*math.sin(i/60*3.14)+.022*math.sin(i*1.2)) for i in range(61)]
    O.append(tube(f, .009, emis('#ffb648', 60) if on else mat('#4a4a4e', .5, 1)))
    if on: O.append(point((0, 0, .58), p, '#ffc670', .12)); O.append(ico(.25, vol('#ffffff', 0, 1, 0, .1, emit=1.1, ecol='#ffb040'), loc=(0, 0, .55), sub=3, sc=.26))
    return group(O, loc, rot, sc)
def balloon(loc, c, sc=1, rot=(0, 0, 0), string=True):
    m = mat(c, .12, sss=.12, coat=.8, trans=.25, ior=1.2); O = [lathe([(0, -1.12), (.05, -1.12), (.075, -1.1), (.035, -1.02)]+[(.72*math.sin(a)**(.9 if a > 1.57 else 1), .92*math.cos(a)*(1.08 if a > 1.57 else 1)) for a in [math.pi-.06-(math.pi-.06)*i/40 for i in range(40)]]+[(0, .92)], m)]
    if string: O.append(tube([(0, 0, -1.1), (.06, 0, -1.6), (-.05, 0, -2.2), (.03, 0, -3)], .007, mat('#f4f4f4', .6)))
    return group(O, loc, rot, sc)

@s('22-2-6-1-01')  # 오늘 점심
def _():
    world('comfy_cafe', 215, 1.6); TB('wood_table'); random.seed(3)
    box(3.5, 2.2, .07, mat('#b98a52', .4, vary=.25, vs=4, coat=.3), (0, .1, .04), .05); W = lambda: mat('#f6f4ef', .2, coat=.8)
    bowl = lambda x, y, r: lathe([(0, 0), (r*.5, 0), (r*.55, .05), (r*.9, r*.42), (r, r*.72), (r*.97, r*.74), (r*.93, r*.7), (r*.82, r*.42), (r*.45, .1), (0, .09)], W(), loc=(x, y, .08))
    bowl(-.85, -.35, .62); g = ball(1, mat('#fbf7ec', .4), (0, 0, -50), 10, sc=(.026, .026, .05))
    for i in range(1900): r = .55*math.sqrt(random.random()); t = random.uniform(0, 6.28); copy(g, (-.85+r*math.cos(t), -.35+r*math.sin(t), .42+.27*math.sqrt(max(0, 1-(r/.58)**2))+random.uniform(-.02, .02)), [random.uniform(0, 360) for _ in '123'])
    ball(1, mat('#f3eee0', .6), (-.85, -.35, .39), 40, sc=(.555, .555, .265)); bowl(.35, -.4, .58); lathe([(0, .3), (.5, .3), (0, .301)], mat('#b5582a', .08, sss=.1, coat=.6), loc=(.35, -.4, .08))
    for i in range(9): box(.13, .13, .11, mat('#fbf4dc', .4, sss=.08), (.35+random.uniform(-.33, .33), -.4+random.uniform(-.33, .33), .4), .02, (0, 0, random.uniform(0, 90)))
    for i in range(12): lathe([(.035, 0), (.05, 0), (.05, .03), (.035, .03), (.035, 0)], mat('#5fae3e', .4, sss=.03), 20, loc=(.35+random.uniform(-.35, .35), -.4+random.uniform(-.35, .35), .385))
    cyl(.62, .05, W(), (-.55, .75, .08), r2=.66, bev=.02); f = blob([(0, 0, 0, .3, (1.9, .8, .38)), (.5, 0, 0, .16, (1, .9, .4)), (-.5, 0, 0, .16, (1, .7, .4))], mat('#c98b4a', .35, bump=.5, bs=9, col2='#7c4a20', vs=5, coat=.3), .03); f.location = (-.55, .75, .19)
    cyl(.5, .05, W(), (.65, .72, .08), r2=.54, bev=.02); Gs = mat('#4b9b32', .4, sss=.04, col2='#2f6f22', vs=4)
    for i in range(26): petals(1, .26, .16, Gs, (.65+random.uniform(-.25, .25), .72+random.uniform(-.2, .2), .16+random.random()*.1), up=random.uniform(0, 45), rot0=random.uniform(0, 360))
    add('food_apple_01', (1.38, .55, .07), .5); 
    for k in (0, 1): cyl(.018, 1.35, mat('#8b2f22', .3, coat=.6), (1.18+.09*k, -.95, .1), r2=.03, rot=(-88, 0, 3))
    cam((0, -3.5, 3.1), (.05, .05, .15), 41, f=(0, -.3, .3), blur=.02)
@s('22-2-6-1-02')  # 오래 씹은 밥
def _():
    world('lythwood_room', 205, 1.5); TB('wood_table'); random.seed(3); lathe([(0, 0), (.42, 0), (.44, .09), (.5, .1), (.85, .45), (.97, .85), (.94, .87), (.9, .84), (.78, .46), (0, .2)], mat('#3c6d8f', .25, coat=.8, col2='#f0f2f0', vs=.01), 128)
    g = ball(1, mat('#fbf7ec', .35, coat=.2), (0, 0, -50), 14, sc=(.036, .036, .07))
    for i in range(2600): r = .86*math.sqrt(random.random()); t = random.uniform(0, 6.28); copy(g, (r*math.cos(t), r*math.sin(t), .76+.46*math.sqrt(max(0, 1-(r/.88)**2))+random.uniform(-.03, .03)), [random.uniform(0, 360) for _ in '123'])
    ball(1, mat('#f3eee0', .6), (0, 0, .7), 40, sc=(.85, .85, .46)); steam((0, .1, 1.95), (.6, .4, .8), 2.6)
    w = mat('#6b3b20', .35, coat=.5); [cyl(.024, 2.3, w, (.95+.12*k, -.95, .05), r2=.04, rot=(-86, 0, 8)) for k in (0, 1)]; cam((0, -3.9, 1.9), (0, 0, .72), 36, f=(0, -.5, 1), blur=.05)
@s('22-2-6-1-03')  # 쿵쿵 뛰는 심장
def _():
    world('hospital_room', 190, 1.2); plane(9, mat('#eef1f3', .25, coat=.5), (0, 1, 0), sy=5)
    M = mat('#8e1714', .28, sss=.12, sssr=(1, .2, .1), coat=.7, bump=.35, bs=9, col2='#b8402f', vs=3.2); h = blob([(.05, 0, 0, .78, (.95, .9, 1.15), (0, 18, 0)), (.28, -.05, -.45, .5, (.9, .9, 1.25), (0, 24, 0)), (-.28, -.12, .08, .55, (.9, .9, 1.1), (0, 8, 0)), (-.5, -.02, .5, .36), (.42, .12, .55, .34), (.1, .1, .6, .36)], M, .03); rough(h, .035, 3.2, 3); O = [h]
    R_ = mat('#c42b28', .3, sss=.08, coat=.6, bump=.2, bs=14); B = mat('#3f5fa8', .3, sss=.08, coat=.6, bump=.2, bs=14); Y = mat('#e6bf6c', .4, sss=.08, bump=.4, bs=14, coat=.4)
    O += [tube([(.05, .1, .45), (.02, .08, 1.0), (.12, .1, 1.35), (.45, .18, 1.42), (.68, .28, 1.15), (.7, .32, .6)], .19, R_, rr=[1.1, 1.05, 1, .95, .85, .8]), tube([(-.14, -.22, .4), (-.02, -.24, .8), (.22, -.12, 1.0), (.62, 0, .98), (.95, .05, .9)], .17, B, rr=[1.15, 1.1, 1, .85, .7]), tube([(-.58, .05, .5), (-.56, .06, 1.0), (-.54, .06, 1.5)], .15, B), tube([(-.5, .2, -.1), (-.52, .2, -.6)], .15, B)]
    for x, d in ((.1, -.06), (.3, 0), (.5, .07)): O.append(tube([(x, .13, 1.35), (x+d, .13, 1.6), (x+d*1.6, .13, 1.85)], .07, R_))
    bpy.context.view_layer.update()
    def ves(P, r, m, y=-3):
        Q = []
        for a, b in zip(P, P[1:]):
            for i in range(6): p = V(a).lerp(V(b), i/6); ok = h.ray_cast(V((p.x+.02*math.sin(i*2), y, p.y)), V((0, -y, 0)).normalized()); Q.append(ok[1]+V((0, -r*.5, 0)) if ok[0] else None)
        Q = [q for q in Q if q]; len(Q) > 3 and O.append(tube(Q, r, m, rr=[1-.65*i/len(Q) for i in range(len(Q))]))
    for P, r, m in (([(.05, .42), (.1, .1), (.22, -.3), (.36, -.8)], .034, R_), ([(.1, .15), (.38, -.05), (.55, -.35)], .024, R_), ([(.15, -.1), (-.02, -.35), (.08, -.7)], .02, R_), ([(-.12, .4), (-.42, .2), (-.58, -.05)], .03, R_), ([(-.4, .22), (-.3, -.1), (-.15, -.4)], .02, R_), ([(.12, .36), (.17, .05), (.29, -.3), (.42, -.7)], .024, B), ([(.2, 0), (.45, .12), (.62, .1)], .02, B), ([(-.2, .32), (-.1, 0), (0, -.3)], .018, B), ([(-.05, .46), (-.3, .36), (-.52, .22)], .05, Y), ([(.02, .4), (.12, .2), (.2, 0)], .045, Y)): ves(P, r, m)
    group(O, (0, 0, 1.38), (0, 0, -8), .86); cyl(.5, .08, mat('#22252b', .3, coat=.5), (0, 0, 0), bev=.03); cyl(.035, .55, mat('#c5cad0', .2, 1), (.14, .05, .05)); area((-2.5, -3, 3.5), (0, 0, 1.5), 1.4, 120); cam((0, -5.0, 1.75), (.05, 0, 1.55), 38, f=(0, -.4, 1.6), blur=.05)
@s('22-2-6-2-01')  # 풍선 불기
def _():
    world('suburban_garden', 130, 1.5); sun((.4, .6, -.8), 2); balloon((-.15, 0, 1.75), '#e5262b', 1.05, (0, 6, 0)); balloon((-1.35, .9, 1.35), '#1f8fe8', .72, (0, -10, 0)); balloon((1.15, .8, 1.5), '#ffc21f', .8, (0, 12, 0)); balloon((.95, -.5, .62), '#37b85a', .36, (0, 60, 20), False); TB('wood_table')
    def flat(loc, c, rz): m = mat(c, .35, sss=.05); group([blob([(0, 0, 0, .2, (1.5, 1, .3)), (.3, 0, 0, .13, (1.4, .8, .3)), (.5, 0, 0, .07, (1.6, .8, .5))], m, .02), cyl(.055, .04, m, (.62, 0, 0), rot=(0, 90, 0))], loc, (0, 0, rz), .7)
    flat((-.75, -.7, .05), '#e5262b', 30); flat((-.1, -.95, .05), '#8d4fd6', -20); flat((.4, -.55, .05), '#ff8a1f', 80); cam((0, -4.8, 1.5), (-.05, 0, 1.25), 39, f=(-.1, -.4, 1.5), blur=.03)
@s('22-2-6-2-02')  # 물 많이 마신 날
def _():
    world('lythwood_lounge', 180, 1.4); TB('wood_table'); W = lambda: glass('#ffffff', 1.33, dens=.05, dcol='#8fd6f0')
    G = glass('#ffffff', 1.16); lathe([(0, 0), (.48, 0), (.52, .05), (.56, .9), (.44, 1.4), (.47, 1.65), (.43, 1.65), (.4, 1.4), (.52, .9), (.48, .08), (0, .06)], G, loc=(-.65, .35, 0)); lathe([(0, .056), (.483, .077), (.525, .9), (.47, 1.12), (0, 1.12)], W(), loc=(-.65, .35, 0)); tube([(-1.12, .35, 1.42), (-1.5, .35, 1.3), (-1.5, .35, .6), (-1.18, .35, .42)], .05, G)
    tumbler((.5, -.2, 0), .36, 1.05, .82, W()); tumbler((1.15, .55, 0), .33, .95, .12, W()); tumbler((1.05, -.75, 0), .3, .8, .08, W()); p = plane(3.4, None, (.4, -.5, .002), 30); drops(p, 60, .05, seed=6); p.hide_render = True; cam((.05, -4.5, 1.55), (.02, 0, .78), 37, f=(.2, -.3, .7), blur=.04)
@s('22-2-6-2-03')  # 산꼭대기 김밥
def _():
    world('table_mountain_1', 262, 1.3); sun((.3, .7, -.5), 1.5, '#fff0d8'); random.seed(4); r = add('namaqualand_boulder_02', (0, .9, -1.45), 5.6, (0, 0, 5)); add('wooden_cutting_board', (0, -.1, .15), 2.4, (0, 0, 8)); z0 = .33; N = mat('#14201a', .45, bump=.5, bs=25); g = ball(1, mat('#fbf7ec', .35), (0, 0, -50), 10, sc=(.022, .022, .042))
    F = [('#f4c52f', .07), ('#e9762a', .06), ('#3f8f35', .065), ('#b5533f', .07), ('#f5b94a', .05)]
    def roll(loc, rot, h=.2):
        O = [lathe([(.3, 0), (.315, 0), (.315, h), (.3, h), (.3, 0)], N), cyl(.3, h-.03, mat('#f6f1e2', .5), (0, 0, .015))]
        for i in range(210): q = .295*math.sqrt(random.random()); t = random.uniform(0, 6.28); O.append(copy(g, (q*math.cos(t), q*math.sin(t), h-.02), [random.uniform(50, 130), 0, random.uniform(0, 360)]))
        for k, (c, w) in enumerate(F): a = k*1.256+.4; q = 0 if k == 4 else .11; O.append(box(w*1.7, w*1.5, h+.02, mat(c, .4, sss=.05, bump=.2, bs=20), (q*math.cos(a), q*math.sin(a), h/2+.01), .015, (0, 0, k*40)))
        return group(O, loc, rot)
    for i in range(5): roll((-.62+i*.3, .12+.03*i, z0+.3), (72, 0, 14+i*2))
    roll((-.45, -.55, z0), (0, 0, 20)); roll((.2, -.5, z0), (0, 0, 80)); add('modified_thermos', (1.15, .75, .2), 1.5, (0, 0, 30), by='z'); cam((0, -3.7, 1.95), (.05, 0, .62), 38, f=(0, -.3, .6), blur=.02)
@s('22-2-7-1-01')  # 풍선에 달라붙는 머리카락
def _():
    world('lythwood_room', 205, 1.4); K = mat('#e7b692', .5, sss=.08, bump=.05, bs=60)
    O = [ball(1, K, (0, 0, 1.55), sc=(.5, .58, .64)), cyl(.21, .6, K, (0, .02, .75), bev=.05), blob([(0, .05, .45, .72, (1.15, .6, .75)), (0, .05, -.3, .8, (1.05, .6, 1.2)), (.5, .03, .42, .4), (-.5, .03, .42, .4), (0, .03, .75, .32)], mat('#2f86c9', .9, bump=.5, bs=70, sheen=.4), .04)]
    for k in (-1, 1): O.append(blob([(k*.5, .02, 1.5, .09, (.5, 1, 1.5)), (k*.53, .05, 1.57, .08, (.5, 1, 1))], K, .012))
    O.append(lathe([(.25, 0), (.28, .03), (.26, .09), (.23, .06)], mat('#25699e', .9), loc=(0, .03, .82)))
    sc = ball(1, mat('#4a2c18', .8), (0, -.02, 1.6), 48, sc=(.515, .59, .645)); bc = V((.55, -.1, 3.05))
    balloon(bc, '#e5262b', .72, (0, 18, 0), False)
    random.seed(4); hm = [mat(c, .35, coat=.2) for c in ('#3b2212', '#5a3820', '#2a170c')]; c0 = V((0, -.02, 1.6)); D = {m: [] for m in hm}
    for i in range(9000):
        u = V((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized(); 
        if u.z < -.45 or (u.y > .55 and u.z < .35): continue
        p = c0+V((u.x*.5, u.y*.575, u.z*.63)); up = max(0, (u.z-.35)*1.5+.3*u.x)*(random.random() < .55); dn = V((u.x*.1, u.y*.06, -.34-.3*max(0, u.z))); t = (bc-p).normalized(); ln = up*(.95+.3*random.random())
        if up > .22: Q = [p, p+u*.1, p+u*.13+t*ln*.45+V((random.gauss(0, .03), random.gauss(0, .03), 0)), p+u*.1+t*ln+V((random.gauss(0, .08), random.gauss(0, .08), 0))]
        else: Q = [p, p+u*.05, p+u*.06+dn*.5, p+u*.02+dn*random.uniform(.8, 1.1)]
        D[random.choice(hm)].append(Q)
    for m, L in D.items():
        c = bpy.data.curves.new('h', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .0032; c.bevel_resolution = 1; c.resolution_u = 4; c.materials.append(m); link(bpy.data.objects.new('h', c))
        for Q in L:
            s_ = c.splines.new('NURBS'); s_.points.add(3); s_.order_u = 4; s_.use_endpoint_u = True
            for i, q in enumerate(Q): s_.points[i].co = (*q, 1); s_.points[i].radius = (1, 1, .9, .3)[i]
    cam((0, -5.8, 1.9), (.1, 0, 1.75), 42, f=(0, -.5, 1.7), blur=.05)
def soda(loc, rot, sc=1, c='#d8232a', c2='#ffffff'):
    A = mat('#d5d9de', .22, 1); O = [lathe([(0, .05), (.25, .05), (.29, 0), (.33, .05), (.37, .12), (.375, .16)], A), lathe([(.375, .16), (.375, 1.12)], mat(c, .25, .5, coat=.5)), lathe([(.375, 1.12), (.37, 1.16), (.31, 1.28), (.315, 1.31), (.295, 1.31), (.28, 1.25), (0, 1.25)], A), box(.16, .28, .012, A, (0, -.05, 1.27), .005), cyl(.03, .03, A, (0, .02, 1.255))]
    for z, h in ((.42, .05), (.52, .26), (.83, .05)): O.append(lathe([(.3765, z), (.3765, z+h)], mat(c2, .25, .3, coat=.5)))
    return group(O, loc, rot, sc)
@s('22-2-7-1-02')  # 손대지 않고 굴리는 깡통
def _():
    world('lythwood_room', 205, 1.5); TB('wood_table'); soda((.02, -.15, .375), (-90, 0, 72), 1, '#1d8a4e'); balloon((1.02, .2, .98), '#ffb31a', .72, (0, 62, 0), False); soda((-1.35, 1.1, 0), (0, 0, 20), .95, '#d8232a'); cam((0, -4.4, 1.5), (.1, 0, .65), 37, f=(0, -.4, .6), blur=.04)
@s('22-2-7-2-02')  # 스위치와 전구
def _():
    world('lythwood_room', 205, .05, show='#14110f', showpow=.3); w = plane(9, tex('blue_plaster_wall', 2), (0, 1.2, 1.5), rot=(90, 0, 0)); bulb((.35, .2, 2.35), 1.15, (180, 0, 0), True, 60); tube([(.35, .2, 2.75), (.35, .2, 4.5)], .025, mat('#1c1c1e', .5)); cyl(.17, .3, mat('#1c1c1e', .4), (.35, .2, 2.68), bev=.04)
    P = mat('#f3f1ec', .3, coat=.4); box(.62, .08, .9, P, (-.75, 1.15, .95), .05); box(.34, .07, .56, P, (-.75, 1.1, .95), .03, (-7, 0, 0)); ball(.02, emis('#ff7a2a', 3), (-.75, 1.05, .72), 16)
    add('WoodenTable_01', (.1, .45, -1.35), 3.6, by='x') if 0 else None; cam((0, -4.6, 1.5), (-.05, .5, 1.45), 37, f=(0, .6, 1.4), blur=.02)
@s('22-2-7-2-01')  # 건전지와 전구
def _():
    world('lythwood_room', 205, .35); TB('wood_table'); H = mat('#26292e', .5)
    for k, y in enumerate((-.15, .42)): battery((-1.35, y, .24), (0, 90, 0), .95, ('#1f6fd6', '#d8362e')[k]); box(1.15, .5, .07, H, (-.85, y, .035), .02); [box(.03, .34, .36, mat('#d5dade', .2, 1), (x, y, .22), .005) for x in (-1.4, -.33)]
    cyl(.34, .12, H, (.75, 0, 0), bev=.03); cyl(.17, .18, mat('#d0a24a', .25, 1), (.75, 0, .12), bev=.01); bulb((.75, 0, .6), 1.05, p=26)
    tube([(-.33, -.15, .2), (-.05, -.4, .05), (.3, -.35, .03), (.48, -.1, .1)], .025, mat('#d8362e', .35, coat=.4)); tube([(-1.4, .42, .2), (-1.7, .9, .05), (-.3, 1.3, .03), (.9, .9, .03), (1.0, .2, .1)], .025, mat('#1b1d22', .35, coat=.4)); tube([(-.33, .42, .2), (-.18, .2, .2), (-1.4, .1, .45), (-1.4, -.15, .25)], .02, mat('#ffcf33', .35)) if 0 else None
    add('lightbulb_01', (.2, -.95, .17), .75, (88, 0, 60)); cam((0, -4.2, 1.9), (-.1, 0, .5), 38, f=(.2, 0, .5), blur=.03)
@s('22-2-7-2-03')  # 하나만 꺼진 전구 줄
def _():
    world('moonlit_golf', 40, .3, tint='#6f8fff', showpow=.4); area((-2.5, -3, 3), (0, 0, .6), 1.5, 40, '#ffd9a8'); random.seed(3)
    for row, (y, z) in enumerate(((0, 2.55), (2.4, 2.9))):
        P = [V((-3.2+i*.16, y, z-.55*math.sin(math.pi*((i*.16) % 3.2)/3.2))) for i in range(41)]; tube(P, .022, mat('#141416', .5), sm=False)
        for i in range(2, 40, 5): bulb(P[i]-V((0, 0, .2)), .46 if row == 0 else .4, (180, 0, 0), not (row == 0 and i == 17), 9)
    TB('wood_table'); add('wicker_basket_01', (-.75, .2, 0), 1.3, (0, 0, 15)); [add('food_apple_01', (-.95+.24*i, .15+.12*(i % 2), .2), .42, (0, 0, 70*i)) for i in range(3)]; tumbler((.55, 0, 0), .24, .75, .75, mat('#ff9416', .05, sss=.35, sssr=(1, .5, .1), coat=.6)); tumbler((1.1, .35, 0), .24, .75, .7, mat('#ff9416', .05, sss=.35, sssr=(1, .5, .1), coat=.6)); cam((0, -4.7, 1.35), (0, 0, 1.3), 40, f=(0, 0, 1.5), blur=.02)
@s('22-2-7-2-04')  # 꺼 둔 텔레비전
def _():
    world('lythwood_room', 205, .07, show='#0b0f1c', showpow=.3); point((-2.2, -1.2, 2.6), 60, '#8fb0ff', .5); w = plane(12, tex('blue_plaster_wall', 2), (0, 1.5, 1.5), rot=(90, 0, 0)); box(3.8, 1.2, .9, tex('wood_table', 1), (0, .6, -.45), .03); add('television_02', (-.2, .5, 0), 2.1, (0, 0, 12), by='z'); ball(.035, emis('#ff2a1a', 22), (.5, -.52, .36), 16); point((.5, -.6, .36), .5, '#ff3a2a', .02)
    P = mat('#efece5', .35, coat=.3); box(.5, .07, .5, P, (1.55, 1.46, .55), .04); cyl(.17, .05, mat('#d9d5cc', .4), (1.55, 1.44, .55), rot=(90, 0, 0), bev=.01); cyl(.13, .26, mat('#1a1b1e', .4), (1.55, 1.42, .55), rot=(90, 0, 0), bev=.04); tube([(1.55, 1.15, .55), (1.55, 1.0, .25), (1.35, .9, .03), (.8, 1.1, .03), (.4, 1.0, .3)], .03, mat('#1a1b1e', .4)); add('potted_plant_04', (-1.5, .3, 0), .8, by='z'); area((-3, -2, 3), (0, 0, .8), 1, 170, '#8fb0ff'); cam((.1, -4.8, 1.35), (.1, 0, .9), 38, f=(0, -.3, .9), blur=.015)
@s('22-2-7-3-01')  # 기중기와 쇳덩이
def _():
    world('construction_yard', 215, 1.3); sun((.4, .6, -.8), 2.5); catcher(40); Y = mat('#f0b31c', .4, coat=.4, bump=.1, vary=.15); D = mat('#3b3e43', .45, .7, bump=.2, bs=14); add('rusted_wheel_rim_01', (.35, -.15, 1.05), 1.0, (35, 0, 20)); random.seed(5)
    cyl(1.0, .32, D, (0, 0, 2.15), bev=.06); cyl(.75, .16, Y, (0, 0, 2.46), r2=.5, bev=.04); cyl(.2, .2, D, (0, 0, 2.6), bev=.03)
    for a in (30, 150, 270): c = rad(a); tube([(.7*math.cos(c), .7*math.sin(c), 2.5), (0, 0, 3.6)], .035, mat('#9aa0a8', .3, 1), sm=False)
    box(.34, .2, .4, Y, (0, 0, 3.72), .05); tube([(0, 0, 3.8), (0, 0, 7)], .03, mat('#55585e', .4, 1)); tube([(.55, 0, 2.5), (.7, 0, 3.2), (.25, 0, 4.2), (.2, 0, 7)], .03, mat('#c8231f', .5))
    for n, l, z, r_ in (('rusted_wheel_rim_01', (-.5, .05, 1.2), .95, (70, 10, -30)), ('can_rusted', (.05, -.55, 1.55), .55, (160, 20, 0)), ('can_rusted', (-.75, -.35, 1.55), .5, (80, 40, 10)), ('rusted_wheel_rim_01', (-.2, .4, 1.15), .9, (20, 60, 0))): add(n, l, z, r_)
    for i in range(16): box(random.uniform(.05, .12), .07, random.uniform(.4, .9), mat('#6d4a35', .6, .7, bump=.6, bs=12, col2='#8d9096', vs=5), (random.uniform(-.75, .75), random.uniform(-.6, .5), random.uniform(1.6, 1.9)), .01, [random.uniform(-40, 40) for _ in '123'])
    for i in range(9): add('rusted_wheel_rim_01' if i % 2 else 'can_rusted', (random.uniform(-1.7, 1.7), random.uniform(.4, 2.2), 0), .8 if i % 2 else .5, (random.choice((0, 75)), random.uniform(0, 30), random.uniform(0, 360)))
    cam((0, -6.2, 1.9), (0, 0, 1.85), 40, blur=.02)
@s('22-2-7-3-02')  # 빙글빙글 도는 선풍기
def _():
    world('lythwood_lounge', 180, 1.4); TB('wood_table'); W = mat('#eef2f5', .25, coat=.6); Mt = mat('#cfd5db', .2, 1); B = mat('#45b6e8', .15, coat=.6, sss=.05); c = V((0, 0, 1.85)); O = []
    cyl(.62, .1, W, (0, .1, 0), bev=.05); cyl(.075, 1.3, W, (0, .25, .08), bev=.01); cyl(.22, .5, W, c+V((0, .62, 0)), rot=(90, 0, 0), bev=.08)
    for k in range(4):
        vs, fs = [], []
        for i in range(13):
            r = .14+.78*i/12
            for j in range(9): a = (j/8-.35)*(1.05-.25*i/12)+.35*i/12; vs.append((r*math.cos(a), .16*(j/8-.5)*(1.2-.5*i/12), r*math.sin(a)))
        for i in range(12):
            for j in range(8): q = i*9+j; fs.append((q, q+1, q+10, q+9))
        o = mesh(vs, fs, B, loc=c+V((0, 0, 0)), rot=(0, 90*k+15, 0)); mod(o, 'SOLIDIFY', thickness=.015)
        o.keyframe_insert('rotation_euler', frame=1); o.rotation_euler[1] += rad(38); o.keyframe_insert('rotation_euler', frame=2)
    bpy.context.scene.render.use_motion_blur = True; bpy.context.scene.render.motion_blur_shutter = .5
    cyl(.15, .2, W, c+V((0, .1, 0)), rot=(90, 0, 0), bev=.05); cyl(.13, .05, B, c+V((0, -.26, 0)), rot=(90, 0, 0), bev=.02); circ = lambda r, y, t: tube([(r*math.cos(a/40*6.283), c.y+y, c.z+r*math.sin(a/40*6.283)) for a in range(40)], t, Mt, cyc=True)
    circ(1.05, 0, .03); circ(.55, -.24, .01); circ(.84, -.16, .01)
    for i in range(44): a = i/44*6.283; d = V((math.cos(a), 0, math.sin(a))); e = V((math.cos(a+.25), 0, math.sin(a+.25))); [tube([c+d*.12+V((0, y*.28, 0)), c+e*.6+V((0, y*.25, 0)), c+e*.95+V((0, y*.13, 0)), c+e*1.05], .008, Mt) for y in (-1, 1)]
    cam((-.7, -5, 1.75), (0, 0, 1.4), 38, blur=.04)
@s('22-2-8-1-01')  # 가 볼 수 없는 별
def _():
    world('rogland_clear_night', 205, .3, pitch=14, showpow=.62, tint='#8aa6ff'); add('namaqualand_boulder_02', (0, .5, -1.0), 4.6, (0, 0, 8)); add('binoculars', (-.15, -.25, .52), 1.5, (0, 0, 160), drop='strap'); add('vintage_flashlight', (1.35, .0, .35), .8, (0, 0, -60)) if 0 else None
    area((-2.5, -2.5, 2.8), (0, 0, .6), 1.2, 190, '#ffd0a0'); sun((.3, .7, -.5), .6, '#9dbcff'); add('pine_tree_01', (4.3, 14, -2), 10, pick='pine_tree_01_a_LOD0', by='z') ; cam((0, -4.8, 1.25), (0, 0, 1.55), 42, f=(0, -.2, .9), blur=.008)
@s('22-2-8-1-02')  # 멀어질수록 어두운 가로등
def _():
    world('rogland_clear_night', 240, .07, pitch=14, showpow=.3, tint='#7f9dff'); plane(90, tex('asphalt_02', 24), (0, 38, 0)); plane(3.4, tex('cobblestone_floor_01', 2), (3.6, 20, .05), sy=60) if 0 else None
    for k in range(8):
        y = .5+k*k*.5+k*3.2; e = add('street_lamp_01', (1.55, y, 0), 3.9, (0, 0, 90), by='z'); L = spot((1.5, y-.05, 3.1), (1.0, y, 0), 130, 420, '#ffc887', .6, .1); ball(.085, emis('#ffd08a', 40), (1.55, y, 3.46), 24); ico(1, vol('#ffffff', 0, 1, 0, .1, emit=.8, ecol='#ffb45a'), loc=(1.55, y, 3.46), sub=3, sc=.5)
    for k in range(10): box(.12, 1.6, .012, mat('#e8e4d8', .7), (-1.1, 1+k*3.4, .005), 0)
    cam((-.6, -4.6, 1.5), (.5, 6, 2.15), 48)
def galaxy(loc, rot, sc, seed=1, hue=0, p=3.5, arms=2, el=False):
    import numpy as np
    g = np.random.default_rng(seed); n = 512; y, x = np.mgrid[-1:1:n*1j, -1:1:n*1j]; r = np.hypot(x, y)+1e-4; a = np.arctan2(y, x); ns = np.zeros((n, n))
    for o in range(5):
        k = 4*2**o; q = g.random((k+2, k+2)); u = np.linspace(0, k, n); i = u.astype(int); f = u-i; f = f*f*(3-2*f); A = q[np.ix_(i, i)]*(1-f)[None]+q[np.ix_(i, i+1)]*f[None]; B = q[np.ix_(i+1, i)]*(1-f)[None]+q[np.ix_(i+1, i+1)]*f[None]; ns += (A*(1-f)[:, None]+B*f[:, None])/2**o
    ns /= 1.94; ph = arms*(a-3.6*np.log(r+.08))+ns*3; arm = (.5+.5*np.cos(ph))**2.2; dust = (.5+.5*np.cos(ph+1.15))**5; fade = np.clip(1-r, 0, 1)**1.1; core = np.exp(-(r/.11)**1.15)
    L = core*3.2+(0 if el else 1)*arm*fade*np.exp(-r*1.9)*2.1*(.35+ns)+np.exp(-r*4.2)*(.9 if el else .35)*fade; L *= 1-(0 if el else .55)*dust*np.clip(r*5, 0, 1)*(1-r)
    c = np.stack([L*(1.0-.28*np.clip(r*2.2, 0, 1)), L*(.84-.06*r), L*(.62+.75*np.clip(r*2, 0, 1))], -1); s_ = g.random((n, n)); st = (s_ > .9935)*arm*fade*(r > .1)*(0 if el else 1.6); c += st[..., None]*np.array([.75, .85, 1.2]); pk = (s_ < .0016)*arm*fade*(r > .15)*(0 if el else 2); c += pk[..., None]*np.array([1.2, .4, .65])
    if hue: c = c[..., ::-1]*.6+c*.5
    im = bpy.data.images.new('g', n, n, float_buffer=True); im.pixels.foreach_set(np.concatenate([c, np.ones((n, n, 1))], -1).astype(np.float32).ravel()); im.update(); m = bpy.data.materials.new('g'); m.use_nodes = True; T = m.node_tree; N = T.nodes; N.clear(); o = N.new('ShaderNodeOutputMaterial'); e = N.new('ShaderNodeEmission'); i = N.new('ShaderNodeTexImage'); i.image = im; t = N.new('ShaderNodeBsdfTransparent'); d = N.new('ShaderNodeAddShader'); e.inputs[1].default_value = p; T.links.new(i.outputs[0], e.inputs[0]); T.links.new(e.outputs[0], d.inputs[0]); T.links.new(t.outputs[0], d.inputs[1]); T.links.new(d.outputs[0], o.inputs[0]); return plane(2, m, loc, rot=rot, sc=sc)
@s('22-2-8-2-01')  # 우주와 은하
def _():
    world(col='#000000', power=0, show='#02030a', showpow=.7); stars(800, 300, 4, -1, .55, 5); galaxy((.15, 0, .15), (52, 18, 20), 2.5, 2, 0, 3.2)
    random.seed(12)
    for i in range(34): f = i % 4 == 0; x, z = random.uniform(-3.6, 3.6), random.uniform(-3.6, 3.6); galaxy((x*1.9, 9+random.random()*6, z*1.9), [random.uniform(20, 160) for _ in '123'], random.uniform(.22, .85), i+3, i % 3 == 0, 2.6, random.choice((2, 2, 3)), f)
    cam((0, -9, 0), (0, 0, 0), 36)
