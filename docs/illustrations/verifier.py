"""Contrôle des illustrations (retours du 13 décembre 2026) : une main, un pied ou une tête qui dépasse du bout du sol.

Usage : python docs/illustrations/verifier.py image.png|image.webp [...]
Le sol est la plus longue ligne horizontale pâle du bas de l’image. Deux défauts : un corps qui passe sous la ligne
(une main, un pied qui la traverse) et un contact au-delà de ses bouts. « pas de sol trouvé » : à regarder aussi quand
le schéma a un sol. Contrôle approché : une image signalée se relit sur la planche, et la tête (sens, nez, cheveux)
se relit toujours à côté de la référence ; orientation.mjs dit déjà à l’IA le sens de chaque tête et la ligne du sol.
Visages : quand la référence refs/<id>.png est à côté (lot.py), chaque visage de la référence (peau beige, refs.mjs) est
comparé au haut du corps juste dessous dans l’illustration ; un visage de la couleur du t-shirt est signalé.
Bras (retours du 14 décembre 2026) : refs/<id>.bras.png (refs.mjs) trace chaque bras du schéma ; dans l’illustration,
le tracé de chaque bras doit tomber sur le corps (pas sur le fond), sinon le bras manque ou n’est pas à sa place.
"""
import pathlib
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


PEAU, BASE, VOLTIGE = (0xe8, 0xb4, 0x8a), (0x3b, 0x82, 0xf6), (0xf9, 0x73, 0x16)


def mediane(pixels):
    return tuple(sorted(p[i] for p in pixels)[len(pixels) // 2] for i in range(3))


def visages(chemin):
    """Visages de la couleur du haut : liste des défauts (vide si rien, None sans référence)."""
    c = pathlib.Path(chemin)
    ref = c.parent / 'refs' / (c.stem.rsplit('-', 1)[0] + '.png')
    if not ref.exists():
        return None
    T = 256
    r = Image.open(ref).convert('RGB').resize((T, T), Image.NEAREST).load()
    im = Image.open(c).convert('RGB').resize((T, T)).load()
    vus, defauts, peaux, taches = set(), [], [], []
    for y0 in range(T):
        for x0 in range(T):
            if (x0, y0) in vus or ecart(r[x0, y0], PEAU) > 30:
                continue
            tas, tete = [(x0, y0)], []
            vus.add((x0, y0))
            while tas:
                x, y = tas.pop()
                tete.append((x, y))
                for v in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= v[0] < T and 0 <= v[1] < T and v not in vus and ecart(r[v], PEAU) <= 30:
                        vus.add(v)
                        tas.append(v)
            taches.append(tete)
    grande = max((len(t) for t in taches), default=0)
    for tete in taches:
            if len(tete) < max(15, 0.4 * grande):  # une main (beige aussi), pas une tête
                continue
            cx, cy = sum(p[0] for p in tete) / len(tete), sum(p[1] for p in tete) / len(tete)
            ray = (len(tete) / 3.14) ** 0.5
            haut = [(x, y) for y in range(max(0, int(cy - 3 * ray)), min(T, int(cy + 3 * ray)))
                    for x in range(max(0, int(cx - 3 * ray)), min(T, int(cx + 3 * ray)))
                    if min(ecart(r[x, y], BASE), ecart(r[x, y], VOLTIGE)) <= 30]
            peau = [im[p] for p in tete if sum(im[p]) > 210]  # sans les cheveux foncés
            peaux += peau
            if len(haut) < 10 or len(peau) < 5:
                continue
            v, t = mediane(peau), mediane([im[p] for p in haut])
            if ecart(v, t) < 15:
                defauts.append(f'visage de la couleur du haut vers ({round(cx / T * 100)} %, {round(cy / T * 100)} %)')
    return defauts


def bras(chemin):
    """Bras du schéma absents de l’illustration (tracé sur le fond) : liste des défauts, None sans masque."""
    c = pathlib.Path(chemin)
    masque = c.parent / 'refs' / (c.stem.rsplit('-', 1)[0] + '.bras.png')
    if not masque.exists():
        return None
    T = 256
    mq = Image.open(masque).convert('RGB').resize((T, T), Image.NEAREST).load()
    im = Image.open(c).convert('RGB')
    im = im.resize((T, T))
    fond = fond_de(im)
    px = im.load()
    traces = {}
    for y in range(T):
        for x in range(T):
            r, g, b = mq[x, y]
            if g < 40 and b < 40 and r >= 15:
                traces.setdefault(round(r / 20), []).append((x, y))
    defauts = []
    for n, pts in sorted(traces.items()):
        if len(pts) < 8:
            continue
        # Un point est couvert si le corps est là, à 2 px près.
        couverts = sum(any(ecart(px[min(T - 1, max(0, x + dx)), min(T - 1, max(0, y + dy))], fond) > 45
                           for dx in (-2, 0, 2) for dy in (-2, 0, 2)) for x, y in pts)
        part = couverts / len(pts)
        if part < 0.8:
            cx, cy = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
            defauts.append(f'bras n° {n} absent ou déplacé ({round(part * 100)} % couvert, vers {round(cx / T * 100)} %, {round(cy / T * 100)} %)')
    return defauts


if __name__ == '__main__':
    mauvais = 0
    for c in sys.argv[1:]:
        ok, msg = verifier(c)
        v = (visages(c) or []) + (bras(c) or [])
        if v:
            ok, msg = False, (msg + ' ; ' if ok is False else '') + ' ; '.join(v)
        mauvais += ok is False
        print(('OK  ' if ok else 'À REVOIR ' if ok is False else '?   ') + c.replace('\\', '/').split('/')[-1] + ' : ' + msg)
    sys.exit(1 if mauvais else 0)
