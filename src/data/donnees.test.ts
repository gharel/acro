// Contrôles de la bibliothèque (specs 003, 016, 023) sur les fichiers écrits par scripts/donnees.mjs.
import { describe, expect, it } from 'vitest';
import figures from './gen/figures.json';
import mouvements from './gen/mouvements.json';
import exercices from './gen/exercices.json';
import bases from './gen/bases.json';
import graphe from './gen/graphe.json';
import pictos from './gen/pictos.json';
import illustrations from './gen/illustrations.json';
import poses from './gen/poses.json';
import { poseValide } from '@/lib/pose';
import { NOUVEAUTES } from './nouveautes';
import { avertissementsDe } from '@/components/Avertissements';
import { fr } from '@/i18n/fr';
import { en } from '@/i18n/en';
import type { Entree } from './types';

const tout = [...figures, ...mouvements, ...exercices, ...bases] as Entree[];

describe('bibliothèque', () => {
  it('a plus de 2 000 entrées aux identifiants uniques', () => {
    expect(tout.length).toBeGreaterThan(2000);
    expect(new Set(tout.map((e) => e.id)).size).toBe(tout.length);
  });

  it('a un nom anglais, une description dans les deux langues et au moins une source par entrée, sauf mention « vue en pratique »', () => {
    const fautives = tout.filter((e) => !e.en || !e.description?.fr || !e.description?.en || (!e.sources?.length && !e.vueEnPratique) || !e.sources.every((s) => /^https?:\/\//.test(s)));
    expect(fautives.map((e) => e.id)).toEqual([]);
  });

  it('avertit pour chaque inversion, pop et whip (spec 016)', () => {
    for (const e of tout.filter((x) => x.inversion)) expect(avertissementsDe(e)).toContain('alerteInversion');
    for (const e of tout.filter((x) => x.type === 'pop' || x.type === 'whip')) expect(avertissementsDe(e)).toContain('alertePopWhip');
  });

  it('donne une consigne de parade à chaque figure de niveau 3 ou plus (spec 016)', () => {
    const hautes = tout.filter((e) => (e.niveau?.n ?? 0) >= 3);
    expect(hautes.length).toBeGreaterThan(0);
    for (const e of hautes) {
      const cles = avertissementsDe(e);
      expect(cles.some((c) => c === 'alerteNiveau3' || c === 'alertePopWhip')).toBe(true);
    }
    expect(fr.alerteNiveau3).toMatch(/parade/i);
    expect(en.alerteNiveau3).toMatch(/spot/i);
  });

  it('rattache les prérequis et les passages à des entrées existantes', () => {
    const ids = new Set(tout.map((e) => e.id));
    for (const e of tout) for (const p of e.prerequisIds ?? []) expect(ids.has(p), `${e.id} → ${p}`).toBe(true);
    for (const p of graphe.passages) expect(ids.has(p.ref), p.ref).toBe(true);
  });

  it('a un pictogramme et des illustrations qui pointent vers des entrées', () => {
    const ids = new Set(tout.map((e) => e.id));
    for (const k of Object.keys(pictos)) expect(ids.has(k), k).toBe(true);
    for (const k of Object.keys(illustrations)) expect(ids.has(k) || k.startsWith('page-'), k).toBe(true);
  });

  it('ne pose que des figures décrites, avec des poses valides (spec 006)', () => {
    const parId = new Map(tout.map((e) => [e.id, e]));
    for (const [id, p] of Object.entries(poses)) {
      expect(parId.get(id)?.statut, id).not.toBe('nom');
      expect(poseValide(p), id).toBe(true);
      expect(Object.keys(pictos), id).toContain(id);
    }
  });

  it('donne des consignes par rôle seulement aux figures posées, avec la parade quand il la faut (lot 4)', () => {
    const avecRoles = tout.filter((e) => e.roles);
    expect(avecRoles.length).toBeGreaterThan(50);
    for (const e of avecRoles) {
      expect(e.picto, e.id).toBe(true);
      expect(e.statut, e.id).not.toBe('nom');
      if ((e.niveau?.n ?? 0) >= 3 || e.inversion) expect(e.roles?.parade, e.id).toBeDefined();
      for (const l of [...Object.values(e.roles ?? {}), e.erreurs]) {
        if (!l) continue;
        expect(l.fr.length, e.id).toBe(l.en.length);
        for (const x of l.fr) expect(x, e.id).not.toMatch(/ [:;!?]|'|\b(porteur|porteuse|voltigeur|voltigeuse)\b/i);
      }
    }
    for (const e of tout.filter((x) => x.complete)) expect(e.roles && e.erreurs && e.picto, e.id).toBeTruthy();
  });

  it('écrit les noms de rôle sans genre', () => {
    for (const d of [fr, en]) for (const v of Object.values(d)) expect(v).not.toMatch(/\b(porteur|porteuse|voltigeur|voltigeuse)\b/i);
  });
});

describe('interface', () => {
  it('écrit « Quoi de neuf » avec la typographie française', () => {
    for (const n of NOUVEAUTES) for (const f of n.fonctions) expect(f.fr, n.version).not.toMatch(/ [:;!?]|'/);
  });

  it('a les mêmes clés en français et en anglais, sans texte vide', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(fr).sort());
    for (const [k, v] of Object.entries(en)) expect(v, k).not.toBe('');
  });

  it('respecte la typographie française (espace insécable avant les deux-points)', () => {
    for (const [k, v] of Object.entries(fr)) expect(v, k).not.toMatch(/ [:;!?]/);
  });
});
