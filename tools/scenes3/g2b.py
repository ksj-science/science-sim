from kit import *
S = {}
def s(i): return lambda f: S.__setitem__(i, f) or f
TB = lambda t='wood_table', k=3, sy=5: plane(10, tex(t, k), (0, .2, 0), sy=sy+2)
LAMP = 20
NIGHT = dict(show='rogland_clear_night', tint='#6f92ff')

@s('22-2-3-1-01')  # 물컵에 꽂은 빨대
def _():
    world('lythwood_room', 205, 1.5); TB(); tumbler(r=.52, h=1.35, fill=.72, liq=glass('#ffffff', 1.33, dens=.04, dcol='#9adcf2'), taper=.94)
    tube([(-.34, .1, .1), (.3, -.05, 1.75), (.37, -.06, 1.95), (.7, -.1, 2.12)], .048, mat('#e63b2e', .3, coat=.6)); tube([(.3, .15, .1), (-.22, .05, 2.0)], .045, mat('#ffcf33', .3, coat=.6))
    add('lemon', (1.05, .4, 0), .38, (0, 0, 40)); cam((.05, -4.3, 1.2), (.05, 0, .95), 35, f=(0, -.4, .8), blur=.05)
@s('22-2-3-1-03')  # 어두운 방의 등과 책
def _():
    world('lythwood_room', 205, .035, showpow=.02, tint='#5f86ff'); TB('dark_wood'); add('desk_lamp_arm_01', (-.85, .5, 0), 1.75, (0, 0, LAMP), by='z', drop=['wire', 'cur_'])
    P = mat('#f6f0e0', .8, sss=.03); O = []
    for k in (-1, 1):
        vs, fs = [], []
        for a in range(21): t = a/20; z = .17*math.sin(math.pi*min(1, t*1.05+.02))**.6*(1-t*.45)+.05; vs += [(k*t*.82, -.55, z), (k*t*.82, .55, z), (k*t*.82, -.55, .03), (k*t*.82, .55, .03)]
        for a in range(20): b = a*4; fs += [(b, b+1, b+5, b+4), (b, b+4, b+6, b+2), (b+1, b+3, b+7, b+5)]
        O.append(mesh(vs, fs, P)); O.append(box(.84, 1.16, .025, mat('#8a2b2b', .6), (k*.43, 0, .015), .01))
        I = mat('#4a4a52', .9)
        for r in range(11):
            if k > 0 and r < 5: continue
            x0, x1 = .12, .7-(.2 if r == 10 else 0); pts = []
            for q in range(6): t = (x0+(x1-x0)*q/5)/.82; pts.append((k*t*.82, .42-r*.084, .17*math.sin(math.pi*min(1, t*1.05+.02))**.6*(1-t*.45)+.053))
            O.append(tube(pts, .007, I))
    O.append(box(.5, .34, .004, mat('#5aa0d8', .7), (.42, .23, .205), 0, (0, 7, 0))); group(O, (.35, -.35, 0), (0, 0, 8)); add('book_encyclopedia_set_01', (1.0, 1.5, 0), 1.3, (0, 0, -6), pick='book', drop='sphere') if 0 else None
    spot((-.35, .1, 1.95), (.3, -.35, 0), 75, 190, '#ffcf8a', .5, .06); area((-2.5, -3, 2.5), (-.3, 0, .6), 1.5, 16, '#ffc890'); ball(.08, emis('#ffdca0', 14), (-.88, .3, 1.5), 20); point((-.8, .1, 1.42), 14, '#ffc880', .08); add('round_spectacles', (-.75, -.75, 0), .5, (0, 0, 30)); cam((.1, -4.0, 2.1), (.05, 0, .8), 37, f=(.3, -.4, .2), blur=.03)
