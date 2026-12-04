# Génère docs/BIBLIOTHEQUE.md à partir des trois relevés JSON de ce dossier.
# python docs/inventaire/generer.py docs
import json, collections, re, sys
from urllib.parse import urlparse

dossier = sys.argv[1]  # .../acro/docs
S = json.load(open(f'{dossier}/inventaire/postures-statiques.json', encoding='utf-8'))
D = json.load(open(f'{dossier}/inventaire/dynamique.json', encoding='utf-8'))
L = json.load(open(f'{dossier}/inventaire/lexique.json', encoding='utf-8'))

FAMILLES = [
    ('floor-partner', 'À deux au sol'),
    ('l-basing', 'Base allongée (L-basing)'),
    ('therapeutic', 'Vol thérapeutique'),
    ('seated-base', 'Base assise ou à genoux'),
    ('standing', 'Base debout (standing)'),
    ('trio-group', 'À trois et en groupe'),
]
PRISES = {
    'mixed': 'mixte', 'foot-to-hip': 'pieds-hanches', 'hand-to-shoulder': 'mains-épaules',
    'foot-to-shoulder': 'pieds-épaules', 'hand-to-hand': 'mains-mains', 'foot-to-hand': 'pieds-mains',
    'foot-to-back': 'pieds-dos', 'hand-to-hip': 'mains-hanches', 'hand-to-knee': 'mains-genoux',
    'foot-to-thigh': 'pieds-cuisses', 'back-to-back': 'dos à dos', 'hand-to-body': 'mains-corps',
    'foot-to-foot': 'pieds-pieds', 'foot-to-shin': 'pieds-tibias', 'hand-to-ankle': 'mains-chevilles',
    'hand-to-foot': 'mains-pieds', 'foot-to-knee': 'pieds-genoux', 'hand-to-shin': 'mains-tibias',
    'hand-to-arm': 'mains-bras', 'hand-to-back': 'mains-dos', 'hand-to-leg': 'mains-jambes',
    'foot-to-forearm': 'pieds-avant-bras', 'hand-to-elbow': 'mains-coudes', 'seat-to-shoulder': 'assise-épaules',
    'hand-to-thigh': 'mains-cuisses', 'arm-to-back': 'bras-dos', 'n/a': '—',
}
# Noms français relevés dans une source francophone (lexique.json, frStatus attested-french).
FR = {'Front Bird': 'Oiseau', 'Throne': 'Trône', 'Folded Leaf': 'Feuille pliée', 'Whale': 'Baleine',
      'Paschimo': 'Goutte d’eau'}

def cel(x):
    return str(x).replace('|', '\\|').replace('\n', ' ').strip()

def lien(url):
    hote = urlparse(url).netloc.removeprefix('www.')
    return f'[{hote}]({url})'

def niveau_statique(p):
    if p['level'] is None:
        return '—'
    return str(p['level']) if p['levelSource'] == 'source' else f'≈{p["level"]}'

def niveau_dyn(e):
    if e.get('level') is None:
        return '—'
    return str(e['level']) if e['en'] == 'Tumbleweed' else f'≈{e["level"]}'

cats = collections.Counter(p['category'] for p in S)
dcats = collections.Counter(e['category'] for e in D)
sourcees = sum(1 for p in S if p['levelSource'] == 'source')

o = []
o.append('# Inventaire de la bibliothèque')
o.append('')
o.append('Relevé du 4 décembre 2026 dans les sources publiques citées plus bas. C’est la liste de ce qui existe et qui est nommé quelque part : elle sert à saisir la bibliothèque d’Acro famille par famille (spec 003). Aucune figure n’y est inventée. Les données brutes, avec une description et toutes les adresses de chaque entrée, sont dans `docs/inventaire/` (`postures-statiques.json`, `dynamique.json`, `lexique.json`).')
o.append('')
o.append('## En chiffres')
o.append('')
o.append('| Ensemble | Entrées |')
o.append('|---|---|')
for k, nom in FAMILLES:
    o.append(f'| Figures : {nom[0].lower() + nom[1:]} | {cats[k]} |')
