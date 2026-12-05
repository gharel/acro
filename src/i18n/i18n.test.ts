import { describe, expect, it } from 'vitest';
import { creerI18n } from './index';
import { en } from './en';
import { fr } from './fr';

describe('accord singulier et pluriel', () => {
  it('suit la règle française : 0 et 1 au singulier', () => {
    const { t } = creerI18n('fr');
    expect(t('seancesEnsemble', { n: 1, date: '3 mai' })).toBe('1 séance ensemble, la dernière le 3 mai');
    expect(t('mediasTotal', { n: 0 })).toBe('0 fichier au total');
    expect(t('nEleves', { n: 2 })).toBe('2 élèves');
    expect(t('trous', { n: 1 })).toBe('1 passage sans transition connue.');
  });

  it('suit la règle anglaise : 0 au pluriel', () => {
    const { t } = creerI18n('en');
    expect(t('mediasTotal', { n: 0 })).toBe('0 files in total');
    expect(t('nEleves', { n: 1 })).toBe('1 student');
    expect(t('nResultats', { n: 2227 })).toBe('2,227 results');
  });

  it('chaque accord des deux dictionnaires est bien formé', () => {
    for (const dico of [fr, en])
      for (const [cle, texte] of Object.entries(dico)) {
        const reste = texte.replace(/\{(\w+)\|[^|{}]*\|[^|{}]*\}/g, '').replace(/\{\w+\}/g, '');
        expect(reste, cle).not.toMatch(/[{}|]/);
      }
  });
});
