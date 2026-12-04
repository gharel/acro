import { describe, expect, it } from 'vitest';
import { echapper, ics, plier } from './ics';

describe('export .ics (spec 018)', () => {
  const debut = new Date(2026, 8, 10, 18, 30).getTime();
  const texte = ics([{ uid: 'c1', debut, dureeMin: 90, titre: 'Débutants, figure du jour ; étoile', lieu: 'Salle 2', description: 'Accueil\nÉchauffement' }], Date.UTC(2026, 8, 1, 8));

  it('est un calendrier valide : enveloppe, CRLF, champs obligatoires', () => {
    const lignes = texte.split('\r\n');
    expect(lignes[0]).toBe('BEGIN:VCALENDAR');
    expect(lignes).toContain('VERSION:2.0');
    expect(lignes.at(-2)).toBe('END:VCALENDAR');
    expect(texte.replace(/\r\n/g, '')).not.toMatch(/\n/);
    expect(lignes).toContain('UID:c1@acro');
    expect(lignes).toContain('DTSTAMP:20260901T080000Z');
    expect(lignes).toContain('DTSTART:20260910T183000');
    expect(lignes).toContain('DTEND:20260910T200000');
  });

  it('échappe virgules, points-virgules, barres obliques inverses et retours à la ligne', () => {
    expect(echapper('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne');
    expect(texte).toContain('SUMMARY:Débutants\\, figure du jour \\; étoile');
    expect(texte).toContain('DESCRIPTION:Accueil\\nÉchauffement');
  });

  it('plie les lignes longues à 75 octets sans couper un caractère', () => {
    const long = `DESCRIPTION:${'é'.repeat(100)}`;
    const plie = plier(long);
    for (const l of plie.split('\r\n')) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
    expect(plie.replace(/\r\n /g, '')).toBe(long);
  });
});
