"""Generates the dark teal slide backgrounds (1920x1080)."""
import math
import random
from PIL import Image, ImageDraw, ImageFilter

W, H = 1920, 1080
random.seed(7)

def hex_rgb(value):
    return tuple(int(value[i:i + 2], 16) for i in (0, 2, 4))

def gradient(top_left, bottom_right):
    a, b = hex_rgb(top_left), hex_rgb(bottom_right)
    image = Image.new('RGB', (W, H))
    pixels = image.load()
    for y in range(H):
        for x in range(0, W):
            t = (x / W * 0.55 + y / H * 0.45)
            pixels[x, y] = tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))
    return image

def glow(image, center, radius, color, strength):
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    cx, cy = center
    draw.ellipse([cx - radius, cy - radius, cx + radius, cy + radius], fill=hex_rgb(color) + (strength,))
    layer = layer.filter(ImageFilter.GaussianBlur(radius * 0.6))
    base = image.convert('RGBA')
    base.alpha_composite(layer)
    return base.convert('RGB')

def waves(image, y_base, amplitude, count, alpha):
    teal, amber = hex_rgb('2DD4BF'), hex_rgb('F5B547')
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    for index in range(count):
        phase = index * 0.11
        offset = (index - count / 2) * 3.2
        points = []
        for x in range(-20, W + 21, 6):
            t = x / W
            y = y_base + offset + amplitude * math.sin(t * 5.2 + phase) * (0.35 + 0.65 * t) + 28 * math.sin(t * 13 + phase * 2)
            points.append((x, y))
        for (x1, y1), (x2, y2) in zip(points, points[1:]):
            t = max(0.0, min(1.0, (x1 / W - 0.25) / 0.6))
            color = tuple(int(teal[i] + (amber[i] - teal[i]) * t) for i in range(3))
            fade = min(1.0, x1 / (W * 0.25))
            draw.line([(x1, y1), (x2, y2)], fill=color + (int(alpha * fade),), width=2)
        if index % 3 == 0:
            for _ in range(22):
                x, y = random.choice(points)
                r = random.choice((1.5, 2, 2.5))
                t = max(0.0, min(1.0, (x / W - 0.25) / 0.6))
                color = tuple(int(teal[i] + (amber[i] - teal[i]) * t) for i in range(3))
                draw.ellipse([x - r, y - r, x + r, y + r], fill=color + (int(200 * min(1.0, x / (W * 0.3))),))
    halo = layer.filter(ImageFilter.GaussianBlur(9))
    base = image.convert('RGBA')
    base.alpha_composite(halo)
    base.alpha_composite(halo)
    base.alpha_composite(layer)
    return base.convert('RGB')

content = gradient('0D2733', '061219')
content = glow(content, (W * 0.92, H * 0.05), 520, '19B3A2', 60)
content = glow(content, (W * 0.05, H * 1.0), 420, '0E3B44', 90)
content.save('bg-content.png', optimize=True)

title = gradient('0E2C38', '050F15')
title = glow(title, (W * 0.85, H * 0.25), 560, '19B3A2', 70)
title = glow(title, (W * 0.95, H * 0.85), 420, 'F5B547', 40)
title = waves(title, H * 0.80, 70, 26, 150)
title.save('bg-title.png', optimize=True)
print('ok')
