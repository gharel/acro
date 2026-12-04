// Tirage reproductible : même graine, même suite (spec 010).
export function generateur(graine: number) {
  let a = graine >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const nouvelleGraine = () => Math.floor(Math.random() * 900000) + 100000;

/** Graine du jour (AAAAMMJJ), pour la figure du jour. */
export const graineDuJour = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
