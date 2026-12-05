// Éditeur de silhouettes (spec 006) : on part d’un gabarit, on déplace bassin, épaules, tête, genoux, pieds, coudes et
// mains au doigt, à la souris ou au clavier ; les longueurs des segments sont gardées (cinématique), un pied ou une
// main s’aimante sur un point de l’autre personne ; annuler, rétablir, grille, miroir, aperçu à petite taille.
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { FlipHorizontal2, Grid3x3, Link2, Magnet, Redo2, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Silhouette } from '@/components/Silhouette';
import { useI18n } from '@/i18n';
import type { Cle } from '@/i18n/fr';
import { cadre as cadreDe, contenuSvg, dessiner, type Cadre } from '@/lib/corps';
import { accroches, aimanter, arrondirPose, articulations, deplacer, miroir, placer, pointDe, type Articulation, type Personne, type Pose, type Pt } from '@/lib/pose';
import { cn } from '@/lib/utils';

/** Gabarits de départ : poses de la bibliothèque, chacune représentative d’une famille. */
export const GABARITS = { allongee: 'fig-front-bird', debout: 'fig-thigh-stand', sol: 'fig-partner-boat', seul: 'forme-straight-layout' } as const;
export type Gabarit = keyof typeof GABARITS;

interface Choix {
  p: number;
  a: Articulation;
}
interface Historique {
  passe: Pose[];
  present: Pose;
  futur: Pose[];
}

const marge = (c: Cadre): Cadre => [c[0] - 18, c[1] - 18, c[2] + 36];
const egaux = (x?: { a: number; b: number }, y?: { a: number; b: number }) => !!x && !!y && Math.abs(x.a - y.a) < 0.01 && Math.abs(x.b - y.b) < 0.01;

/** Déplace une articulation ; des membres jumeaux (vue de profil, mêmes angles) bougent ensemble si « lier » est actif. */
function bouger(p: Personne, a: Articulation, vers: Pt, lier: boolean): Personne {
  const q = deplacer(p, a, vers);
  if (!lier || p.face || !/\d$/.test(a)) return q;
  const i = Number(a.slice(-1));
  const jambe = a.startsWith('genou') || a.startsWith('pied');
  const avant = jambe ? p.jambes : p.bras;
  if (avant.length !== 2 || !egaux(avant[0], avant[1])) return q;
  const apres = jambe ? q.jambes : q.bras;
  apres[1 - i] = { ...apres[i] };
  return q;
}

