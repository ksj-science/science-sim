"""사람이 나오는 시작 화면 그림 5장 — 저작권 걱정 없는 실제 사진을 받아 정사각형으로 자릅니다.
   python3 tools/scenes/photo.py app/img/start [ID …]   (Pillow·numpy 필요, 한 번 받은 원본은 CACHE 폴더에 둠)
   허용 호스트: images-assets.nasa.gov · images.pexels.com · upload.wikimedia.org(자주 부르면 잠시 막힘 → 몇 분 뒤 다시)
   사진은 저장소에 올리지 않습니다. 얼굴로 누구인지 알 수 있는 사진은 쓰지 않습니다."""
import os, sys, time, urllib.request
from io import BytesIO
import numpy as np
from PIL import Image

PX = 'https://images.pexels.com/photos/{0}/pexels-photo-{0}.jpeg?auto=compress&w=4000'
# ID: 주소, 자르는 네모(왼쪽·위·한 변 — 사진 너비를 1로), 출처, 라이선스
P = {
  '22-2-3-2-02': ('https://images-assets.nasa.gov/image/as11-40-5903/as11-40-5903~orig.jpg', None,
                  'NASA, AS11-40-5903 (아폴로 11호)', 'NASA 사진(퍼블릭 도메인)'),
  '22-2-7-1-01': (PX.format(7296523), (.357, .092, .222),
                  'https://www.pexels.com/photo/a-child-in-a-blanket-with-balloons-7296523/', 'Pexels License(무료, 표시 의무 없음)'),
  '15-3-6-1-01': (PX.format(26811613), (.172, .095, .53),
                  'https://www.pexels.com/photo/man-jumping-bungee-26811613/', 'Pexels License'),
  '15-3-6-1-02': (PX.format(11094849), (.14, .01, .60),
                  'https://www.pexels.com/photo/a-roller-coaster-under-blue-sky-11094849/', 'Pexels License'),
  '15-3-4-1-01': ('https://upload.wikimedia.org/wikipedia/commons/thumb/{h}/1280px-{n}', (.07, .0, .867),
                  'https://commons.wikimedia.org/wiki/File:Close_up_shot_of_the_human_eye,_9_August_2024.jpg', 'CC0 1.0'),
}
CACHE = os.environ.get('CACHE', '.work/app/photo')
UA = {'User-Agent': 'classroom-photo-fetch/1.0 (low-volume educational use)'}


def get(ID, url):
    f = f'{CACHE}/{ID}.jpg'
    if not os.path.exists(f):
        if '{h}' in url:
            import hashlib
            n = P[ID][2].split('File:')[1]; h = hashlib.md5(n.encode()).hexdigest()
            n = urllib.request.quote(n); url = url.format(h=f'{h[0]}/{h[:2]}/{n}', n=n)
        b = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
        os.makedirs(CACHE, exist_ok=True); open(f, 'wb').write(b); time.sleep(1)
    return Image.open(f).convert('RGB')


def moon(im):
    """머리 위가 빠듯한 사진이라 검은 하늘만 위로 이어 붙인다."""
    im = im.resize((1800, im.height * 1800 // im.width), Image.LANCZOS)
    a = np.asarray(im).astype(float)[10:]; pad = 236; X = np.arange(1800)
    row = a[3:9].mean(0); ok = row.mean(1) < 40; ok[700:1120] = False
    c = np.stack([np.convolve(np.pad(np.interp(X, X[ok], row[ok, i]), 60, 'edge'), np.ones(121) / 121, 'valid') for i in range(3)], -1)
    g = np.linspace(0, 1, pad)[:, None, None] ** .8
    top = c[None] * (.25 + .75 * g) + np.random.default_rng(1).normal(0, 2, (pad, 1800, 1))
    return Image.fromarray(np.concatenate([top, a]).clip(0, 255).astype('uint8')), (290 / 1800, 0, 1330 / 1800)


if __name__ == '__main__':
    out, ids = sys.argv[1], sys.argv[2:] or list(P)
    for ID in ids:
        url, box, src, lic = P[ID]
        im = get(ID, url)
        if box is None: im, box = moon(im)
        x, y, s = (round(v * im.width) for v in box)
        im.crop((x, y, x + s, y + s)).resize((820, 820), Image.LANCZOS).save(f'{out}/{ID}.webp', quality=80, method=6)
        print(ID, s, os.path.getsize(f'{out}/{ID}.webp') // 1024, 'KB', lic)
