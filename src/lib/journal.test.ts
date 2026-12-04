import { describe, expect, it } from 'vitest';
import type { Seance } from '@/db/db';
import { champCsv, csvJournal, minutesParMois, plusFrequents, serieSemaines } from './journal';

const jour = (a: number, m: number, j: number, h = 18) => new Date(a, m - 1, j, h).getTime();
const seance = (date: number, duree = 3600, extra: Partial<Seance> = {}): Seance => ({ date, nom: 'Séance', etapes: 0, duree, ...extra });

describe('journal', () => {
  const MAINTENANT = jour(2026, 12, 5);

  it('minutes par mois sur six mois, mois vides compris', () => {
    const r = minutesParMois([seance(jour(2026, 12, 1)), seance(jour(2026, 12, 3), 1800), seance(jour(2026, 10, 2), 2700), seance(jour(2026, 1, 1))], MAINTENANT);
    expect(r.map((x) => x.mois)).toEqual(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']);
    expect(r.map((x) => x.minutes)).toEqual([0, 0, 0, 45, 0, 90]);
  });

  it('série de semaines : jusqu’à la semaine passée si rien cette semaine', () => {
    // Le 5 décembre 2026 est un samedi ; semaines du 30 novembre, du 23 et du 16.
    expect(serieSemaines([seance(jour(2026, 12, 1)), seance(jour(2026, 11, 24)), seance(jour(2026, 11, 16))], MAINTENANT)).toBe(3);
    expect(serieSemaines([seance(jour(2026, 11, 24)), seance(jour(2026, 11, 17))], MAINTENANT)).toBe(2);
    expect(serieSemaines([seance(jour(2026, 11, 10))], MAINTENANT)).toBe(0);
  });

  it('plus fréquents : par nombre puis par ordre alphabétique', () => {
    expect(plusFrequents(['Lou', 'Sam', 'Lou', 'Alex', 'Sam', '', 'Zoé'], 3)).toEqual([
      { valeur: 'Lou', nombre: 2 },
      { valeur: 'Sam', nombre: 2 },
      { valeur: 'Alex', nombre: 1 },
    ]);
  });

  it('CSV conforme : BOM, point-virgule, guillemets doublés, retours à la ligne protégés', () => {
    expect(champCsv('simple')).toBe('simple');
    expect(champCsv('a;b')).toBe('"a;b"');
    expect(champCsv('dit "stop"')).toBe('"dit ""stop"""');
    expect(champCsv('deux\nlignes')).toBe('"deux\nlignes"');
    const csv = csvJournal([seance(jour(2026, 12, 2), 600, { nom: 'Jam; du jeudi' }), seance(jour(2026, 12, 1), 1200, { nom: 'Cours' })], ['Date', 'Nom', 'Minutes'], (s) => [new Date(s.date).getDate(), s.nom, s.duree / 60]);
    expect(csv.startsWith('﻿Date;Nom;Minutes\r\n')).toBe(true);
    expect(csv.split('\r\n').slice(1, 3)).toEqual(['1;Cours;20', '2;"Jam; du jeudi";10']);
  });
});
