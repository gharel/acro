# Assemble la bibliothèque proposée à partir des relevés de ce dossier.
#   python docs/inventaire/assembler.py
# Lit : postures-statiques.json, postures-complements.json, descriptions-fr.json,
#       dynamique.json, acropedia.json, exercices.json, lexique.json
# Écrit : bibliotheque.json (une entrée par ligne) et ../BIBLIOTHEQUE.md
import json, re, os, collections, unicodedata
from urllib.parse import urlparse

ICI = os.path.dirname(os.path.abspath(__file__))
DOCS = os.path.dirname(ICI)

def lire(nom, defaut=None):
    p = os.path.join(ICI, nom)
    if not os.path.exists(p):
        return defaut
    with open(p, encoding='utf-8') as f:
        return json.load(f)

S = lire('postures-statiques.json', [])
C = lire('postures-complements.json', {'aliases': [], 'additions': [], 'skipped': []})
DFR = lire('descriptions-fr.json', {})
D = lire('dynamique.json', [])
A = lire('acropedia.json', [])
E = lire('exercices.json', [])
N = lire('notions.json', {})
L = lire('lexique.json', [])

NBSP, FINE = '\u00a0', '\u202f'
FAMILLES = {
    'floor-partner': 'À deux au sol', 'l-basing': 'Base allongée', 'therapeutic': 'Vol thérapeutique',
    'seated-base': 'Base assise ou à genoux', 'standing': 'Base debout', 'trio-group': 'À trois et plus',
}
ORDRE_FAMILLES = list(FAMILLES.values())
PRISES = {
    'mixed': 'mixte', 'foot-to-hip': 'pieds-hanches', 'hand-to-shoulder': 'mains-épaules',
    'foot-to-shoulder': 'pieds-épaules', 'hand-to-hand': 'mains-mains', 'foot-to-hand': 'pieds-mains',
    'foot-to-back': 'pieds-dos', 'hand-to-hip': 'mains-hanches', 'hand-to-knee': 'mains-genoux',
    'foot-to-thigh': 'pieds-cuisses', 'back-to-back': 'dos à dos', 'hand-to-body': 'mains-corps',
    'foot-to-foot': 'pieds-pieds', 'foot-to-shin': 'pieds-tibias', 'hand-to-ankle': 'mains-chevilles',
    'hand-to-foot': 'mains-pieds', 'foot-to-knee': 'pieds-genoux', 'hand-to-shin': 'mains-tibias',
    'hand-to-arm': 'mains-bras', 'hand-to-back': 'mains-dos', 'hand-to-leg': 'mains-jambes',
    'foot-to-forearm': 'pieds-avant-bras', 'hand-to-elbow': 'mains-coudes', 'seat-to-shoulder': 'assise-épaules',
    'hand-to-thigh': 'mains-cuisses', 'arm-to-back': 'bras-dos',
}
CAT_EXERCICES = {
    'wrists': 'Poignets', 'shoulders': 'Épaules', 'hips': 'Hanches', 'spine': 'Colonne', 'core': 'Gainage',
    'legs-base': 'Jambes de la base', 'flyer-prep': 'Préparation de la voltige', 'balance-inversion': 'Équilibres et inversions',
    'flexibility': 'Souplesse', 'bailing-falling': 'Chutes et sorties de secours', 'spotting': 'Parade',
    'partner-warmup': 'Échauffement à deux', 'trust-games': 'Jeux de confiance',
}
POUR = {'base': 'base', 'flyer': 'voltige', 'both': 'base et voltige', 'spotter': 'parade'}
# Nom le plus répandu : le français seulement s’il est très utilisé, c’est-à-dire employé comme nom
# courant par au moins deux sources francophones (lexique.json) ; sinon l’anglais, le français en alias.
FR_FIGURES = {'Front Bird': 'Oiseau', 'Throne': 'Trône', 'Folded Leaf': 'Feuille pliée', 'Whale': 'Baleine'}
FR_ALIAS = {'Paschimo': ['Goutte d’eau']}

def cle(s):
    s = unicodedata.normalize('NFKD', s.lower())
    s = ''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r'[^a-z0-9]', '', s.replace('2', 'to').replace('&', 'and'))

def ident(t, en):
    return t + '-' + re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', en.lower()).encode('ascii', 'ignore').decode()).strip('-')

