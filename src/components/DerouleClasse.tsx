// Mode classe (spec 019) : déroulé de la séance à côté de l’étape en cours. Chaque étape se projette d’un geste ;
// en séance improvisée, la liste se réordonne (poignée, clavier ou flèches) et chaque figure se retire.
import type { CSSProperties, ReactNode } from 'react';
import { closestCorners, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent, type Modifier } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, GripVertical, MonitorPlay, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';

export interface LigneDeroule {
  id: string;
  libelle: string;
  /** Bloc du cours, ou autre nom de la figure. */
  detail?: string;
}

const vertical: Modifier = ({ transform }) => ({ ...transform, x: 0 });

export function DerouleClasse({
  lignes,
  courante,
  projeter,
  modifiable = false,
  deplacer,
  retirer,
}: {
  lignes: LigneDeroule[];
  courante: number;
  projeter: (i: number) => void;
  modifiable?: boolean;
  deplacer?: (de: number, vers: number) => void;
  retirer?: (i: number) => void;
}) {
  const { t } = useI18n();
  const capteurs = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const deposer = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id || !deplacer) return;
    deplacer(
      lignes.findIndex((l) => l.id === active.id),
      lignes.findIndex((l) => l.id === over.id),
    );
  };
  const liste = (
    <ol className="flex flex-col gap-1.5">
      {lignes.map((l, i) => (
        <Ligne key={l.id} l={l} i={i} courante={i === courante} modifiable={modifiable}>
          {/* Numéro hors du bouton : le nom accessible (« Projeter Oiseau… ») contient ainsi tout le texte visible. */}
          <span
            aria-hidden="true"
            className={cn('chiffres ml-1 grid size-6 shrink-0 place-items-center rounded-md text-xs', i === courante ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}
          >
            {i + 1}
          </span>
          <button
            type="button"
            onClick={() => projeter(i)}
            aria-current={i === courante ? 'step' : undefined}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-md px-2 py-1.5 text-left hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <span className="min-w-0 flex-1">
              <span className="sr-only">{t('projeterNom', { nom: '' }).trim()} </span>
              <span className="block font-medium break-words">{l.libelle}</span>
              {l.detail && <span className="block text-xs break-words text-muted-foreground">{l.detail}</span>}
              {/* Sous le nom, pour laisser toute la largeur au nom même à 320 px. */}
              {i === courante && (
                <span className="mt-0.5 flex items-center gap-1 text-xs font-medium text-primary">
                  <MonitorPlay className="size-3.5 shrink-0" aria-hidden="true" />
                  {t('alEcran')}
                </span>
              )}
            </span>
          </button>
          {modifiable && (
            <span className="flex shrink-0 items-center">
              <span className="flex max-sm:hidden">
                <Button variant="ghost" size="icon-sm" disabled={i === 0} onClick={() => deplacer?.(i, i - 1)} aria-label={t('monterNom', { nom: l.libelle })}>
                  <ArrowUp aria-hidden="true" />
                </Button>
                <Button variant="ghost" size="icon-sm" disabled={i === lignes.length - 1} onClick={() => deplacer?.(i, i + 1)} aria-label={t('descendreNom', { nom: l.libelle })}>
                  <ArrowDown aria-hidden="true" />
                </Button>
              </span>
              <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-destructive" onClick={() => retirer?.(i)} aria-label={t('retirerNom', { nom: l.libelle })}>
                <X aria-hidden="true" />
              </Button>
            </span>
          )}
        </Ligne>
      ))}
    </ol>
  );
  if (!modifiable) return liste;
  return (
    <DndContext
      sensors={capteurs}
      collisionDetection={closestCorners}
      modifiers={[vertical]}
      onDragEnd={deposer}
      accessibility={{
        announcements: {
          onDragStart: ({ active }) => t('deplacerNom', { nom: lignes.find((l) => l.id === active.id)?.libelle ?? '' }),
          onDragOver: () => '',
          onDragEnd: () => '',
          onDragCancel: () => '',
        },
        screenReaderInstructions: { draggable: t('instructionsGlisser') },
      }}
    >
      <SortableContext items={lignes.map((l) => l.id)} strategy={verticalListSortingStrategy}>
        {liste}
      </SortableContext>
    </DndContext>
  );
}

function Ligne({ l, courante, modifiable, children }: { l: LigneDeroule; i: number; courante: boolean; modifiable: boolean; children: ReactNode }) {
  const { t } = useI18n();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: l.id, disabled: !modifiable });
  const style: CSSProperties = modifiable ? { transform: CSS.Translate.toString(transform), transition } : {};
  return (
    <li
      ref={modifiable ? setNodeRef : undefined}
      style={style}
      className={cn('flex items-center gap-1 rounded-lg border bg-card p-1', courante && 'border-primary/50 bg-primary-soft/50', isDragging && 'relative z-10 shadow-lg')}
    >
      {modifiable && (
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={t('deplacerNom', { nom: l.libelle })}
          className="grid size-9 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none active:cursor-grabbing pointer-coarse:size-11"
        >
          <GripVertical className="size-4" aria-hidden="true" />
        </button>
      )}
      {children}
    </li>
  );
}