o.append(f'| **Figures statiques, total** | **{len(S)}** |')
o.append(f'| Machines à laver | {dcats["washing-machine"]} |')
o.append(f'| Transitions | {dcats["transition"]} |')
o.append(f'| Pops | {dcats["pop"]} |')
o.append(f'| Whips | {dcats["whip"]} |')
o.append(f'| **Mouvements, total** | **{len(D)}** |')
o.append(f'| Termes du lexique | {len(L)} |')
o.append('')
o.append('## Ce qu’il faut savoir avant de saisir')
o.append('')
o.append(f'- **Niveaux** : il n’existe pas d’échelle officielle. {sourcees} niveaux de figures sur {len(S)} viennent d’une source ; les autres sont estimés et notés « ≈ ». Pour les mouvements, les sources ne donnent que des tranches (débutant, intermédiaire, avancé) : 2, 3 ou 4 sont des estimations, « — » veut dire qu’aucune source ne donne de niveau.')
o.append('- **Descriptions** : beaucoup de pages de Partner Acrobatics ne sont que des vidéos. Ces figures sont nommées sans description écrite : leurs consignes seront à rédiger et à faire relire.')
o.append('- **Acropedia** a déménagé sur acrolove.org. Elle recense 1 147 machines à laver (nom, famille, vidéo), sans niveau ni suite de figures, et aucune figure statique. L’inventaire en garde les classiques et celles que décrivent Acrodemy ou Partner Acrobatics ; les autres pourront être importées comme noms seuls.')
o.append('- **Vol thérapeutique** : aucune source ne nomme d’enchaînement thérapeutique ; seules les figures le sont.')
o.append('- **Base assise ou à genoux** : peu documentée (3 figures).')
o.append('- **Synonymes fusionnés** : Bird et Front Plank, Back Bird et Back Fly, Paschimo et Floating Paschi, Double Plank et Stacked Planks.')
o.append('')
o.append('## Noms français')
o.append('')
o.append('Très peu de noms de figures ont un équivalent français relevé dans une école ou un site francophone. Les pratiquants francophones gardent le plus souvent le nom anglais (Star, Shoulderstand, Washing machine).')
o.append('')
o.append('| Anglais | Français relevé | Autres formes | État |')
o.append('|---|---|---|---|')
ETATS = {
    'attested-french': 'en usage', 'attested-french-unverified-page': 'en usage (page non ouverte)',
    'english-kept': 'anglais gardé', 'english-kept-unverified': 'anglais gardé (à vérifier)',
    'english-kept-unverified-page': 'anglais gardé (page non ouverte)', 'acrosport-only': 'acrosport seulement',
    'mapping-unconfirmed': 'correspondance non confirmée', 'low-confidence': 'peu fiable',
}
for t in L:
    o.append(f'| {cel(t["en"])} | {cel(t["fr"])} | {cel(", ".join(t["frAlternatives"]))} | {ETATS.get(t.get("frStatus"), cel(t.get("frStatus", "")))} |')
o.append('')
o.append('**Rôles.** Les sources francophones disent « porteur, porteuse » et « voltigeur, voltigeuse », parfois « base » et « flyer » ; pour la personne qui pare, « pareur » ou « spotter », et « parade » pour l’action. Les specs d’Acro emploient « base », « voltige » et « parade » pour rester sans genre : à confirmer (question 4 du plan).')
o.append('')
o.append('Aucune source acroyoga n’emploie « machine à laver » : Acro l’utilisera comme traduction proposée. Mots relevés mais non retenus faute de source qui les relie à une figure : « main à main », « chandelle », « étoile », « avion », « chaise », « hamac », « drapeau ».')
o.append('')

for k, nom in FAMILLES:
    figs = sorted((p for p in S if p['category'] == k), key=lambda p: ((p['level'] or 9), p['en'].lower()))
    o.append(f'## {nom} ({len(figs)})')
    o.append('')
    o.append('| Nom anglais | Nom français | Alias | Prise | Niveau | Inversion | Source |')
    o.append('|---|---|---|---|---|---|---|')
    for p in figs:
        o.append('| ' + ' | '.join([
            cel(p['en']), FR.get(p['en'], ''), cel(', '.join(p['aliases'])),
            PRISES.get(p['contact'], cel(p['contact'])), niveau_statique(p),
            'oui' if p['inverted'] else '', lien(p['source'])]) + ' |')
    o.append('')

machines = sorted((e for e in D if e['category'] == 'washing-machine'), key=lambda e: e['en'].lower())
avec_suite = sum(1 for e in machines if e.get('poses'))
o.append(f'## Machines à laver ({len(machines)})')
o.append('')
o.append(f'Enchaînements qui reviennent à leur point de départ. {avec_suite} ont une suite de figures donnée par la source ; les autres ne sont connues que par leur nom.')
o.append('')
o.append('| Nom | Alias | Niveau | Figures | Source |')
o.append('|---|---|---|---|---|')
for e in machines:
    o.append('| ' + ' | '.join([cel(e['en']), cel(', '.join(e.get('aliases') or [])), niveau_dyn(e),
                              cel(' → '.join(e.get('poses') or [])), lien(e['source'])]) + ' |')
o.append('')

pw = sorted((e for e in D if e['category'] in ('pop', 'whip')), key=lambda e: (e['category'], e['en'].lower()))
o.append(f'## Pops et whips ({len(pw)})')
o.append('')
o.append('Mouvements lancés : la voltige quitte le contact un instant. Réservés aux niveaux avancés, toujours avec parade.')
o.append('')
o.append('| Nom | Type | De | Vers | Niveau | Source |')
o.append('|---|---|---|---|---|---|')
for e in pw:
    o.append('| ' + ' | '.join([cel(e['en']), e['category'], cel(e.get('from') or ''), cel(e.get('to') or ''),
                              niveau_dyn(e), lien(e['source'])]) + ' |')
o.append('')

