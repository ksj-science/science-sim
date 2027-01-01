from kit import *
from g2b import TB
from g2c import bulb, balloon, soda
from g1 import S as S1
S = {}
def s(i): return lambda f: S.__setitem__(i, f) or f

@s('15-3-1-1-01')  # 날아오르는 로켓
def _():
    world('kloofendal_48d_partly_cloudy_puresky', 60, 1.3, pitch=8); sun((.5, .6, -.6), 2.6); W = mat('#eef1f4', .3, coat=.6, vary=.06); K = mat('#1d2024', .4); O_ = mat('#d86a25', .7, bump=.15, bs=20); M = mat('#6d737b', .3, 1)
    O = [lathe([(0, 0), (.5, 0), (.5, 3.3), (.49, 3.5), (.44, 3.9), (.3, 4.35), (.12, 4.65), (0, 4.72)], W), cyl(.503, .35, K, (0, 0, 1.1)), cyl(.503, .12, K, (0, 0, 2.9)), cyl(.505, .5, mat('#2b66c4', .35, coat=.5), (0, 0, 2.2))]
    for k in (-1, 1): O.append(lathe([(0, 0), (.22, 0), (.22, 2.4), (.12, 2.85), (0, 3.0)], W, loc=(k*.74, 0, -.1))); O.append(cyl(.222, .18, K, (k*.74, 0, .25))); O.append(lathe([(.1, 0), (.2, -.28)], M, loc=(k*.74, 0, -.08)))
    for x, y in ((0, 0), (.24, .1), (-.24, .1), (0, -.24)): O.append(lathe([(.08, 0), (.17, -.3)], M, loc=(x, y, .02)))
    group(O, (0, 0, .7), (0, 0, 15))
    for x, w, l in ((0, .42, 2.3), (.74, .24, 1.9), (-.74, .24, 1.9)): ico(1, vol('#ffffff', 0, 2.2, .1, .5, emit=26, ecol='#ffb040', stretch=(1, 1, .3)), loc=(x, 0, .55-l*.7), sub=3, sc=(w, w, l)); ico(1, vol('#ffffff', 0, 2.2, .1, .4, emit=60, ecol='#fff0c0', stretch=(1, 1, .3)), loc=(x, 0, .5-l*.4), sub=3, sc=(w*.5, w*.5, l*.65))
    point((0, -.6, -.6), 1600, '#ff9a3a', .4); random.seed(5); C_ = vol('#ffffff', 5, 1.6, .36, .6)
    for i in range(13): x = (i-6)*.62; ico(1, C_, loc=(x, random.uniform(-.3, 1.2), -2.6+random.uniform(-.25, .35)-.1*abs(x)), sub=3, sc=random.uniform(.8, 1.25))
    cam((0, -10.5, .2), (0, 0, 1.55), 40)
@s('15-3-1-2-02')  # 눈부신 마그네슘 불꽃
def _():
    world('vintage_measuring_lab', 170, .12); TB('dark_wood'); M = mat('#aeb4bb', .25, 1); add('chemistry_set', (-1.1, 1.0, 0), .95, (0, 0, 20), pick='beaker_m', by='z'); f = V((.05, -.1, 1.45))
    for k in (-1, 1): tube([f+V((.05, 0, .03*k)), f+V((.5, .02, .1*k+.1)), f+V((1.5, .1, .5-.07*k)), f+V((2.4, .2, .95-.16*k))], .035, M)
    tube([f+V((.12, 0, .01)), f, f+V((-.12, 0, -.03))], .03, mat('#d5d9de', .3, 1)); ball(.11, emis('#ffffff', 420), f+V((-.1, 0, 0)), 32); point(f+V((-.1, -.2, .05)), 190, '#eaf2ff', .1)
    ico(1, vol('#ffffff', 0, 2, 0, .2, emit=1.1, ecol='#dfeaff'), loc=f+V((-.1, 0, 0)), sub=3, sc=.62); ico(1, vol('#ffffff', 2.4, 2.2, .42, .66), loc=f+V((-.1, .3, .95)), sub=3, sc=(.5, .4, .85)); random.seed(2); E = emis('#fff4d8', 60)
    for i in range(46): a = random.uniform(0, 6.28); e = random.uniform(-.6, 1); L = .16+.55*random.random()**1.5; d = V((math.cos(a), .5*math.sin(a), e)).normalized(); p = f+V((-.1, 0, 0)); tube([p+d*L*.55, p+d*L*.8+V((0, 0, -.04*L)), p+d*L+V((0, 0, -.14*L))], .0028, E)
    lathe([(0, 0), (.45, 0), (.62, .14), (.6, .15), (.44, .03), (0, .03)], mat('#e9e6df', .3, coat=.5), loc=(0, -.1, 0)); cam((0, -4.6, 1.5), (.05, 0, 1.2), 39, f=f, blur=.03)
