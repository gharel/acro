// Typographie française à l'affichage : les textes s'écrivent avec des espaces ordinaires,
// rendues insécables ici (avant : ; ! ? » %, après «, entre un nombre et son unité).
export function typo(texte) {
  return String(texte)
    .replace(/ ([:;!?»%])/g, ' $1')
    .replace(/« /g, '« ')
    .replace(/(\d) (s|min|h|cm|kg)\b/g, '$1 $2');
}

const ENTITES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (texte) => String(texte).replace(/[&<>"']/g, (c) => ENTITES[c]);

// Texte prêt à insérer dans du HTML (contenu ou attribut).
export const t = (texte) => esc(typo(texte));

// Pour chercher sans tenir compte des accents ni des majuscules.
export const normaliser = (texte) => String(texte).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
