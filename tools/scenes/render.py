# python render.py <나갈 폴더> [단원ID …]   (ASSETS=내려받은 재료 폴더, FAST=1이면 작게·빨리)
# 사람이 나오는 5장은 여기 없고 실제 사진을 씁니다 → photo.py
import sys, os, time, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, kit
from PIL import Image, ImageEnhance
S = {}
for f in ('g1', 'g2a', 'g2b', 'g2c', 'g3'):
    if os.path.exists(f'{os.path.dirname(os.path.abspath(__file__))}/{f}.py'): S.update(importlib.import_module(f).S)
out = sys.argv[1]; ids = sys.argv[2:] or list(S); fast = os.environ.get('FAST'); os.makedirs(out, exist_ok=True)
for i in ids:
    t = time.time(); s = kit.reset(24 if fast else 48)
    try: post = S[i]() or {}
    except Exception as e: import traceback; traceback.print_exc(); print('X', i, e, flush=True); continue
    if fast: s.render.resolution_percentage = 50
    p = f'/tmp/_{os.getpid()}.png'; s.render.filepath = p; s.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
    im = Image.open(p).convert('RGB'); im = ImageEnhance.Color(im).enhance(post.get('sat', 1.12)); im = ImageEnhance.Brightness(im).enhance(post.get('bri', 1)); im = ImageEnhance.Contrast(im).enhance(post.get('con', 1.03))
    im.save(f'{out}/{i}.webp', quality=86, method=6); os.remove(p); print('OK', i, round(time.time()-t, 1), flush=True)