tr = sorted((e for e in D if e['category'] == 'transition'), key=lambda e: e['en'].lower())
o.append(f'## Transitions ({len(tr)})')
o.append('')
o.append('Passages d’une figure à une autre. Le type n’est indiqué que quand la source le dit (pop, tic-toc, pas ou pop) : les sources ne parlent pas de bascule, de glissé ou de roulé, ces types restent à renseigner à la relecture.')
o.append('')
o.append('| Nom | De | Vers | Type | Niveau | Source |')
o.append('|---|---|---|---|---|---|')
for e in tr:
    o.append('| ' + ' | '.join([cel(e['en']), cel(e.get('from') or ''), cel(e.get('to') or ''),
                              cel(e.get('transitionType') or ''), niveau_dyn(e), lien(e['source'])]) + ' |')
o.append('')

o.append('## Vus mais non retenus')
o.append('')
o.append('- **Mouvements ou figures incertains** : Fullmoon, Castaway (gardé comme pop icarien), The Layover, Jolly Roll, Fireball, Chinese Waltz, Drunken Ballerina, Step up to Liberty, Ta Pam, Sophie, Cradle, Princess, Boom Boom ; statique ou dynamique, la source ne permet pas de trancher.')
o.append('- **Vus seulement dans un extrait ou une légende** : Catwalk, Plank Press, Downward Dog Camel.')
o.append('- **Hors acroyoga** : figures de cheerleading (Prep, Extension, Liberty, Cupie, Teddy sit).')
o.append('- **Introuvables** : Cobra comme figure d’acroyoga.')
o.append('')
o.append('## Sources')
o.append('')
o.append('Figures et mouvements :')
o.append('')
for nom, url, apport in [
    ('Partner Acrobatics, manuel', 'https://partneracrobatics.com/manual/', 'base allongée, debout, trios, inversions, machines à laver, pops et whips, tranches de niveau'),
    ('Acrodemy', 'https://acrodemy.eu/acroyoga-poses/', 'machines à laver avec leurs figures, transitions, tic-tocs, pops, tranches de niveau'),
    ('Acropedia (acrolove.org)', 'https://www.acrolove.org/acropedia/', '1 147 machines à laver, noms et familles'),
    ('Manuel VanCityAcro', 'https://www.slideshare.net/SlavaG1/free-acroyoga-manual', 'figures de base, niveaux'),
    ('YogaSlackers', 'https://yogaslackers.com/explore/acro/', 'définitions, sécurité'),
    ('Acroyoga Essentials', 'https://acroyoga-essentials.com', 'machines à laver'),
    ('Yoga International', 'https://yogainternational.com/class/acroyoga-tutorial-shoulderstand-variations/', 'chandelles, Tumbleweed'),
    ('Acroyoga757', 'https://acroyoga757.com/acro-yoga-poses/', 'liste de figures'),
    ('Antranik', 'https://antranik.org/acro-yoga/', 'figures de base'),
    ('International Yoga Conference', 'https://www.internationalyogaconference.com/acro-yoga-poses/', 'niveaux (à prendre avec prudence)'),
    ('Wikipédia, Acroyoga', 'https://en.wikipedia.org/wiki/Acroyoga', 'définitions, figures de base'),
]:
    o.append(f'- [{nom}]({url}) : {apport}.')
o.append('')
o.append('Vocabulaire français :')
o.append('')
for nom, url in [
    ('Meozen', 'https://meozen.com/fr/yoga/acroyoga/'),
    ('Ville de Paris', 'https://www.paris.fr/activites/acroyoga-44136'),
    ('Yoga Québec', 'https://yoga-quebec.ca/pratiquer/acroyoga/'),
    ('Marie Acroyoga', 'https://marieacroyoga.fr/lacroyoga/'),
    ('Université de Liège, sports', 'https://www.sports.uliege.be/cms/c_19842714/fr/sports-acroyoga'),
    ('Fitnext', 'https://fitnext.com/acroyoga-envolez-vous-harmonie-corps-esprit/'),
    ('Decathlon, lexique du yoga', 'https://conseilsport.decathlon.fr/lexique-du-yoga'),
    ('Office fédéral du sport (Suisse), acrobatie à deux', 'https://www.mobilesport.ch/assets/lbwp-cdn/mobilesport/files/2017/03/Acrobatie_partenaire_III_Exercices_statiques.pdf'),
    ('Code de pointage FIG/FFG de gymnastique acrobatique 2025-2028', 'https://cd33.ffgym.fr/content/download/250903/1185147/version/1/file/FRA-ACRO-CdP-2025-2028-trad-nov-24.pdf'),
]:
    o.append(f'- [{nom}]({url})')
o.append('')

texte = '\n'.join(o)
# Typographie française dans la prose : espaces insécables.
texte = re.sub(r' :(?=\s)', '\u00a0:', texte)
texte = texte.replace(' ;', '\u202f;').replace('« ', '«\u202f').replace(' »', '\u202f»')
open(f'{dossier}/BIBLIOTHEQUE.md', 'w', encoding='utf-8', newline='\n').write(texte)
print(len(o), 'lignes')
