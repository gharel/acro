import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Heure courante, pour les gestionnaires d’évènements et les écrans qui affichent une durée relative. */
export const maintenant = () => Date.now();

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
