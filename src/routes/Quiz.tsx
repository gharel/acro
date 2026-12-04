// Quiz (spec 008) : séries de 10 questions, réponse expliquée, sans chronomètre, entièrement au clavier.
import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { CircleCheck, CircleX, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Chargement } from '@/components/Chargement';
import { EnTete } from '@/components/EnTete';
import { Picto } from '@/components/Picto';
import { useI18n } from '@/i18n';
import { entree, useGroupes, useLexique } from '@/data';
import { nouvelleGraine } from '@/lib/hasard';
import { AFFIRMATIONS, priseLisible, serie, TYPES_QUESTION, type Question, type TypeQuestion } from '@/lib/quiz';
import { plat } from '@/lib/texte';
import { cn } from '@/lib/utils';
import type { Cle } from '@/i18n/fr';

const TOUS = 'tous';

export default function Quiz() {
  const { t, nom, langue } = useI18n();
  const figures = useGroupes(['figures']);
  const lexique = useLexique();
  const [type, setType] = useState<string>(TOUS);
  const [graine, setGraine] = useState<number | null>(null);
  const [i, setI] = useState(0);
  const [choix, setChoix] = useState('');
  const [valide, setValide] = useState(false);
  const [score, setScore] = useState(0);
  const titre = useRef<HTMLHeadingElement>(null);

  const questions = useMemo(() => {
    if (!figures || !lexique || graine === null) return [];
    const sources = { termes: lexique.map((x) => ({ id: x.id, en: x.en, fr: x.fr })), figures: figures.filter((f) => f.statut === 'decrite') };
    return serie(sources, graine, type === TOUS ? TYPES_QUESTION : [type as TypeQuestion]);
  }, [figures, lexique, graine, type]);

  if (!figures || !lexique) return <Chargement />;

  const terme = (id: string) => lexique.find((x) => x.id === id)!;
  const partie = (p: string) => t(`partie_${plat(p)}` as Cle);
  const prise = (p: string) => {
    const [a, b] = priseLisible(p)!;
    return t('priseLibelle', { a: partie(a), b: partie(b) });
  };
  const libelleChoix = (q: Question, c: string): string => {
    if (q.type === 'lexique-en-fr') return terme(c).fr;
    if (q.type === 'lexique-fr-en') return terme(c).en;
    if (q.type === 'schema-nom') return nom(entree(c)!);
    if (q.type === 'nom-schema') return t('schemaNumero', { n: q.choix.indexOf(c) + 1 });
    if (q.type === 'appuis') return prise(c);
    return t(c === 'vrai' ? 'vrai' : 'faux');
  };
  const enonce = (q: Question) => {
    if (q.type === 'lexique-en-fr') return t('qLexiqueEnFr', { terme: terme(q.sujet).en });
    if (q.type === 'lexique-fr-en') return t('qLexiqueFrEn', { terme: terme(q.sujet).fr });
    if (q.type === 'schema-nom') return t('qSchemaNom');
    if (q.type === 'nom-schema') return t('qNomSchema', { nom: nom(entree(q.sujet)!) });
    if (q.type === 'appuis') return t('qAppuis', { nom: nom(entree(q.sujet)!) });
    return t(`vf_${q.sujet}` as Cle);
  };
  const explication = (q: Question) => {
    if (q.type === 'lexique-en-fr' || q.type === 'lexique-fr-en') return terme(q.sujet).definition[langue];
    if (q.type === 'securite') return t(AFFIRMATIONS.find((a) => a.id === q.sujet)!.explication as Cle);
    const e = entree(q.sujet);
    return e ? e.description[langue] : '';
  };

  const demarrer = () => {
    setGraine(nouvelleGraine());
    setI(0);
    setChoix('');
    setValide(false);
    setScore(0);
  };

  // Accueil du quiz : choix du type de questions.
  if (graine === null) {
    return (
      <>
        <EnTete titre={t('quizTitre')} intro={t('quizIntro')} />
        <div className="flex flex-col items-start gap-4 rounded-xl border bg-card p-4">
          <div className="flex w-full max-w-72 flex-col gap-1.5">
            <Label htmlFor="type-quiz">{t('typeQuestions')}</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger id="type-quiz" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TOUS}>{t('tousTypes')}</SelectItem>
                {TYPES_QUESTION.map((x) => (
                  <SelectItem key={x} value={x}>
                    {t(`typeQ_${x.replace(/-/g, '_')}` as Cle)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button size="lg" onClick={demarrer}>
            {t('commencerSerie')}
          </Button>
        </div>
      </>
    );
  }

  const fin = i >= questions.length;
  if (fin) {
    return (
      <>
        <EnTete titre={t('quizTitre')} />
        <div className="flex flex-col items-start gap-4 rounded-xl border bg-card p-6" role="status">
          <p className="text-2xl font-semibold">{t('scoreQuiz', { n: score, total: questions.length })}</p>
          <p className="text-muted-foreground">{score === questions.length ? t('quizParfait') : t('quizEncore')}</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={demarrer}>
              <RotateCcw aria-hidden="true" />
              {t('nouvelleSerie')}
            </Button>
            <Button variant="outline" onClick={() => setGraine(null)}>
              {t('changerType')}
            </Button>
            <Button variant="ghost" asChild>
              <Link to="/apprendre/cartes">{t('cartesTitre')}</Link>
            </Button>
          </div>
        </div>
      </>
    );
  }

  const q = questions[i];
  const juste = choix === q.bonne;
  const valider = () => {
    if (!choix) return;
    setValide(true);
    if (juste) setScore((s) => s + 1);
  };
  const suivante = () => {
    setI((x) => x + 1);
    setChoix('');
    setValide(false);
    requestAnimationFrame(() => titre.current?.focus());
  };

  return (
    <>
      <EnTete titre={t('quizTitre')} />
      <Progress value={(i / questions.length) * 100} className="mb-2 h-1.5" aria-label={t('questionSur', { i: i + 1, n: questions.length })} />
      <p className="mb-4 text-sm text-muted-foreground">{t('questionSur', { i: i + 1, n: questions.length })}</p>

      <form
        className="rounded-xl border bg-card p-4 shadow-sm sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (valide) suivante();
          else valider();
        }}
      >
        <h2 ref={titre} tabIndex={-1} id="enonce" className="mb-4 text-xl outline-none">
          {enonce(q)}
        </h2>
        {q.type === 'schema-nom' && <Picto id={q.sujet} nom={t('schemaMystere')} style="deux" className="mx-auto mb-4 w-48" />}

        <RadioGroup value={choix} onValueChange={(v) => !valide && setChoix(v)} aria-labelledby="enonce" className={cn('gap-2', q.type === 'nom-schema' && 'grid grid-cols-2')}>
          {q.choix.map((c) => {
            const id = `choix-${c}`;
            const bon = valide && c === q.bonne;
            const faux = valide && c === choix && !juste;
            return (
              <Label
                key={c}
                htmlFor={id}
                className={cn(
                  'flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-2 font-normal has-[[data-state=checked]]:border-primary',
                  bon && 'border-success bg-success-soft',
                  faux && 'border-destructive bg-destructive-soft',
                )}
              >
                <RadioGroupItem id={id} value={c} disabled={valide} />
                {q.type === 'nom-schema' ? (
                  <span className="flex flex-1 flex-col items-center gap-1">
                    <Picto id={c} nom="" style="deux" className="w-24" />
                    <span className="text-sm text-muted-foreground">{libelleChoix(q, c)}</span>
                  </span>
                ) : (
                  <span className="flex-1">{libelleChoix(q, c)}</span>
                )}
                {bon && <CircleCheck className="size-5 text-success" aria-hidden="true" />}
                {faux && <CircleX className="size-5 text-destructive" aria-hidden="true" />}
              </Label>
            );
          })}
        </RadioGroup>

        <div aria-live="polite" className="mt-4">
          {valide && (
            <div className={cn('rounded-md p-3', juste ? 'bg-success-soft' : 'bg-muted')}>
              <p className="font-semibold">{juste ? t('bonneReponse') : t('reponseEtait', { reponse: libelleChoix(q, q.bonne) })}</p>
              {explication(q) && <p className="mt-1 text-sm">{explication(q)}</p>}
            </div>
          )}
        </div>

        <div className="mt-4 flex gap-2">
          {valide ? (
            <Button type="submit">{i + 1 === questions.length ? t('voirScore') : t('questionSuivante')}</Button>
          ) : (
            <Button type="submit" disabled={!choix}>
              {t('valider')}
            </Button>
          )}
        </div>
      </form>
    </>
  );
}
