import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Heure courante, pour les gestionnaires d’évènements et les écrans qui affichent une durée relative. */
export const maintenant = () => Date.now();

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Télécharge un texte comme fichier (export local, rien n’est envoyé). */
export function telecharger(nom: string, contenu: string | Blob, type = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(typeof contenu === 'string' ? new Blob([contenu], { type }) : contenu);
  Object.assign(document.createElement('a'), { href: url, download: nom }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
