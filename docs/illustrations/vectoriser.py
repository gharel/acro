# Vectorise une illustration en SVG (vtracer) : python vectoriser.py <entrée.png> <sortie.svg> [couleurs]
# Ramène le fond presque blanc au blanc pur, puis trace les aplats en courbes (sans réduire la palette :
# la quantification délavait les couleurs).
import sys, io, re
from PIL import Image
import vtracer

entree, sortie = sys.argv[1], sys.argv[2]
n = int(sys.argv[3]) if len(sys.argv) > 3 else 8
if n <= 2:
    # Dessin au trait : tracé noir et blanc.
    im = Image.open(entree).convert('L').resize((768, 768), Image.LANCZOS)
    tampon = io.BytesIO(); im.save(tampon, 'PNG')
    cfg = vtracer.Config.bw(); cfg.filter_speckle = 4; cfg.mode = 'spline'
    svg = cfg.convert_bytes(tampon.getvalue())
    svg = re.sub(r'<\?xml[^>]*>\s*<!--[^>]*-->\s*', '', svg).replace('width="768" height="768"', 'viewBox="0 0 768 768"')
    open(sortie, 'w', encoding='utf-8').write(svg)
    print(sortie, len(svg) // 1024, 'Ko')
    sys.exit(0)
im = Image.open(entree).convert('RGB').resize((768, 768), Image.LANCZOS)
px = im.load()
for y in range(768):
    for x in range(768):
        r, g, b = px[x, y]
        if min(r, g, b) > 235:
            px[x, y] = (255, 255, 255)
tampon = io.BytesIO(); im.save(tampon, 'PNG')
try:
    cfg = vtracer.Config.poster()
except Exception:
    cfg = vtracer.Config()
for k, v in dict(mode='spline', filter_speckle=10, color_precision=6, layer_difference=20, corner_threshold=60,
                 length_threshold=4.0, splice_threshold=45, path_precision=2, hierarchical='stacked').items():
    try:
        setattr(cfg, k, v)
    except Exception as e:
        print('réglage ignoré', k, e)
svg = cfg.convert_bytes(tampon.getvalue())
# Retire le fond blanc (premier chemin presque blanc couvrant tout).
svg = re.sub(r'<path d="M0,0C[^"]*" fill="#F[0-9A-F]{5}"\s*/>\n?', '', svg, count=1)
svg = re.sub(r'<\?xml[^>]*>\s*<!--[^>]*-->\s*', '', svg)
svg = svg.replace('width="768" height="768"', 'viewBox="0 0 768 768"')
open(sortie, 'w', encoding='utf-8').write(svg)
print(sortie, len(svg) // 1024, 'Ko')
