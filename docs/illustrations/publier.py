"""Publie les illustrations relues (spec 030) : WebP dans public/illustrations/ et relues.json.

Usage : python publier.py <dossier des PNG relus> <date de relecture> id=fichier.png:graine [...]
Seules les images passées en argument sont publiées : chacune a été regardée et acceptée une par une.
Les figures sont réduites à 768 px de côté, les illustrations de page (« page-… ») à 1024 px.
"""
import json
import pathlib
import sys

from PIL import Image

RACINE = pathlib.Path(__file__).resolve().parents[2]
SORTIE = RACINE / 'public' / 'illustrations'


def publier(dossier: pathlib.Path, date: str, choix: list[str]) -> None:
    SORTIE.mkdir(parents=True, exist_ok=True)
    fichier_relues = SORTIE / 'relues.json'
    relues = json.loads(fichier_relues.read_text(encoding='utf-8')) if fichier_relues.exists() else {}
    for c in choix:
        ident, reste = c.split('=', 1)
        nom, graine = reste.rsplit(':', 1)
        image = Image.open(dossier / nom).convert('RGB')
        cote = 1024 if ident.startswith('page-') else 768
        image.thumbnail((cote, cote), Image.LANCZOS)
        cible = f'{ident}.webp'
        image.save(SORTIE / cible, 'WEBP', quality=80, method=6)
        relues[ident] = {'fichier': cible, 'graine': int(graine), 'style': 'editorial', 'relue': date}
        print(f'{ident} -> {cible} ({(SORTIE / cible).stat().st_size // 1024} ko)')
    fichier_relues.write_text(json.dumps(dict(sorted(relues.items())), ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='')


if __name__ == '__main__':
    publier(pathlib.Path(sys.argv[1]), sys.argv[2], sys.argv[3:])
