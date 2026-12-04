// Export chiffré et verrouillage de l’espace enseignant (spec 017), par Web Crypto, sans service extérieur.
// Clé dérivée du mot de passe par PBKDF2 (SHA-256, 310 000 tours), chiffrement AES-GCM 256 bits.
const ITERATIONS = 310_000;
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const deB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function cle(motDePasse: string, sel: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(motDePasse), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sel, iterations: ITERATIONS, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export interface FichierChiffre {
  app: 'acro';
  chiffre: 1;
  sel: string;
  iv: string;
  donnees: string;
}

export const estChiffre = (x: unknown): x is FichierChiffre => typeof x === 'object' && x !== null && (x as FichierChiffre).app === 'acro' && (x as FichierChiffre).chiffre === 1;

export async function chiffrer(texte: string, motDePasse: string): Promise<FichierChiffre> {
  const sel = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const donnees = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cle(motDePasse, sel), new TextEncoder().encode(texte)));
  return { app: 'acro', chiffre: 1, sel: b64(sel), iv: b64(iv), donnees: b64(donnees) };
}

/** Déchiffre ; lève une erreur si le mot de passe est faux ou le fichier abîmé (AES-GCM vérifie l’intégrité). */
export async function dechiffrer(f: FichierChiffre, motDePasse: string): Promise<string> {
  const clair = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(f.iv) }, await cle(motDePasse, deB64(f.sel)), deB64(f.donnees));
  return new TextDecoder().decode(clair);
}

/** Empreinte du code de verrouillage local : le code lui-même n’est jamais stocké. */
export async function empreinte(code: string): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`acro|${code}`));
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