@s('22-2-3-1-04')  # 거울 속
def _():
    world('photo_studio_loft_hall', 170, 1.5); TB('wood_table'); e = add('ornate_mirror_01', (0, .85, 0), 2.6, (-4, 0, 0), by='z')
    add('concrete_cat_statue', (.1, -.55, 0), 1.05, (0, 0, 155), by='z'); add('potted_plant_04', (-1.2, .2, 0), .95, by='z')
    cam((-.75, -4.4, 1.7), (.02, .2, 1.12), 38, f=(.1, -.4, .7), blur=.02)
@s('22-2-3-1-02')  # 숟가락에 비친 방
def _():
    world('comfy_cafe', 30, 1.5); TB('wood_table', 3); M = mat('#f2f3f5', .025, 1); vs, fs = [], []; U, K = 40, 96
    for a in range(U+1):
        for b in range(K): t = b/K*6.283; r = a/U; x, z = .62*r*math.cos(t), .9*r*math.sin(t)*(1-.1*math.sin(t)); vs.append((x, .36*(1-r*r), z))
    for a in range(U):
        for b in range(K): c = (b+1) % K; fs.append((a*K+b, a*K+c, (a+1)*K+c, (a+1)*K+b))
    o = mesh(vs, fs, M); mod(o, 'SOLIDIFY', thickness=.035); h = tube([(0, .03, -.84), (0, .1, -1.1), (0, .06, -1.6), (0, 0, -2.9)], .09, M, rr=[1.4, .75, .8, 1.5]); h.scale = (1, .6, 1); g = group([o, h], (0, 0, 1.75), (-8, 14, 0)); area((-3, -3, 3), (0, 0, 1.5), 1.2, 40)
    add('tea_set_01', (1.15, 1.2, 0), .8, pick='cup_small_0', by='max'); add('carrot_cake', (-1.15, 1.3, 0), 1.0); cam((0, -4.4, 1.6), (0, 0, 1.45), 37, blur=.05)
@s('22-2-3-1-05')  # 무대 조명과 장미
def rose(stage=True):
    world(col='#08060c', power=.05); g = plane(16, mat('#17141a', .25, bump=.05, coat=.3), (0, 2, 0)); cu = mat('#3a0d1c', .9, sheen=.6); vs = [(x/20*.9-9, 5+.28*math.sin(x*.55), z) for z in (0, 9) for x in range(400)]; mesh(vs, [(i, i+1, i+401, i+400) for i in range(399)], cu)
    R_ = mat('#e0101c', .55, sheen=.5, sss=.04, col2='#a80814', vs=4); Gm = mat('#2f7a2c', .55, vary=.3)
    def fl(loc, sc, rz):
        O = []
        for k, (n, r, h, t) in enumerate([(3, .06, .5, 6), (4, .12, .52, 10), (5, .19, .52, 15), (5, .26, .49, 24), (6, .32, .44, 38), (6, .37, .38, 54)]):
            for i in range(n):
                a0 = 6.283*i/n+k*.7; W = 6.283/n*.72; vs, fs = [], []
                for u in range(9):
                    for v in range(11): q = (v/10-.5)*2; uu = u/8; rr = r*(.35+.65*uu**.6)+math.sin(rad(t))*.2*uu**2+(.035*uu**5*(1+k*.5)); z = h*uu*1.25*(1-.13*q*q*uu)-.02*k; a = a0+q*W*(.35+.65*math.sin(min(1, uu*1.3)*1.5708)); vs.append((rr*math.cos(a), rr*math.sin(a), z+.01*math.sin(q*6+i)))
                for u in range(8):
                    for v in range(10): c = u*11+v; fs.append((c, c+1, c+12, c+11))
                p = mesh(vs, fs, R_); mod(p, 'SOLIDIFY', thickness=.008); sub(p, 1); O.append(p)
        O.append(ball(.13, Gm, (0, 0, -.03), 24)); O.append(petals(5, .34, .12, Gm, (0, 0, -.05), up=-15)); O.append(tube([(0, 0, 0), (.02, 0, -.8), (-.04, .03, -1.7)], .032, Gm))
        for a, z in ((20, -.6), (200, -.95)): O.append(petals(1, .5, .3, Gm, (0, 0, z), up=25, rot0=a))
        return group(O, loc, (38, 0, rz), sc)
    lathe([(0, 0), (.2, 0), (.24, .05), (.2, .5), (.27, 1.0), (.25, 1.0), (.17, .5), (.2, .07), (0, .06)], glass('#ffffff', 1.16)); fl((0, -.1, 1.75), 1.0, 0); fl((-.66, .05, 1.35), .78, 30); fl((.68, .05, 1.4), .78, -30); area((-2.5, -3.5, 2.5), (0, 0, 1.5), 1, 60)
    f = vol('#ffffff', .035, .6, .2, .9, fall=False); box(14, 7, 8, f, (0, 1.3, 4), 0)
    spot((-3.4, -.3, 5.6), (-.1, 0, 1.3), 30, 1500, '#ffffff', .25); spot((3.4, .5, 5.6), (.6, 1.4, .5), 30, 4200, '#22ff55', .25); spot((0, 3.5, 6), (-1.2, 2.6, 0), 34, 3600, '#4a6bff', .25)
    cam((0, -5, 1.7), (0, 0, 1.55), 38, blur=.01)
