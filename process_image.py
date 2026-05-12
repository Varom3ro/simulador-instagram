import sys
import subprocess

try:
    from PIL import Image, ImageFilter
except ImportError:
    print("Instalando Pillow...")
    subprocess.check_call([sys.executable, "-m", "pip", "install", "Pillow"])
    from PIL import Image, ImageFilter

input_path = r"d:\Sumulador Instagram\Imagenes_pruebas\1(24).jpg"
output_path = r"d:\Sumulador Instagram\Imagenes_pruebas\1_24_feed.jpg"

img = Image.open(input_path)
img = img.convert("RGB")

target_w, target_h = 1080, 1440
bg_ratio = target_w / target_h
img_ratio = img.width / img.height

if img_ratio > bg_ratio:
    new_h = target_h
    new_w = int(new_h * img_ratio)
else:
    new_w = target_w
    new_h = int(new_w / img_ratio)

bg = img.resize((new_w, new_h), Image.Resampling.LANCZOS)

left = (new_w - target_w) / 2
top = (new_h - target_h) / 2
right = (new_w + target_w) / 2
bottom = (new_h + target_h) / 2

bg = bg.crop((left, top, right, bottom))
bg = bg.filter(ImageFilter.GaussianBlur(radius=40))
bg = bg.point(lambda p: p * 0.6)

max_w, max_h = 1080, 1440
img_copy = img.copy()
img_copy.thumbnail((max_w, max_h), Image.Resampling.LANCZOS)

paste_x = int((target_w - img_copy.width) / 2)
paste_y = int((target_h - img_copy.height) / 2)

bg.paste(img_copy, (paste_x, paste_y))

bg.save(output_path, quality=95)
print("Image saved successfully to", output_path)
