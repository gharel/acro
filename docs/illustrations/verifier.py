"""Contrôle des illustrations (retours du 13 décembre 2026) : une main, un pied ou une tête qui dépasse du bout du sol.

Usage : python docs/illustrations/verifier.py image.png|image.webp [...]
Le sol est la plus longue ligne horizontale pâle du bas de l’image. Deux défauts : un corps qui passe sous la ligne
(une main, un pied qui la traverse) et un contact au-delà de ses bouts. « pas de sol trouvé » : à regarder aussi quand
le schéma a un sol. Contrôle approché : une image signalée se relit sur la planche, et la tête (sens, nez, cheveux)
se relit toujours à côté de la référence ; orientation.mjs dit déjà à l’IA le sens de chaque tête et la ligne du sol.
"""
import sys

from PIL import Image


def fond_de(im):
    w, h = im.size
    coins = [im.getpixel(p) for p in ((2, 2), (w - 3, 2), (2, h // 2), (w - 3, h // 2))]
    return tuple(sorted(c[i] for c in coins)[1] for i in range(3))


def ecart(a, b):
    return max(abs(a[i] - b[i]) for i in range(3))


def verifier(chemin):
    im = Image.open(chemin).convert('RGB')
    im.thumbnail((512, 512))
    w, h = im.size
    fond = fond_de(im)
    px = im.load()
    CORPS, LIGNE = 45, 12
    # Ligne du sol : dans les 40 % du bas, la rangée qui a la plus longue suite de pixels qui ne sont pas du fond
    # (le sol est pâle : seuil bas).
    long, ys, xa = 0, 0, 0
    for y in range(h * 3 // 5, h - 1):
        x = 0
        while x < w:
            if ecart(px[x, y], fond) > LIGNE:
                d = x
                while x < w and ecart(px[x, y], fond) > LIGNE:
                    x += 1
                if x - d > long:
                    long, ys, xa = x - d, y, d
            x += 1
    if long < w * 0.25:
        return None, 'pas de sol trouvé'
    run = sorted(px[x, ys] for x in range(xa, xa + long))
    sol = run[len(run) // 2]
    est_sol = lambda c: ecart(c, sol) < 22 and ecart(c, fond) > LIGNE // 2
    lignes = [y for y in range(max(0, ys - 8), min(h, ys + 9)) if sum(est_sol(px[x, y]) for x in range(w)) > long * 0.3]
    if not lignes:
        return None, 'pas de sol trouvé'
    haut, bas = min(lignes), max(lignes)
    xs = [x for y in lignes for x in range(w) if est_sol(px[x, y])]
    x0, x1 = min(xs), max(xs)
    defauts = []
    # Rien du corps sous le sol (une main, un pied qui le traverse).
    dessous = [(x, y) for y in range(bas + 3, h) for x in range(w) if ecart(px[x, y], fond) > CORPS and not est_sol(px[x, y])]
    if len(dessous) > w * h / 4000:
        defauts.append(f'passe sous le sol (x={min(d[0] for d in dessous)}..{max(d[0] for d in dessous)})')
    # Ce qui touche le sol tient entre ses deux bouts.
    hors = [x for y in range(max(0, haut - 8), haut) for x in range(w)
            if ecart(px[x, y], fond) > CORPS and not est_sol(px[x, y]) and (x < x0 - 5 or x > x1 + 5)]
    if len(hors) > 6:
        defauts.append(f'dépasse le bout du sol (sol de {x0} à {x1}, contact en x={min(hors)}..{max(hors)})')
    if defauts:
        return False, ' ; '.join(defauts) + f' (largeur {w})'
    return True, f'sol de {x0} à {x1} sur {w}'


if __name__ == '__main__':
    mauvais = 0
    for c in sys.argv[1:]:
        ok, msg = verifier(c)
        mauvais += ok is False
        print(('OK  ' if ok else 'À REVOIR ' if ok is False else '?   ') + c.replace('\\', '/').split('/')[-1] + ' : ' + msg)
    sys.exit(1 if mauvais else 0)
