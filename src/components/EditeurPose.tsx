// Éditeur de silhouettes (spec 006, retouche spec 035, interface commune des éditeurs de schémas du 8 décembre 2026) :
// on part d’un gabarit ou du schéma d’une figure et on fait pivoter les membres au doigt, à la souris ou au clavier ;
// les longueurs restent justes, les articulations restent dans leur amplitude et le disent. Barre du haut (Défaire,
// Refaire, vue, Défaut, Recadrer), dessin et ligne d’état, onglets Personne, Calques, Équipements et Options, puis la
// barre d’actions de l’écran qui ouvre l’éditeur (Enregistrer, Annuler…).
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  Armchair,
  BringToFront,
  ChevronDown,
  ChevronUp,
  FlipHorizontal2,
  Layers,
  PersonStanding,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Scan,
  SendToBack,
  SlidersHorizontal,
  Trash2,
  Undo2,
  User,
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
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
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
  dist,
  miroir,
  PARTIE_COUCHE,
  placer,
  poseDebout,
  pointDe,
  type Articulation,
  type Couche,
  type Personne,
  type Points,
  type Pose,
  type Pt,
} from "@/lib/pose";
import {
  angleDe,
  bornerDetail,
  horsLimites,
  ramenerDansAmplitude,
  type Butee,
  type Jointure,
} from "@/lib/limites";
import {
  asymetrique,
  contient,
  deplacerObjet,
  formesObjet,
  nouvelObjet,
  poignee,
  redimensionner,
  retournerObjet,
  tournerObjet,
  TYPES_OBJET,
  VUES,
  type Objet,
  type TypeObjet,
  type Vue,
} from "@/lib/objets";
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
type Onglet = "personne" | "calques" | "equipements" | "options";
interface Glisse {
  avant: Pose;
  /** Dernière pose du glisser : les mouvements peuvent arriver plus vite que l’affichage. */
  apres?: Pose;
  choix?: Choix;
  /** Écart entre le doigt et le point saisi, gardé pendant tout le glisser (le point ne saute pas sous le doigt). */
  decalage: Pt;
  objet?: { i: number; o: Objet; depart: Pt; taille: boolean };
}
interface ButeeVue extends Butee {
  p: number;
}

/** Rayon de toucher autour d’une articulation ou d’une poignée, en pixels d’écran. */
const TOLERANCE_PX = 22;
/** Boutons à libellé long : le texte passe à la ligne plutôt que de déborder à 320 px. */
const LONG =
  "h-auto min-h-8 max-w-full whitespace-normal py-1.5 text-left pointer-coarse:h-auto pointer-coarse:min-h-11";

const marge = (c: Cadre): Cadre => [c[0] - 18, c[1] - 18, c[2] + 36];
const egaux = (x?: { a: number; b: number }, y?: { a: number; b: number }) =>
  !!x && !!y && Math.abs(x.a - y.a) < 0.01 && Math.abs(x.b - y.b) < 0.01;

/**
 * Déplace une articulation ; des membres jumeaux (vue de profil, mêmes angles) bougent ensemble si « lier » est actif.
 * Rend aussi les butées : les jointures que les amplitudes ont arrêtées.
 */