@s('22-2-3-2-01')  # 물결 위의 나뭇잎
def _():
    world('pond', 215, 1.3, pitch=0); o = water(16, 0, '#0b2a22', .012, .8, (0, 4), ripple=[(.1, -4.6, .62, .05, .28)], div=420, sy=16, rough_=.01, bump=.03)
    def leaf(loc, rz, sc, c, c2):
        vs, fs = [], []
        for a in range(21):
            t = a/20; w = .42*math.sin(math.pi*t**.8)**.9*(1-.25*t)
            for b in range(9): q = (b/8-.5)*2; vs.append((q*w, t*1.35-.65, .06*q*q*(1+t)+.10*(t-.5)**2+.012*math.sin(t*40)*abs(q)))
        for a in range(20):
            for b in range(8): c_ = a*9+b; fs.append((c_, c_+1, c_+10, c_+9))
        m = mat(c, .5, col2=c2, vs=3); L = mesh(vs, fs, m); mod(L, 'SOLIDIFY', thickness=.01); v = mat(c2, .5); O = [L, tube([(0, -.9, .1), (0, -.6, .04), (0, 0, .02), (0, .66, .06)], .012, v, rr=[1.3, 1.2, .9, .4])]
        for i in range(6): t = -.45+i*.17; w = .33*math.sin(math.pi*((t+.65)/1.35)**.8); [O.append(tube([(0, t, .03), (k*w*.5, t+.1, .035), (k*w*.95, t+.18, .07)], .005, v)) for k in (-1, 1)]
        return group(O, loc, (2, 4, rz), sc)
    leaf((.05, -.15, .09), 38, 1.0, '#e0581c', '#a8300f'); leaf((-1.9, 2.3, .03), -60, .7, '#e6a326', '#b0691a'); cam((0, -3.6, 2.0), (0, .1, .02), 42, f=(0, 0, .05), blur=.02)
