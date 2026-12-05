"""Planche de relecture des illustrations (spec 030) : pour chaque figure, la référence tirée de la pose et l’image proposée.

Usage : python docs/illustrations/planche.py <dossier> <sortie.png> id-graine [id-graine ...]
Chaque case : la référence (petite, à gauche) et l’illustration (grande), le nom dessous. On y vérifie les appuis,
les mains, les pieds, le nombre de bras et de jambes, et que la forme est bien celle nommée.
"""
import pathlib
import sys

from PIL import Image, ImageDraw, ImageFont

REF, ILL, MARGE, TEXTE = 150, 330, 8, 22


def planche(dossier: pathlib.Path, sortie: pathlib.Path, choix: list[str], colonnes: int = 2) -> None:
    case_l, case_h = REF + ILL + 3 * MARGE, ILL + TEXTE + 2 * MARGE
    lignes = (len(choix) + colonnes - 1) // colonnes
    fond = Image.new('RGB', (colonnes * case_l, lignes * case_h), 'white')
    dessin = ImageDraw.Draw(fond)
    try:
        police = ImageFont.truetype('arial.ttf', 15)
    except OSError:
        police = ImageFont.load_default()
    for n, c in enumerate(choix):
        ident = c.rsplit('-', 1)[0]
        x, y = (n % colonnes) * case_l, (n // colonnes) * case_h
        ref = dossier / 'refs' / f'{ident}.png'
        ill = dossier / f'{c}.png'
        if ref.exists():
            fond.paste(Image.open(ref).convert('RGB').resize((REF, REF)), (x + MARGE, y + MARGE))
        if ill.exists():
            fond.paste(Image.open(ill).convert('RGB').resize((ILL, ILL)), (x + REF + 2 * MARGE, y + MARGE))
        dessin.text((x + MARGE, y + ILL + MARGE + 3), c, fill='black', font=police)
    fond.save(sortie)
    print(sortie)


if __name__ == '__main__':
    planche(pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]), sys.argv[3:])
