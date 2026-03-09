"""
Phosphor Pulse Icon Generator
Generates a 512x512 LCD seven-segment display icon for PPT Timer.
"""
from PIL import Image, ImageDraw, ImageFilter

SIZE = 512
GREEN = (0, 255, 65)
GREEN_DIM = (0, 40, 10)
PANEL = (8, 8, 8)
LCD_BG = (3, 3, 3)

SEGMENTS = {
    '0': [1,1,1,1,1,1,0],
    '1': [0,1,1,0,0,0,0],
    '2': [1,1,0,1,1,0,1],
    '3': [1,1,1,1,0,0,1],
    '4': [0,1,1,0,0,1,1],
    '5': [1,0,1,1,0,1,1],
    '6': [1,0,1,1,1,1,1],
    '7': [1,1,1,0,0,0,0],
    '8': [1,1,1,1,1,1,1],
    '9': [1,1,1,1,0,1,1],
}

def draw_segment_h(draw, x, y, w, h, color):
    hw = h // 2
    points = [(x+hw,y),(x+w-hw,y),(x+w,y+hw),(x+w-hw,y+h),(x+hw,y+h),(x,y+hw)]
    draw.polygon(points, fill=color)

def draw_segment_v(draw, x, y, w, h, color):
    hw = w // 2
    points = [(x+hw,y),(x+w,y+hw),(x+w,y+h-hw),(x+hw,y+h),(x,y+h-hw),(x,y+hw)]
    draw.polygon(points, fill=color)

def draw_digit(draw, ox, oy, digit_char, scale=1.0):
    seg_w = int(48 * scale)
    seg_h = int(10 * scale)
    v_h = int(42 * scale)
    gap = int(3 * scale)
    segs = SEGMENTS.get(digit_char, [0]*7)
    positions = [
        ('h', ox+seg_h+gap, oy, seg_w, seg_h, segs[0]),
        ('v', ox, oy+seg_h+gap, seg_h, v_h, segs[5]),
        ('v', ox+seg_h+gap+seg_w+gap, oy+seg_h+gap, seg_h, v_h, segs[1]),
        ('h', ox+seg_h+gap, oy+seg_h+gap+v_h+gap, seg_w, seg_h, segs[6]),
        ('v', ox, oy+seg_h+gap+v_h+gap+seg_h+gap, seg_h, v_h, segs[4]),
        ('v', ox+seg_h+gap+seg_w+gap, oy+seg_h+gap+v_h+gap+seg_h+gap, seg_h, v_h, segs[2]),
        ('h', ox+seg_h+gap, oy+seg_h+gap+v_h+gap+seg_h+gap+v_h+gap, seg_w, seg_h, segs[3]),
    ]
    for kind, x, y, w, h, lit in positions:
        color = GREEN if lit else GREEN_DIM
        if kind == 'h':
            draw_segment_h(draw, x, y, w, h, color)
        else:
            draw_segment_v(draw, x, y, w, h, color)

def draw_colon(draw, cx, cy, scale=1.0):
    r = int(6 * scale)
    off = int(22 * scale)
    draw.ellipse([cx-r, cy-off-r, cx+r, cy-off+r], fill=GREEN)
    draw.ellipse([cx-r, cy+off-r, cx+r, cy+off+r], fill=GREEN)

def main():
    img = Image.new('RGBA', (SIZE, SIZE), (0,0,0,0))
    draw = ImageDraw.Draw(img)
    radius = 48
    draw.rounded_rectangle([0,0,SIZE-1,SIZE-1], radius=radius, fill=PANEL)
    margin = 16
    draw.rounded_rectangle([margin,margin,SIZE-margin-1,SIZE-margin-1], radius=32, fill=LCD_BG)

    scanline = Image.new('RGBA', (SIZE,SIZE), (0,0,0,0))
    sd = ImageDraw.Draw(scanline)
    for y in range(0, SIZE, 4):
        sd.line([(0,y),(SIZE,y)], fill=(0,0,0,30), width=1)

    scale = 1.55
    digit_w = int(72 * scale)
    colon_w = int(24 * scale)
    total_w = digit_w * 4 + colon_w
    digit_h = int(108 * scale)
    start_x = (SIZE - total_w) // 2
    start_y = (SIZE - digit_h) // 2

    glow = Image.new('RGBA', (SIZE,SIZE), (0,0,0,0))
    gd = ImageDraw.Draw(glow)

    digits = ['0','5','0','0']
    x = start_x
    for i, d in enumerate(digits):
        draw_digit(gd, x, start_y, d, scale)
        draw_digit(draw, x, start_y, d, scale)
        x += digit_w
        if i == 1:
            ccx = x + colon_w // 2
            ccy = start_y + digit_h // 2
            draw_colon(gd, ccx, ccy, scale)
            draw_colon(draw, ccx, ccy, scale)
            x += colon_w

    glow = glow.filter(ImageFilter.GaussianBlur(radius=12))

    result = Image.new('RGBA', (SIZE,SIZE), (0,0,0,0))
    result = Image.alpha_composite(result, img)
    result = Image.alpha_composite(result, glow)
    result = Image.alpha_composite(result, scanline)

    fd = ImageDraw.Draw(result)
    for o in [0,1]:
        fd.rounded_rectangle([o,o,SIZE-1-o,SIZE-1-o], radius=radius-o, outline=(0,255,65,140), width=1)

    result.save('icon.png', 'PNG')
    print(f"Icon saved: icon.png ({SIZE}x{SIZE})")

    # Generate proper ICO - must include 256x256 size
    # electron-builder requires the ICO to contain a 256x256 image
    img_256 = result.resize((256, 256), Image.LANCZOS)
    img_128 = result.resize((128, 128), Image.LANCZOS)
    img_64 = result.resize((64, 64), Image.LANCZOS)
    img_48 = result.resize((48, 48), Image.LANCZOS)
    img_32 = result.resize((32, 32), Image.LANCZOS)
    img_16 = result.resize((16, 16), Image.LANCZOS)

    img_256.save(
        'icon.ico',
        format='ICO',
        sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)],
        append_images=[img_128, img_64, img_48, img_32, img_16]
    )
    print("ICO saved: icon.ico (256x256 included)")

if __name__ == '__main__':
    main()