@s('15-3-1-2-01')  # 빙하의 물과 수돗물
def _():
    world('snow_field_2', 110, 1.5, tint=None); sun((.4, .7, -.6), 2.2); plane(10, tex('wood_table', 3), (0, .2, 0), sy=5); W = lambda: glass('#ffffff', 1.33, dens=.06, dcol='#7fccec'); o = ico(1, glass('#eaf7ff', 1.31, .03, dens=.5, dcol='#58b6ea', bump=.5, bs=3), (-.98, .5, .62), 5, sc=(.62, .5, .78)); rough(o, .35, 1.3, 4, 3); tumbler((-.35, -.5, 0), .33, .95, .8, W()); tumbler((.75, -.3, 0), .33, .95, .8, W())
    M = mat('#9aa3ab', .12, 1); tube([(1.45, .55, 0), (1.45, .55, 1.5), (1.4, .4, 1.95), (1.05, .05, 2.0), (.76, -.28, 1.85), (.75, -.3, 1.62)], .085, M); cyl(.17, .1, M, (1.45, .55, 0), bev=.03); cyl(.1, .16, M, (1.45, .55, 1.5), bev=.02); tube([(1.45, .55, 1.58), (1.75, .5, 1.72)], .035, M); tube([(.75, -.3, 1.6), (.75, -.3, 1.2), (.75, -.3, .78)], .045, glass('#ffffff', 1.33), rr=[1.15, .9, .85]); cam((.05, -4.6, 1.5), (.15, 0, .95), 38, f=(.2, -.4, .7), blur=.04)
@s('15-3-1-2-03')  # 하늘의 커다란 비행선
def _():
    world('hilly_terrain_01', 110, 1.4); sun((.4, .5, -.8), 2.8); c = V((0, 0, 4.0)); P = [(0, -3.2)]+[(.86*math.sin(t)**.75*(1-.16*math.cos(t+.4)), -3.2*math.cos(t)) for t in [i/50*math.pi for i in range(1, 50)]]+[(0, 3.2)]
    def sk(b): pass
    M = [mat('#f2f4f6', .32, coat=.5), mat('#e0453a', .32, coat=.5)]; O = []
    n = 96; vs, fs = [], []
    for r, z in P: vs += [(r*(1+.012*abs(math.cos(8*i/n*math.pi)))*math.cos(i/n*6.283), r*(1+.012*abs(math.cos(8*i/n*math.pi)))*math.sin(i/n*6.283), z) for i in range(n)]
    for a in range(len(P)-1): fs += [(a*n+i, a*n+(i+1) % n, (a+1)*n+(i+1) % n, (a+1)*n+i) for i in range(n)]
    o = mesh(vs, fs, M[0]); o.data.materials.append(M[1])
    for p in o.data.polygons: z = p.center.z; a = math.atan2(p.center.y, p.center.x); p.material_index = 1 if abs(math.sin(a)) < .22 or z < -2.9 else 0
    O.append(o)
    for a in range(4): t = a*90+45; O.append(mesh([(.35*math.cos(rad(t)), .35*math.sin(rad(t)), 2.0), (1.15*math.cos(rad(t)), 1.15*math.sin(rad(t)), 2.55), (1.15*math.cos(rad(t)), 1.15*math.sin(rad(t)), 3.15), (.2*math.cos(rad(t)), .2*math.sin(rad(t)), 3.0)], [(0, 1, 2, 3)], M[1], False)); mod(O[-1], 'SOLIDIFY', thickness=.06, offset=0)
    e = group(O, c, (0, 90, 0)); g = blob([(0, 0, 0, .3, (2.4, .8, .8)), (.4, 0, .02, .28, (1.4, .8, .8)), (-.4, 0, .02, .28, (1.4, .8, .8))], mat('#dfe3e8', .3, coat=.6), .03); gs = [g]+[box(.16, .42, .16, mat('#16222e', .05, coat=1), (-.55+.22*i, 0, .06), .03) for i in range(6)]+[q for k in (-1, 1) for q in (cyl(.09, .36, mat('#3c4148', .4, .5), (.5, k*.42, 0), rot=(0, 90, 0), bev=.03), box(.02, .05, .55, mat('#2a2d32', .4), (.9, k*.42, 0), .008))]
    h = group(gs, c+V((-.3, 0, -1.02))); group([e, h], (0, 0, 0)); R0 = bpy.data.objects; w = bpy.context.scene.collection.objects[-1]; w.location = (0, 0, 0); tp = group([w], (.1, 2, -.8), (0, -6, 28)); cam((0, -7.6, 1.4), (0, 1, 2.7), 44)
