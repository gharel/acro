import { useIllustrations } from '@/data';

/** Illustration d’ambiance d’une page (spec 030), si elle est relue. Décorative : le texte de la page dit tout.
 *  Montrée entière (carrée), jamais recadrée : un recadrage coupait les têtes. */
export function BandeauIllustration({ cle }: { cle: string }) {
  const illus = useIllustrations();
  const img = illus?.[cle];
  if (!img) return null;
  return (
    <img src={`${import.meta.env.BASE_URL}illustrations/${img.fichier}`} alt="" className="mb-6 aspect-square w-40 rounded-2xl border bg-[#f6efe3] object-cover sm:w-52" width={208} height={208} />
  );
}