def typo(s):
    if not s:
        return s
    s = s.replace("'", '’')
    s = re.sub(r'\s+:(?=\s|$)', NBSP + ':', s)
    s = re.sub(r'\s+([;!?])', FINE + r'\1', s)
    s = s.replace('« ', '«' + FINE).replace(' »', FINE + '»')
    return s

def niveau(n, source):
    return {'n': n, 'estime': not source} if n else None

entrees = []

# Figures statiques : relevé principal, puis compléments trouvés dans les enchaînements.
alias_en_plus = collections.defaultdict(list)
for a in C.get('aliases', []):
    alias_en_plus[a['existing']].append(a['name'])
for p in S + C.get('additions', []):
    d_fr = DFR.get(p['en']) or p.get('descriptionFr')
    entrees.append({
        'id': ident('fig', p['en']), 'type': 'figure', 'en': p['en'], 'fr': FR_FIGURES.get(p['en']),
        'alias': sorted(set(p.get('aliases', []) + alias_en_plus.get(p['en'], []) + FR_ALIAS.get(p['en'], [])), key=str.lower),
        'famille': FAMILLES.get(p['category'], p['category']), 'prise': PRISES.get(p.get('contact'), None),
        'niveau': niveau(p.get('level'), p.get('levelSource') == 'source'), 'inversion': bool(p.get('inverted')),
        'description': typo(d_fr) if d_fr else None, 'descriptionEn': p.get('description'),
        'prerequis': p.get('prerequisites', []),
        'sources': [p['source']] + [u for u in p.get('alsoIn', []) if u != p['source']],
        'complement': p in C.get('additions', []),
    })

def vers_fr(e):
    de, a = e.get('from'), e.get('to')
    if de and a:
        return f'De {de} vers {a}.'
    return None

# Mouvements relevés (Acrodemy, Partner Acrobatics, Acropedia).
connus = set()
for e in D:
    t = {'washing-machine': 'machine', 'transition': 'transition', 'pop': 'pop', 'whip': 'whip'}[e['category']]
    if t == 'machine':
        connus.add(cle(e['en']))
        connus.update(cle(x) for x in e.get('aliases') or [])
    suite = e.get('poses') or []
    if t == 'machine':
        desc = ('Suite' + NBSP + ': ' + ' → '.join(suite) + '.') if suite else 'Nommée dans la source, sans suite de figures écrite.'
    else:
        desc = vers_fr(e) or 'Nommé dans la source, sans description écrite.'
    if t == 'machine':
        desc_en = ('Sequence: ' + ' → '.join(suite) + '.') if suite else 'Named in the source, with no written sequence of figures.'
    else:
        desc_en = (f"From {e['from']} to {e['to']}." if e.get('from') and e.get('to') else 'Named in the source, with no written description.')
    genre = {'pop': 'pop', 'whip': 'whip', 'tic-toc': 'tic-toc', 'step or pop': 'pas ou pop', 'icarian': 'icarien', 'step': 'pas'}
    entrees.append({
        'id': ident(t, e['en']), 'type': t, 'en': e['en'], 'fr': None,
        'alias': e.get('aliases') or [], 'famille': e.get('family') if t == 'machine' else None,
        'niveau': niveau(e.get('level'), e['en'] == 'Tumbleweed'), 'inversion': False,
        'suite': suite, 'de': e.get('from'), 'vers': e.get('to'),
        'genre': genre.get(e.get('transitionType')), 'description': typo(desc), 'descriptionEn': desc_en,
        'sources': [e['source']] + [u for u in e.get('alsoIn') or [] if u != e['source']],
        'video': e.get('video'),
    })

# Machines à laver d’Acropedia absentes du relevé : nom, famille, vidéo.
for a in A:
    if cle(a['name']) in connus or any(cle(x) in connus for x in a.get('aliases', [])):
        continue
    connus.add(cle(a['name']))
    fam = a.get('family') or None
    entrees.append({
        'id': ident('machine', a['name']), 'type': 'machine', 'en': a['name'], 'fr': None,
        'alias': a.get('aliases', []), 'famille': fam, 'niveau': None, 'inversion': False, 'suite': [],
        'description': typo('Nommée par Acropedia' + (f' (famille « {fam} »)' if fam else '') + ', avec une vidéo, sans suite de figures écrite.'),
        'descriptionEn': 'Named by Acropedia' + (f' (family “{fam}”)' if fam else '') + ', with a video and no written sequence of figures.',
        'sources': ['https://www.acrolove.org/acropedia/'],
        'video': (a.get('media') or [{}])[0].get('url'),
    })

