// Écran de lancement (spec 040, index.html) : retiré en fondu quand le premier écran est prêt, au plus tard après 10 s.
export function retirerLancement(): void {
  const l = typeof document === 'undefined' ? null : document.getElementById('lancement');
  if (!l || l.dataset.fin) return;
  l.dataset.fin = '1';
  l.setAttribute('aria-hidden', 'true');
  // La barre se remplit pendant que l’écran s’efface (son animation est en style en ligne, voir index.html).
  const avance = l.querySelector<HTMLElement>('.lancement-avance');
  if (avance) {
    avance.style.animation = 'none';
    avance.style.transform = 'scaleX(1)';
  }
  l.classList.add('fini');
  setTimeout(() => l.remove(), 300);
}
