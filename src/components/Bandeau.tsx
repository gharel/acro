import { useIllustrations } from '@/data';

/** Illustration d’ambiance d’une page (spec 030), si elle est relue. Décorative : le texte de la page dit tout. */
export function BandeauIllustration({ cle }: { cle: string }) {
  const illus = useIllustrations();
  const img = illus?.[cle];
  if (!img) return null;
  return (
    <img
      src={`${import.meta.env.BASE_URL}illustrations/${img.fichier}`}
      alt=""
      className="mb-6 aspect-[2/1] w-full rounded-xl border object-cover sm:aspect-[3/1]"
      width={768}
      height={384}
    />
  );
}