@s('15-3-2-1-01')  # 찜통이 된 차 안
def _():
    world('yaris_interior_garage', 128, 1.5, showpow=.8); sun((-.3, -.5, -.9), 4.5, '#ffe2b0'); box(2.6, 1.5, .1, mat('#2b2c2f', .7, bump=.5, bs=90), (0, .25, -.05), .05); K = mat('#d9a25a', .6, bump=.5, bs=26, sss=.04)
    c = mat('#fff0d8', .22, coat=.7); p = mat('#ff7fa0', .2, coat=.7); lathe([(0, 0), (.62, 0), (.8, .1), (.78, .12), (.6, .03), (0, .03)], mat('#eef2f4', .15, coat=1), loc=(-.1, -.1, 0))
    b = blob([(-.15, -.1, .2, .3, (1, 1, .7)), (.12, -.12, .15, .25, (1.1, 1, .6)), (-.1, -.15, .05, .42, (1.2, 1.1, .22)), (.3, -.2, .04, .2, (1.2, 1, .25)), (-.5, -.1, .04, .16, (1.2, 1, .3))], p, .02); blob([(-.05, -.05, .42, .24, (1, 1, .75)), (-.02, -.33, .25, .09, (.7, .6, 1.4)), (.16, -.2, .3, .08, (.7, .7, 1.5))], c, .015)
    lathe([(0, 0), (.03, .05), (.25, .78), (.28, .8), (.25, .8), (0, .2)], K, loc=(.42, .05, .22), rot=(0, 62, -25)); add('round_spectacles', (-1.0, -.35, 0), .55, (0, 0, 25)); add('rubber_duck_toy', (.95, .25, 0), .52, (0, 0, 30)); cam((0, -3.3, 1.45), (0, 0, .5), 44, f=(0, -.2, .3), blur=.02)
@s('15-3-2-2-01')  # 차가운 캔의 물방울
def _():
    world('suburban_garden', 130, 1.4); TB('wood_table'); sun((.4, .6, -.8), 1.6); e = soda((0, 0, 0), (0, 0, 0), 1.45, '#1a6fd0', '#e9f4ff'); area((2.5, -2.5, 2.5), (0, 0, 1), .6, 90); bpy.context.view_layer.update(); b = [o for o in e.children if len(o.data.vertices) == 192][0]; G = glass('#ffffff', 1.33)
    drops(b, 1900, .04, G, 3, face=(0, -1, 0)); random.seed(8)
    for i in range(12): a = random.uniform(-2.5, -.6); r = .55; z = random.uniform(.5, 1.5); tube([(r*math.cos(a), r*math.sin(a), z), (r*math.cos(a+.02), r*math.sin(a+.02), z-.2), (r*math.cos(a), r*math.sin(a), z-.42)], .022, G, rr=[.4, .7, 1.5])
    for i in range(20): a = random.uniform(-2.9, -.3); r = random.uniform(.55, .95); ball(1, G, (r*math.cos(a), r*math.sin(a), .004), 20, sc=(random.uniform(.03, .1), random.uniform(.03, .09), .02))
    for i, p in enumerate([(-.95, -.35, .13), (-1.15, .1, .13), (.95, -.2, .13), (-.72, .35, .13)]): ice(p, .28, (0, 0, i*35), seed=i)
    cam((.1, -4.6, 1.5), (0, 0, .92), 36, f=(0, -.5, 1), blur=.05)