# Exercices de préparation.
for x in E:
    entrees.append({
        'id': ident('ex', x['en']), 'type': 'exercice', 'en': x['en'], 'fr': x.get('fr'),
        'alias': x.get('aliases', []), 'famille': CAT_EXERCICES.get(x.get('category'), x.get('category')),
        'pour': POUR.get(x.get('forWho')), 'aDeux': bool(x.get('partner')), 'niveau': None, 'inversion': False,
        'description': typo(x.get('descriptionFr')), 'descriptionEn': x.get('description'),
        'dose': typo(x.get('doseFr') or x.get('dose')), 'doseEn': x.get('dose'), 'precautions': typo(x.get('precautionsFr') or x.get('precautions')), 'precautionsEn': x.get('precautions'),
        'titreSeul': x.get('descriptionBasis') == 'title-only',
        'sources': list(dict.fromkeys([x['source']] + [u if isinstance(u, str) else u['url'] for u in x.get('alsoIn', [])])),
    })

# Les bases, solaire et lunaire, massage (notions.json).
def champ(x, *cles):
    for c in cles:
        v = x.get(c)
        if v:
            return v
    return None

def textes(x, cle, langue='fr'):
    """Liste de textes dans une langue, quelle que soit la forme du champ."""
    v = x.get(cle + ('Fr' if langue == 'fr' else 'En')) or x.get(cle)
    if isinstance(v, dict):
        v = v.get(langue) or v.get(langue.upper()) or v.get('fr' if langue == 'fr' else 'en')
    if isinstance(v, str):
        return [v]
    out = []
    for e in v or []:
        if isinstance(e, dict):
            e = e.get(langue) or e.get('fr' if langue == 'fr' else 'en') or e.get('text')
        if e:
            out.append(typo(e) if langue == 'fr' else e)
    return out

def texte(x, *cles):
    v = champ(x, *cles)
    if isinstance(v, dict):
        v = v.get('fr') or v.get('en')
    if isinstance(v, list):
        v = ', '.join(typo(w) for w in v if isinstance(w, str)) or None
    return typo(v) if isinstance(v, str) else v

REGISTRE = {r['id']: r['url'] for r in N.get('sourceRegistry', [])}

def sources(x):
    v = x.get('sources') or ([x['source']] if x.get('source') else [])
    out = []
    for u in v:
        if isinstance(u, dict):
            u = u.get('url') or REGISTRE.get(u.get('id'))
        elif isinstance(u, str) and not u.startswith('http'):
            u = REGISTRE.get(u)
        if u and u not in out:
            out.append(u)
    return out

def court(nom):
    """« Écart (jambes écartées) » → « Écart », le reste en alias."""
    if not nom:
        return nom, []
    alias = []
    m = re.match(r'^(.*?)\s*\((.*)\)\s*(.*)$', nom)
    if m and m.group(1):
        nom = (m.group(1) + (' ' + m.group(3) if m.group(3) and not m.group(3).startswith(';') else '')).strip()
        alias += [a.strip() for a in re.split(r'[,;·]', m.group(2)) if a.strip()]
    if ';' in nom:
        nom, *reste = [t.strip() for t in nom.split(';')]
        alias += [r for r in reste if r]
    return nom.strip(' ;'), alias

def nom_fr(x):
    fr = court(x.get('fr'))[0]
    return typo(fr) if fr and fr != court(x.get('en'))[0] else None

def alias_de(x):
    return court(x.get('fr'))[1] + court(x.get('en'))[1] + x.get('aliasFr', []) + x.get('aliasEn', []) + x.get('aliases', [])

for x in N.get('roles', []):
    entrees.append({'id': ident('role', x['en']), 'type': 'role', 'en': court(x['en'])[0], 'fr': nom_fr(x), 'alias': alias_de(x),
                    'famille': 'Rôles', 'description': texte(x, 'definitionFr', 'descriptionFr'), 'descriptionEn': champ(x, 'definition', 'description'),
                    'responsabilites': textes(x, 'responsibilities'), 'responsabilitesEn': textes(x, 'responsibilities', 'en'), 'sources': sources(x)})
