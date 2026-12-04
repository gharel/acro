import { describe, expect, it } from 'vitest';
import { chiffrer, dechiffrer, empreinte, estChiffre } from './chiffrement';

describe('export chiffré (spec 017)', () => {
  const texte = JSON.stringify({ app: 'acro', tables: { eleves: [{ nom: 'Camille', vigilance: 'genou gauche' }] } });

  it('illisible sans le mot de passe, relu avec', async () => {
    const f = await chiffrer(texte, 'mot de passe solide');
    expect(estChiffre(f)).toBe(true);
    expect(JSON.stringify(f)).not.toMatch(/Camille|genou/);
    expect(await dechiffrer(f, 'mot de passe solide')).toBe(texte);
    await expect(dechiffrer(f, 'mauvais')).rejects.toThrow();
  });

  it('deux chiffrements du même texte diffèrent (sel et vecteur aléatoires)', async () => {
    const [a, b] = await Promise.all([chiffrer(texte, 'x'), chiffrer(texte, 'x')]);
    expect(a.donnees).not.toBe(b.donnees);
  });

  it('empreinte stable du code de verrouillage, sans le code en clair', async () => {
    const e = await empreinte('2468');
    expect(e).toMatch(/^[0-9a-f]{64}$/);
    expect(await empreinte('2468')).toBe(e);
    expect(await empreinte('2469')).not.toBe(e);
  });
});