export function EditeurPose({ depart, gabarits, onChange, className }: { depart: Pose; gabarits: Partial<Record<Gabarit, Pose>>; onChange: (p: Pose) => void; className?: string }) {
  const { t } = useI18n();
  const uid = 'e' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const aideId = `${uid}-aide`;
  const [h, setH] = useState<Historique>({ passe: [], present: depart, futur: [] });
  const [cadre, setCadre] = useState<Cadre>(() => marge(cadreDe([depart])));
  const [choix, setChoix] = useState<Choix>({ p: depart.personnes.length > 1 ? 1 : 0, a: 'hanche' });
  const [grille, setGrille] = useState(true);
  const [aimant, setAimant] = useState(true);
  const [lier, setLier] = useState(true);
  const [accroche, setAccroche] = useState<Pt | null>(null);
  const [annonce, setAnnonce] = useState('');
  const svg = useRef<SVGSVGElement>(null);
  const glisse = useRef<{ avant: Pose } | null>(null);
  const pose = h.present;

  // La pose de départ change (autre gabarit, autre figure) : on repart de zéro.
  useEffect(() => {
    setH({ passe: [], present: depart, futur: [] });
    setCadre(marge(cadreDe([depart])));
    setChoix({ p: depart.personnes.length > 1 ? 1 : 0, a: 'hanche' });
  }, [depart]);

  const nomRole = (p: Personne) => t(`role_${p.role}` as Cle);
  const nomArt = (a: Articulation) => (/\d$/.test(a) ? t(`art_${a.slice(0, -1)}` as Cle, { n: Number(a.slice(-1)) + 1 }) : t(`art_${a}` as Cle));
  const toutes = useMemo(() => pose.personnes.flatMap((p, i) => articulations(p).map((a) => ({ p: i, a }))), [pose]);

  const valider = (avant: Pose, apres: Pose) => {
    setH((x) => ({ passe: [...x.passe.slice(-49), avant], present: apres, futur: [] }));
    onChange(arrondirPose(apres));
  };
  const remplacer = (pers: Personne, i: number, base = pose): Pose => ({ ...base, personnes: base.personnes.map((q, k) => (k === i ? pers : q)) });
  const annuler = () =>
    setH((x) => {
      if (!x.passe.length) return x;
      const present = x.passe[x.passe.length - 1];
      onChange(arrondirPose(present));
      return { passe: x.passe.slice(0, -1), present, futur: [x.present, ...x.futur] };
    });
  const retablir = () =>
    setH((x) => {
      if (!x.futur.length) return x;
      const [present, ...futur] = x.futur;
      onChange(arrondirPose(present));
      return { passe: [...x.passe, x.present], present, futur };
    });

  const versPoint = (ev: PointerEvent): Pt | null => {
    const m = svg.current?.getScreenCTM();
    if (!m) return null;
    const q = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
    return [q.x, q.y];
  };
  const cible = (pt: Pt, c: Choix): Pt => {
    if (!aimant || !/^(pied|main)/.test(c.a)) return pt;
    return aimanter(pt, accroches(pose, c.p), 5) ?? pt;
  };

  const surAppui = (ev: PointerEvent<SVGSVGElement>) => {
    const pt = versPoint(ev);
    if (!pt) return;
    // L’articulation la plus proche du doigt ou du pointeur, la personne du dessus d’abord à distance égale.
    let mieux: Choix | null = null;
    let d = 9;
    pose.personnes.forEach((p, i) => {
      const pts = placer(p);
      for (const a of articulations(p)) {
        const q = pointDe(pts, a);
        const e = Math.hypot(q[0] - pt[0], q[1] - pt[1]);
        if (e <= d) {
          d = e;
          mieux = { p: i, a };
        }
      }
    });
    if (!mieux) return;
    setChoix(mieux);
    glisse.current = { avant: pose };
    svg.current?.setPointerCapture(ev.pointerId);
    ev.preventDefault();
  };
  const surGlisse = (ev: PointerEvent<SVGSVGElement>) => {
    if (!glisse.current) return;
    const pt = versPoint(ev);
    if (!pt) return;
    const c = cible(pt, choix);
    setAccroche(c !== pt ? c : null);
    setH((x) => ({ ...x, present: remplacer(bouger(x.present.personnes[choix.p], choix.a, c, lier), choix.p, x.present) }));
  };
  const surLache = () => {
    if (!glisse.current) return;
    const { avant } = glisse.current;
    glisse.current = null;
    setAccroche(null);
    if (avant !== pose) valider(avant, pose);
  };

  const surTouche = (ev: KeyboardEvent<SVGSVGElement>) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') {
      ev.preventDefault();
      if (ev.shiftKey) retablir();
      else annuler();
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'y') {
      ev.preventDefault();
      retablir();
      return;
    }
    const pas = ev.shiftKey ? 5 : 1;
    const d: Record<string, Pt> = { ArrowLeft: [-pas, 0], ArrowRight: [pas, 0], ArrowUp: [0, -pas], ArrowDown: [0, pas] };
    if (!d[ev.key]) return;
    ev.preventDefault();
    const pers = pose.personnes[choix.p];
    const q = pointDe(placer(pers), choix.a);
    const apres = remplacer(bouger(pers, choix.a, cible([q[0] + d[ev.key][0], q[1] + d[ev.key][1]], choix), lier), choix.p);
    valider(pose, apres);
    const n = pointDe(placer(apres.personnes[choix.p]), choix.a);
    setAnnonce(t('articulationEn', { nom: `${nomRole(pers)} · ${nomArt(choix.a)}`, x: Math.round(n[0]), y: Math.round(n[1]) }));
  };

  const dessin = useMemo(() => dessiner(pose, { cadre }), [pose, cadre]);
  const [vx, vy, c] = cadre;
  const lignes = [];
  if (grille) for (let k = Math.ceil(vx / 10) * 10; k <= vx + c; k += 10) lignes.push(<path key={`x${k}`} d={`M${k} ${vy}V${vy + c}`} />);
  if (grille) for (let k = Math.ceil(vy / 10) * 10; k <= vy + c; k += 10) lignes.push(<path key={`y${k}`} d={`M${vx} ${k}H${vx + c}`} />);
  const valeurChoix = `${choix.p}|${choix.a}`;

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex min-w-48 flex-1 flex-col gap-1.5">
          <Label htmlFor={`${uid}-art`}>{t('articulation')}</Label>
          <Select
            value={valeurChoix}
            onValueChange={(v) => {
              const [p, a] = v.split('|');
              setChoix({ p: Number(p), a: a as Articulation });
            }}
          >
            <SelectTrigger id={`${uid}-art`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {toutes.map((x) => (
                <SelectItem key={`${x.p}|${x.a}`} value={`${x.p}|${x.a}`}>
                  {`${nomRole(pose.personnes[x.p])}${pose.personnes.filter((q) => q.role === pose.personnes[x.p].role).length > 1 ? ` ${x.p + 1}` : ''} · ${nomArt(x.a)}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-wrap gap-1">
          <Button type="button" variant="outline" size="icon-sm" onClick={annuler} disabled={!h.passe.length} aria-label={t('annuler')}>
            <Undo2 aria-hidden="true" />
          </Button>
          <Button type="button" variant="outline" size="icon-sm" onClick={retablir} disabled={!h.futur.length} aria-label={t('retablir')}>
            <Redo2 aria-hidden="true" />
          </Button>
          <Button type="button" variant="outline" size="icon-sm" onClick={() => valider(pose, miroir(pose, cadre[0] + cadre[2] / 2))} aria-label={t('vueMiroir')}>
            <FlipHorizontal2 aria-hidden="true" />
          </Button>
          <Button type="button" variant="outline" size="icon-sm" aria-pressed={grille} onClick={() => setGrille((g) => !g)} aria-label={t('grille')} className={cn(grille && 'bg-accent')}>
            <Grid3x3 aria-hidden="true" />
          </Button>
          <Button type="button" variant="outline" size="icon-sm" aria-pressed={aimant} onClick={() => setAimant((g) => !g)} aria-label={t('aimantation')} className={cn(aimant && 'bg-accent')}>
            <Magnet aria-hidden="true" />
          </Button>
          <Button type="button" variant="outline" size="icon-sm" aria-pressed={lier} onClick={() => setLier((g) => !g)} aria-label={t('membresLies')} className={cn(lier && 'bg-accent')}>
            <Link2 aria-hidden="true" />
          </Button>
        </div>
      </div>

      <svg
        ref={svg}
        viewBox={`${vx} ${vy} ${c} ${c}`}
        tabIndex={0}
        role="application"
        aria-label={t('zoneDessin', { nom: `${nomRole(pose.personnes[choix.p])} · ${nomArt(choix.a)}` })}
        aria-describedby={aideId}
        className="schema aspect-square w-full max-w-[min(100%,32rem)] touch-none self-center rounded-xl border bg-card outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        onPointerDown={surAppui}
        onPointerMove={surGlisse}
        onPointerUp={surLache}
        onPointerCancel={surLache}
        onKeyDown={surTouche}
      >
        <g stroke="var(--border)" strokeWidth={0.3} aria-hidden="true">
          {lignes}
        </g>
        <g aria-hidden="true" dangerouslySetInnerHTML={{ __html: contenuSvg(dessin, 'deux', uid) }} />
        <g aria-hidden="true">
          {pose.personnes.map((p, i) => {
            const pts = placer(p);
            return articulations(p).map((a) => {
              const q = pointDe(pts, a);
              const actif = choix.p === i && choix.a === a;
              return <circle key={`${i}${a}`} cx={q[0]} cy={q[1]} r={actif ? 2.8 : 1.9} fill={actif ? 'var(--primary)' : 'var(--background)'} stroke="var(--foreground)" strokeWidth={0.6} />;
            });
          })}
          {accroche && <circle cx={accroche[0]} cy={accroche[1]} r={4.5} fill="none" stroke="var(--primary)" strokeWidth={0.8} strokeDasharray="1.5 1.2" />}
        </g>
      </svg>
      <p id={aideId} className="text-sm text-muted-foreground">
        {t('editeurAide')}
      </p>
      <p className="sr-only" aria-live="polite">
        {annonce}
      </p>

      <div className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-3">
        <span className="text-sm font-medium">{t('apercu')}</span>
        <Silhouette pose={pose} style="plein" className="size-6" />
        <Silhouette pose={pose} style="plein" className="size-12" />
        <Silhouette pose={pose} className="size-24" />
        <Button type="button" variant="ghost" size="sm" className="ml-auto" onClick={() => setCadre(marge(cadreDe([pose])))}>
          {t('recadrer')}
        </Button>
      </div>
      {Object.keys(gabarits).length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">{t('repartirDe')}</span>
          {(Object.keys(GABARITS) as Gabarit[])
            .filter((g) => gabarits[g])
            .map((g) => (
              <Button key={g} type="button" variant="outline" size="sm" onClick={() => valider(pose, gabarits[g]!)}>
                {t(`gabarit_${g}` as Cle)}
              </Button>
            ))}
        </div>
      )}
    </div>
  );
}
