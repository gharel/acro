// Liste des cours (spec 018) : à venir et passés, suppression directe, ordre des cours à venir réglable.
// Réorganiser garde les créneaux : le cours déplacé prend la date de l’endroit où on le pose.
import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent, type Modifier } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, CalendarPlus, GripVertical, MonitorPlay, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Chargement } from '@/components/Chargement';
import { EnTete } from '@/components/EnTete';
import { NouveauCours, PastilleGroupe, VerrouEnseignant } from '@/components/Enseignant';
import { useI18n } from '@/i18n';
import { db, type Cours, type Groupe } from '@/db/db';
import { reordonner } from '@/lib/enseignement';
import { debutJour } from '@/lib/repetition';
import { cn, maintenant } from '@/lib/utils';

export default function ListeCours() {
  return (
    <VerrouEnseignant>
      <Liste />
    </VerrouEnseignant>
  );
}

const vertical: Modifier = ({ transform }) => ({ ...transform, x: 0 });

/** Supprime un cours et son appel, avec « Annuler » pendant quelques secondes. */
export async function supprimerCours(c: Cours, message: string, annuler: string) {
  const presences = await db.presences.where('cours').equals(c.id).toArray();
  await db.transaction('rw', db.cours, db.presences, async () => {
    await db.cours.delete(c.id);
    await db.presences.bulkDelete(presences.map((p) => p.id));
  });
  toast(message, {
    // Le temps de se raviser : huit secondes.
    duration: 8000,
    action: {
      label: annuler,
      onClick: () =>
        db.transaction('rw', db.cours, db.presences, async () => {
          await db.cours.put(c);
          await db.presences.bulkPut(presences);
        }),
    },
  });
}

function Liste() {
  const { t } = useI18n();
  const cours = useLiveQuery(() => db.cours.orderBy('date').toArray(), []);
  const groupes = useLiveQuery(() => db.groupes.toArray(), []);
  const [nouveau, setNouveau] = useState(false);
  const [aujourdhui] = useState(() => debutJour(maintenant()));
  const capteurs = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  if (!cours || !groupes) return <Chargement />;

  const aVenir = cours.filter((c) => c.date >= aujourdhui);
  const passes = cours.filter((c) => c.date < aujourdhui).reverse();
  const deplacer = async (de: number, vers: number) => {
    if (de === vers || vers < 0 || vers >= aVenir.length) return;
    const dates = reordonner(aVenir, de, vers);
    await db.transaction('rw', db.cours, () => Promise.all(dates.map((d) => db.cours.update(d.id, { date: d.date }))));
  };
  const deposer = ({ active, over }: DragEndEvent) => {
    if (!over) return;
    deplacer(
      aVenir.findIndex((c) => c.id === active.id),
      aVenir.findIndex((c) => c.id === over.id),
    );
  };
  const nomDe = (id: string | number) => aVenir.find((c) => c.id === id)?.titre ?? '';

  return (
    <>
      <EnTete
        titre={t('navCours')}
        intro={t('coursListeIntro')}
        actions={
          <Button onClick={() => setNouveau(true)}>
            <CalendarPlus aria-hidden="true" />
            {t('nouveauCours')}
          </Button>
        }
      />
      <Tabs defaultValue="avenir">
        <TabsList className="mb-4">
          <TabsTrigger value="avenir">{t('aVenirN', { n: aVenir.length })}</TabsTrigger>
          <TabsTrigger value="passes">{t('passesN', { n: passes.length })}</TabsTrigger>
        </TabsList>
        <TabsContent value="avenir">
          {aVenir.length === 0 ? (
            <Vide texte={t('aucunCours')} ajouter={() => setNouveau(true)} />
          ) : (
            <DndContext
              sensors={capteurs}
              collisionDetection={closestCenter}
              modifiers={[vertical]}
              onDragEnd={deposer}
              accessibility={{
                announcements: {
                  onDragStart: ({ active }) => t('deplacerCours', { nom: nomDe(active.id) }),
                  onDragOver: () => '',
                  onDragEnd: () => '',
                  onDragCancel: () => '',
                },
                screenReaderInstructions: {
                  draggable: t('instructionsGlisser'),
                },
              }}
            >
              <SortableContext items={aVenir.map((c) => c.id)} strategy={verticalListSortingStrategy}>
                <ol className="flex flex-col gap-2">
                  {aVenir.map((c, i) => (
                    <LigneCours
                      key={c.id}
                      c={c}
                      groupes={groupes}
                      triable
                      avancer={i > 0 ? () => deplacer(i, i - 1) : undefined}
                      reculer={i < aVenir.length - 1 ? () => deplacer(i, i + 1) : undefined}
                    />
                  ))}
                </ol>
              </SortableContext>
            </DndContext>
          )}
        </TabsContent>
        <TabsContent value="passes">
          {passes.length === 0 ? (
            <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">{t('aucunCoursPasse')}</p>
          ) : (
            <ol className="flex flex-col gap-2">
              {passes.map((c) => (
                <LigneCours key={c.id} c={c} groupes={groupes} />
              ))}
            </ol>
          )}
        </TabsContent>
      </Tabs>
      {nouveau && <NouveauCours ouvert fermer={() => setNouveau(false)} />}
    </>
  );
}