@s('15-3-2-3-01')  # 바닷가의 바람
def _():
    world('secluded_beach', 190, 1.5); sun((.35, .7, -.9), 2.5); g = plane(7, tex('coast_sand_01', 3), (0, .2, -.07), 120, sy=5); rough(g, .1, .9, 5)
    def pin(x, y, h, r, cs, tilt):
        cyl(.03, h, mat('#f4f1ea', .5), (x, y, -.1), bev=.005); c = V((x, y-.08, h-.08)); O = [ball(.055, mat('#ffffff', .3), (0, -.06, 0), 20)]
        for k in range(4):
            a = rad(k*90+tilt); q = lambda l, b, d: (l*math.cos(a+b), d, l*math.sin(a+b)); vs, fs = [], []
            for i in range(11):
                t = i/10
                for j in range(7): u = j/6; A = V(q(r*t, 0, 0)); B_ = V(q(r*1.0*t, .78, 0)); p = A.lerp(B_, u); cu = u*t; p = p*(1-.55*cu**2); p.y = -.34*r*math.sin(math.pi*min(1, cu*1.0))*cu*1.6; vs.append(p)
            for i in range(10):
                for j in range(6): w = i*7+j; fs.append((w, w+1, w+8, w+7))
            o = sub(mesh(vs, fs, mat(cs[k % len(cs)], .4, sss=.02, coat=.3)), 1); mod(o, 'SOLIDIFY', thickness=.008); O.append(o)
        group(O, c, (0, 0, 12))
    pin(-.1, 0, 1.75, .78, ('#e5322d', '#ffc21f', '#2f8fe0', '#37b85a'), 15); pin(-1.15, .9, 1.2, .5, ('#ff8a1f', '#ffffff'), 50); pin(1.05, .55, 1.35, .55, ('#2f8fe0', '#ffffff'), 30); add('rubber_duck_toy', (.75, -.75, -.02), .42, (0, 0, 35)); cam((0, -4.8, 1.3), (0, 0, 1.08), 40, f=(0, 0, 1.5), blur=.02)
@s('15-3-3-1-01')  # 공항의 무빙워크
def _():
    world('rostock_laage_airport', 125, 1.5); L = 26; M = mat('#b9bec5', .25, 1, bump=.05); K = mat('#17181b', .5); plane(2.0, mat('#2f3237', .45, .6), (0, 9, .1), sy=L)
    for i in range(54): box(.012, L, .03, mat('#7d828a', .3, 1) if i == 0 else bpy.data.materials['m.002'], (-.98+i*.037, 9, .112), 0)
    for i in range(33): box(1.98, .03, .034, mat('#e6b428', .5) if i == 0 else bpy.data.materials[-1], (0, -3+i*.8, .112), 0) if i % 1 == 0 and i < 0 else None
    for k in (-1, 1):
        box(.3, L, .2, M, (k*1.17, 9, .12), .03); box(.03, L, .85, glass('#e8f6ff', 1.08), (k*1.12, 9, .65), 0); tube([(k*1.12, -4, 1.12), (k*1.12, 22, 1.12)], .065, K, sm=False)
    add('vintage_suitcase', (.28, .1, .13), 1.15, (0, 0, 22), pick='vintage_suitcase_01'); add('vintage_suitcase', (-.45, 2.6, .13), 1.1, (0, 0, -15), pick='vintage_suitcase_02'); cam((-.15, -4.3, 1.55), (.02, 2, .85), 44, f=(.2, 0, .6), blur=.015)
def bowl_ball(r, loc, c='#1f3fa8', rot=(0, 0, 0), c2='#0d1a55'):
    O = [ball(r, mat(c, .06, coat=1, col2=c2, vs=2.2/r*.5), seg=96)]; H = mat('#050506', .9)
    for a, b in ((-12, 62), (12, 62), (0, 38)): d = V((math.sin(rad(a)), -math.cos(rad(b)), math.sin(rad(b)))).normalized(); O.append(cyl(r*.1, .004, H, d*r*.998, rot=[math.degrees(q) for q in d.to_track_quat('Z', 'Y').to_euler()]))
    return group(O, loc, rot)
