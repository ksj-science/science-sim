"""시작 화면 그림에 쓰는 재료 내려받기(저장소에는 올리지 않음)
  python ph.py                  아래 목록 모두 → $ASSETS(없으면 .work/app/ph)
  python ph.py model:1k:이름 …   더 받기(tex:1k: 재질, hdri:4k: 하늘·장소 사진)
출처: 모델·재질·장소 사진은 Poly Haven(https://polyhaven.com/license — CC0, 표시 의무 없음),
지구 사진은 NASA(퍼블릭 도메인) — npm three-globe·earth-visualization(MIT)에 든 것을 씀
"""
import sys,json,os,io,tarfile,urllib.request as u
from concurrent.futures import ThreadPoolExecutor as T
R=os.environ.get('ASSETS') or os.path.abspath('.work/app/ph')
ALL={
    'hdri:4k': '''abandoned_greenhouse belfast_sunset comfy_cafe construction_yard hilly_terrain_01 hospital_room kloofendal_43d_clear_puresky
kloofendal_48d_partly_cloudy_puresky lythwood_lounge lythwood_room meadow_2 moonlit_golf photo_studio_loft_hall pond rogland_clear_night
rostock_laage_airport school_hall secluded_beach small_harbour_sunset snow_field_2 st_blaize_cafe_01 stadium_01 suburban_garden table_mountain_1
vintage_measuring_lab winter_lake_01 yaris_interior_garage''',
    'tex:1k': '''asphalt_02 blue_plaster_wall brown_mud_03 coast_sand_01 cobblestone_floor_01 dark_wood forest_floor granite_tile grass_ground moon_dusted_01
oak_veneer_01 rock_boulder_dry wood_table wood_table_001 wood_table_worn''',
    'model:1k': '''WoodenTable_01 alarm_clock_01 anthurium_botany_01 binoculars book_encyclopedia_set_01 brass_candleholders can_rusted carrot_cake chemistry_set
coast_land_rocks_02 concrete_cat_statue dandelion_01 desk_lamp_arm_01 fern_02 fir_tree_01 food_apple_01 food_lime_01 football grass_medium_01
island_tree_01 island_tree_02 ladder_sectioned_01 lemon lifebuoy lightbulb_01 magnifying_glass_01 modified_thermos moon_rock_01 moon_rock_03
moon_rock_05 namaqualand_boulder_02 ocean_buoy ornate_mirror_01 pine_tree_01 potted_plant_02 potted_plant_04 rock_07 rock_moss_set_01 round_spectacles
rubber_duck_toy rusted_spade_01 rusted_wheel_rim_01 strawberry_chocolate_cake street_lamp_01 tea_set_01 television_02 treasure_chest
vintage_flashlight vintage_suitcase wicker_basket_01 wooden_bowl_02 wooden_crate_01 wooden_cutting_board wooden_spoon''',
}
NASA=(('three-globe','2.45.7',{'example/img/earth-blue-marble.jpg':'earth.jpg','example/img/earth-topology.png':'topo.png','example/img/earth-night.jpg':'night.jpg'}),('earth-visualization','1.1.0',{'dist/textures/earth_clouds_4096x2048.jpg':'clouds.jpg'}))
def get(url,p=None):
    for i in range(4):
        try:
            d=u.urlopen(u.Request(url,headers={'User-Agent':'blender-scene-fetch/1.0'}),timeout=40).read()
            if p: os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'wb').write(d)
            return d
        except Exception as e: err=e
    raise err
def one(a):
    k,res,n=a.split(':');d=os.path.join(R,n)
    if os.path.exists(d+'/ok'+(res if k=='hdri' else '')): return n,'있음'
    try:
        f=json.loads(get('https://api.polyhaven.com/files/'+n));J=[]
        if k=='hdri': x=f['hdri'][res]['hdr'];J.append((x['url'],d+'/'+n+'.hdr'))
        else:
            b=f['blend'];x=b.get(res) or b[sorted(b)[0]];x=x['blend'];J.append((x['url'],d+'/'+n+'.blend'))
            for q,v in x.get('include',{}).items():
                assert '..' not in q and not q.startswith('/')
                J.append((v['url'],d+'/'+q))
        for j in J: get(*j)
        open(d+'/ok'+(res if k=='hdri' else ''),'w').write('');return n,len(J)
    except Exception as e: return n,'X '+repr(e)
def nasa():
    for n,v,M in NASA:
        if all(os.path.exists(f'{R}/_nasa/{b}') for b in M.values()): continue
        t=tarfile.open(fileobj=io.BytesIO(get(f'https://registry.npmjs.org/{n}/-/{n}-{v}.tgz')))
        for a,b in M.items(): os.makedirs(R+'/_nasa',exist_ok=True);open(f'{R}/_nasa/{b}','wb').write(t.extractfile('package/'+a).read())
if __name__=='__main__':
    A=sys.argv[1:] or [k+':'+n for k,v in ALL.items() for n in v.split()]
    if not sys.argv[1:]: nasa()
    with T(6) as ex:
        for r in ex.map(one,A): print(*r,flush=True)
