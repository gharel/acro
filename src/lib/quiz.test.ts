import { describe, expect, it } from 'vitest';
import figures from '@/data/gen/figures.json';
import lexique from '@/data/gen/lexique.json';
import { AFFIRMATIONS, priseLisible, serie, TYPES_QUESTION, type SourcesQuiz } from './quiz';
import { plat } from './texte';
import { fr } from '@/i18n/fr';
import { en } from '@/i18n/en';

const sources: SourcesQuiz = {
  termes: lexique.map((t) => ({ id: t.id, en: t.en, fr: t.fr })),
  figures: (figures as { id: string; prise?: string; picto?: boolean; statut: string }[]).filter((f) => f.statut === 'decrite'),
};

describe('quiz', () => {
  it('chaque question a une seule bonne réponse, présente parmi des choix distincts', () => {
    for (let graine = 1; graine <= 40; graine++) {
      for (const q of serie(sources, graine)) {
        expect(q.choix).toContain(q.bonne);
        expect(new Set(q.choix).size).toBe(q.choix.length);
        expect(q.choix.length).toBe(q.type === 'securite' ? 2 : 4);
        if (q.type === 'lexique-en-fr') {
          const textes = q.choix.map((id) => plat(lexique.find((t) => t.id === id)!.fr));
          expect(new Set(textes).size).toBe(4);
        }
        if (q.type === 'appuis') {
          expect(priseLisible(q.bonne)).not.toBeNull();
          expect((figures as { id: string; prise?: string }[]).find((f) => f.id === q.sujet)?.prise).toBe(q.bonne);
        }
      }
    }
  });

  it('une série fait 10 questions, reproductible par sa graine, et mêle les types', () => {
    const a = serie(sources, 123);
    expect(a).toHaveLength(10);
    expect(serie(sources, 123)).toEqual(a);
    expect(new Set(a.map((q) => q.type)).size).toBeGreaterThanOrEqual(4);
  });

  it('chaque type donne des questions', () => {
    for (const t of TYPES_QUESTION) expect(serie(sources, 7, [t]).length, t).toBeGreaterThan(0);
  });

  it('chaque affirmation de sécurité a son texte et son explication dans les deux langues', () => {
    for (const a of AFFIRMATIONS) {
      for (const d of [fr, en] as Record<string, string>[]) {
        expect(d[`vf_${a.id}`], a.id).toBeTruthy();
        expect(d[a.explication], a.explication).toBeTruthy();
      }
    }
  });
});