@s('15-3-3-1-02')  # 높은 곳의 무거운 공과 가벼운 공
def _():
    world('table_mountain_1', 262, 1.4); sun((.3, .6, -.7), 2.2); add('wooden_crate_01', (0, .3, -.95), 3.1, (0, 0, 4), by='x'); z = .22; b = box(3.4, 1.3, .1, tex('wood_table', 1), (0, .1, z), .03); bowl_ball(.56, (-.68, 0, z+.61), rot=(0, 0, -15)); ball(.2, mat('#ff8f1f', .45, sss=.06), (.62, -.05, z+.25)); fe = []
    Wt = mat('#f6f4ee', .8); R_ = [V((-.55+1.1*i/14, 0, .16*math.sin(i/14*2.2))) for i in range(15)]; fe.append(tube(R_, .01, Wt))
    for i in range(3, 46):
        t = i/46; p = R_[0].lerp(R_[-1], t); p.z = .16*math.sin(t*2.2); w = .2*math.sin(math.pi*t**.7)**.7
        for k in (-1, 1): fe.append(tube([p, p+V((.05, k*w*.6, .02)), p+V((.13, k*w, -.01))], .0065, Wt, rr=[1, 1, .3]))
    group(fe, (1.15, -.3, z+.1), (8, 0, 30), .8); cam((0, -4.9, 1.5), (0, 0, .72), 37, f=(0, -.3, .7), blur=.02)
@s('15-3-3-2-01')  # 볼링
def _():
    world('school_hall', 280, .35); random.seed(2); F = tex('oak_veneer_01' if os.path.exists(R+'/oak_veneer_01') else 'wood_table', 1)
    for i in range(22): box(.118, 24, .1, mat(random.choice(('#d9a866', '#cf9b58', '#e0b678', '#c98f4c')), .1, coat=1, bump=.1, bs=6, vary=.12, vs=4), (-1.25+i*.119, 8, -.05), .004)
    for k in (-1, 1): box(.34, 24, .06, mat('#3b4048', .3, .5), (k*1.5, 8, -.12), .02); box(.25, 24, .2, mat('#22262e', .4), (k*1.8, 8, 0), .03)
    box(5, .2, 2.4, mat('#0f1420', .6), (0, 7.4, 1.0), 0); box(5, .3, .9, mat('#c8231f', .3, coat=.5), (0, 5.2, 2.2), .05); area((0, 4.2, 2.2), (0, 5.5, .4), 1.6, 170, '#fff2dc'); W = mat('#f8f6f0', .15, coat=1); Rd = mat('#d3211f', .2, coat=1)
    def pin(x, y):
        P = [(.065, 0), (.085, .03), (.135, .28), (.15, .42), (.135, .58), (.09, .78), (.062, .92), (.06, 1.0), (.072, 1.1), (.085, 1.2), (.078, 1.3), (.045, 1.37), (0, 1.39)]; group([sub(lathe([(0, 0)]+P, W, 48), 1), lathe([(.0665, .9), (.0635, .93)], Rd, 48), lathe([(.0635, .97), (.065, 1.0)], Rd, 48)], (x, y, 0), sc=.82)
    for r in range(4):
        for c in range(r+1): pin((c-r/2)*.44, 4.2+r*.38)
    bowl_ball(.34, (.12, .2, .34), '#1c55c8', (-30, 0, 25)); area((-2, -3, 3), (0, 0, 0), 1.2, 75, '#ffe6c8'); cam((-.25, -3.0, .95), (.02, 2, .52), 38, f=(.1, 0, .3), blur=.012)
