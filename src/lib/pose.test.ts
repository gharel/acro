import { describe, expect, it } from 'vitest';
import poses from '../../docs/inventaire/poses.json';
import bibliotheque from '../../docs/inventaire/bibliotheque.json';
import { accroches, aimanter, arrondirPose, articulations, atteindre, construire, contacts, deplacer, dist, ecartEntre, ecartPoses, isolees, L, miroir, placer, pointDe, poseValide, type Personne, type Pose } from './pose';
import { interpoler } from './animation';
import { couvre } from './appuis';
import { dessiner, versSvg } from './corps';

const toutes = poses as unknown as Record<string, Pose>;
const base = (): Personne => construire({ role: 'base', hanche: [60, 94], tronc: 180, jambes: [{ a: -90, b: -90 }], bras: [{ vers: [25, 70], pli: 1 }] });

/** Chaque segment d’une personne a sa longueur, à un centième près. */
function longueursJustes(p: Personne) {
  const q = placer(p);
  const r = p.raccourci ?? 1;
  expect(dist(q.hanche, q.taille) + dist(q.taille, q.epaules)).toBeCloseTo(L.tronc * r, 2);
  expect(dist(q.epaules, q.tete)).toBeCloseTo(L.cou * r, 2);
  q.genoux.forEach((g, i) => {
    expect(dist(q.hanches[i], g)).toBeCloseTo(L.cuisse, 2);
    expect(dist(g, q.pieds[i])).toBeCloseTo(L.tibia, 2);
  });
  q.coudes.forEach((c, i) => {
    expect(dist(q.epaulesMembres[i], c)).toBeCloseTo(L.bras, 2);
    expect(dist(c, q.mains[i])).toBeCloseTo(L.avantBras, 2);
  });
}

