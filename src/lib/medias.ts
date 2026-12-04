// Médias personnels (spec 015) : logique sans interface du lecteur d’analyse et de la gestion de la place.
// Les fichiers restent dans IndexedDB : jamais d’envoi, jamais de lien de partage.

/** Images par seconde retenues pour l’avance image par image et la précision de la boucle A-B. */
export const IPS = 30;
export const VITESSES = [0.25, 0.5, 1] as const;
export const ZOOMS = [1, 1.5, 2] as const;

export function tailleLisible(octets: number, langue: 'fr' | 'en'): string {
  const unites = langue === 'fr' ? ['o', 'Ko', 'Mo', 'Go'] : ['B', 'KB', 'MB', 'GB'];
  let v = octets;
  let i = 0;
  while (v >= 1024 && i < unites.length - 1) {
    v /= 1024;
    i++;
  }
  const n = new Intl.NumberFormat(langue === 'fr' ? 'fr-FR' : 'en-GB', { maximumFractionDigits: i === 0 ? 0 : 1 }).format(v);
  return `${n}${langue === 'fr' ? ' ' : ' '}${unites[i]}`;
}

/**
 * Boucle A-B : si la lecture atteint B (à moins d’une demi-image près), elle repart de A. Sans effet tant que la
 * boucle est incomplète, ou si l’on est avant A (retour à la main).
 */
export function bouclerAB(t: number, a: number | null, b: number | null): number {
  if (a === null || b === null || b <= a || t < a) return t;
  return t >= b - 0.5 / IPS ? a : t;
}

/** Position de l’image voisine (sens +1 ou −1), bornée au début et à la fin de la vidéo. */
export const imageVoisine = (t: number, sens: 1 | -1, duree: number) => Math.min(duree, Math.max(0, t + sens / IPS));

/** Plus de 80 % du quota du navigateur utilisé. */
export const presqueSature = (usage: number, quota: number) => quota > 0 && usage / quota > 0.8;

export const trierMedias = <T extends { date: number; reference?: boolean }>(l: T[]) => [...l].sort((a, b) => Number(!!b.reference) - Number(!!a.reference) || b.date - a.date);

/** Durée d’une vidéo lue dans ses métadonnées (sans la décoder entièrement). */
export function dureeVideo(blob: Blob): Promise<number | undefined> {
  return new Promise((ok) => {
    const url = URL.createObjectURL(blob);
    const v = document.createElement('video');
    v.preload = 'metadata';
    const fin = (d?: number) => {
      URL.revokeObjectURL(url);
      ok(d && Number.isFinite(d) ? Math.round(d * 10) / 10 : undefined);
    };
    v.onloadedmetadata = () => fin(v.duration);
    v.onerror = () => fin();
    v.src = url;
  });
}