@s('15-3-5-2-01')  # 둥근 완두와 주름진 완두
def _():
    world('suburban_garden', 130, 1.4); TB('wood_table'); sun((.4, .6, -.8), 1.8); G = mat('#6fb53a', .38, coat=.4, sss=.05, col2='#4f9428', vs=3, sssr=(.5, 1, .2)); random.seed(4)
    def pod(loc, rz, wr):
        for k in (-1, 1):
            vs, fs = [], []
            for i in range(41):
                t = i/40; w = .3*math.sin(math.pi*min(1, t*.94+.04))**.55
                for j in range(13): a = j/12*1.45; vs.append(((t-.5)*3.0, k*w*math.sin(a)*1.05+k*.05*math.sin(a), .34-w*math.cos(a)*1.1+.16*math.sin(math.pi*t)*0))
            for i in range(40):
                for j in range(12): q = i*13+j; fs.append((q, q+1, q+14, q+13))
            o = mesh(vs, fs, G, loc=loc, rot=(0, 0, rz)); mod(o, 'SOLIDIFY', thickness=.03)
        rm = Matrix.Rotation(rad(rz), 3, 'Z')
        for i in range(7):
            x = -.99+i*.33; r = .2*(1-.25*abs(i-3)/3); p = V(loc)+rm @ V((x, 0, .36)); o = ico(r, mat('#a9c83f' if wr else '#7cc04a', .5 if wr else .25, coat=0 if wr else .6, sss=.05, sssr=(.6, 1, .2), vary=.12), p, 5)
            if wr:
                sd = V((i*9., 3, 7))
                for v in o.data.vertices: n = v.co.normalized(); h = abs(noise.noise(n*2.6+sd))*.34+abs(noise.noise(n*5.5+sd))*.14; v.co *= .86+h*1.1
                o.data.update()
        tube([V(loc)+rm @ V((-1.5, 0, .3)), V(loc)+rm @ V((-1.75, 0, .42)), V(loc)+rm @ V((-1.95, .05, .38))], .04, G); petals(4, .3, .12, G, V(loc)+rm @ V((-1.5, 0, .32)), up=40)
    pod((.05, .55, 0), 10, False); pod((-.05, -.6, 0), 4, True); cam((0, -3.9, 2.5), (-.05, 0, .25), 41, f=(0, -.3, .3), blur=.02)
@s('15-3-5-2-02')  # 엄마 아빠를 닮은 아기
def _():
    world('meadow_2', 300, 1.2); sun((.4, .6, -.8), 2.0); g = plane(12, mat('#56862f', .9, bump=1, bs=6, col2='#3a5f20', vs=4), (0, 2, -.03), 60); grass(1300, (3.4, 2.4), (0, 1.0, -.03), .9, keep=lambda x, y: y > .9 or abs(x) > 1.7 or y < -1.1)
    rabbit('#8a5a34', (-.95, .35, 0), 22, 1.05); rabbit('#f4f1ea', (.95, .3, 0), -22, 1.0); rabbit('#c79e72', (0, -.45, 0), 0, .56, n=14000); cam((0, -5.3, 1.45), (0, 0, .7), 37, f=(0, -.4, .6), blur=.03)
@s('15-3-6-2-02')  # 흔들어 켜는 손전등
def _():
    world('lythwood_room', 205, .045, show='#0c1020', showpow=.5); TB('wood_table'); O = []; K = mat('#22262d', .4, coat=.4); Gl = glass('#dff2ff', 1.1); Y = mat('#f2b81f', .35, coat=.5)
    O += [lathe([(.3, 0), (.3, 1.7), (.27, 1.7), (.27, 0), (.3, 0)], Gl), cyl(.33, .22, K, (0, 0, -.2), bev=.05), lathe([(.31, 1.66), (.34, 1.7), (.34, 1.85), (.5, 2.15), (.52, 2.35), (.48, 2.37), (.45, 2.2), (.2, 1.9), (0, 1.88)], Y), cyl(.45, .03, glass('#ffffff', 1.1), (0, 0, 2.28)), ball(.11, emis('#fff6dc', 90), (0, 0, 2.05), 24)]
    O.append(tube([(.315*math.cos(a*.5), .315*math.sin(a*.5), .62+.42*a/330) for a in range(331)], .0115, mat('#d2743a', .25, 1))); O.append(cyl(.19, .36, mat('#d3262a', .25, .5, coat=.6), (0, 0, .0), bev=.02)); O.append(cyl(.19, .36, mat('#2b62c9', .25, .5, coat=.6), (0, 0, .36), bev=.02))
    d = V((.86, -.18, .22)).normalized(); e = group(O, (-1.05, .1, .62), [math.degrees(q) for q in d.to_track_quat('Z', 'Y').to_euler()], 1.0); hd = V((-1.05, .1, .62))+d*2.3; spot(hd+d*.1, hd+d*4, 62, 420, '#fff0cc', .5, .1); point(hd+d*.05+V((0, -.1, .05)), 6, '#fff0cc', .1)
    add('rock_07', (-.75, .15, 0), .62, (0, 0, 60)) ; ico(1, vol('#ffffff', .0, 1, 0, .1, emit=.3, ecol='#fff0cc'), loc=hd+d*.2, sub=3, sc=.75); area((-2, -3.5, 3), (-.4, 0, .6), 1.4, 500, '#cfe0ff'); area((3, -2.5, 2.5), (0, 0, .8), 1, 190, '#ffe0b8'); cam((0, -4.9, 1.6), (.05, 0, .82), 38, f=(0, -.1, .8), blur=.015)