for x in N.get('bodyShapes', []):
    entrees.append({'id': ident('forme', x['en']), 'type': 'forme', 'en': court(x['en'])[0], 'fr': nom_fr(x), 'alias': alias_de(x),
                    'famille': 'Formes du corps', 'description': texte(x, 'definitionFr', 'descriptionFr'), 'descriptionEn': champ(x, 'definition', 'description'),
                    'consignes': textes(x, 'cues'), 'consignesEn': textes(x, 'cues', 'en'), 'figures': [w if isinstance(w, str) else (w.get('en') or w.get('name')) for w in x.get('whereUsed', [])],
                    'sources': sources(x) + ([x['frSource']] if x.get('frSource') and x['frSource'] not in sources(x) else [])})
for x in N.get('notions', []):
    entrees.append({'id': ident('notion', x['en']), 'type': 'notion', 'en': court(x['en'])[0], 'fr': nom_fr(x), 'alias': alias_de(x),
                    'famille': 'Notions partagées', 'description': texte(x, 'explanationFr', 'definitionFr', 'descriptionFr'), 'descriptionEn': champ(x, 'explanation', 'definition'),
                    'conseils': textes(x, 'practicalTips'), 'conseilsEn': textes(x, 'practicalTips', 'en'), 'sources': sources(x)})
for cle, fam in (('solaire', 'Solaire'), ('lunaire', 'Lunaire')):
    x = N.get(cle)
    if isinstance(x, list):
        x = x[0] if x else None
    if x:
        entrees.append({'id': 'pratique-' + cle, 'type': 'pratique', 'en': court(x.get('en'))[0] or ('Solar AcroYoga' if cle == 'solaire' else 'Lunar AcroYoga'),
                        'fr': nom_fr(x) or ('Acroyoga solaire' if cle == 'solaire' else 'Acroyoga lunaire'), 'alias': alias_de(x), 'famille': fam, 'pratique': fam,
                        'description': texte(x, 'definitionFr', 'descriptionFr'), 'descriptionEn': champ(x, 'definition', 'description'),
                        'elements': textes(x, 'elements'), 'elementsEn': textes(x, 'elements', 'en'), 'figures': [w if isinstance(w, str) else (w.get('en') or w.get('name')) for w in x.get('exampleFigures', [])],
                        'seance': textes(x, 'sessionTips'), 'seanceEn': textes(x, 'sessionTips', 'en'), 'sources': sources(x)})
MASSAGE = N.get('massage', [])
SECU = N.get('massageSafety') or (MASSAGE.get('massageSafety') if isinstance(MASSAGE, dict) else None)
if isinstance(MASSAGE, dict):
    MASSAGE = MASSAGE.get('techniques', [])
for x in MASSAGE:
    entrees.append({'id': ident('massage', x['en']), 'type': 'massage', 'en': court(x['en'])[0], 'fr': nom_fr(x), 'alias': alias_de(x),
                    'famille': 'Technique', 'pratique': 'Lunaire', 'position': texte(x, 'positionFr', 'position'), 'positionEn': ', '.join(textes(x, 'position', 'en')) or None,
                    'pour': texte(x, 'forWhomFr', 'forWhom'), 'pourEn': ' '.join(textes(x, 'forWhom', 'en')) or None, 'description': texte(x, 'descriptionFr'), 'descriptionEn': x.get('description'),
                    'precautions': ' '.join(textes(x, 'precautions')) or None, 'precautionsEn': ' '.join(textes(x, 'precautions', 'en')) or None, 'sources': sources(x)})
if SECU:
    entrees.append({'id': 'massage-securite', 'type': 'massage', 'en': 'Massage safety', 'fr': 'Sécurité du massage', 'alias': [], 'famille': 'Sécurité',
                    'pratique': 'Lunaire', 'description': 'Précautions générales relevées dans les sources, avant toute technique.', 'descriptionEn': 'General precautions found in the sources, before any technique.',
                    'conseils': textes({'l': SECU}, 'l'), 'conseilsEn': textes({'l': SECU}, 'l', 'en'), 'sources': sorted({u for m in SECU if isinstance(m, dict) for u in sources(m)})})