describe('poses (spec 006)', () => {
  it('chaque pose de la bibliothèque est valide, sans valeur manquante ni invalide', () => {
    expect(Object.keys(toutes).length).toBeGreaterThan(0);
    for (const [id, p] of Object.entries(toutes)) expect(poseValide(p), id).toBe(true);
  });

  it('refuse une pose abîmée : nombre absent, rôle inconnu, trop de membres, couche hors de la pose', () => {
    const p = structuredClone(toutes['fig-front-bird']);
    expect(poseValide({ ...p, personnes: [{ ...p.personnes[0], tronc: Number.NaN }] })).toBe(false);
    expect(poseValide({ ...p, personnes: [{ ...p.personnes[0], role: 'chef' }] })).toBe(false);
    expect(poseValide({ ...p, personnes: [{ ...p.personnes[0], bras: [...p.personnes[0].bras, { a: 0, b: 0 }] }] })).toBe(false);
    expect(poseValide({ ...p, couches: [0, 5] })).toBe(false);
    expect(poseValide({ ...p, couches: ['tete:1', 0, 1] })).toBe(true);
    expect(poseValide({ personnes: [] })).toBe(false);
    expect(poseValide(null)).toBe(false);
  });

  it('les longueurs des segments sont conservées par toutes les poses et par chaque déplacement', () => {
    for (const p of Object.values(toutes)) p.personnes.forEach(longueursJustes);
    const b = base();
    for (const a of articulations(b)) {
      const q = pointDe(placer(b), a);
      longueursJustes(deplacer(b, a, [q[0] + 7, q[1] - 5]));
    }
  });

  it('un pied ou une main atteint un point à portée, et s’étire vers un point hors de portée', () => {
    const b = base();
    const vise: [number, number] = [70, 64];
    const q = deplacer(b, 'pied0', vise);
    expect(dist(placer(q).pieds[0], vise)).toBeLessThan(0.05);
    const loin = deplacer(b, 'main1', [200, 200]);
    longueursJustes(loin);
    const m = placer(loin);
    expect(dist(m.epaulesMembres[1], m.mains[1])).toBeCloseTo(L.bras + L.avantBras, 1);
  });

  it('le pli d’un genou garde son sens quand on déplace le pied', () => {
    const r = atteindre([0, 0], [20, 0], L.cuisse, L.tibia, 1);
    const genou = placer({ role: 'base', hanche: [0, 0], tronc: -90, tete: -90, jambes: [r], bras: [] }).genoux[0];
    expect(genou[1]).toBeGreaterThan(0);
    const b = base();
    const avant = placer(b);
    const apres = placer(deplacer(b, 'main0', [avant.mains[0][0] + 3, avant.mains[0][1] + 2]));
    const cote = (o: number[], m: number[], e: number[]) => Math.sign((m[0] - o[0]) * (e[1] - m[1]) - (m[1] - o[1]) * (e[0] - m[0]));
    expect(cote(apres.epaulesMembres[0], apres.coudes[0], apres.mains[0])).toBe(cote(avant.epaulesMembres[0], avant.coudes[0], avant.mains[0]));
  });

  it('aimante un pied sur le point d’accroche le plus proche de l’autre personne, et seulement à courte distance', () => {
    const pose = toutes['fig-front-bird'];
    const points = accroches(pose, 0);
    const hancheVoltige = placer(pose.personnes[1]).hanche;
    expect(aimanter([hancheVoltige[0] + 2, hancheVoltige[1] + 1], points, 4)).toEqual(hancheVoltige);
    expect(aimanter([hancheVoltige[0] + 30, hancheVoltige[1]], points, 4)).toBeNull();
    // Une fois aimanté, le pied rejoint bien le point (ou s’en approche au plus près s’il est hors de portée).
    const cible = aimanter([hancheVoltige[0] + 1, hancheVoltige[1]], points, 4)!;
    const b = deplacer(pose.personnes[0], 'pied0', cible);
    const portee = Math.max(0, dist(placer(pose.personnes[0]).hanches[0], cible) - (L.cuisse + L.tibia));
    expect(dist(placer(b).pieds[0], cible)).toBeLessThan(portee + 0.05);
    // À portée : le pied s’y pose exactement.
    const proche = deplacer(pose.personnes[0], 'pied0', [cible[0], cible[1] + 12]);
    expect(dist(placer(proche).pieds[0], [cible[0], cible[1] + 12])).toBeLessThan(0.05);
  });

  it('le miroir est sa propre réciproque', () => {
    const p = toutes['fig-throne'];
    expect(arrondirPose(miroir(miroir(p)))).toEqual(arrondirPose(p));
  });

  it('dessine chaque pose en SVG sans valeur invalide ni identifiant de masque en double', () => {
    for (const [id, p] of Object.entries(toutes)) {
      const svg = versSvg(dessiner(p), 'plein', `t-${id}`);
      expect(svg, id).not.toMatch(/NaN|Infinity|undefined/);
      const ids = [...svg.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
      expect(new Set(ids).size, id).toBe(ids.length);
    }
  });
});

describe('revue des schémas (spec 031)', () => {
  // Figures dont la description dit qu’il n’y a pas de contact entre partenaires.
  const SANS_CONTACT = new Set(['fig-double-cat-cow']);

  it('à deux ou plus, chaque personne touche le groupe : un appui ne flotte pas', () => {
    for (const [id, p] of Object.entries(toutes)) {
      if (SANS_CONTACT.has(id)) continue;
      expect(isolees(p), id).toEqual([]);
    }
  });

  it('repère une personne qui flotte, et deux personnes qui se touchent', () => {
    const p = structuredClone(toutes['fig-front-bird']);
    expect(isolees(p)).toEqual([]);
    p.personnes[1].hanche = [p.personnes[1].hanche[0], p.personnes[1].hanche[1] - 20];
    expect(isolees(p)).toEqual([1]);
    expect(ecartEntre(toutes['fig-double-cat-cow'].personnes[0], toutes['fig-double-cat-cow'].personnes[1])).toBeGreaterThan(5);
  });

  it('deux figures n’ont pas le même dessin, sauf quand seul le sens de la voltige change', () => {
    const l = Object.entries(toutes);
    const proches: string[] = [];
    for (let i = 0; i < l.length; i++)
      for (let j = i + 1; j < l.length; j++) {
        const [a, pa] = l[i],
          [b, pb] = l[j];
        if (ecartPoses(pa, pb) >= 1.6) continue;
        // Mêmes articulations : le sens (ventre d’un côté ou de l’autre, de face ou de dos) doit différer pour au moins une personne.
        const sens = pa.personnes.some((x, k) => (x.k ?? 1) !== (pb.personnes[k].k ?? 1) || (x.regard ?? 1) !== (pb.personnes[k].regard ?? 1));
        if (!sens) proches.push(`${a} / ${b}`);
      }
    expect(proches).toEqual([]);
  });
});

describe('tenue du corps et orientation (spec 033)', () => {
  const n = (d: number) => ((((d % 360) + 540) % 360) - 180);
  /** Angles impossibles d’une personne de profil : cou, hanche, genou ou coude au-delà de ce que le corps permet. */
  function defauts(p: Personne): string[] {
    if (p.face) return [];
    const k = p.k ?? 1,
      d = ((p.dos ?? 0) * k) / 2,
      bas = p.tronc + d,
      haut = p.tronc - d;
    const l: string[] = [];
    const cou = n(p.tete - haut) * k;
    if (cou > 55 || cou < -50) l.push('cou');
    p.jambes.forEach((j, m) => {
      const flexion = -k * n(j.a - (bas + 180));
      if (flexion > 165 || flexion < -40) l.push(`hanche${m}`);
      const g = n(j.b - j.a) * k;
      if (g < -8 && g > -170) l.push(`genou${m}`);
    });
    p.bras.forEach((b, m) => {
      const c = n(b.b - b.a) * k;
      if (c > 30 && c < 170) l.push(`coude${m}`);
    });
    return l;
  }
  // Exceptions relues à l’œil : le geste sort du plan du dessin ou c’est la figure qui le veut.
  const EXCEPTIONS: Record<string, string> = {
    'fig-bat': 'bras qui passent entre les jambes de la base',
    'fig-resting-bat': 'bras qui passent entre les jambes de la base',
    'fig-bat-box': 'bras qui passent entre les jambes de la base',
    'fig-paschimo': 'mains aux chevilles, épaules tournées',
    'fig-cannonball': 'mains accrochées aux pieds, épaules tournées',
    'fig-cake-with-candle': 'jambe en grand écart',
    'fig-thigh-stand-flag': 'jambe du drapeau tendue en arrière',
    'fig-one-legged-straddle-throne': 'jambe déverrouillée sur le côté',
    'fig-partner-forward-fold': 'base pliée sur ses jambes, genoux vus de biais',
    'fig-partner-seated-twist': 'torsion : la tête tourne hors du plan',
    'fig-double-wheel': 'roue : tête renversée',
    'fig-reverse-bird-s-nest': 'voltige cambrée en nid, jambes saisies',
  };

  it('aucun cou, hanche, genou ou coude ne plie au-delà du possible (exceptions relues)', () => {
    const fautes: string[] = [];
    for (const [id, p] of Object.entries(toutes)) {
      if (!id.startsWith('fig-') || id in EXCEPTIONS) continue;
      p.personnes.forEach((q, i) => {
        const d = defauts(q);
        if (d.length) fautes.push(`${id} ${i} ${d.join(' ')}`);
      });
    }
    expect(fautes).toEqual([]);
  });

  it('une base allongée sur le dos regarde le ciel', () => {
    const fautes: string[] = [];
    for (const [id, p] of Object.entries(toutes)) {
      // Bases face au sol voulues : posture de l’enfant, base à plat ventre.
      if (!id.startsWith('fig-') || p.sol === undefined || id === 'fig-double-child-s-pose' || id === 'fig-shoulderstand-on-prone-base-s-feet') continue;
      p.personnes.forEach((q) => {
        const allongee = Math.abs(n(q.tronc - 180)) < 25 || Math.abs(n(q.tronc)) < 25;
        if (q.role !== 'base' || q.face || !allongee || q.hanche[1] < p.sol! - 14) return;
        if (n(q.tete + 90 * (q.k ?? 1)) > 30) fautes.push(id);
      });
    }
    expect(fautes).toEqual([]);
  });

  it('la prise de chaque figure posée fait partie des contacts de son schéma (spec 034)', () => {
    const SANS_CONTROLE = new Set(['fig-partner-warrior-iii']); // bras entremêlés, prise par les avant-bras
    const fautes: string[] = [];
    for (const f of bibliotheque as { id: string; prise?: string | null }[]) {
      const pose = toutes[f.id];
      if (!pose || !f.prise || f.prise === 'mixte' || f.prise === 'dos à dos' || SANS_CONTROLE.has(f.id)) continue;
      const [pb, pv] = f.prise.split('-');
      const c = contacts(pose).map((x) => x.split('-'));
      // Une prise « chevilles » est couverte par les zones pieds ou tibias du schéma.
      const pris = (notee: string, zone: string) => couvre(zone, notee) || (notee === 'chevilles' && zone === 'tibias');
      if (!c.some(([b, v]) => pris(pb, b) && pris(pv, v))) fautes.push(`${f.id} ${f.prise}`);
    }
    expect(fautes).toEqual([]);
  });

  it('les contacts disent qui touche quoi : Front Bird, les pieds de la base sur les hanches', () => {
    expect(contacts(toutes['fig-front-bird'])).toContain('pieds-hanches');
    expect(contacts(toutes['fig-foot-to-hand'])).toContain('mains-pieds');
  });

  it('un dos droit ne change rien ; cambré, il creuse vers le dos ; rond, il bombe', () => {
    const debout: Personne = { role: 'base', hanche: [0, 0], tronc: -90, tete: -90, k: 1, jambes: [], bras: [] };
    const droit = placer(debout);
    expect(dist(placer({ ...debout, dos: 0 }).epaules, droit.epaules)).toBeLessThan(1e-9);
    expect(dist(droit.taille, [0, -L.tronc / 2])).toBeLessThan(1e-9);
    // Ventre vers la droite (k = 1) : cambré, la taille avance ; rond, elle recule.
    expect(placer({ ...debout, dos: 40 }).taille[0]).toBeGreaterThan(0);
    expect(placer({ ...debout, dos: -40 }).taille[0]).toBeLessThan(0);
    const c = placer({ ...debout, dos: 40 });
    expect(dist(c.hanche, c.taille) + dist(c.taille, c.epaules)).toBeCloseTo(L.tronc, 6);
  });

  it('la poignée du dos règle la courbure, bornée, et la pose reste valide', () => {
    const b = base();
    const t = placer(b).taille;
    const q = deplacer(b, 'taille', [t[0], t[1] - 6]);
    expect(q.dos).toBeDefined();
    expect(Math.abs(q.dos!)).toBeLessThanOrEqual(120);
    expect(poseValide({ personnes: [q] })).toBe(true);
    expect(poseValide({ personnes: [{ ...q, dos: 200 }] })).toBe(false);
    expect(arrondirPose({ personnes: [{ ...q, dos: 12.3456 }] }).personnes[0].dos).toBe(12.35);
  });

  it('l’animation fait passer la courbure du dos d’une pose à l’autre', () => {
    const a: Pose = { personnes: [{ ...base(), dos: 0 }] };
    const b: Pose = { personnes: [{ ...base(), dos: 40 }] };
    expect(interpoler(a, b, 0.5).personnes[0].dos).toBeCloseTo(20, 6);
  });
});

describe('poseDebout (bouton « Défaut »)', () => {
  it('met chaque personne debout sur le sol, de profil, sans calques', async () => {
    const { poseDebout, poseParDefaut, placer } = await import('./pose');
    const d = poseDebout({ ...poseParDefaut(), vue: 'face', couches: [1, 0] });
    expect(d.vue).toBeUndefined();
    expect(d.couches).toBeUndefined();
    expect(d.personnes.map((p) => p.role)).toEqual(['base', 'voltige']);
    for (const p of d.personnes) {
      const pts = placer(p);
      expect(pts.pieds[0]?.[1]).toBeCloseTo(104);
      expect(pts.tete[1]).toBeLessThan(pts.hanche[1]);
    }
  });
});
