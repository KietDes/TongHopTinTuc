"""Vẽ bộ icon của app từ một công thức (giống assets/logo.svg): nền chàm → tím → xanh ngọc, ba quỹ đạo, hạt nhân vàng.
Chạy:  python -I -B scripts/make_icons.py     (cần Pillow)
Ghi vào assets/: icon-32, icon-192, icon-512, maskable-512, apple-touch-icon (180), favicon.ico, og-image (1200x630)."""
import math, os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets')
C1, C2, C3 = (67, 56, 202), (109, 40, 217), (13, 148, 136)


def lerp(a, b, t): return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient(w, h):
    """Dải màu chéo: vẽ nhỏ rồi phóng to cho nhanh."""
    s = Image.new('RGB', (64, 64)); px = s.load()
    for y in range(64):
        for x in range(64):
            t = (x + y) / 126
            px[x, y] = lerp(C1, C2, t / .55) if t < .55 else lerp(C2, C3, (t - .55) / .45)
    return s.resize((w, h), Image.BICUBIC)


def atom(size, scale=1.0):
    """Lớp trong suốt chứa nguyên tử, vẽ ở 4x rồi thu nhỏ để mịn."""
    S = size * 4; im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); c = S / 2
    rx, ry, sw = S * .344 * scale, S * .133 * scale, max(4, round(S * .033 * scale))
    for ang in (0, 60, 120):
        lay = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        ImageDraw.Draw(lay).ellipse([c - rx, c - ry, c + rx, c + ry], outline=(255, 255, 255, 238), width=sw)
        im = Image.alpha_composite(im, lay.rotate(-ang, resample=Image.BICUBIC, center=(c, c)))
    d = ImageDraw.Draw(im)
    r = S * .098 * scale
    for i in range(int(r), 0, -1):  # hạt nhân: vàng nhạt ở tâm lệch, hổ phách ở rìa
        t = i / r; col = lerp((255, 243, 176), (245, 158, 11), min(1, t * 1.05))
        off = (1 - t) * r * .28
        d.ellipse([c - off - i, c - off - i, c - off + i, c - off + i], fill=col + (255,))
    e = S * .033 * scale
    for ang in (0, 120, 240):  # ba electron
        x, y = c + rx * math.cos(math.radians(ang)), c - rx * math.sin(math.radians(ang))
        d.ellipse([x - e, y - e, x + e, y + e], fill=(255, 255, 255, 255))
    return im.resize((size, size), Image.LANCZOS)


def icon(size, radius=.22, scale=1.0):
    bg = gradient(size, size).convert('RGBA')
    out = Image.alpha_composite(bg, atom(size, scale))
    if radius:
        m = Image.new('L', (size * 4, size * 4), 0)
        ImageDraw.Draw(m).rounded_rectangle([0, 0, size * 4 - 1, size * 4 - 1], radius=round(size * 4 * radius), fill=255)
        out.putalpha(m.resize((size, size), Image.LANCZOS))
    return out


def font(px, bold=True):
    for name in (['segoeuib.ttf', 'arialbd.ttf'] if bold else ['segoeui.ttf', 'arial.ttf']) + ['DejaVuSans-Bold.ttf', 'DejaVuSans.ttf']:
        try: return ImageFont.truetype(name, px)
        except OSError: pass
    return ImageFont.load_default()


def og():
    W, H = 1200, 630
    im = gradient(W, H).convert('RGBA')
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([640, -80, 1300, 580], fill=(255, 255, 255, 26))
    im = Image.alpha_composite(im, glow.filter(ImageFilter.GaussianBlur(60)))
    a = atom(460, 1.15); im.alpha_composite(a, (720, 85))
    d = ImageDraw.Draw(im)
    d.text((80, 150), 'Tri Thức 50′', font=font(104), fill='white')
    d.text((84, 290), 'Mỗi ngày 50 phút bổ túc kiến thức', font=font(42, False), fill=(255, 255, 255, 235))
    d.text((84, 350), 'và nắm tin tức, xu hướng trong ngày.', font=font(42, False), fill=(255, 255, 255, 235))
    d.rounded_rectangle([84, 450, 640, 514], radius=32, fill=(251, 191, 36, 255))
    d.text((112, 462), '13 lĩnh vực · có nguồn dẫn', font=font(34), fill=(30, 27, 75))
    return im.convert('RGB')


def main():
    os.makedirs(OUT, exist_ok=True)
    icon(512).save(os.path.join(OUT, 'icon-512.png'), optimize=True)
    icon(192).save(os.path.join(OUT, 'icon-192.png'), optimize=True)
    icon(32, radius=.2).save(os.path.join(OUT, 'icon-32.png'), optimize=True)
    icon(512, radius=0, scale=.74).convert('RGB').save(os.path.join(OUT, 'maskable-512.png'), optimize=True)  # vùng an toàn 80%
    icon(180, radius=0, scale=.9).convert('RGB').save(os.path.join(OUT, 'apple-touch-icon.png'), optimize=True)  # iOS tự bo góc
    icon(64, radius=.2).save(os.path.join(OUT, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
    og().save(os.path.join(OUT, 'og-image.png'), optimize=True)
    print('icons ->', ascii(OUT))


if __name__ == '__main__':
    sys.exit(main())