function Vide({ texte, ajouter }: { texte: string; ajouter: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-6 text-center text-muted-foreground">
      <p>{texte}</p>
      <Button variant="outline" onClick={ajouter}>
        <CalendarPlus aria-hidden="true" />
        {t('nouveauCours')}
      </Button>
    </div>
  );
}

function LigneCours({ c, groupes, triable = false, avancer, reculer }: { c: Cours; groupes: Groupe[]; triable?: boolean; avancer?: () => void; reculer?: () => void }) {
  const { t, date, langue } = useI18n();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: c.id, disabled: !triable });
  const style: CSSProperties = triable ? { transform: CSS.Translate.toString(transform), transition } : {};
  const g = groupes.find((x) => x.id === c.groupe);
  const heure = new Intl.DateTimeFormat(langue === 'fr' ? 'fr-FR' : 'en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(c.date);
  return (
    <li ref={triable ? setNodeRef : undefined} style={style} className={cn('flex items-center gap-2 rounded-xl border bg-card p-2 pr-3 shadow-sm', isDragging && 'relative z-10 shadow-lg')}>
      {triable && (
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={t('deplacerCours', { nom: c.titre })}
          className="grid size-9 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none active:cursor-grabbing pointer-coarse:size-11"
        >
          <GripVertical className="size-4" aria-hidden="true" />
        </button>
      )}
      <Link to={`/enseigner/cours/${c.id}`} className={cn('min-w-0 flex-1 py-1 underline-offset-4 hover:underline', !triable && 'pl-2')}>
        <span className="flex min-w-0 items-center gap-2 font-medium break-words">
          <PastilleGroupe couleur={g?.couleur} />
          {c.titre}
        </span>
        <span className="block text-sm text-muted-foreground">{[`${date(c.date)}, ${heure}`, g?.nom, t('nBlocs', { n: c.blocs.length })].filter(Boolean).join(' · ')}</span>
      </Link>
      <div className="flex shrink-0 items-center gap-1">
        {triable && (
          <span className="flex max-sm:hidden">
            <Button variant="ghost" size="icon-sm" disabled={!avancer} onClick={avancer} aria-label={t('monterCours', { nom: c.titre })}>
              <ArrowUp aria-hidden="true" />
            </Button>
            <Button variant="ghost" size="icon-sm" disabled={!reculer} onClick={reculer} aria-label={t('descendreCours', { nom: c.titre })}>
              <ArrowDown aria-hidden="true" />
            </Button>
          </span>
        )}
        <Button asChild variant="outline" size="icon-sm">
          <Link to={`/classe/${c.id}`} aria-label={`${t('derouler')} ${c.titre}`}>
            <MonitorPlay aria-hidden="true" />
          </Link>
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground hover:text-destructive"
          onClick={() => supprimerCours(c, t('coursSupprime'), t('annuler'))}
          aria-label={t('supprimerCoursNom', { nom: c.titre })}
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}