def astro(loc, rz, sc):
    W = mat('#eeeae2', .8, bump=.8, bs=9, detail=8); G = mat('#8f959c', .35, .6); O = [blob([(0, 0, 1.35, .46, (1, .8, 1.15)), (0, 0, .95, .4, (1, .8, .9)), (.17, 0, .6, .25, (.85, .9, 1.5)), (-.17, 0, .6, .25, (.85, .9, 1.5)), (.19, .0, .22, .2, (.9, 1, 1.5)), (-.19, 0, .22, .2, (.9, 1, 1.5)),
        (.36, -.02, 1.5, .22), (-.36, -.02, 1.5, .22)], W, .035), tube([(.3, 0, 1.5), (.55, -.05, 1.5), (.74, -.18, 1.72), (.7, -.33, 2.18)], .145, W, rr=[1.1, 1.1, 1, .85]), tube([(-.3, 0, 1.5), (-.52, -.03, 1.42), (-.62, -.12, 1.15), (-.55, -.32, .9)], .145, W, rr=[1.1, 1.1, 1, .85])]
    O += [ball(.15, mat('#d9d4cb', .7, bump=.5), (.69, -.34, 2.3), 24), ball(.15, mat('#d9d4cb', .7, bump=.5), (-.54, -.32, .84), 24), cyl(.29, .1, G, (0, 0, 1.78), bev=.03), ball(.4, mat('#f3f1ec', .25, coat=.6), (0, .04, 2.1)), ball(1, mat('#ffb63a', .03, 1), (0, -.07, 2.1), sc=(.335, .345, .29)), box(.72, .3, .95, mat('#e4e1da', .6, bump=.2), (0, .42, 1.42), .07), box(.34, .12, .24, G, (0, -.36, 1.3), .03)]
    for k, c in ((-.09, '#d8362e'), (0, '#2e7fd8'), (.09, '#38b060')): O.append(cyl(.03, .03, mat(c, .4), (k, -.42, 1.32), rot=(90, 0, 0)))
    for k in (-1, 1): O.append(box(.24, .42, .16, mat('#6f7479', .7), (k*.2, -.07, .06), .06)); O.append(tube([(k*.14, -.38, 1.2), (k*.3, -.45, 1.05), (k*.36, .1, 1.05), (k*.25, .45, 1.2)], .03, G))
    return group(O, loc, (0, 0, rz), sc)
@s('22-2-3-2-02')  # 달에서 친구 부르기
def _():
    world(col='#000000', power=0, show='#010205', showpow=.5); stars(500, 400, 3, -.05, .8, 7); sun((.75, .45, -.5), 5.5, '#ffffff', .6); area((-4, -5, 3), (0, 0, 1), 4, 60, '#cfe0ff')
    g = plane(50, tex('moon_dusted_01', 12), (0, 15, 0), 260); rough(g, .35, .35, 5, 3)
    for n, l, z in (('moon_rock_01', (-2.1, 2.6, -.1), 1.4), ('moon_rock_03', (2.3, 1.0, -.1), .9), ('moon_rock_05', (-1.5, -1.6, -.08), .5), ('moon_rock_03', (4, 9, 0), 3)): add(n, l, z, (0, 0, l[0]*50))
    astro((-.55, 0, .02), 22, 1); astro((1.9, 6.5, .1), -35, 1); earth(1.25, (-3.6, 22, 9.2), (15, 0, 300), clouds=.45); cam((0, -5.4, 1.35), (.1, 0, 1.45), 43, f=(-.5, 0, 1.5), blur=.006)
