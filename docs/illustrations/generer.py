# Génère des illustrations avec FLUX.3 Klein (Invoke local, port 9191) à partir
# d'une image de pose : python generer.py <ref.png|-> <sortie.png> <style> [graine] [scène]
# « - » à la place de la référence : image tirée du seul texte de la scène.
import json, sys, time, uuid, urllib.request, mimetypes

API = 'http://127.0.0.1:9191/api'

def req(methode, chemin, corps=None, entetes=None, brut=False):
    data = corps if isinstance(corps, (bytes, type(None))) else json.dumps(corps).encode()
    h = {'Content-Type': 'application/json'} if corps is not None and not isinstance(corps, bytes) else {}
    h.update(entetes or {})
    r = urllib.request.urlopen(urllib.request.Request(API + chemin, data=data, method=methode, headers=h), timeout=600)
    b = r.read()
    return b if brut else json.loads(b or b'null')

def televerser(chemin):
    limite = uuid.uuid4().hex
    contenu = open(chemin, 'rb').read()
    corps = (f'--{limite}\r\nContent-Disposition: form-data; name="file"; filename="ref.png"\r\nContent-Type: image/png\r\n\r\n').encode() + contenu + f'\r\n--{limite}--\r\n'.encode()
    r = req('POST', '/v1/images/upload?image_category=user&is_intermediate=true', corps, {'Content-Type': f'multipart/form-data; boundary={limite}'})
    return r['image_name']

def modele(base, type_):
    for m in req('GET', '/v2/models/')['models']:
        if m['base'] == base and m['type'] == type_:
            return {k: m[k] for k in ('key', 'hash', 'name', 'base', 'type')}
    raise SystemExit(f'modèle introuvable : {base} {type_}')

STYLES = {
    'plat': 'a clean modern flat vector illustration, two stylized faceless athletes in plain sportswear, smooth simple shapes, soft rounded anatomy, limited palette of raspberry pink, deep plum and warm beige skin, plain white background, no shadows, no text',
    'ligne': 'an elegant minimalist line art illustration, single weight black ink outlines of two stylized faceless athletes with natural anatomy, no fill, plain white background, no text',
    'silhouette': 'a bold minimalist pictogram illustration, two faceless human silhouettes with natural anatomy in solid raspberry pink, thin white gap where the bodies overlap, plain white background, no text',
    'editorial': 'a warm editorial illustration in a soft risograph style, two stylized faceless people in loose yoga clothes, gentle grain texture, raspberry, coral and plum tones, plain cream background, no text',
}

def generer(ref, sortie, style, graine=7, scene='', personnes=2):
    image = televerser(ref) if ref != '-' else None
    flux = modele('flux3', 'main')
    if personnes >= 3:
        groupe = STYLES[style].replace('two stylized faceless athletes', f'{personnes} stylized faceless athletes').replace('two faceless human silhouettes', f'{personnes} faceless human silhouettes').replace('two stylized faceless people', f'{personnes} stylized faceless people')
        invite = (f'Redraw the group acroyoga pose shown in <ref_image_0> as {groupe}, with exactly {personnes} people. Keep exactly the same pose, the same contact points between the people, '
                  'the same limb positions and the same framing, with feet and hands firmly touching where they touch in the reference. The blue figures are the bases, the orange figures are the flyers; do not use blue or orange anywhere, hair is dark plum or brown.')
    elif 'forme-' in ref or personnes == 1:
        solo = STYLES[style].replace('two stylized faceless athletes', 'one stylized faceless athlete').replace('two faceless human silhouettes', 'one faceless human silhouette').replace('two stylized faceless people', 'one stylized faceless person')
        invite = (f'Redraw the body shape shown in <ref_image_0> as {solo}, with a single person only. Keep exactly the same pose, '
                  'the same limb positions and the same framing; do not use blue anywhere, hair is dark plum or brown.')
    if personnes == 2 and 'forme-' not in ref:
      invite = (f'Redraw the acroyoga pose shown in <ref_image_0> as {STYLES[style]}. Keep exactly the same pose, the same contact points between the two people, '
              'the same limb positions and the same framing, with feet and hands firmly touching where they touch in the reference. The blue figure is the base, the orange figure is the flyer; do not use blue or orange anywhere, hair is dark plum or brown.')
    # Visages (retours du 13 décembre 2026) : la peau beige de la référence, jamais la couleur des vêtements.
    invite += ' Faces, necks and hands have a warm natural skin tone like the beige heads of the reference, clearly different from the clothes. Every arm is drawn whole from shoulder to hand, in the same place as in the reference, clearly separate from the torso and from the other person, never merged with another limb.'
    if scene:
        invite += ' ' + scene
    if image is None:
        invite = f'{STYLES[style]}. {scene}'
    n = lambda i, t, **kw: {'id': i, 'type': t, **kw}
    noeuds = {
        'charge': n('charge', 'flux3_model_loader', model=flux, vae_model=modele('flux2', 'vae'), qwen3_vl_encoder_model=modele('any', 'qwen3_vl_encoder')),
        'invite': n('invite', 'flux3_text_encoder', prompt=invite),
        'debruit': n('debruit', 'flux3_denoise', width=1024, height=1024, steps=16, seed=graine),
        'decode': n('decode', 'flux2_vae_decode', is_intermediate=False),
    }
    if image:
        noeuds['ref'] = n('ref', 'flux_kontext', image={'image_name': image})
    e = lambda a, fa, b, fb: {'source': {'node_id': a, 'field': fa}, 'destination': {'node_id': b, 'field': fb}}
    aretes = [e('charge', 'qwen3_vl_encoder', 'invite', 'qwen3_vl_encoder'), e('charge', 'transformer', 'debruit', 'transformer'),
              e('charge', 'vae', 'debruit', 'vae'), e('invite', 'conditioning', 'debruit', 'positive_conditioning'),
              e('debruit', 'latents', 'decode', 'latents'), e('charge', 'vae', 'decode', 'vae')]
    if image:
        aretes.append(e('ref', 'kontext_cond', 'debruit', 'kontext_conditioning'))
    lot = {'batch': {'graph': {'id': uuid.uuid4().hex, 'nodes': noeuds, 'edges': aretes}, 'runs': 1}, 'prepend': False}
    r = req('POST', '/v1/queue/default/enqueue_batch', lot)
    ids = r.get('item_ids') or []
    t = time.time()
    while True:
        item = req('GET', f'/v1/queue/default/i/{ids[0]}')
        if item['status'] in ('completed', 'failed', 'canceled'):
            break
        time.sleep(2)
    if item['status'] != 'completed':
        raise SystemExit(f"échec : {item.get('error_type')} {item.get('error_message')} {item.get('error_traceback', '')[-1500:]}")
    res = item['session']['results']
    nom = next(v['image']['image_name'] for v in res.values() if v.get('type') == 'image_output')
    open(sortie, 'wb').write(req('GET', f'/v1/images/i/{nom}/full', brut=True))
    print(sortie, round(time.time() - t), 's')

if __name__ == '__main__':
    generer(sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 7, sys.argv[5] if len(sys.argv) > 5 else '')
