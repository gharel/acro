import { describe, expect, it } from 'vitest';
import { appuis, couvre, garder, liste, paires } from './appuis';

const foot = { prise: 'mains-pieds' };
const bird = { prise: 'pieds-hanches' };
const mixte = { prise: 'mixte', contacts: ['mains-mains', 'pieds-épaules'] };
const inconnue = { prise: 'mixte' };

describe('recherche par appuis (specs 004 et 034)', () => {
  it('lit la prise, « dos à dos » compris, et rien pour une prise mixte', () => {
    expect(appuis('mains-pieds')).toEqual(['mains', 'pieds']);
    expect(appuis('dos à dos')).toEqual(['dos', 'dos']);
    expect(appuis('mixte')).toBeNull();
    expect(appuis(undefined)).toBeNull();
  });

  it('prend les contacts du schéma quand la prise est mixte', () => {
    expect(paires(mixte)).toEqual([
      ['mains', 'mains'],
      ['pieds', 'épaules'],
    ]);
    expect(paires(foot)).toEqual([['mains', 'pieds']]);
  });

  it('« pieds » couvre les chevilles, « corps » et « jambes » sont couverts par leurs parties', () => {
    expect(couvre('pieds', 'chevilles')).toBe(true);
    expect(couvre('dos', 'corps')).toBe(true);
    expect(couvre('tibias', 'jambes')).toBe(true);
    expect(couvre('mains', 'pieds')).toBe(false);
  });

  it('montre les figures qui correspondent, sur la base seule, la voltige seule ou les deux', () => {
    expect(garder(foot, ['mains'], [], false)).toBe(true);
    expect(garder(foot, [], ['pieds'], false)).toBe(true);
    expect(garder(foot, ['mains'], ['pieds'], false)).toBe(true);
    expect(garder(bird, ['mains'], ['pieds'], false)).toBe(false);
    expect(garder(inconnue, ['mains'], [], false)).toBe(false);
    expect(garder(mixte, ['pieds'], ['épaules'], false)).toBe(true);
  });

  it('écarte les figures qui correspondent, avec plusieurs parties, et garde celles dont on ne sait rien', () => {
    expect(garder(foot, ['mains'], ['pieds'], true)).toBe(false);
    expect(garder(bird, ['mains'], ['pieds'], true)).toBe(true);
    expect(garder(bird, ['mains', 'pieds'], [], true)).toBe(false);
    expect(garder({ prise: 'mains-chevilles' }, ['mains'], ['pieds'], true)).toBe(false);
    expect(garder(mixte, [], ['mains'], true)).toBe(false);
    expect(garder(inconnue, ['mains'], ['pieds'], true)).toBe(true);
    expect(garder(foot, [], [], true)).toBe(true);
  });

  it('lit les valeurs multiples de l’adresse', () => {
    expect(liste('mains,pieds')).toEqual(['mains', 'pieds']);
    expect(liste('')).toEqual([]);
    expect(liste(null)).toEqual([]);
  });
});
