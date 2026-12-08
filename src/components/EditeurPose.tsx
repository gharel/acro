// Éditeur de silhouettes (spec 006) : on part d’un gabarit, on déplace bassin, épaules, tête, genoux, pieds, coudes et
// mains au doigt, à la souris ou au clavier ; les longueurs des segments sont gardées (cinématique), un pied ou une
// main s’aimante sur un point de l’autre personne ; annuler, rétablir, grille, miroir, aperçu à petite taille.
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import {
  ArrowLeftRight,
  BringToFront,
  ChevronDown,
  ChevronUp,
  FlipHorizontal2,
  Plus,
  SendToBack,
  Trash2,
  Grid3x3,
  Link2,
  Magnet,
  PersonStanding,
  Redo2,
  Rotate3d,
  RotateCcw,
  RotateCw,
  Undo2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Silhouette } from "@/components/Silhouette";
import { useI18n } from "@/i18n";
import type { Cle } from "@/i18n/fr";
import {
  cadre as cadreDe,
  contenuSvg,
  dessiner,
  type Cadre,
} from "@/lib/corps";
import {
  accroches,
  aimanter,
  arrondirPose,
  articulations,
  deplacer,
  miroir,
  PARTIE_COUCHE,
  placer,
  poseDebout,
  pointDe,
  type Articulation,
  type Couche,
  type Personne,
  type Pose,
  type Pt,
} from "@/lib/pose";
import { borner, horsLimites, type Jointure } from "@/lib/limites";
import {
  contient,
  deplacerObjet,
  formesObjet,
  nouvelObjet,
  poignee,
  redimensionner,
  tournerObjet,
  TYPES_OBJET,
  VUES,
  type Objet,
  type TypeObjet,
  type Vue,
} from "@/lib/objets";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  changerVue,
  compacterCalques,
  developperCalques,
  monterPartie,
  monterPersonne,
  personneDe,
  pivoter,
  tournerPersonne,
} from "@/lib/retouche";
import { cn } from "@/lib/utils";

/** Gabarits de départ : poses de la bibliothèque, chacune représentative d’une famille. */
export const GABARITS = {
  allongee: "fig-front-bird",
  debout: "fig-thigh-stand",
  sol: "fig-partner-boat",
  seul: "forme-straight-layout",
} as const;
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
const egaux = (x?: { a: number; b: number }, y?: { a: number; b: number }) =>
  !!x && !!y && Math.abs(x.a - y.a) < 0.01 && Math.abs(x.b - y.b) < 0.01;

/** Déplace une articulation ; des membres jumeaux (vue de profil, mêmes angles) bougent ensemble si « lier » est actif. */
function bouger(
  p: Personne,
  a: Articulation,
  vers: Pt,
  lier: boolean,
  pivot: boolean,
): Personne {
  // Amplitudes (spec 035) : les articulations que le geste change restent dans leurs bornes.
  const q = borner(p, pivot ? pivoter(p, a, vers) : deplacer(p, a, vers));
  if (!lier || p.face || !/\d$/.test(a)) return q;
  const i = Number(a.slice(-1));
  const jambe = a.startsWith("genou") || a.startsWith("pied");
  const avant = jambe ? p.jambes : p.bras;
  if (avant.length !== 2 || !egaux(avant[0], avant[1])) return q;
  const apres = jambe ? q.jambes : q.bras;
  apres[1 - i] = { ...apres[i] };
  return q;
}

