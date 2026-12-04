// Export des cours en calendrier .ics (specs 018 et 020), au format iCalendar (RFC 5545) : fins de ligne CRLF,
// lignes pliées à 75 octets, texte échappé. Les heures sont écrites en heure locale « flottante ».
export interface Evenement {
  uid: string;
  debut: number;
  dureeMin: number;
  titre: string;
  lieu?: string;
  description?: string;
}

const deux = (n: number) => String(n).padStart(2, '0');
const local = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}${deux(d.getMonth() + 1)}${deux(d.getDate())}T${deux(d.getHours())}${deux(d.getMinutes())}00`;
};
const utc = (t: number) =>
  new Date(t)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
export const echapper = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Plie une ligne à 75 octets UTF-8 au plus, sans couper un caractère. */
export function plier(ligne: string): string {
  const enc = new TextEncoder();
  const morceaux: string[] = [];
  let courant = '';
  let taille = 0;
  for (const c of ligne) {
    const n = enc.encode(c).length;
    const max = morceaux.length ? 74 : 75; // la suite commence par une espace
    if (taille + n > max) {
      morceaux.push(courant);
      courant = '';
      taille = 0;
    }
    courant += c;
    taille += n;
  }
  morceaux.push(courant);
  return morceaux.join('\r\n ');
}

export function ics(evenements: Evenement[], maintenant: number): string {
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Acro//Cours//FR', 'CALSCALE:GREGORIAN'];
  for (const e of evenements) {
    l.push(
      'BEGIN:VEVENT',
      `UID:${e.uid}@acro`,
      `DTSTAMP:${utc(maintenant)}`,
      `DTSTART:${local(e.debut)}`,
      `DTEND:${local(e.debut + e.dureeMin * 60_000)}`,
      `SUMMARY:${echapper(e.titre)}`,
      ...(e.lieu ? [`LOCATION:${echapper(e.lieu)}`] : []),
      ...(e.description ? [`DESCRIPTION:${echapper(e.description)}`] : []),
      'END:VEVENT',
    );
  }
  l.push('END:VCALENDAR');
  return l.map(plier).join('\r\n') + '\r\n';
}
