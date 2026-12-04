// Cartes à retourner (spec 008) : paquets par thème ou par niveau, répétition espacée, prononciation, statistiques.
import { useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Flame, RotateCcw, Volume2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Chargement } from '@/components/Chargement';
import { EnTete, Section } from '@/components/EnTete';
import { Picto } from '@/components/Picto';
import { useI18n } from '@/i18n';
import { entree, useGroupes, useLexique } from '@/data';
import { db } from '@/db/db';
import { reglerUn, useReglages } from '@/db/reglages';
import { aRevoir, cleJour, estSue, nouvelleCarte, reviser, serieJours, type Reponse } from '@/lib/repetition';
import { plat } from '@/lib/texte';
import { maintenant } from '@/lib/utils';
import { dire, voixDisponible } from '@/lib/voix';
import type { Cle } from '@/i18n/fr';

/** Nouvelles cartes présentées au plus par séance de révision. */
const NOUVELLES_PAR_SEANCE = 10;
const PAQUETS = ['lexique', 'favoris', 'niveau-1', 'niveau-2', 'niveau-3', 'niveau-4', 'niveau-5'] as const;
type Paquet = (typeof PAQUETS)[number];

export default function Cartes() {
  const { t, nom, autreNom, langue } = useI18n();
  const r = useReglages();
  const lexique = useLexique();
  const figures = useGroupes(['figures']);
  const etats = useLiveQuery(() => db.cartes.toArray(), []);
  const favoris = useLiveQuery(() => db.favoris.toArray(), []);
  const [paquet, setPaquet] = useState<Paquet>('lexique');
  const [file, setFile] = useState<string[] | null>(null);
  const [retournee, setRetournee] = useState(false);
  const recto = useRef<HTMLButtonElement>(null);

  // Identifiants des cartes du paquet : « lex|… » pour un terme, « fig|… » pour une figure décrite.
  const ids = useMemo(() => {
    if (!lexique || !figures || !favoris) return [];
    if (paquet === 'lexique') return lexique.map((x) => `lex|${x.id}`);
    const decrites = figures.filter((f) => f.statut === 'decrite');
    if (paquet === 'favoris') {
      const fav = new Set(favoris.map((f) => f.id));
      return decrites.filter((f) => fav.has(f.id)).map((f) => `fig|${f.id}`);
    }
    const n = Number(paquet.slice(7));
    return decrites.filter((f) => f.niveau?.n === n).map((f) => `fig|${f.id}`);
  }, [paquet, lexique, figures, favoris]);

  const instant = maintenant();
  const parId = useMemo(() => new Map((etats ?? []).map((c) => [c.id, c])), [etats]);
  const duPaquet = ids.map((id) => parId.get(id)).filter((c) => !!c);
  const dues = aRevoir(duPaquet, instant);
  const nouvelles = ids.filter((id) => !parId.has(id));
  const sues = duPaquet.filter(estSue).length;
  const serie = serieJours(r.joursRevision, instant);

  if (!lexique || !figures || !etats || !favoris) return <Chargement />;

  const commencer = () => {
    setFile([...dues.map((c) => c.id), ...nouvelles.slice(0, NOUVELLES_PAR_SEANCE)]);
    setRetournee(false);
    requestAnimationFrame(() => recto.current?.focus());
  };

  const repondre = async (id: string, rep: Reponse) => {
    const t0 = maintenant();
    const avant = parId.get(id) ?? nouvelleCarte(id, t0);
    const apres = reviser(avant, rep, t0);
    await db.cartes.put(apres);
    const jour = cleJour(t0);
    if (!r.joursRevision.includes(jour)) await reglerUn('joursRevision', [...r.joursRevision, jour].slice(-400));
    // Une carte ratée repasse en fin de file pendant la séance.
    setFile((f) => (f ? [...f.slice(1), ...(rep === 0 ? [id] : [])] : f));
    setRetournee(false);
    requestAnimationFrame(() => recto.current?.focus());
  };

  const contenu = (id: string) => {
    const [genre, cle] = id.split('|');
    if (genre === 'lex') {
      const x = lexique.find((y) => y.id === cle);
      if (!x) return null;
      return {
        recto: x.en,
        langueRecto: 'en' as const,
        verso: plat(x.fr) !== plat(x.en) ? x.fr : x.en,
        langueVerso: 'fr' as const,
        detail: x.definition[langue],
      };
    }
    const e = entree(cle);
    if (!e) return null;
    return { recto: nom(e), langueRecto: (e.fr && langue === 'fr' ? 'fr' : 'en') as 'fr' | 'en', verso: autreNom(e) ?? nom(e), langueVerso: (e.fr && langue === 'en' ? 'fr' : 'en') as 'fr' | 'en', detail: e.description[langue], picto: e.picto ? e.id : undefined };
  };

  // Séance de révision en cours.
  if (file) {
    const id = file[0];
    const c = id ? contenu(id) : null;
    if (!id || !c) {
      return (
        <>
          <EnTete titre={t('cartesTitre')} />
          <div className="flex flex-col items-start gap-4 rounded-xl border bg-card p-6" role="status">
            <p className="text-xl font-semibold">{t('revisionFinie')}</p>
            <p className="text-muted-foreground">{t('revisionFinieTexte')}</p>
            <Button onClick={() => setFile(null)}>{t('retourPaquets')}</Button>
          </div>
        </>
      );
    }
    const voix = voixDisponible() && r.voix;
    return (
      <>
        <EnTete titre={t('cartesTitre')} />
        <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">
          {t('cartesRestantes', { n: file.length })}
        </p>
        <div className="flex flex-col gap-4 rounded-xl border bg-card p-6 text-center shadow-sm">
          <button
            ref={recto}
            type="button"
            onClick={() => setRetournee(true)}
            aria-expanded={retournee}
            className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-lg p-2 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {c.picto && <Picto id={c.picto} nom="" className="w-28" />}
            <span className="text-3xl font-semibold text-balance" lang={c.langueRecto}>
              {c.recto}
            </span>
            {!retournee && <span className="text-sm text-muted-foreground">{t('toucherRetourner')}</span>}
          </button>
          <div aria-live="polite">
            {retournee && (
              <div className="flex flex-col items-center gap-2 border-t pt-4">
                <p className="text-2xl font-semibold text-primary" lang={c.langueVerso}>
                  {c.verso}
                </p>
                {c.detail && <p className="max-w-prose text-muted-foreground">{c.detail}</p>}
              </div>
            )}
          </div>
          {voix && (
            <div className="flex justify-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => dire(c.recto, c.langueRecto)} aria-label={`${c.langueRecto.toUpperCase()} · ${t('prononcerNom', { nom: c.recto })}`}>
                <Volume2 aria-hidden="true" />
                {c.langueRecto.toUpperCase()}
              </Button>
              {retournee && c.verso !== c.recto && (
                <Button variant="ghost" size="sm" onClick={() => dire(c.verso, c.langueVerso)} aria-label={`${c.langueVerso.toUpperCase()} · ${t('prononcerNom', { nom: c.verso })}`}>
                  <Volume2 aria-hidden="true" />
                  {c.langueVerso.toUpperCase()}
                </Button>
              )}
            </div>
          )}
          {retournee ? (
            <div className="grid grid-cols-3 gap-2" role="group" aria-label={t('commentEtait')}>
              <Button variant="outline" className="h-auto min-h-11 flex-col py-2 whitespace-normal" onClick={() => repondre(id, 0)}>
                {t('reponseARevoir')}
              </Button>
              <Button variant="outline" className="h-auto min-h-11 flex-col py-2 whitespace-normal" onClick={() => repondre(id, 1)}>
                {t('reponseHesitante')}
              </Button>
              <Button className="h-auto min-h-11 flex-col py-2 whitespace-normal" onClick={() => repondre(id, 2)}>
                {t('reponseSue')}
              </Button>
            </div>
          ) : (
            <Button size="lg" onClick={() => setRetournee(true)}>
              {t('retourner')}
            </Button>
          )}
        </div>
        <Button variant="ghost" className="mt-4" onClick={() => setFile(null)}>
          {t('arreter')}
        </Button>
      </>
    );
  }

  return (
    <>
      <EnTete titre={t('cartesTitre')} intro={t('cartesIntro')} />
      <dl className="mb-6 grid grid-cols-3 gap-2">
        {(
          [
            ['aRevoirAujourdhui', dues.length],
            ['cartesSues', sues],
            ['serieJours', serie],
          ] as const
        ).map(([cle, v]) => (
          <div key={cle} className="rounded-xl border bg-card p-3">
            <dt className="text-sm text-muted-foreground">{t(cle)}</dt>
            <dd className="chiffres flex items-center gap-1 text-2xl font-semibold">
              {cle === 'serieJours' && v > 0 && <Flame className="size-5 text-primary" aria-hidden="true" />}
              {v}
            </dd>
          </div>
        ))}
      </dl>

      <Section titre={t('paquet')}>
        <div className="flex flex-col items-start gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="paquet">{t('choisirPaquet')}</Label>
            <Select value={paquet} onValueChange={(v) => setPaquet(v as Paquet)}>
              <SelectTrigger id="paquet" className="w-64 max-w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAQUETS.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p.startsWith('niveau') ? t('paquetNiveau', { n: Number(p.slice(7)) }) : t(`paquet_${p}` as Cle)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <p className="text-sm text-muted-foreground" role="status">
            {t('paquetResume', { n: ids.length, dues: dues.length, nouvelles: Math.min(NOUVELLES_PAR_SEANCE, nouvelles.length) })}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="lg" onClick={commencer} disabled={dues.length + nouvelles.length === 0}>
              {t('reviser')}
            </Button>
            {duPaquet.length > 0 && (
              <Button
                variant="ghost"
                onClick={async () => {
                  const avant = duPaquet;
                  await db.cartes.bulkDelete(avant.map((c) => c.id));
                  toast(t('paquetRemisAZero'), { action: { label: t('annuler'), onClick: () => db.cartes.bulkPut(avant) } });
                }}
              >
                <RotateCcw aria-hidden="true" />
                {t('remettreAZero')}
              </Button>
            )}
          </div>
        </div>
      </Section>
    </>
  );
}