@s('22-2-4-1-01')  # 연필심
def _():
    world('lythwood_room', 205, 1.3); TB('wood_table'); W = mat('#f2b824', .35, coat=.5); wd = mat('#d9ad76', .7, bump=.2, bs=25, vary=.25, vs=10); Gp = mat('#33353a', .32, .55, bump=.35, bs=60)
    O = [lathe([(0, 0), (.05, .05), (.14, .36), (.15, .38)], Gp, 64), lathe([(.145, .37), (.46, 1.25), (.46, 1.27)], wd, 64), lathe([(.5*math.cos(rad(0)), 1.22), (.5, 6)], W, 6, smooth=False)]; group(O, (-.75, -.3, .47), (0, 83, 12), 1); Cg = ico(.085, mat('#26282d', .25, .3, coat=.6), sub=3); T = mat('#8b919b', .3, .7); cen = V((.55, .2, 1.55)); q = Euler((rad(72), rad(8), rad(-12))).to_matrix(); a = .25
    L = ball(1, glass('#ffffff', 1.06), cen, sc=.98); L.visible_shadow = False; lathe([(1.0, -.04), (1.07, -.04), (1.09, 0), (1.07, .04), (1.0, .04), (.98, 0), (1.0, -.04)], mat('#c7ccd2', .15, 1), loc=cen, rot=(86, 0, 0))
    for lay in (-.42, 0, .42):
        N = {}
        for i in range(-5, 6):
            for j in range(-5, 6):
                for b in (0, 1): p = V((a*1.732*(i+j/2), a*(1.5*j+b), lay)); N[(i, j, b)] = cen+q @ p
        N = {k: p for k, p in N.items() if (p-cen).length < .86}
        for p in N.values(): copy(Cg, p)
        for (i, j, b), p in N.items():
            if b: 
                for k in ((i, j, 0), (i, j+1, 0), (i-1, j+1, 0)): 
                    if k in N: tube([p, N[k]], .022, T, sm=False)
    Cg.location = (0, 0, -50); tube([(-.72, -.3, .5), (-.3, -.2, .95), (-.1, -.1, 1.1)], .004, mat('#ffffff', .5)); cam((0, -4.9, 1.5), (.05, 0, 1.15), 37, f=(.2, 0, 1.2), blur=.02)
@s('22-2-4-1-02')  # 줄 맞춘 원소 표본
def _():
    world('photo_studio_loft_hall', 170, 1.4); TB('dark_wood'); random.seed(8); Gl = glass('#ffffff', 1.12)
    K = [[('#e9edf2', .12, 1), ('#dfe3e8', .2, 1), ('#c9ced6', .15, 1), ('#d4d8dd', .25, 1)], [('#f6e44c', .6, 0), ('#1e1f22', .35, .3), ('#b9bdc4', .2, 1), ('#f0c64a', .12, 1)], [('#7fd4ff', .1, 0), ('#a7f0c4', .1, 0), ('#ff9a6a', .1, 0), ('#b58cff', .1, 0)], [('#d98a4e', .18, 1), ('#8b9098', .15, 1), ('#5f646c', .3, 1), ('#e8e9ec', .1, 1)]]
    for r in range(4):
        for c in range(4):
            x, z = (c-1.5)*.66, .36+(3-r)*.66; box(.58, .58, .58, Gl, (x, .2, z), .03); k = K[c][r]; seed_ = r*4+c
            if c == 2: m = mat(k[0], .08, trans=.45, emit=.3, ecol=k[0], coat=1); ball(.17, m, (x, .2, z), 32); ball(.235, glass('#ffffff', 1.1), (x, .2, z), 48)
            else: o = ico(.19, mat(k[0], k[1]+.15, k[2], bump=.15, bs=12), (x, .2, z-.05), 3, sc=(1.1, 1, .8)); rough(o, .09, 4, 3, seed_)
    for c in range(5): box(.05, .62, 2.75, tex('wood_table', 1), ((c-2)*.66, .2, 1.36), .01)
    for r in range(5): box(2.69, .62, .05, tex('wood_table', 1), (0, .2, .03+r*.66), .01)
    box(2.7, .03, 2.7, mat('#c9ced6', .8), (0, .52, 1.36), 0); area((-2, -3, 3.5), (0, 0, 1.3), 2.5, 160); cam((-.9, -5.0, 1.9), (0, .1, 1.33), 38, blur=.01)