export function EditeurPose({
  depart,
  gabarits,
  onChange,
  className,
}: {
  depart: Pose;
  gabarits: Partial<Record<Gabarit, Pose>>;
  onChange: (p: Pose) => void;
  className?: string;
}) {
  const { t } = useI18n();
  const uid = "e" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const aideId = `${uid}-aide`;
  const [h, setH] = useState<Historique>({
    passe: [],
    present: depart,
    futur: [],
  });
  const [cadre, setCadre] = useState<Cadre>(() => marge(cadreDe([depart])));
  const [choix, setChoix] = useState<Choix>({
    p: depart.personnes.length > 1 ? 1 : 0,
    a: "hanche",
  });
  const [grille, setGrille] = useState(true);
  const [aimant, setAimant] = useState(true);
  const [lier, setLier] = useState(true);
  // Spec 035 : chaque segment tourne autour de son articulation ; sinon un pied ou une main va au point visé (spec 006).
  const [pivot, setPivot] = useState(true);
  const [accroche, setAccroche] = useState<Pt | null>(null);
  const [annonce, setAnnonce] = useState("");
  const svg = useRef<SVGSVGElement>(null);
  const glisse = useRef<{
    avant: Pose;
    objet?: { i: number; o: Objet; depart: Pt; taille: boolean };
  } | null>(null);
  // Équipement choisi (spec 036) : les flèches, R et Suppr agissent sur lui plutôt que sur une articulation.
  const [objet, setObjet] = useState<number | null>(null);
  const pose = h.present;

  // La pose de départ change (autre gabarit, autre figure) : on repart de zéro.
  useEffect(() => {
    setH({ passe: [], present: depart, futur: [] });
    setCadre(marge(cadreDe([depart])));
    setChoix({ p: depart.personnes.length > 1 ? 1 : 0, a: "hanche" });
    setObjet(null);
  }, [depart]);

  const nomRole = (p: Personne) => t(`role_${p.role}` as Cle);
  const nomArt = (a: Articulation) =>
    /\d$/.test(a)
      ? t(`art_${a.slice(0, -1)}` as Cle, { n: Number(a.slice(-1)) + 1 })
      : t(`art_${a}` as Cle);
  const toutes = useMemo(
    () =>
      pose.personnes.flatMap((p, i) =>
        articulations(p).map((a) => ({ p: i, a })),
      ),
    [pose],
  );

  const valider = (avant: Pose, apres: Pose) => {
    setH((x) => ({
      passe: [...x.passe.slice(-49), avant],
      present: apres,
      futur: [],
    }));
    onChange(arrondirPose(apres));
  };
  const remplacer = (pers: Personne, i: number, base = pose): Pose => ({
    ...base,
    personnes: base.personnes.map((q, k) => (k === i ? pers : q)),
  });
  const annuler = () =>
    setH((x) => {
      if (!x.passe.length) return x;
      const present = x.passe[x.passe.length - 1];
      onChange(arrondirPose(present));
      return {
        passe: x.passe.slice(0, -1),
        present,
        futur: [x.present, ...x.futur],
      };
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
    if (!aimant || pivot || !/^(pied|main)/.test(c.a)) return pt;
    return aimanter(pt, accroches(pose, c.p), 5) ?? pt;
  };

  const surAppui = (ev: PointerEvent<SVGSVGElement>) => {
    const pt = versPoint(ev);
    if (!pt) return;
    // L’articulation la plus proche du doigt ou du pointeur, la personne du dessus d’abord à distance égale.
    let mieux: Choix | null = null;
    let d = 9;
    // Du dessous vers le dessus : à distance égale, la personne dessinée au-dessus l’emporte.
    const ordre = developperCalques(pose).filter(
      (x): x is number => typeof x === "number",
    );
    ordre.forEach((i) => {
      const p = pose.personnes[i];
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
    if (!mieux) {
      // Pas d’articulation sous le doigt : la poignée de l’équipement choisi, puis l’équipement du dessus.
      const objets = pose.objets ?? [];
      const sel = objet !== null ? objets[objet] : undefined;
      let i = -1;
      let taille = false;
      if (
        sel &&
        Math.hypot(poignee(sel)[0] - pt[0], poignee(sel)[1] - pt[1]) <= 5
      ) {
        i = objet!;
        taille = true;
      } else {
        const ordre = objets
          .map((o, n) => ({ o, n }))
          .sort(
            (x, y) => Number(x.o.devant ?? false) - Number(y.o.devant ?? false),
          );
        for (const { o, n } of ordre) if (contient(o, pt)) i = n;
      }
      if (i < 0) {
        setObjet(null);
        return;
      }
      setObjet(i);
      glisse.current = {
        avant: pose,
        objet: { i, o: objets[i], depart: pt, taille },
      };
      svg.current?.setPointerCapture(ev.pointerId);
      ev.preventDefault();
      return;
    }
    setChoix(mieux);
    setObjet(null);
    glisse.current = { avant: pose };
    svg.current?.setPointerCapture(ev.pointerId);
    ev.preventDefault();
  };
  const surGlisse = (ev: PointerEvent<SVGSVGElement>) => {
    if (!glisse.current) return;
    const pt = versPoint(ev);
    if (!pt) return;
    const g = glisse.current.objet;
    if (g) {
      const o = g.taille
        ? redimensionner(g.o, pt)
        : deplacerObjet(g.o, pt[0] - g.depart[0], pt[1] - g.depart[1]);
      setH((x) => ({ ...x, present: avecObjet(x.present, g.i, o) }));
      return;
    }
    const c = cible(pt, choix);
    setAccroche(c !== pt ? c : null);
    setH((x) => ({
      ...x,
      present: remplacer(
        bouger(x.present.personnes[choix.p], choix.a, c, lier, pivot),
        choix.p,
        x.present,
      ),
    }));
  };
  const surLache = () => {
    if (!glisse.current) return;
    const { avant } = glisse.current;
    glisse.current = null;
    setAccroche(null);
    if (avant !== pose) valider(avant, pose);
  };

  const surTouche = (ev: KeyboardEvent<SVGSVGElement>) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "z") {
      ev.preventDefault();
      if (ev.shiftKey) retablir();
      else annuler();
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "y") {
      ev.preventDefault();
      retablir();
      return;
    }
    if (
      ev.key.toLowerCase() === "r" &&
      !ev.ctrlKey &&
      !ev.metaKey &&
      !ev.altKey
    ) {
      ev.preventDefault();
      tourner(ev.shiftKey ? -15 : 15);
      return;
    }
    const pas = ev.shiftKey ? 5 : 1;
    const d: Record<string, Pt> = {
      ArrowLeft: [-pas, 0],
      ArrowRight: [pas, 0],
      ArrowUp: [0, -pas],
      ArrowDown: [0, pas],
    };
    const sel = objet !== null ? pose.objets?.[objet] : undefined;
    if (sel && (ev.key === "Delete" || ev.key === "Backspace")) {
      ev.preventDefault();
      retirerObjet(objet!);
      return;
    }
    if (sel && ev.key === "Escape") {
      setObjet(null);
      return;
    }
    if (!d[ev.key]) return;
    ev.preventDefault();
    if (sel) {
      valider(
        pose,
        avecObjet(pose, objet!, deplacerObjet(sel, d[ev.key][0], d[ev.key][1])),
      );
      return;
    }
    const pers = pose.personnes[choix.p];
    const q = pointDe(placer(pers), choix.a);
    const apres = remplacer(
      bouger(
        pers,
        choix.a,
        cible([q[0] + d[ev.key][0], q[1] + d[ev.key][1]], choix),
        lier,
        pivot,
      ),
      choix.p,
    );
    valider(pose, apres);
    const n = pointDe(placer(apres.personnes[choix.p]), choix.a);
    setAnnonce(
      t("articulationEn", {
        nom: `${nomRole(pers)} · ${nomArt(choix.a)}`,
        x: Math.round(n[0]),
        y: Math.round(n[1]),
      }),
    );
  };

  const retournerTete = () => {
    const p = pose.personnes[choix.p];
    const q: Personne = { ...p };
    if (p.regard === -1) delete q.regard;
    else q.regard = -1;
    valider(pose, remplacer(q, choix.p));
  };
  const tourner = (degres: number) => {
    const sel = objet !== null ? pose.objets?.[objet] : undefined;
    if (sel) valider(pose, avecObjet(pose, objet!, tournerObjet(sel, degres)));
    else
      valider(
        pose,
        remplacer(tournerPersonne(pose.personnes[choix.p], degres), choix.p),
      );
  };
  const vue: Vue = pose.vue ?? "profil";
  const choisirVue = (v: Vue) => {
    if (v === vue) return;
    const apres = changerVue(pose, v);
    valider(pose, apres);
    setCadre(marge(cadreDe([apres])));
  };
  const ajouterObjet = (type: TypeObjet) => {
    const objets = [
      ...(pose.objets ?? []),
      nouvelObjet(type, vue, cadre, pose.sol),
    ];
    valider(pose, { ...pose, objets });
    setObjet(objets.length - 1);
  };
  const retirerObjet = (i: number) => {
    const objets = (pose.objets ?? []).filter((_, n) => n !== i);
    const apres: Pose = { ...pose, objets };
    if (!objets.length) delete apres.objets;
    valider(pose, apres);
    setObjet(null);
  };
  const changerCalques = (complet: Couche[]) => {
    const couches = compacterCalques(pose, complet);
    const reste: Pose = { ...pose };
    delete reste.couches;
    valider(pose, couches ? { ...reste, couches } : reste);
  };

  const dessin = useMemo(() => dessiner(pose, { cadre }), [pose, cadre]);
  const [vx, vy, c] = cadre;
  const lignes = [];
  if (grille)
    for (let k = Math.ceil(vx / 10) * 10; k <= vx + c; k += 10)
      lignes.push(<path key={`x${k}`} d={`M${k} ${vy}V${vy + c}`} />);
  if (grille)
    for (let k = Math.ceil(vy / 10) * 10; k <= vy + c; k += 10)
      lignes.push(<path key={`y${k}`} d={`M${vx} ${k}H${vx + c}`} />);
  const valeurChoix = `${choix.p}|${choix.a}`;

  return (
    // Téléphone : outils, dessin, puis le reste ; ordinateur : le dessin à gauche, toujours visible, les réglages à droite.
    <div className={cn("grid items-start gap-3 lg:grid-cols-2 lg:gap-x-6", className)}>
      <div className="flex flex-col gap-3 lg:col-start-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium" id={`${uid}-vue`}>
          {t("vueSchema")}
        </span>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={vue}
          onValueChange={(v) => v && choisirVue(v as Vue)}
          aria-labelledby={`${uid}-vue`}
        >
          {VUES.map((v) => (
            <ToggleGroupItem key={v} value={v} className="px-3">
              {t(`vue_${v}` as Cle)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex min-w-48 flex-1 flex-col gap-1.5">
          <Label htmlFor={`${uid}-art`}>{t("articulation")}</Label>
          <Select
            value={valeurChoix}
            onValueChange={(v) => {
              const [p, a] = v.split("|");
              setChoix({ p: Number(p), a: a as Articulation });
            }}
          >
            <SelectTrigger id={`${uid}-art`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {toutes.map((x) => (
                <SelectItem key={`${x.p}|${x.a}`} value={`${x.p}|${x.a}`}>
                  {`${nomRole(pose.personnes[x.p])}${pose.personnes.filter((q) => q.role === pose.personnes[x.p].role).length > 1 ? ` ${x.p + 1}` : ""} · ${nomArt(x.a)}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-wrap gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={annuler}
            disabled={!h.passe.length}
            aria-label={t("annuler")}
          >
            <Undo2 aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={retablir}
            disabled={!h.futur.length}
            aria-label={t("retablir")}
          >
            <Redo2 aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => valider(pose, miroir(pose, cadre[0] + cadre[2] / 2))}
            aria-label={t("vueMiroir")}
          >
            <FlipHorizontal2 aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-pressed={grille}
            onClick={() => setGrille((g) => !g)}
            aria-label={t("grille")}
            className={cn(grille && "bg-accent")}
          >
            <Grid3x3 aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-pressed={aimant}
            onClick={() => setAimant((g) => !g)}
            aria-label={t("aimantation")}
            className={cn(aimant && "bg-accent")}
          >
            <Magnet aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-pressed={lier}
            onClick={() => setLier((g) => !g)}
            aria-label={t("membresLies")}
            className={cn(lier && "bg-accent")}
          >
            <Link2 aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-pressed={pivot}
            onClick={() => setPivot((g) => !g)}
            aria-label={t("modePivoter")}
            className={cn(pivot && "bg-accent")}
          >
            <Rotate3d aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-pressed={pose.personnes[choix.p]?.regard === -1}
            disabled={!!pose.personnes[choix.p]?.face}
            onClick={retournerTete}
            aria-label={t("teteTournee")}
            className={cn(
              pose.personnes[choix.p]?.regard === -1 && "bg-accent",
            )}
          >
            <ArrowLeftRight aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => tourner(-15)}
            aria-label={t("tournerGauche")}
          >
            <RotateCcw aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => tourner(15)}
            aria-label={t("tournerDroite")}
          >
            <RotateCw aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => valider(pose, poseDebout(pose))}
          >
            <PersonStanding aria-hidden="true" />
            {t("defaut")}
          </Button>
        </div>
      </div>
      </div>

      <div className="flex flex-col gap-3 lg:sticky lg:top-20 lg:col-start-1 lg:row-span-2 lg:row-start-1">
      <svg
        ref={svg}
        viewBox={`${vx} ${vy} ${c} ${c}`}
        tabIndex={0}
        role="application"
        aria-label={t("zoneDessin", {
          nom: `${nomRole(pose.personnes[choix.p])} · ${nomArt(choix.a)}`,
        })}
        aria-describedby={aideId}
        className="schema aspect-square w-full touch-none rounded-xl border bg-card outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        onPointerDown={surAppui}
        onPointerMove={surGlisse}
        onPointerUp={surLache}
        onPointerCancel={surLache}
        onKeyDown={surTouche}
      >
        <g stroke="var(--border)" strokeWidth={0.3} aria-hidden="true">
          {lignes}
        </g>
        <g
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: contenuSvg(dessin, "deux", uid) }}
        />
        <g aria-hidden="true">
          {pose.personnes.map((p, i) => {
            const pts = placer(p);
            const hors = new Set(horsLimites(p).map((h) => BOUT[h.j]));
            return articulations(p).map((a) => {
              const q = pointDe(pts, a);
              const actif = choix.p === i && choix.a === a;
              const rouge = hors.has(a);
              return (
                <circle
                  key={`${i}${a}`}
                  cx={q[0]}
                  cy={q[1]}
                  r={actif ? 2.8 : 1.9}
                  fill={actif ? "var(--primary)" : "var(--background)"}
                  stroke={rouge ? "var(--destructive)" : "var(--foreground)"}
                  strokeWidth={rouge ? 1.1 : 0.6}
                />
              );
            });
          })}
          {objet !== null && pose.objets?.[objet] && (
            <>
              {formesObjet(pose.objets[objet], vue).map((d, n) => (
                <path
                  key={n}
                  d={d}
                  fill="none"
                  stroke="var(--primary)"
                  strokeWidth={0.7}
                  strokeDasharray="1.6 1.2"
                />
              ))}
              <circle
                cx={poignee(pose.objets[objet])[0]}
                cy={poignee(pose.objets[objet])[1]}
                r={2.6}
                fill="var(--primary)"
                stroke="var(--background)"
                strokeWidth={0.6}
              />
            </>
          )}
          {accroche && (
            <circle
              cx={accroche[0]}
              cy={accroche[1]}
              r={4.5}
              fill="none"
              stroke="var(--primary)"
              strokeWidth={0.8}
              strokeDasharray="1.5 1.2"
            />
          )}
        </g>
      </svg>
      <p id={aideId} className="text-sm text-muted-foreground">
        {t(pivot ? "editeurAidePivot" : "editeurAide")}
      </p>
      <p className="sr-only" aria-live="polite">
        {annonce}
      </p>
      <HorsAmplitude pose={pose} />
      </div>

      <div className="flex flex-col gap-3 lg:col-start-2">
      <Calques
        pose={pose}
        choisie={choix.p}
        onChoisir={(x) => (setChoix(x), setObjet(null))}
        onChange={changerCalques}
      />
      <Equipements
        pose={pose}
        choisi={objet}
        onChoisir={setObjet}
        onAjouter={ajouterObjet}
        onRetirer={retirerObjet}
        onDevant={(i) => {
          const o = pose.objets![i];
          const q: Objet = { ...o };
          if (o.devant) delete q.devant;
          else q.devant = true;
          valider(pose, avecObjet(pose, i, q));
        }}
      />

      <div className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-3">
        <span className="text-sm font-medium">{t("apercu")}</span>
        <Silhouette pose={pose} style="plein" className="size-6" />
        <Silhouette pose={pose} style="plein" className="size-12" />
        <Silhouette pose={pose} className="size-24" />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-auto"
          onClick={() => setCadre(marge(cadreDe([pose])))}
        >
          {t("recadrer")}
        </Button>
      </div>
      {Object.keys(gabarits).length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">
            {t("repartirDe")}
          </span>
          {(Object.keys(GABARITS) as Gabarit[])
            .filter((g) => gabarits[g])
            .map((g) => (
              <Button
                key={g}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => valider(pose, gabarits[g]!)}
              >
                {t(`gabarit_${g}` as Cle)}
              </Button>
            ))}
        </div>
      )}
      </div>
    </div>
  );
}

const avecObjet = (pose: Pose, i: number, o: Objet): Pose => ({
  ...pose,
  objets: (pose.objets ?? []).map((x, n) => (n === i ? o : x)),
});

/** Équipements (spec 036) : ajouter, choisir, passer devant ou derrière les personnes, retirer. */
function Equipements({
  pose,
  choisi,
  onChoisir,
  onAjouter,
  onRetirer,
  onDevant,
}: {
  pose: Pose;
  choisi: number | null;
  onChoisir: (i: number) => void;
  onAjouter: (t: TypeObjet) => void;
  onRetirer: (i: number) => void;
  onDevant: (i: number) => void;
}) {
  const { t } = useI18n();
  const uid = "q" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const objets = pose.objets ?? [];
  return (
    <section
      className="rounded-xl border bg-card p-3"
      aria-labelledby={`${uid}-titre`}
    >
      <h3 id={`${uid}-titre`} className="text-sm font-medium">
        {t("equipements")}
      </h3>
      <p className="mt-0.5 text-sm text-muted-foreground">
        {t("equipementsAide")}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {TYPES_OBJET.map((type) => (
          <Button
            key={type}
            type="button"
            variant="outline"
            size="sm"
            disabled={objets.length >= 12}
            onClick={() => onAjouter(type)}
          >
            <Plus aria-hidden="true" />
            {t(`objet_${type}` as Cle)}
          </Button>
        ))}
      </div>
      {objets.length > 0 && (
        <ul className="mt-2">
          {objets.map((o, i) => {
            const nom = `${t(`objet_${o.type}` as Cle)}${objets.filter((x) => x.type === o.type).length > 1 ? ` ${objets.slice(0, i + 1).filter((x) => x.type === o.type).length}` : ""}`;
            return (
              <li key={i} className="flex items-center gap-1">
                <button
                  type="button"
                  aria-current={choisi === i || undefined}
                  className={cn(
                    "cible min-w-0 flex-1 truncate rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent",
                    choisi === i && "font-medium",
                  )}
                  onClick={() => onChoisir(i)}
                >
                  {nom}
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-pressed={!!o.devant}
                  onClick={() => onDevant(i)}
                  aria-label={t("objetDevant", { nom })}
                >
                  {o.devant ? (
                    <BringToFront aria-hidden="true" />
                  ) : (
                    <SendToBack aria-hidden="true" />
                  )}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onRetirer(i)}
                  aria-label={t("objetRetirer", { nom })}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** Articulation à choisir quand on touche une ligne des calques. */
function articulationDe(c: Couche): Articulation {
  if (typeof c === "number") return "hanche";
  const partie = PARTIE_COUCHE.exec(c)![1];
  if (partie === "tete") return "tete";
  return `${partie.startsWith("bras") ? "main" : "pied"}${Number(partie.slice(-1)) as 0 | 1}`;
}

function LigneCalque({
  nom,
  role,
  actif,
  onToucher,
  haut,
  bas,
}: {
  nom: string;
  role: Personne["role"];
  actif: boolean;
  onToucher: () => void;
  haut: (() => void) | null;
  bas: (() => void) | null;
}) {
  const { t } = useI18n();
  return (
    <li className="flex items-center gap-1">
      <button
        type="button"
        aria-current={actif || undefined}
        className={cn(
          "cible flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent",
          actif && "font-medium",
        )}
        onClick={onToucher}
      >
        <span
          className={cn(
            "size-3 shrink-0 rounded-[3px]",
            role === "voltige"
              ? "bg-[var(--schema-voltige)]"
              : "bg-[var(--schema-base)]",
          )}
          aria-hidden="true"
        />
        <span className="truncate">{nom}</span>
      </button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={!haut}
        onClick={haut ?? undefined}
        aria-label={t("monterCalque", { nom })}
      >
        <ChevronUp aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={!bas}
        onClick={bas ?? undefined}
        aria-label={t("descendreCalque", { nom })}
      >
        <ChevronDown aria-hidden="true" />
      </Button>
    </li>
  );
}

/** Calques (spec 035) : personnes et parties, du dessus vers le dessous, à monter ou descendre. */
function Calques({
  pose,
  choisie,
  onChoisir,
  onChange,
}: {
  pose: Pose;
  choisie: number;
  onChoisir: (c: Choix) => void;
  onChange: (complet: Couche[]) => void;
}) {
  const { t } = useI18n();
  const uid = "c" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const complet = developperCalques(pose);
  const personnes = complet.filter((c): c is number => typeof c === "number");
  const nomPersonne = (i: number) => {
    const p = pose.personnes[i];
    const memes = pose.personnes.filter((q) => q.role === p.role);
    return `${t(`role_${p.role}` as Cle)}${memes.length > 1 ? ` ${pose.personnes.slice(0, i + 1).filter((q) => q.role === p.role).length}` : ""}`;
  };
  const nomPartie = (c: Couche) => {
    if (typeof c === "number") return t("calque_corps");
    const partie = PARTIE_COUCHE.exec(c)![1];
    return partie === "tete"
      ? t("calque_tete")
      : t(`calque_${partie.slice(0, -1)}` as Cle, {
          n: Number(partie.slice(-1)) + 1,
        });
  };
  return (
    <section
      className="rounded-xl border bg-card p-3"
      aria-labelledby={`${uid}-titre`}
    >
      <h3 id={`${uid}-titre`} className="text-sm font-medium">
        {t("calques")}
      </h3>
      <p className="mt-0.5 text-sm text-muted-foreground">{t("calquesAide")}</p>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        {pose.personnes.length > 1 && (
          <div>
            <h4 className="text-xs font-medium text-muted-foreground">
              {t("calquesPersonnes")}
            </h4>
            <ul className="mt-1">
              {[...personnes].reverse().map((i) => {
                const rang = personnes.indexOf(i);
                return (
                  <LigneCalque
                    key={i}
                    nom={nomPersonne(i)}
                    role={pose.personnes[i].role}
                    actif={i === choisie}
                    onToucher={() => onChoisir({ p: i, a: "hanche" })}
                    haut={
                      rang < personnes.length - 1
                        ? () => onChange(monterPersonne(complet, i, 1))
                        : null
                    }
                    bas={
                      rang > 0
                        ? () => onChange(monterPersonne(complet, i, -1))
                        : null
                    }
                  />
                );
              })}
            </ul>
          </div>
        )}
        <div>
          <h4 className="text-xs font-medium text-muted-foreground">
            {t("calquesParties")}
          </h4>
          <ul className="mt-1">
            {complet
              .map((c, n) => ({ c, n }))
              .reverse()
              .map(({ c, n }) => {
                const qui = personneDe(c);
                return (
                  <LigneCalque
                    key={String(c)}
                    nom={`${nomPersonne(qui)} · ${nomPartie(c)}`}
                    role={pose.personnes[qui].role}
                    actif={qui === choisie}
                    onToucher={() =>
                      onChoisir({ p: qui, a: articulationDe(c) })
                    }
                    haut={
                      n < complet.length - 1
                        ? () => onChange(monterPartie(complet, n, 1))
                        : null
                    }
                    bas={
                      n > 0
                        ? () => onChange(monterPartie(complet, n, -1))
                        : null
                    }
                  />
                );
              })}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** Articulation de l’éditeur placée au bout du segment que mesure chaque jointure (marquée en rouge hors amplitude). */
const BOUT: Record<Jointure, Articulation> = {
  hanche0: "genou0",
  hanche1: "genou1",
  genou0: "pied0",
  genou1: "pied1",
  cheville0: "orteils0",
  cheville1: "orteils1",
  epaule0: "coude0",
  epaule1: "coude1",
  coude0: "main0",
  coude1: "main1",
  poignet0: "doigts0",
  poignet1: "doigts1",
  cou: "tete",
};

/** Articulations au-delà de leur amplitude (pose reçue ainsi : l’éditeur n’y en crée pas). */
function HorsAmplitude({ pose }: { pose: Pose }) {
  const { t, langue } = useI18n();
  const liste = pose.personnes.flatMap((p) =>
    horsLimites(p).map((h) => {
      const nom = /\d$/.test(h.j)
        ? t(`jointure_${h.j.slice(0, -1)}` as Cle, {
            n: Number(h.j.slice(-1)) + 1,
          })
        : t(`jointure_${h.j}` as Cle);
      return `${t(`role_${p.role}` as Cle)} · ${nom} (${h.angle}°)`;
    }),
  );
  if (!liste.length) return null;
  return (
    <p className="text-sm text-destructive">
      {t("horsAmplitude")}
      {langue === "fr" ? " : " : ": "}
      {liste.join(", ")}
    </p>
  );
}