# Pratique solaire ou lunaire (définitions d’AcroYoga, voir notions.json).
SOLAIRE_FAM = {'Base allongée', 'Base debout', 'Base assise ou à genoux', 'À trois et plus'}
for e in entrees:
    if e.get('pratique'):
        continue
    if e['type'] == 'figure' and e.get('famille') == 'Vol thérapeutique':
        e['pratique'] = 'Lunaire'
    elif (e['type'] == 'figure' and e.get('famille') in SOLAIRE_FAM) or e['type'] in ('machine', 'pop', 'whip', 'transition'):
        e['pratique'] = 'Solaire'

# Identifiants uniques.
vus = collections.Counter()
for e in entrees:
    vus[e['id']] += 1
    if vus[e['id']] > 1:
        e['id'] += f'-{vus[e["id"]]}'

with open(os.path.join(ICI, 'bibliotheque.json'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('[\n' + ',\n'.join(json.dumps(e, ensure_ascii=False, separators=(',', ':')) for e in entrees) + '\n]\n')

# ---------- BIBLIOTHEQUE.md ----------
par_type = collections.Counter(e['type'] for e in entrees)
fig = [e for e in entrees if e['type'] == 'figure']
par_fam = collections.Counter(e['famille'] for e in fig)

def cel(x):
    return str(x or '').replace('|', '\\|').replace('\n', ' ').strip()

def lien(u):
    return f'[{urlparse(u).netloc.removeprefix("www.")}]({u})'

def niv(e):
    n = e.get('niveau')
    return '—' if not n else (f'≈{n["n"]}' if n['estime'] else str(n['n']))

o = ['# Bibliothèque proposée', '',
     'Proposition du 4 décembre 2026, à valider. Elle rassemble tout ce que les sources publiques nomment : figures, washing machines, transitions, pops et whips, exercices de préparation, rôles, formes du corps, notions partagées, acroyoga solaire et lunaire, massage. Aucune entrée n’est inventée ; chacune renvoie à sa source. Les données complètes (descriptions en français et en anglais, toutes les sources) sont dans `docs/inventaire/bibliotheque.json`, assemblé par `docs/inventaire/assembler.py`.', '',
     '## En chiffres', '', '| Ensemble | Entrées |', '|---|---|']
for fam in ORDRE_FAMILLES:
    o.append(f'| Figures : {fam[0].lower() + fam[1:]} | {par_fam[fam]} |')
o += [f'| **Figures, total** | **{par_type["figure"]}** |',
      f'| Washing machines | {par_type["machine"]} |', f'| Transitions | {par_type["transition"]} |',
      f'| Pops | {par_type["pop"]} |', f'| Whips | {par_type["whip"]} |',
      f'| Exercices de préparation | {par_type["exercice"]} |',
      f'| **Total** | **{len(entrees)}** |', '',
      '## Règles', '',
      '- **Noms** : pour chaque figure, le nom le plus répandu. Le français seulement s’il est très utilisé (au moins deux sources francophones l’emploient comme nom courant : Oiseau, Trône, Feuille pliée, Baleine) ; sinon l’anglais, le nom français relevé restant cherchable en alias (Goutte d’eau pour Paschimo). Même règle pour les mots de la pratique : « washing machine », « pop », « whip » restent en anglais. Les descriptions sont en français et en anglais.',
      '- **Rôles** : « base », « voltige » et « parade », sans genre (validé le 4 décembre 2026), là où les sources francophones disent « porteur » et « voltigeur ».',
      '- **Niveaux** : indicatifs, il n’existe pas d’échelle officielle. « ≈ » marque une estimation, « — » l’absence de niveau dans les sources.',
      '- **Descriptions** : courtes et neutres, reprises des sources. Les consignes par rôle, la parade et les erreurs fréquentes seront rédigées à la saisie, puis relues.',
      '- **Washing machines d’Acropedia** : beaucoup ne sont connues que par leur nom et une vidéo ; elles entrent comme noms seuls, à compléter.', '']
o += ['## Noms en usage dans les sources francophones', '', '| Anglais | Français | Autres formes |', '|---|---|---|']
for t in L:
    if (t.get('frStatus') or '').startswith('attested-french'):
        o.append(f'| {cel(t["en"])} | {cel(t["fr"])} | {cel(", ".join(t["frAlternatives"]))} |')
o.append('')
for fam in ORDRE_FAMILLES:
    lot = sorted((e for e in fig if e['famille'] == fam), key=lambda e: ((e['niveau'] or {}).get('n', 9), e['en'].lower()))
    o += [f'## {fam} ({len(lot)})', '', '| Nom | Alias | Prise | Niveau | Inversion | Source |', '|---|---|---|---|---|---|']
    for e in lot:
        nom = f'{e["fr"]} ({e["en"]})' if e['fr'] else e['en']
        o.append('| ' + ' | '.join([cel(nom), cel(', '.join(e['alias'])), cel(e['prise'] or '—'), niv(e),
                                    'oui' if e['inversion'] else '', lien(e['sources'][0])]) + ' |')
    o.append('')
mach = [e for e in entrees if e['type'] == 'machine']
avec = sorted((e for e in mach if e['suite']), key=lambda e: e['en'].lower())
o += [f'## Washing machines ({len(mach)})', '', f'### Avec leur suite de figures ({len(avec)})', '',
      '| Nom | Niveau | Suite | Source |', '|---|---|---|---|']
for e in avec:
    o.append(f'| {cel(e["en"])} | {niv(e)} | {cel(" → ".join(e["suite"]))} | {lien(e["sources"][0])} |')
seules = [e for e in mach if not e['suite']]
o += ['', f'### Connues par leur nom ({len(seules)}), par famille', '']
fams = collections.defaultdict(list)
for e in seules:
    fams[e['famille'] or 'sans famille'].append(e['en'])
for fam in sorted(fams, key=str.lower):
    o.append(f'- **{cel(fam)}** : ' + ', '.join(cel(n) for n in sorted(fams[fam], key=str.lower)))
o.append('')
pw = sorted((e for e in entrees if e['type'] in ('pop', 'whip')), key=lambda e: (e['type'], e['en'].lower()))
o += [f'## Pops et whips ({len(pw)})', '', '| Nom | Type | De | Vers | Niveau | Source |', '|---|---|---|---|---|---|']
for e in pw:
    o.append(f'| {cel(e["en"])} | {e["type"]} | {cel(e.get("de"))} | {cel(e.get("vers"))} | {niv(e)} | {lien(e["sources"][0])} |')
tr = sorted((e for e in entrees if e['type'] == 'transition'), key=lambda e: e['en'].lower())
o += ['', f'## Transitions ({len(tr)})', '', '| Nom | De | Vers | Type | Niveau | Source |', '|---|---|---|---|---|---|']
for e in tr:
    o.append(f'| {cel(e["en"])} | {cel(e.get("de"))} | {cel(e.get("vers"))} | {cel(e.get("genre"))} | {niv(e)} | {lien(e["sources"][0])} |')
ex = [e for e in entrees if e['type'] == 'exercice']
if ex:
    o += ['', f'## Exercices de préparation ({len(ex)})', '', '| Nom | Catégorie | Pour | À deux | Source |', '|---|---|---|---|---|']
    for e in sorted(ex, key=lambda e: (e['famille'] or '', e['en'].lower())):
        nom = f'{e["fr"]} ({e["en"]})' if e['fr'] else e['en']
        o.append(f'| {cel(nom)} | {cel(e["famille"])} | {cel(e.get("pour"))} | {"oui" if e.get("aDeux") else ""} | {lien(e["sources"][0])} |')
for t, titre in (('role', 'Les bases : rôles'), ('forme', 'Les bases : formes du corps'), ('notion', 'Les bases : notions partagées'),
                 ('pratique', 'Acroyoga solaire et lunaire'), ('massage', 'Massage et vol thérapeutique')):
    xs = [e for e in entrees if e['type'] == t]
    if not xs:
        continue
    o += ['', f'## {titre} ({len(xs)})', '', '| Nom | Anglais | Description | Source |', '|---|---|---|---|']
    for e in xs:
        o.append(f'| {cel(e["fr"] or e["en"])} | {cel(e["en"])} | {cel(e.get("description"))} | {lien(e["sources"][0]) if e["sources"] else ""} |')
o.append('')
texte = '\n'.join(o)
texte = re.sub(r' :(?=\s)', NBSP + ':', texte).replace(' ;', FINE + ';').replace('« ', '«' + FINE).replace(' »', FINE + '»')
with open(os.path.join(DOCS, 'BIBLIOTHEQUE.md'), 'w', encoding='utf-8', newline='\n') as f:
    f.write(texte)
print(dict(par_type), 'total', len(entrees))
