// Minuteur d’intervalles (spec 009) : réglage (travail, repos, tours, exercices annoncés) et routines enregistrées.
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Play, Plus, Save, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Chargement } from '@/components/Chargement';
import { EnTete, Section } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import { entree, useGroupes } from '@/data';
import { reglerUn, useReglages, type Routine } from '@/db/reglages';
import { dureeTexte } from '@/lib/enchainements';
import { dureeTotale, LIMITES, phases, type ConfigMinuteur } from '@/lib/minuteur';
import { plat } from '@/lib/texte';

/** Adresse de la lecture plein écran pour une configuration. */
export function lienLecture(c: ConfigMinuteur): string {
  const p = new URLSearchParams({ t: String(c.travail), r: String(c.repos), n: String(c.tours) });
  if (c.exercices?.length) p.set('ex', c.exercices.join(','));
  return `/minuteur?${p}`;
}

export default function Minuteur() {
  const { t, nom, langue } = useI18n();
  const aller = useNavigate();
  const r = useReglages();
  const exos = useGroupes(['exercices']);
  const [travail, setTravail] = useState(30);
  const [repos, setRepos] = useState(15);
  const [tours, setTours] = useState(8);
  const [exercices, setExercices] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [nomRoutine, setNomRoutine] = useState('');

  const candidats = useMemo(() => {
    const qp = plat(q);
    if (!exos || qp.length < 2) return [];
    return exos.filter((e) => e._c.noms.some((x) => x.includes(qp)) || e._c.alias.some((x) => x.includes(qp))).slice(0, 8);
  }, [exos, q]);

  if (!exos || !r.pret) return <Chargement />;

  const config: ConfigMinuteur = { travail, repos, tours, exercices };
  const total = dureeTotale(phases(config));
  const champ = (id: string, libelle: string, valeur: number, regler: (n: number) => void, [min, max]: readonly [number, number]) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{libelle}</Label>
      <Input id={id} type="number" inputMode="numeric" min={min} max={max} value={valeur} onChange={(e) => regler(Math.min(max, Math.max(min, Number(e.target.value) || min)))} />
    </div>
  );
  const enregistrer = async () => {
    const n = nomRoutine.trim();
    if (!n) return;
    const routine: Routine = { nom: n, ...config };
    await reglerUn('minuteurs', [...r.minuteurs.filter((x) => x.nom !== n), routine]);
    setNomRoutine('');
    toast.success(t('routineEnregistree'));
  };

  return (
    <>
      <EnTete titre={t('minuteurTitre')} intro={t('minuteurIntro')} />

      {r.minuteurs.length > 0 && (
        <Section titre={t('mesRoutines')}>
          <ul className="flex flex-col gap-2">
            {r.minuteurs.map((m) => (
              <li key={m.nom} className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3">
                <span className="min-w-0 flex-1 basis-40">
                  <span className="block font-medium break-words">{m.nom}</span>
                  <span className="text-sm text-muted-foreground">
                    {t('routineResume', { n: m.tours, travail: m.travail, repos: m.repos })} · {dureeTexte(dureeTotale(phases(m)), langue)}
                  </span>
                </span>
                <Button size="sm" asChild>
                  <Link to={lienLecture(m)}>
                    <Play aria-hidden="true" />
                    {t('lancer')}
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setTravail(m.travail);
                    setRepos(m.repos);
                    setTours(m.tours);
                    setExercices(m.exercices ?? []);
                    setNomRoutine(m.nom);
                  }}
                >
                  {t('modifier')}
                </Button>
                <Button variant="ghost" size="icon-sm" aria-label={`${t('supprimer')} · ${m.nom}`} onClick={() => reglerUn('minuteurs', r.minuteurs.filter((x) => x.nom !== m.nom))}>
                  <Trash2 aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section titre={t('reglerMinuteur')}>
        <div className="mb-4 grid grid-cols-3 gap-3">
          {champ('travail', t('travailS'), travail, setTravail, LIMITES.travail)}
          {champ('repos', t('reposS'), repos, setRepos, LIMITES.repos)}
          {champ('tours', t('toursN'), tours, setTours, LIMITES.tours)}
        </div>

        <div className="mb-4 flex flex-col gap-2 rounded-xl border bg-card p-4">
          <Label htmlFor="exo-minuteur">{t('exercicesAnnonces')}</Label>
          <p className="text-sm text-muted-foreground" id="exo-aide">
            {t('exercicesAnnoncesTexte')}
          </p>
          {exercices.length > 0 && (
            <ol className="flex flex-wrap gap-2">
              {exercices.map((id, i) => {
                const e = entree(id);
                return (
                  <li key={`${id}-${i}`} className="inline-flex items-center gap-1 rounded-md border bg-background pl-3 text-sm">
                    <span className="chiffres text-muted-foreground">{i + 1}.</span> {e ? nom(e) : id}
                    <Button variant="ghost" size="icon-sm" aria-label={`${t('retirer')} · ${e ? nom(e) : id}`} onClick={() => setExercices(exercices.filter((_, j) => j !== i))}>
                      <X aria-hidden="true" />
                    </Button>
                  </li>
                );
              })}
            </ol>
          )}
          <Input id="exo-minuteur" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('chercherExercice')} aria-describedby="exo-aide" />
          {candidats.length > 0 && (
            <ul className="flex flex-col gap-1">
              {candidats.map((e) => (
                <li key={e.id}>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full justify-start"
                    onClick={() => {
                      setExercices([...exercices, e.id]);
                      setQ('');
                    }}
                  >
                    <Plus aria-hidden="true" />
                    {nom(e)}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="mb-4 text-sm text-muted-foreground" role="status">
          {t('dureeTotale', { duree: dureeTexte(total, langue) })}
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <Button size="lg" onClick={() => aller(lienLecture(config))}>
            <Play aria-hidden="true" />
            {t('demarrer')}
          </Button>
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              enregistrer();
            }}
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nom-routine">{t('nomRoutine')}</Label>
              <Input id="nom-routine" value={nomRoutine} onChange={(e) => setNomRoutine(e.target.value)} maxLength={60} className="w-56" />
            </div>
            <Button type="submit" variant="outline" disabled={!nomRoutine.trim()}>
              <Save aria-hidden="true" />
              {t('enregistrer')}
            </Button>
          </form>
        </div>
      </Section>
    </>
  );
}