function bouger(
  p: Personne,
  a: Articulation,
  vers: Pt,
  lier: boolean,
  pivot: boolean,
): { personne: Personne; butees: Butee[] } {
  // Amplitudes (spec 035) : les articulations que le geste change restent dans leurs bornes.
  const r = bornerDetail(p, pivot ? pivoter(p, a, vers) : deplacer(p, a, vers));
  const q = r.personne;
  if (!lier || p.face || !/\d$/.test(a)) return r;
  const i = Number(a.slice(-1));
  const jambe = a.startsWith("genou") || a.startsWith("pied");
  const avant = jambe ? p.jambes : p.bras;
  if (avant.length !== 2 || !egaux(avant[0], avant[1])) return r;
  const apres = jambe ? q.jambes : q.bras;
  apres[1 - i] = { ...apres[i] };
  return r;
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
/** Jointure dont l’angle change quand on fait glisser une articulation : celle que la ligne d’état mesure. */
const MESURE = Object.fromEntries(
  Object.entries(BOUT).map(([j, a]) => [a, j]),
) as Partial<Record<Articulation, Jointure>>;

/** Point du dessin où se trouve une jointure (halo d’une butée). */
function lieuJointure(pts: Points, j: Jointure): Pt {
  const i = Number(j.slice(-1));
  if (j === "cou") return pts.epaules;
  if (j.startsWith("hanche")) return pts.hanches[i];
  if (j.startsWith("genou")) return pts.genoux[i];
  if (j.startsWith("cheville")) return pts.pieds[i];
  if (j.startsWith("epaule")) return pts.epaulesMembres[i];
  if (j.startsWith("coude")) return pts.coudes[i];
  return pts.mains[i];
}

/** Calque qui porte une articulation : la jambe, le bras, la tête ou le corps de la personne. */
function coucheDe(a: Articulation, p: number): Couche {
  if (a === "tete") return `tete:${p}`;
  const m = /^(genou|pied|orteils|coude|main|doigts)([01])$/.exec(a);
  if (!m) return p;
  const membre = /^(genou|pied|orteils)$/.test(m[1]) ? "jambe" : "bras";
  return `${membre}${m[2] as "0" | "1"}:${p}`;
}

/** Articulation à choisir quand on touche une ligne des calques. */
function articulationDe(c: Couche): Articulation {
  if (typeof c === "number") return "hanche";
  const partie = PARTIE_COUCHE.exec(c)![1];
  if (partie === "tete") return "tete";
  return `${partie.startsWith("bras") ? "main" : "pied"}${Number(partie.slice(-1)) as 0 | 1}`;
}

const avecObjet = (pose: Pose, i: number, o: Objet): Pose => ({
  ...pose,
  objets: (pose.objets ?? []).map((x, n) => (n === i ? o : x)),
});

/** Requête média suivie (pointeur grossier : le doigt). */
function useMedia(requete: string): boolean {
  return useSyncExternalStore(
    (rappel) => {
      if (typeof matchMedia !== "function") return () => {};
      const m = matchMedia(requete);
      m.addEventListener("change", rappel);
      return () => m.removeEventListener("change", rappel);
    },
    () => typeof matchMedia === "function" && matchMedia(requete).matches,
    () => false,
  );
}

const media = (requete: string) =>
  typeof matchMedia === "function" && matchMedia(requete).matches;

export function EditeurPose({
  depart,
  gabarits,
  onChange,
  actions,
  focusAuDebut = false,
  className,
}: {
  depart: Pose;
  gabarits: Partial<Record<Gabarit, Pose>>;
  onChange: (p: Pose) => void;
  /** Barre d’actions de l’écran (Enregistrer, Annuler…), fixée en bas de l’éditeur. */
  actions?: ReactNode;
  /** À l’ouverture : défilement jusqu’à l’éditeur et focus sur le dessin. */
  focusAuDebut?: boolean;
  className?: string;
}) {
  const { t, langue } = useI18n();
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
  // Équipement choisi (spec 036) : les flèches, R et Suppr agissent sur lui plutôt que sur une articulation.
  const [objet, setObjet] = useState<number | null>(null);
  const [onglet, setOnglet] = useState<Onglet>("personne");
  const [butee, setButee] = useState<ButeeVue | null>(null);
  const [largeur, setLargeur] = useState(0);
  const svg = useRef<SVGSVGElement>(null);
  const racine = useRef<HTMLDivElement>(null);
  const listeOnglets = useRef<HTMLDivElement>(null);
  const glisse = useRef<Glisse | null>(null);
  const derniereButee = useRef("");
  const grossier = useMedia("(pointer: coarse)");
  const pose = h.present;
  const objets = useMemo(() => pose.objets ?? [], [pose]);

  // La pose de départ change (autre gabarit, autre figure) : on repart de zéro.
  useEffect(() => {
    setH({ passe: [], present: depart, futur: [] });
    setCadre(marge(cadreDe([depart])));
    setChoix({ p: depart.personnes.length > 1 ? 1 : 0, a: "hanche" });
    setObjet(null);
    setButee(null);
  }, [depart]);

  // Taille du dessin à l’écran : les points et les poignées gardent une taille minimale en pixels.
  useEffect(() => {
    const el = svg.current;
    if (!el || typeof ResizeObserver !== "function") return;
    const o = new ResizeObserver((e) => setLargeur(e[0].contentRect.width));
    o.observe(el);
    return () => o.disconnect();
  }, []);

  // Le message de butée et le halo s’effacent peu après le dernier geste arrêté.
  useEffect(() => {
    if (!butee) return;
    const id = setTimeout(() => {
      derniereButee.current = "";
      setButee(null);
    }, 1600);
    return () => clearTimeout(id);
  }, [butee]);

  // Ouverture : l’éditeur vient à l’écran, le dessin prend le focus (flèches, R, Ctrl+Z tout de suite).
  useEffect(() => {
    if (!focusAuDebut) return;
    racine.current?.scrollIntoView({
      block: media("(min-width: 1024px)") ? "nearest" : "start",
      behavior: media("(prefers-reduced-motion: reduce)") ? "auto" : "smooth",
    });
    svg.current?.focus({ preventScroll: true });
  }, [focusAuDebut]);

  const nomPersonne = (i: number) => {
    const p = pose.personnes[i];
    if (!p) return "";
    const memes = pose.personnes.filter((q) => q.role === p.role);
    return `${t(`role_${p.role}` as Cle)}${memes.length > 1 ? ` ${pose.personnes.slice(0, i + 1).filter((q) => q.role === p.role).length}` : ""}`;
  };
  const nomArt = (a: Articulation) =>
    /\d$/.test(a)
      ? t(`art_${a.slice(0, -1)}` as Cle, { n: Number(a.slice(-1)) + 1 })
      : t(`art_${a}` as Cle);
  const nomJointure = (j: Jointure) =>
    /\d$/.test(j)
      ? t(`jointure_${j.slice(0, -1)}` as Cle, { n: Number(j.slice(-1)) + 1 })
      : t(`jointure_${j}` as Cle);
  const minuscule = (s: string) =>
    s.charAt(0).toLocaleLowerCase(langue) + s.slice(1);
  const nomChoix = (c: Choix) => `${nomPersonne(c.p)} · ${nomArt(c.a)}`;
  const nomObjet = (i: number) => {
    const o = objets[i];
    const memes = objets.filter((x) => x.type === o.type).length;
    return `${t(`objet_${o.type}` as Cle)}${memes > 1 ? ` ${objets.slice(0, i + 1).filter((x) => x.type === o.type).length}` : ""}`;
  };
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
  const defaire = () =>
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
  const refaire = () =>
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
  /** Pixels d’écran par unité du dessin. */
  const echelleEcran = () => {
    const m = svg.current?.getScreenCTM();
    return m ? Math.hypot(m.a, m.b) || 1 : 1;
  };
  const cible = (pt: Pt, c: Choix, base: Pose): Pt => {
    if (!aimant || pivot || !/^(pied|main)/.test(c.a)) return pt;
    return aimanter(pt, accroches(base, c.p), 5) ?? pt;
  };
  /** Une amplitude a arrêté le geste : ligne d’état, halo rouge et annonce (une fois par jointure). */
  const signaler = (p: number, butees: Butee[]) => {
    if (!butees.length) return false;
    const b = butees[0];
    setButee({ p, ...b });
    const cle = `${p}|${b.j}`;
    if (derniereButee.current !== cle) {
      derniereButee.current = cle;
      setAnnonce(
        t("amplitudeAtteinte", {
          nom: `${nomPersonne(p)} · ${minuscule(nomJointure(b.j))}`,
          angle: b.angle,
        }),
      );
    }
    return true;
  };
  const deplacerChoix = (base: Pose, c: Choix, vers: Pt) => {
    const r = bouger(base.personnes[c.p], c.a, vers, lier, pivot);
    return { pose: remplacer(r.personne, c.p, base), arrete: signaler(c.p, r.butees) };
  };
  const capturer = (ev: PointerEvent<SVGSVGElement>) => {
    svg.current?.setPointerCapture(ev.pointerId);
    ev.preventDefault();
  };

  const surAppui = (ev: PointerEvent<SVGSVGElement>) => {
    if (ev.button > 0) return;
    const pt = versPoint(ev);
    if (!pt) return;
    // Tolérance en pixels d’écran : la même au doigt sur un téléphone de 320 px et à la souris sur un grand écran.
    const unPx = 1 / echelleEcran();
    let mieux: Choix | null = null;
    let d = TOLERANCE_PX * unPx;
    // Du dessous vers le dessus : à distance égale, la personne dessinée au-dessus l’emporte.
    const ordre = developperCalques(pose).filter(
      (x): x is number => typeof x === "number",
    );
    for (const i of ordre) {
      const p = pose.personnes[i];
      const pts = placer(p);
      for (const a of articulations(p)) {
        const e = dist(pointDe(pts, a), pt);
        if (e <= d) {
          d = e;
          mieux = { p: i, a };
        }
      }
    }
    const prendreObjet = (i: number, taille: boolean) => {
      const o = objets[i];
      const q = taille ? poignee(o) : pt;
      setObjet(i);
      glisse.current = {
        avant: pose,
        decalage: [q[0] - pt[0], q[1] - pt[1]],
        objet: { i, o, depart: pt, taille },
      };
      capturer(ev);
    };
    const sel = objet !== null ? objets[objet] : undefined;
    if (sel && objet !== null) {
      // La poignée de l’équipement choisi passe avant une articulation plus loin ; dans l’équipement, loin de toute
      // articulation, on le déplace.
      const dPoignee = dist(poignee(sel), pt);
      if (dPoignee <= TOLERANCE_PX * unPx && (!mieux || dPoignee <= d))
        return prendreObjet(objet, true);
      if (contient(sel, pt, 0) && (!mieux || d > 10 * unPx))
        return prendreObjet(objet, false);
    }
    if (mieux) {
      const c: Choix = mieux;
      const q = pointDe(placer(pose.personnes[c.p]), c.a);
      setChoix(c);
      setObjet(null);
      glisse.current = {
        avant: pose,
        choix: c,
        decalage: [q[0] - pt[0], q[1] - pt[1]],
      };
      capturer(ev);
      return;
    }
    // Pas d’articulation sous le doigt : l’équipement du dessus.
    let i = -1;
    const parOrdre = objets
      .map((o, n) => ({ o, n }))
      .sort((x, y) => Number(x.o.devant ?? false) - Number(y.o.devant ?? false));
    for (const { o, n } of parOrdre) if (contient(o, pt, Math.max(2, 8 * unPx))) i = n;
    if (i < 0) {
      setObjet(null);
      return;
    }
    prendreObjet(i, false);
  };
  const surGlisse = (ev: PointerEvent<SVGSVGElement>) => {
    const g = glisse.current;
    if (!g) return;
    const pt = versPoint(ev);
    if (!pt) return;
    const base = g.apres ?? g.avant;
    const vise: Pt = [pt[0] + g.decalage[0], pt[1] + g.decalage[1]];
    let apres: Pose;
    if (g.objet) {
      const { i, o, depart, taille } = g.objet;
      apres = avecObjet(
        base,
        i,
        taille
          ? redimensionner(o, vise)
          : deplacerObjet(o, pt[0] - depart[0], pt[1] - depart[1]),
      );
    } else if (g.choix) {
      const c = cible(vise, g.choix, base);
      setAccroche(c !== vise ? c : null);
      apres = deplacerChoix(base, g.choix, c).pose;
    } else return;
    g.apres = apres;
    setH((x) => ({ ...x, present: apres }));
  };
  const surLache = () => {
    const g = glisse.current;
    if (!g) return;
    glisse.current = null;
    setAccroche(null);
    if (g.apres && g.apres !== g.avant) valider(g.avant, g.apres);
  };

  const choisir = (c: Choix) => {
    setChoix(c);
    setObjet(null);
  };
  const choisirPersonne = (i: number) =>
    choisir({
      p: i,
      a: articulations(pose.personnes[i]).includes(choix.a) ? choix.a : "hanche",
    });
  /** R, Maj+R et les boutons de rotation : l’équipement choisi, sinon la personne. */
  const tourner = (degres: number) => {
    const sel = objet !== null ? objets[objet] : undefined;
    if (sel && objet !== null)
      valider(pose, avecObjet(pose, objet, tournerObjet(sel, degres)));
    else
      valider(
        pose,
        remplacer(tournerPersonne(pose.personnes[choix.p], degres), choix.p),
      );
  };
  const retournerTete = () => {
    const p = pose.personnes[choix.p];
    const q: Personne = { ...p };
    if (p.regard === -1) delete q.regard;
    else q.regard = -1;
    valider(pose, remplacer(q, choix.p));
  };
  const vue: Vue = pose.vue ?? "profil";
  const choisirVue = (v: Vue) => {
    if (v === vue) return;
    const apres = changerVue(pose, v);
    valider(pose, apres);
    setCadre(marge(cadreDe([apres])));
  };
  const ajouterObjet = (type: TypeObjet) => {
    const liste = [...objets, nouvelObjet(type, vue, cadre, pose.sol)];
    valider(pose, { ...pose, objets: liste });
    setObjet(liste.length - 1);
  };
  const retirerObjet = (i: number) => {
    const liste = objets.filter((_, n) => n !== i);
    const apres: Pose = { ...pose, objets: liste };
    if (!liste.length) delete apres.objets;
    valider(pose, apres);
    setObjet(null);
  };
  const basculerDevant = (i: number) => {
    const o = objets[i];
    const q: Objet = { ...o };
    if (o.devant) delete q.devant;
    else q.devant = true;
    valider(pose, avecObjet(pose, i, q));
  };
  const changerCalques = (complet: Couche[]) => {
    const couches = compacterCalques(pose, complet);
    const reste: Pose = { ...pose };
    delete reste.couches;
    valider(pose, couches ? { ...reste, couches } : reste);
  };
  // Téléphone : l’onglet choisi vient juste sous le dessin fixé, son contenu à l’écran.
  const changerOnglet = (v: string) => {
    setOnglet(v as Onglet);
    if (media("(min-width: 1024px)")) return;
    requestAnimationFrame(() =>
      listeOnglets.current?.scrollIntoView({
        block: "start",
        behavior: media("(prefers-reduced-motion: reduce)") ? "auto" : "smooth",
      }),
    );
  };
  const ramener = () =>
    valider(pose, {
      ...pose,
      personnes: pose.personnes.map(ramenerDansAmplitude),
    });

  const surTouche = (ev: KeyboardEvent<SVGSVGElement>) => {
    const k = ev.key;
    const mod = ev.ctrlKey || ev.metaKey;
    if (mod && k.toLowerCase() === "z") {
      ev.preventDefault();
      if (ev.shiftKey) refaire();
      else defaire();
      return;
    }
    if (mod && k.toLowerCase() === "y") {
      ev.preventDefault();
      refaire();
      return;
    }
    // [ et ] : articulation précédente ou suivante, toutes personnes confondues (AltGr compris sur un clavier français).
    if (k === "[" || k === "]") {
      ev.preventDefault();
      const n = toutes.length;
      const i = toutes.findIndex((x) => x.p === choix.p && x.a === choix.a);
      const s = toutes[(i + (k === "]" ? 1 : n - 1) + n) % n];
      choisir(s);
      setAnnonce(t("articulationChoisie", { nom: nomChoix(s) }));
      return;
    }
    if (k.toLowerCase() === "r" && !mod && !ev.altKey) {
      ev.preventDefault();
      tourner(ev.shiftKey ? -15 : 15);
      return;
    }
    const sel = objet !== null ? objets[objet] : undefined;
    if (k === "Escape") {
      setButee(null);
      if (objet !== null) {
        ev.preventDefault();
        setObjet(null);
      }
      return;
    }
    if (sel && objet !== null && (k === "Delete" || k === "Backspace")) {
      ev.preventDefault();
      retirerObjet(objet);
      return;
    }
    // Flèches : 1 % du cadre, 5 % avec Maj.
    const pas = cadre[2] * (ev.shiftKey ? 0.05 : 0.01);
    const d: Record<string, Pt> = {
      ArrowLeft: [-pas, 0],
      ArrowRight: [pas, 0],
      ArrowUp: [0, -pas],
      ArrowDown: [0, pas],
    };
    if (!d[k]) return;
    ev.preventDefault();
    if (sel && objet !== null) {
      valider(pose, avecObjet(pose, objet, deplacerObjet(sel, d[k][0], d[k][1])));
      return;
    }
    const q = pointDe(placer(pose.personnes[choix.p]), choix.a);
    const r = deplacerChoix(
      pose,
      choix,
      cible([q[0] + d[k][0], q[1] + d[k][1]], choix, pose),
    );
    valider(pose, r.pose);
    if (r.arrete) return;
    const n = pointDe(placer(r.pose.personnes[choix.p]), choix.a);
    setAnnonce(
      t("articulationEn", {
        nom: nomChoix(choix),
        x: Math.round(n[0]),
        y: Math.round(n[1]),
      }),
    );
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

  // Tailles à l’écran (pixels) : points d’au moins 6 px de rayon au doigt, poignée d’au moins 12 px de large.
  const echelle = largeur > 0 ? largeur / c : 3;
  const rPoint = grossier ? Math.max(1.9, 6 / echelle) : 1.9;
  const rActif = grossier ? Math.max(2.8, 8 / echelle) : 2.8;
  const rPoignee = Math.max(2.6, (grossier ? 8 : 6) / echelle);

  const pers = pose.personnes[choix.p] ?? pose.personnes[0];
  const sel = objet !== null ? objets[objet] : undefined;
  // Ligne d’état : ce qui est choisi et l’angle que son geste change ; la butée l’emporte quelques instants.
  const jointureMesuree = MESURE[choix.a];
  const angle =
    choix.a === "taille"
      ? pers.face
        ? null
        : (pers.dos ?? 0)
      : jointureMesuree
        ? angleDe(pers, jointureMesuree)
        : null;
  let etat: string;
  if (butee)
    etat = t("amplitudeAtteinte", {
      nom: minuscule(nomJointure(butee.j)),
      angle: butee.angle,
    });
  else if (sel && objet !== null)
    etat = t("etatEquipement", { nom: nomObjet(objet) });
  else {
    etat = nomChoix(choix);
    if (angle !== null)
      etat += jointureMesuree
        ? ` · ${t("angleJointure", { nom: minuscule(nomJointure(jointureMesuree)), angle: Math.round(angle) })}`
        : ` · ${Math.round(angle)}°`;
  }
  const nonMesure = !butee && !sel && !!pers.face;
  const lieuButee =
    butee && pose.personnes[butee.p]
      ? lieuJointure(placer(pose.personnes[butee.p]), butee.j)
      : null;

  const complet = developperCalques(pose);
  const ordrePersonnes = complet.filter((x): x is number => typeof x === "number");
  const rang = ordrePersonnes.indexOf(choix.p);
  const nomPartie = (cc: Couche) => {
    if (typeof cc === "number") return t("calque_corps");
    const partie = PARTIE_COUCHE.exec(cc)![1];
    return partie === "tete"
      ? t("calque_tete")
      : t(`calque_${partie.slice(0, -1)}` as Cle, {
          n: Number(partie.slice(-1)) + 1,
        });
  };
  const coucheChoisie = objet === null ? coucheDe(choix.a, choix.p) : null;
  const ligneObjet = ({ o, i }: { o: Objet; i: number }): LigneCalqueProps => ({
    cle: `o${i}`,
    nom: nomObjet(i),
    actif: objet === i,
    onToucher: () => setObjet(i),
    haut: o.devant ? null : () => basculerDevant(i),
    bas: o.devant ? () => basculerDevant(i) : null,
  });
  // Une seule liste, du dessus vers le dessous : équipements devant, parties des personnes, équipements derrière.
  const lignesCalques: LigneCalqueProps[] = [
    ...objets
      .map((o, i) => ({ o, i }))
      .filter((x) => x.o.devant)
      .reverse()
      .map(ligneObjet),
    ...complet
      .map((cc, n) => ({ cc, n }))
      .reverse()
      .map(({ cc, n }): LigneCalqueProps => {
        const qui = personneDe(cc);
        return {
          cle: String(cc),
          nom: `${nomPersonne(qui)} · ${nomPartie(cc)}`,
          role: pose.personnes[qui].role,
          actif: coucheChoisie === cc,
          onToucher: () => choisir({ p: qui, a: articulationDe(cc) }),
          haut:
            n < complet.length - 1
              ? () => changerCalques(monterPartie(complet, n, 1))
              : null,
          bas: n > 0 ? () => changerCalques(monterPartie(complet, n, -1)) : null,
        };
      }),
    ...objets
      .map((o, i) => ({ o, i }))
      .filter((x) => !x.o.devant)
      .reverse()
      .map(ligneObjet),
  ];
  const retournable = !!sel && ((asymetrique(sel.type) && vue === "profil") || !!sel.a);
  const ongletClasse =
    "h-auto min-h-9 flex-col gap-0.5 px-1 py-1 text-[11px] leading-tight min-[360px]:text-xs sm:flex-row sm:gap-1.5 sm:text-sm pointer-coarse:min-h-11";

  return (
    // Téléphone : barre du haut, dessin fixé en haut de l’écran, onglets, barre d’actions fixée en bas ; ordinateur : le
    // dessin à gauche, toujours visible, les réglages à droite.
    <div
      ref={racine}
      className={cn(
        "flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2 lg:col-start-2 lg:row-start-1">
        <div className="flex gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="pointer-coarse:min-w-11"
            onClick={defaire}
            disabled={!h.passe.length}
            aria-label={t("defaire")}
            aria-keyshortcuts="Control+Z"
          >
            <Undo2 aria-hidden="true" />
            <span className="max-sm:sr-only">{t("defaire")}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="pointer-coarse:min-w-11"
            onClick={refaire}
            disabled={!h.futur.length}
            aria-label={t("refaire")}
            aria-keyshortcuts="Control+Shift+Z"
          >
            <Redo2 aria-hidden="true" />
            <span className="max-sm:sr-only">{t("refaire")}</span>
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium max-sm:sr-only" id={`${uid}-vue`}>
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
              <ToggleGroupItem key={v} value={v} className="px-2.5">
                {t(`vue_${v}` as Cle)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className="flex gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="pointer-coarse:min-w-11"
            onClick={() => valider(pose, poseDebout(pose))}
          >
            <PersonStanding aria-hidden="true" />
            <span className="max-sm:sr-only">{t("defaut")}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="pointer-coarse:min-w-11"
            onClick={() => setCadre(marge(cadreDe([pose])))}
          >
            <Scan aria-hidden="true" />
            <span className="max-sm:sr-only">{t("recadrer")}</span>
          </Button>
        </div>
      </div>

      <div className="sticky top-14 z-10 flex flex-col gap-1.5 bg-background pb-2 lg:top-20 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:pb-0">
        <svg
          ref={svg}
          viewBox={`${vx} ${vy} ${c} ${c}`}
          tabIndex={0}
          role="application"
          aria-label={
            sel && objet !== null
              ? t("zoneDessinObjet", { nom: nomObjet(objet) })
              : t("zoneDessin", { nom: nomChoix(choix) })
          }
          aria-describedby={aideId}
          aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown [ ] R Shift+R Delete Escape Control+Z Control+Shift+Z"
          className="schema mx-auto aspect-square w-full max-w-[42dvh] touch-none rounded-xl border bg-card outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 lg:max-w-none"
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
              const hors = new Set(horsLimites(p).map((x) => BOUT[x.j]));
              return articulations(p)
                .filter((a) => !(objet === null && choix.p === i && choix.a === a))
                .map((a) => {
                  const q = pointDe(pts, a);
                  const rouge = hors.has(a);
                  return (
                    <circle
                      key={`${i}${a}`}
                      cx={q[0]}
                      cy={q[1]}
                      r={rPoint}
                      fill="var(--background)"
                      stroke={rouge ? "var(--destructive)" : "var(--foreground)"}
                      strokeWidth={rouge ? 1.1 : 0.6}
                    />
                  );
                });
            })}
            {objet === null && pers && (
              // Le point choisi se dessine en dernier : il reste visible même quand les points se touchent.
              <circle
                cx={pointDe(placer(pers), choix.a)[0]}
                cy={pointDe(placer(pers), choix.a)[1]}
                r={rActif}
                fill="var(--primary)"
                stroke="var(--background)"
                strokeWidth={0.6}
              />
            )}
            {sel && (
              <>
                {formesObjet(sel, vue).map((d, n) => (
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
                  cx={poignee(sel)[0]}
                  cy={poignee(sel)[1]}
                  r={rPoignee}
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
            {lieuButee && butee && (
              <circle
                key={`${butee.p}${butee.j}`}
                className="halo-butee"
                cx={lieuButee[0]}
                cy={lieuButee[1]}
                r={Math.max(5, 14 / echelle)}
                fill="var(--destructive)"
                fillOpacity={0.15}
                stroke="var(--destructive)"
                strokeWidth={Math.max(0.8, 2 / echelle)}
              />
            )}
          </g>
        </svg>
        <p
          data-testid="etat"
          className={cn(
            "min-h-5 text-center text-sm font-medium",
            butee && "text-destructive",
          )}
        >
          {etat}
          {nonMesure && (
            <span className="block text-xs font-normal text-muted-foreground">
              {t("amplitudesNonMesurees")}
            </span>
          )}
        </p>
        <p className="sr-only" aria-live="polite">
          {annonce}
        </p>
      </div>

      {/* Téléphone : un réglage amené à l’écran (focus, défilement) s’arrête sous le dessin fixé et au-dessus des barres du bas. */}
      <div className="flex min-w-0 flex-col gap-3 max-lg:[&_*]:scroll-mt-[calc(42dvh+2.5rem)] max-lg:[&_*]:scroll-mb-36 lg:col-start-2 lg:row-start-2">
        <HorsAmplitude
          pose={pose}
          nomPersonne={nomPersonne}
          nomJointure={nomJointure}
          onChoisir={(x) => {
            choisir(x);
            setOnglet("personne");
          }}
          onRamener={ramener}
        />
        <Tabs value={onglet} onValueChange={changerOnglet}>
          <TabsList
            ref={listeOnglets}
            className="grid h-auto w-full grid-cols-4 group-data-[orientation=horizontal]/tabs:h-auto pointer-coarse:group-data-[orientation=horizontal]/tabs:h-auto"
            aria-label={t("reglagesSchema")}
          >
            <TabsTrigger value="personne" className={ongletClasse}>
              <User aria-hidden="true" />
              {t("ongletPersonne")}
            </TabsTrigger>
            <TabsTrigger value="calques" className={ongletClasse}>
              <Layers aria-hidden="true" />
              {t("calques")}
            </TabsTrigger>
            <TabsTrigger value="equipements" className={ongletClasse}>
              <Armchair aria-hidden="true" />
              {t("equipements")}
            </TabsTrigger>
            <TabsTrigger value="options" className={ongletClasse}>
              <SlidersHorizontal aria-hidden="true" />
              {t("ongletOptions")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="personne" className="flex flex-col gap-3 rounded-xl border bg-card p-3">
            {pose.personnes.length > 1 && (
              <ToggleGroup
                type="single"
                variant="outline"
                size="sm"
                value={String(choix.p)}
                onValueChange={(v) => v && choisirPersonne(Number(v))}
                aria-label={t("ongletPersonne")}
                className="flex-wrap"
              >
                {pose.personnes.map((p, i) => (
                  <ToggleGroupItem key={i} value={String(i)} className="gap-1.5 px-3">
                    <Pastille role={p.role} />
                    {nomPersonne(i)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            )}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${uid}-art`}>{t("articulation")}</Label>
              <Select
                value={choix.a}
                onValueChange={(a) => choisir({ p: choix.p, a: a as Articulation })}
              >
                <SelectTrigger id={`${uid}-art`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {articulations(pers).map((a) => (
                    <SelectItem key={a} value={a}>
                      {a === "hanche" ? t("art_hancheDeplace") : nomArt(a)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-wrap gap-2">
              <BoutonsTourner objet={!!sel} onTourner={tourner} />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={LONG}
                disabled={!!pers.face}
                onClick={retournerTete}
              >
                {pers.regard === -1 ? t("teteVersAvant") : t("teteVersArriere")}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="calques" className="rounded-xl border bg-card p-3">
            <p className="text-sm text-muted-foreground">{t("calquesAide")}</p>
            {pose.personnes.length > 1 && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1.5 text-sm font-medium">
                  <Pastille role={pers.role} />
                  {t("calquesPersonne", { nom: nomPersonne(choix.p) })}
                </span>
                <span className="flex flex-wrap gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={rang < 0 || rang >= ordrePersonnes.length - 1}
                    onClick={() => changerCalques(monterPersonne(complet, choix.p, 1))}
                  >
                    <BringToFront aria-hidden="true" />
                    {t("passerDevant")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={rang <= 0}
                    onClick={() => changerCalques(monterPersonne(complet, choix.p, -1))}
                  >
                    <SendToBack aria-hidden="true" />
                    {t("passerDerriere")}
                  </Button>
                </span>
              </div>
            )}
            <ul className="mt-2">
              {lignesCalques.map((l) => (
                <LigneCalque key={l.cle} {...l} />
              ))}
            </ul>
          </TabsContent>

          <TabsContent value="equipements" className="rounded-xl border bg-card p-3">
            <p className="text-sm text-muted-foreground">{t("equipementsAide")}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {TYPES_OBJET.map((type) => (
                <Button
                  key={type}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={objets.length >= 12}
                  onClick={() => ajouterObjet(type)}
                >
                  <Plus aria-hidden="true" />
                  {t(`objet_${type}` as Cle)}
                </Button>
              ))}
            </div>
            {objets.length > 0 && (
              <ul className="mt-2">
                {objets.map((_, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      aria-current={objet === i || undefined}
                      className={cn(
                        "cible w-full truncate rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent",
                        objet === i && "bg-accent font-medium",
                      )}
                      onClick={() => setObjet(i)}
                    >
                      {nomObjet(i)}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {sel && objet !== null && (
              <div className="mt-3 border-t pt-3">
                <p className="text-sm font-medium">
                  {t("equipementChoisi", { nom: nomObjet(objet) })}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <BoutonsTourner objet onTourner={tourner} />
                  {retournable && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => valider(pose, avecObjet(pose, objet, retournerObjet(sel)))}
                      aria-label={t("retournerObjetNom", { nom: nomObjet(objet) })}
                    >
                      <FlipHorizontal2 aria-hidden="true" />
                      {t("retournerObjet")}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-pressed={!!sel.devant}
                    className={cn(sel.devant && "bg-accent")}
                    onClick={() => basculerDevant(objet)}
                    aria-label={t("objetDevant", { nom: nomObjet(objet) })}
                  >
                    {sel.devant ? (
                      <BringToFront aria-hidden="true" />
                    ) : (
                      <SendToBack aria-hidden="true" />
                    )}
                    {t("devantPersonnes")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => retirerObjet(objet)}
                    aria-label={t("objetRetirer", { nom: nomObjet(objet) })}
                    aria-keyshortcuts="Delete"
                  >
                    <Trash2 aria-hidden="true" />
                    {t("retirer")}
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="options" className="flex flex-col gap-3 rounded-xl border bg-card p-3">
            <div className="grid gap-x-6 sm:grid-cols-2">
              <Interrupteur id={`${uid}-pivot`} libelle={t("modePivoter")} actif={pivot} onChange={setPivot} />
              <Interrupteur id={`${uid}-lier`} libelle={t("membresLies")} actif={lier} onChange={setLier} />
              <Interrupteur id={`${uid}-aimant`} libelle={t("aimantation")} actif={aimant} onChange={setAimant} />
              <Interrupteur id={`${uid}-grille`} libelle={t("grille")} actif={grille} onChange={setGrille} />
            </div>
            <div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => valider(pose, miroir(pose, cadre[0] + cadre[2] / 2))}
              >
                <FlipHorizontal2 aria-hidden="true" />
                {t("retournerDessin")}
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-sm font-medium">{t("apercu")}</span>
              <Silhouette pose={pose} style="plein" className="size-6" />
              <Silhouette pose={pose} style="plein" className="size-12" />
              <Silhouette pose={pose} className="size-24" />
            </div>
            {Object.keys(gabarits).length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-muted-foreground">{t("repartirDe")}</span>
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
            <details className="text-sm">
              <summary className="cursor-pointer py-1 font-medium pointer-coarse:py-3">
                {t("raccourcis")}
              </summary>
              <p className="mt-1 text-muted-foreground">{t("raccourciDessin")}</p>
              <ul className="mt-1 flex list-disc flex-col gap-1 pl-5">
                {(["fleches", "crochets", "r", "z", "echap", "suppr"] as const).map((r) => (
                  <li key={r}>{t(`raccourci_${r}`)}</li>
                ))}
              </ul>
            </details>
          </TabsContent>
        </Tabs>
        <p id={aideId} className="text-sm text-muted-foreground">
          {t(pivot ? "editeurAidePivot" : "editeurAide")}
        </p>
        {actions && (
          // Au-dessus des onglets de l’appli sur téléphone, en bas de la colonne de droite sur ordinateur.
          <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 flex flex-wrap items-center gap-2 rounded-xl border bg-card p-2 shadow-md min-[900px]:bottom-2">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}

/** Pastille de couleur d’une personne, comme dans le schéma. */
function Pastille({ role }: { role?: Personne["role"] }) {
  return (
    <span
      className={cn(
        "size-3 shrink-0 rounded-[3px]",
        role === undefined
          ? "border border-dashed border-muted-foreground"
          : role === "voltige"
            ? "bg-[var(--schema-voltige)]"
            : "bg-[var(--schema-base)]",
      )}
      aria-hidden="true"
    />
  );
}

/** Rotation de 15° de ce qui est choisi : l’équipement, sinon la personne (le libellé le dit). */
function BoutonsTourner({
  objet,
  onTourner,
}: {
  objet: boolean;
  onTourner: (degres: number) => void;
}) {
  const { t } = useI18n();
  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={LONG}
        onClick={() => onTourner(-15)}
        aria-keyshortcuts="Shift+R"
      >
        <RotateCcw aria-hidden="true" />
        {t(objet ? "tournerObjetGauche" : "tournerGauche")}
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={LONG}
        onClick={() => onTourner(15)}
        aria-keyshortcuts="R"
      >
        <RotateCw aria-hidden="true" />
        {t(objet ? "tournerObjetDroite" : "tournerDroite")}
      </Button>
    </>
  );
}

function Interrupteur({
  id,
  libelle,
  actif,
  onChange,
}: {
  id: string;
  libelle: string;
  actif: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-3 pointer-coarse:min-h-11">
      <Label htmlFor={id}>{libelle}</Label>
      <Switch id={id} checked={actif} onCheckedChange={onChange} />
    </div>
  );
}

interface LigneCalqueProps {
  cle: string;
  nom: string;
  /** Personne de la ligne ; absent pour un équipement. */
  role?: Personne["role"];
  actif: boolean;
  onToucher: () => void;
  haut: (() => void) | null;
  bas: (() => void) | null;
}

function LigneCalque({ nom, role, actif, onToucher, haut, bas }: LigneCalqueProps) {
  const { t } = useI18n();
  return (
    <li className="flex items-center gap-1">
      <button
        type="button"
        aria-current={actif || undefined}
        className={cn(
          "cible flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent",
          actif && "bg-accent font-medium",
        )}
        onClick={onToucher}
      >
        <Pastille role={role} />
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

/** Articulations au-delà de leur amplitude (pose reçue ainsi) : chacune se choisit, et tout se ramène d’un geste. */
function HorsAmplitude({
  pose,
  nomPersonne,
  nomJointure,
  onChoisir,
  onRamener,
}: {
  pose: Pose;
  nomPersonne: (i: number) => string;
  nomJointure: (j: Jointure) => string;
  onChoisir: (c: Choix) => void;
  onRamener: () => void;
}) {
  const { t } = useI18n();
  const uid = "h" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const liste = pose.personnes.flatMap((p, i) =>
    horsLimites(p).map((x) => ({ p: i, ...x })),
  );
  if (!liste.length) return null;
  return (
    <section
      className="rounded-xl border border-destructive/40 p-3"
      aria-labelledby={`${uid}-titre`}
    >
      <h3 id={`${uid}-titre`} className="text-sm font-medium text-destructive">
        {t("horsAmplitude")}
      </h3>
      <p className="text-sm text-muted-foreground">{t("horsAmplitudeAide")}</p>
      <ul className="mt-1 flex flex-wrap gap-x-3">
        {liste.map((x) => (
          <li key={`${x.p}${x.j}`}>
            <button
              type="button"
              className="cible text-left text-sm text-destructive underline underline-offset-2"
              onClick={() => onChoisir({ p: x.p, a: BOUT[x.j] })}
            >
              {`${nomPersonne(x.p)} · ${nomJointure(x.j)} (${x.angle}°)`}
            </button>
          </li>
        ))}
      </ul>
      <Button type="button" variant="outline" size="sm" className="mt-2" onClick={onRamener}>
        {t("ramenerAmplitude")}
      </Button>
    </section>
  );
}