@s('15-3-6-2-01')  # 바람으로 켜는 불
def _():
    world('belfast_sunset', 215, .75); sun((-.4, .7, -.35), 1.4, '#ffc796'); g = plane(60, mat('#5d7a38', .9, bump=1, bs=3, col2='#3b5424', vs=.8), (0, 24, -.2), 160); rough(g, .8, .16); W = mat('#f3f5f7', .35, coat=.4)
    def tur(x, y, h, a, R0):
        O = [lathe([(.13, 0), (.075, h)], W, 48), box(.24, .6, .24, W, (0, .1, h+.08), .09), ball(.13, W, (0, -.27, h+.08), 32)]
        for k in range(3):
            vs, fs = [], []; B = rad(a+120*k)
            for i in range(25):
                t = i/24; w = .05+.17*math.exp(-((t-.2)/.2)**2)+.07*(1-t); tw = rad(28*(1-t)+4); L = .1+R0*t
                for j in range(8): u = j/8*6.283; px = w*.5*math.cos(u)+w*.2; py = .022*math.sin(u)*(1.6-t); X, Y_ = px*math.cos(tw)-py*math.sin(tw), px*math.sin(tw)+py*math.cos(tw); vs.append((L*math.cos(B)-X*math.sin(B), -.27+Y_, h+.08+L*math.sin(B)+X*math.cos(B)))
            for i in range(24):
                for j in range(8): q = i*8; fs.append((q+j, q+(j+1) % 8, q+8+(j+1) % 8, q+8+j))
            O.append(mesh(vs, fs, W))
        group(O, (x, y, -.3), (0, 0, 14))
    tur(-.95, 1.2, 4.1, 20, 2.15); tur(2.1, 8, 4.3, 65, 2.2); tur(-5.5, 13, 4.3, 100, 2.2); tur(6.6, 17, 4.3, 10, 2.2)
    X = V((1.0, .3, -.12)); w = mat('#ead9c0', .8, bump=.3, bs=12); L = emis('#ffc060', 6); T = mat('#8a3b2c', .7, bump=.6, bs=18); O = [box(1.35, 1.1, .85, w, (0, 0, .42), .02), mesh([(-.8, -.7, .8), (.8, -.7, .8), (.8, .7, .8), (-.8, .7, .8), (-.8, 0, 1.45), (.8, 0, 1.45)], [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], T, False), box(.2, .2, .5, mat('#7a5243', .8), (.35, .2, 1.35), .02), box(.26, .05, .5, mat('#5a3320', .6), (.02, -.56, .25), .01)]
    for x in (-.4, .42): O.append(box(.28, .03, .28, L, (x, -.555, .48), 0)); O.append(box(.03, .05, .28, w, (x, -.565, .48), 0)); O.append(box(.28, .05, .03, w, (x, -.565, .48), 0))
    group(O, X, (0, 0, -18), .95); point((.85, -.8, .35), 22, '#ffb050', .2); add('island_tree_02', (2.3, 1.6, -.2), 1.7, (0, 0, 50), pick='island_tree_02_LOD0'); cam((0, -6.6, 1.3), (.1, 0, 2.05), 46)
