# contact sheet of stills: python scripts/sheet.py out.jpg cols a.jpg b.jpg ...
import sys
from PIL import Image, ImageDraw
out, cols, paths = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
w, h = 360, 640
rows = (len(paths) + cols - 1) // cols
S = Image.new("RGB", (cols * w, rows * h), "white"); d = ImageDraw.Draw(S)
for i, p in enumerate(paths):
    im = Image.open(p).convert("RGB").resize((w, h), Image.LANCZOS)
    x, y = (i % cols) * w, (i // cols) * h
    S.paste(im, (x, y)); d.rectangle([x, y, x + 70, y + 14], fill="black"); d.text((x + 3, y + 2), p.split("_")[-1].split(".")[0], fill="yellow")
S.save(out, quality=88)