@s('22-2-4-2-01')  # 잎끝의 물방울
def _():
    world('pond', 225, 1.5); sun((-.3, .8, -.6), 2); lf = mat('#3f9a2f', .35, coat=.5, sss=.06, col2='#2a7422', vs=2); vs, fs = [], []
    for a in range(31):
        t = a/30; w = .75*math.sin(math.pi*(t*.86+.13))**.8; x = -2.4+t*2.55; z = 1.75+.45*math.sin(t*2.2)-.95*t**3
        for b in range(13): q = (b/12-.5)*2; vs.append((x, q*w, z+.3*q*q*w+.018*math.cos(q*26)))
    for a in range(30):
        for b in range(12): c = a*13+b; fs.append((c, c+13, c+14, c+1))
    o = sub(mesh(vs, fs, lf), 1); tube([(-2.4, 0, 1.73), (-1.5, 0, 2.08), (-.6, 0, 1.93), (.14, 0, 1.17)], .025, mat('#7cc25a', .4)); W = glass('#ffffff', 1.33)
    P = [(0, .48)]+[(.34*math.sin(t)*(1 if t > 1.57 else math.sin(t)**.6), .0+.36*math.cos(t) if t > 1.57 else .5*math.cos(t)) for t in [i/24*math.pi for i in range(1, 24)]]+[(0, -.36)]; lathe(P[::-1], W, loc=(.16, 0, .72)); ball(.2, W, (.18, 0, -.35), sc=(1, 1, 1.05)); drops(o, 130, .11, W, 4, face=(0, -.4, 1)); cam((.05, -4.6, .95), (-.05, 0, .8), 36, blur=.05)
@s('22-2-4-2-02')  # 이온 음료
def _():
    world('stadium_01', 262, 1.3); plane(20, mat('#4d7a2c', .9, bump=1, bs=6, col2='#35591d', vs=5), (0, 6, -.02), 1); grass(1500, (3.2, 2.6), (0, 1.2, -.02), 1.5, keep=lambda x, y: abs(x)+abs(y+.1) > .6)
    B = glass('#ffffff', 1.12); prof = [(0, 0), (.3, 0), (.38, .05), (.4, .15), (.4, .5), (.345, .62), (.345, .92), (.4, 1.04), (.39, 1.3), (.3, 1.55), (.16, 1.72), (.15, 1.86)]; a = lathe(prof+[(.13, 1.86), (.14, 1.71), (.28, 1.53), (.37, 1.29), (.38, 1.04), (.325, .92), (.325, .62), (.38, .5), (.38, .15), (.36, .06), (0, .03)], B)
    lathe([(0, .031), (.361, .062), (.381, .15), (.381, .5), (.326, .62), (.326, .92), (.381, 1.04), (.372, 1.29), (.29, 1.5), (0, 1.5)], mat('#5fc4f2', .05, sss=.5, sssr=(.3, .7, 1), trans=.45, ior=1.33)); cyl(.175, .2, mat('#f47b20', .35, coat=.4), (0, 0, 1.8), bev=.03); lathe([(.349, .63), (.35, .91)], mat('#1557b8', .3, coat=.6)); lathe([(.3515, .72), (.3515, .8)], mat('#ffffff', .4)); drops(a, 420, .024, seed=5, face=(0, -1, 0)); add('football', (-1.0, .8, 0), 1.3, pick='football_inflated') if os.path.exists(R+'/football') else None
    cam((.1, -4.3, 1.1), (-.05, 0, .93), 36, f=(0, -.4, 1), blur=.05)