@s('15-3-7-1-01')  # 가까운 촛불과 먼 등대
def _():
    world('small_harbour_sunset', 255, .12, tint='#7f9dff', showpow=.17); TB('dark_wood', 3, 1.2); add('brass_candleholders', (-.62, -.35, 0), 1.35, (0, 0, 10), pick='candleholder_01', by='z'); f = V((-.62, -.35, 1.42)); ball(1, emis('#ffc060', 34), f, 32, sc=(.04, .04, .115)); ball(1, emis('#fff2c8', 70), f-V((0, .01, .02)), 24, sc=(.02, .02, .06)); point(f+V((0, -.08, .03)), 15, '#ffb050', .05); ico(1, vol('#ffffff', 0, 1, 0, .1, emit=1.6, ecol='#ffa040'), loc=f, sub=3, sc=.42)
    W = mat('#f4f2ec', .6); Rd = mat('#c8302a', .5); c = V((7.6, 46, .3)); O = [cyl(1.15-.09*i, 1.35, W if i % 2 else Rd, (0, 0, i*1.35), r2=1.15-.09*(i+1)) for i in range(5)]+[cyl(1.0, .18, mat('#2a2d33', .5), (0, 0, 6.75)), cyl(.5, .9, emis('#fff0c0', 60), (0, 0, 6.9)), lathe([(.75, 0), (0, .7)], Rd, loc=(0, 0, 7.85))]; group(O, c, sc=.82)
    r = blob([(0, 0, -.6, 3.2, (1.7, 1, .5)), (3, 1, -.8, 2.4), (-3, .5, -1, 2)], mat('#17191f', .95, bump=1, bs=1), .25); rough(r, .5, .5); r.location = c; lp = c+V((0, 0, 6)); ico(1, vol('#ffffff', 0, 1, 0, .1, emit=.35, ecol='#fff0c0'), loc=lp, sub=3, sc=2.3)
    for s_, m_ in ((-1, 1), (1, .6)): b = mesh([tuple(lp+V((0, 0, .25))), tuple(lp-V((0, 0, .25))), tuple(lp+V((s_*26, 0, -1.3))), tuple(lp+V((s_*26, 0, 2.6)))], [(0, 1, 2, 3)], None); m = bpy.data.materials.new('b'); m.use_nodes = True; N = m.node_tree.nodes; N.clear(); o_ = N.new('ShaderNodeOutputMaterial'); a = N.new('ShaderNodeAddShader'); t = N.new('ShaderNodeBsdfTransparent'); e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = C('#fff0c8'); e.inputs[1].default_value = .1*m_; m.node_tree.links.new(t.outputs[0], a.inputs[0]); m.node_tree.links.new(e.outputs[0], a.inputs[1]); m.node_tree.links.new(a.outputs[0], o_.inputs[0]); b.data.materials.append(m)
    add('book_encyclopedia_set_01', (.75, .1, 0), .1) if 0 else None; stars(260, 500, 5, .12, .8, 5); cam((0, -4.3, 1.25), (.05, 0, 1.15), 40, f=f, blur=.006)
@s('15-3-7-2-01')  # 부푸는 건포도 빵
def _():
    world('lythwood_room', 205, 1.4); TB('wood_table'); add('wooden_cutting_board', (0, 0, 0), 3.0, (0, 0, 6)); random.seed(6); B = mat('#98531d', .4, bump=.35, bs=12, col2='#7e3f14', vs=2.2, coat=.35, sss=.03)
    o = blob([(0, .1, .35, .95, (1.35, 1, .72)), (-.6, .1, .3, .7, (1, 1, .75)), (.6, .1, .3, .7, (1, 1, .75)), (0, .1, .7, .5, (1.5, 1, .6))], B, .04)
    for v in o.data.vertices: v.co.z = max(v.co.z, .0)
    rough(o, .07, 1.6, 4); o.location = (0, .1, .24); bpy.context.view_layer.update(); Rn = mat('#2a130f', .45, bump=1, bs=22, coat=.4); k = 0
    while k < 46:
        d = V((random.uniform(-1.5, 1.5), -3, random.uniform(.12, 1.25))) if random.random() < .5 else V((random.uniform(-1.3, 1.3), random.uniform(-.8, .9), 3)); D = V((0, 1, 0)) if d.y == -3 else V((0, 0, -1)); h = o.ray_cast(d, D); k += 1
        if h[0]: q = ico(1, Rn, o.location+h[1]-h[2]*.02, 3, sc=(.085, .06, .055), rot=[random.uniform(0, 180) for _ in '123']); rough(q, .3, 2, 3, k)
    for i in range(9): q = ico(1, Rn, (random.uniform(-1.5, 1.5), random.uniform(-1.05, -.8), .2+.05), 3, sc=(.085, .06, .055), rot=(0, 0, i*40)); rough(q, .3, 2, 3, i)
    steam((0, .2, 1.95), (.8, .4, .7), 1.8); cam((0, -4.3, 1.9), (0, 0, .68), 38, f=(0, -.6, .7), blur=.035)
