// Tests sans dépendance : node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POSTURES, TRANSITIONS, ENCHAINEMENTS, FAMILLES, posture } from '../js/postures.js';
import { tirer, estValide, niveauDe } from '../js/enchainements.js';
import { schema } from '../js/figures.js';
import { typo } from '../js/typo.js';

test('chaque posture a un identifiant unique et des champs complets', () => {
  assert.equal(new Set(POSTURES.map((p) => p.id)).size, POSTURES.length);
  for (const p of POSTURES) {
    assert.ok(FAMILLES[p.famille], `${p.id} : famille inconnue`);
    assert.ok(p.niveau >= 1 && p.niveau <= 4, `${p.id} : niveau`);
    assert.ok(p.resume && p.contacts.length && p.entree.length, `${p.id} : textes`);
    for (const r of p.roles) assert.ok(p.consignes[r]?.length, `${p.id} : consignes ${r}`);
    for (const r of p.prerequis) assert.ok(posture(r), `${p.id} : prérequis ${r}`);
  }
});

test('les prérequis ne sont jamais d’un niveau plus haut que la figure', () => {
  for (const p of POSTURES) for (const r of p.prerequis) assert.ok(posture(r).niveau <= p.niveau, `${p.id} ← ${r}`);
});

test('chaque transition relie deux figures connues, sans doublon', () => {
  const vues = new Set();
  for (const t of TRANSITIONS) {
    assert.ok(posture(t.de) && posture(t.vers), `${t.de} → ${t.vers}`);
    assert.ok(!vues.has(t.de + '>' + t.vers), `doublon ${t.de} → ${t.vers}`);
    vues.add(t.de + '>' + t.vers);
  }
});

test('les enchaînements proposés sont valides', () => {
  for (const e of ENCHAINEMENTS) assert.ok(estValide(e.etapes), e.id);
  assert.equal(niveauDe(['oiseau', 'feuille-pliee', 'oiseau', 'trone']), 1);
  assert.equal(niveauDe(['oiseau', 'etoile']), 3);
  assert.ok(!estValide(['oiseau', 'baleine']));
});

test('le tirage respecte le niveau maximum et les transitions', () => {
  let graine = 1;
  const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
  for (let n = 1; n <= 4; n++) {
    for (let i = 0; i < 30; i++) {
      const etapes = tirer({ niveauMax: n, longueur: 6, hasard });
      assert.ok(etapes.length >= 2, `niveau ${n} : trop court`);
      assert.ok(estValide(etapes));
      assert.ok(niveauDe(etapes) <= n, `niveau ${n} : ${etapes.join(' > ')}`);
    }
  }
});

test('le tirage se limite aux figures permises', () => {
  const permises = new Set(['oiseau', 'feuille-pliee']);
  const etapes = tirer({ niveauMax: 4, longueur: 5, permise: (id) => permises.has(id) });
  assert.ok(etapes.every((id) => permises.has(id)));
  assert.deepEqual(tirer({ niveauMax: 4, permise: () => false }), []);
});

test('chaque schéma se dessine', () => {
  for (const p of POSTURES) {
    const svg = schema(p.figure, { titre: p.nom });
    assert.match(svg, /^<svg class="schema" viewBox="[-\d. ]+"/);
    assert.doesNotMatch(svg, /NaN/, p.id);
  }
});

test('typographie : espaces insécables', () => {
  assert.equal(typo('Attention : stop !'), 'Attention : stop !');
  assert.equal(typo('« descends »'), '« descends »');
  assert.equal(typo('30 s'), '30 s');
});
