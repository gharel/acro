// Voix du lecteur (spec 011) : synthèse vocale du navigateur, sans réseau quand l’appareil a une voix locale.
export type Langue = 'fr' | 'en';

export const voixDisponible = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Navigateur piloté par un robot (tests) : la voix de Windows passe outre --mute-audio, on se tait. */
const navigateurPilote = () => typeof navigator !== 'undefined' && navigator.webdriver === true;

export function dire(texte: string, langue: Langue, vitesse = 1) {
  if (!voixDisponible() || !texte || navigateurPilote()) return;
  const u = new SpeechSynthesisUtterance(texte);
  u.lang = langue === 'fr' ? 'fr-FR' : 'en-GB';
  u.rate = vitesse;
  const voix = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(langue) && v.localService);
  if (voix) u.voice = voix;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

export const taire = () => voixDisponible() && speechSynthesis.cancel();

let contexte: AudioContext | null = null;
/** Bip court du décompte (séances solaires). */
export function bip(frequence = 880, duree = 0.12) {
  if (navigateurPilote()) return;
  try {
    contexte ??= new AudioContext();
    const o = contexte.createOscillator();
    const g = contexte.createGain();
    o.frequency.value = frequence;
    g.gain.setValueAtTime(0.15, contexte.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, contexte.currentTime + duree);
    o.connect(g).connect(contexte.destination);
    o.start();
    o.stop(contexte.currentTime + duree);
  } catch {
    /* pas de son disponible */
  }
}
