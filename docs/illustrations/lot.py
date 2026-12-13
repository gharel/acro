"""Illustre un lot de figures (spec 030) : image de référence tirée de la pose, puis Invoke en local, une figure après l’autre.

Usage : python docs/illustrations/lot.py <dossier> <graine> id1 id2 ...
Écrit <dossier>/refs/<id>.png et <dossier>/<id>-<graine>.png ; une image déjà là n’est pas refaite.
Rien n’est publié : chaque image est ensuite regardée une par une (planche.py), puis publiée par publier.py.
"""
import json
import pathlib
import subprocess
import sys
import time

ICI = pathlib.Path(__file__).resolve().parent
RACINE = ICI.parents[1]
sys.path.insert(0, str(ICI))
from generer import generer  # noqa: E402


def lot(dossier: pathlib.Path, graine: int, ids: list[str]) -> None:
    poses = json.loads((RACINE / 'docs' / 'inventaire' / 'poses.json').read_text(encoding='utf-8'))
    refs = dossier / 'refs'
    refs.mkdir(parents=True, exist_ok=True)
    manquantes = [i for i in ids if not (refs / f'{i}.png').exists()]
    if manquantes:
        subprocess.run(['node', str(ICI / 'refs.mjs'), str(refs), ','.join(manquantes)], check=True, cwd=RACINE)
    # Tête de chaque personne et sol, dits à l’IA (orientation.mjs).
    sens = json.loads(subprocess.run(['node', str(ICI / 'orientation.mjs'), ','.join(ids)], check=True, cwd=RACINE, capture_output=True, text=True, encoding='utf-8').stdout)
    debut = time.time()
    for n, i in enumerate(ids, 1):
        sortie = dossier / f'{i}-{graine}.png'
        if sortie.exists():
            continue
        personnes = len(poses[i]['personnes'])
        try:
            generer(str(refs / f'{i}.png'), str(sortie), 'editorial', graine, sens[i], personnes)
        except SystemExit as e:
            print(f'{i} : {e}', flush=True)
        reste = (time.time() - debut) / n * (len(ids) - n)
        print(f'[{n}/{len(ids)}] {i} · reste environ {round(reste / 60)} min', flush=True)


if __name__ == '__main__':
    lot(pathlib.Path(sys.argv[1]), int(sys.argv[2]), sys.argv[3:])