@s('22-2-5-1-01')  # 물풀에서 나오는 방울
def _():
    world('lythwood_room', 205, 1.5); TB(); G = glass('#ffffff', 1.14); wd, dp, ht = 2.6, 1.3, 1.9
    for x in (-1, 1): box(.05, dp, ht, G, (x*wd/2, .3, ht/2), .008)
    for y in (-1, 1): box(wd, .05, ht, G, (0, .3+y*dp/2, ht/2), .008)
    box(wd-.06, dp-.06, 1.62, glass('#ffffff', 1.33, dens=.16, dcol='#8fe0d8'), (0, .3, .84), .01); gr = plane(wd-.1, mat('#c9a877', .9, bump=1, bs=22, col2='#8d6c44', vs=26), (0, .3, .13), 60, sy=dp-.1); rough(gr, .05, 2); box(wd-.05, dp-.05, .1, mat('#a88a5f', .9), (0, .3, .06), 0)
    gm = [mat(c, .45, sss=.05, coat=.3) for c in ('#3f9d3a', '#5bb54a', '#2f8540')]; random.seed(6); tips = []
    for i in range(13):
        x, y = random.uniform(-1.05, .75), random.uniform(.0, .7); h = random.uniform(.6, 1.15); P = [V((x+.05*math.sin(k*1.1+i), y+.03*math.cos(k+i), .12+h*k/7)) for k in range(8)]; tube(P, .018, gm[i % 3]); tips.append(P[-1])
        for k in range(1, 8):
            for j in range(6): a = j*1.05+k; d = V((math.cos(a), math.sin(a), .55)); tube([P[k], P[k]+d*.07, P[k]+d*.14+V((0, 0, .015))], .014, gm[i % 3], rr=[1, 1, .2])
    B = glass('#ffffff', .76)
    for t in tips:
        for k in range(random.randint(5, 11)): ball(random.uniform(.014, .036), B, t+V((random.gauss(0, .03), random.gauss(0, .03)-.03, random.random()*(1.62-t.z))), 16)
    add('rock_moss_set_01', (.85, .25, .08), .62, pick='rock03'); area((0, .2, 4), (0, .3, 0), 1.2, 160, '#fff8e0'); cam((0, -4.8, 1.55), (0, 0, .97), 37, f=(0, -.2, .9), blur=.035)
@s('22-2-5-1-02')  # 자라는 식물
def _():
    world('suburban_garden', 130, 1.4); TB('wood_table_001' if os.path.exists(R+'/wood_table_001') else 'wood_table'); sun((.4, .6, -.8), 2.4)
    add('potted_plant_02', (.35, .25, 0), 2.1, (0, 0, 20), by='z'); add('potted_plant_04', (-1.0, .05, 0), 1.05, by='z'); cam((0, -4.6, 1.6), (-.05, 0, 1.0), 38, f=(.2, 0, 1), blur=.05)
@s('22-2-5-1-03')  # 밤에도 불 켠 온실
def _():
    world('abandoned_greenhouse', 180, .03, showpow=.06); plane(16, tex('brown_mud_03', 6), (0, 6, -.02)); 
    for x in (-1.25, 1.25):
        box(1.5, 14, .5, tex('wood_table_001' if os.path.exists(R+'/wood_table_001') else 'wood_table', 1), (x, 6.2, .25), .03); 
        for k in range(5): l = area((x, 1+k*2.6, 2.5), (x, 1+k*2.6, 0), .8, 75, '#ff7ad8'); box(1.1, .5, .07, mat('#dddddd', .4), (x, 1+k*2.6, 2.6), .02); box(.95, .38, .02, emis('#ff9ae6', 7), (x, 1+k*2.6, 2.55), 0)
    e = add('fern_02', (0, 0, -50), 1, pick='fern_02_a'); f = add('anthurium_botany_01', (0, 0, -50), 1, pick='botany_01_c'); random.seed(3)
    for x in (-1.65, -1.0, .9, 1.55):
        for k in range(20): copy(random.choice([e, e, f]), (x+random.uniform(-.06, .06), -.3+k*.62, .5), (0, 0, random.uniform(0, 360)), random.uniform(.75, 1.05)*(e.scale[0]))
    cam((0, -3.6, 1.55), (0, 4, 1.15), 48, f=(0, 1.5, 1), blur=.012)
@s('22-2-5-2-01')  # 잠든 밤의 화분
def _():
    world('rogland_clear_night', 240, .25, pitch=12, showpow=.42, tint='#7d9dff'); TB('dark_wood'); W = mat('#e8ecf2', .5)
    for x in (-1.75, 0, 1.75): box(.13, .14, 4.2, W, (x, 1.35, 2.0), .02)
    for z in (.06, 2.1, 4.0): box(3.6, .16, .13, W, (0, 1.35, z), .02)
    add('potted_plant_02', (.35, .15, 0), 2.0, (0, 0, 20), by='z'); add('alarm_clock_01', (-1.05, -.15, 0), .85, (0, 0, 15), by='z'); moon(.85, (-4.6, 20, 9.4), sub_=6); sun((.3, .6, -.5), 2.2, '#9dbcff', 1); area((1.5, -3, 3), (0, 0, 1), 2, 22, '#ffcf9a'); cam((0, -4.5, 1.5), (-.05, 0, 1.15), 39, f=(.2, 0, 1), blur=.02)
@s('22-2-5-2-02')  # 땅속 감자
def _():
    world('hilly_terrain_01', 100, 1.4); sun((.4, .7, -.7), 2.6); random.seed(5); D = mat('#5b3a22', .95, bump=1, bs=5, col2='#3c2414', vs=4)
    def f(b): bmesh.ops.create_grid(b, x_segments=150, y_segments=70, size=.5)
    w = bm(f, D, loc=(0, .15, -.95), rot=(90, 0, 0), sc=(7, 2, 1)); d = w.data
    for v in d.vertices: v.co.z += noise.fractal(V((v.co.x*9, v.co.y*3, 0)), 1, 2, 5)*.07
    g = plane(14, mat('#5d8a35', .9, bump=1, bs=6, col2='#3c6322', vs=3), (0, 7, .03), 60); g2 = plane(7, D, (0, .55, .05), 90, sy=1.3); rough(g2, .1, 2.5); grass(500, (3, 1.2), (0, 2.2, .02), 1.2)
    P = mat('#c9a062', .75, bump=.35, bs=14, col2='#a67c44', vs=3.5)
    for x, z, r in ((-.55, -.75, .34), (.35, -.6, .3), (.0, -1.15, .37), (.85, -1.05, .27), (-1.1, -1.1, .25), (-.2, -.42, .18)):
        o = ico(r, P, (x, -.06, z), 5, sc=(1.25, .9, .95), rot=(0, random.uniform(-40, 40), 0)); rough(o, .05, 2.5, 3, r); tube([(0, .02, .02), (x*.5, -.02, z*.45), (x, -.05, z+r*.7)], .018, mat('#e2cf9d', .7))
    for i in range(26): a = random.uniform(-1.3, 1.3); L = random.uniform(.5, 1.3); tube([(0, .03, 0), (math.sin(a)*L*.5, -.03, -.4*L), (math.sin(a)*L+random.uniform(-.1, .1), -.05, -L*math.cos(a)*1.1)], .007, mat('#d8c59a', .8) if i == 0 else mat('#cdb88a', .8), rr=[1.4, 1, .3])
    for i in range(36): ico(random.uniform(.025, .07), mat('#6a5646', .9), (random.uniform(-2, 2), -.0, random.uniform(-1.8, -.15)), 2)
    lf = mat('#5fb548', .5, sss=.05, col2='#3f8f35', vs=5)
    for k in range(9):
        a = k*2.4; L = random.uniform(.55, .95); tp = V((math.cos(a)*L*.55, .1+math.sin(a)*L*.4, .35+L*.75)); tube([(0, .08, 0), V((tp.x*.35, .08+tp.y*.3, tp.z*.6)), tp], .022, mat('#5b9a45', .5) if k == 0 else lf)
        for j in range(7): t = .45+j*.09; p = V((0, .08, 0)).lerp(tp, t)+V((0, 0, .12*math.sin(t*3))); petals(1, .34-.02*abs(j-3), .2, lf, p, up=random.uniform(-5, 35), rot0=math.degrees(a)+(-1)**j*60-90)
    cam((0, -4.5, .25), (0, 0, -.1), 39, f=(0, 0, 0), blur=.012)
