// Thème commun aux outils de gharel.github.io : choix explicite posé avant l'affichage.
try {
  var themeChoisi = JSON.parse(localStorage.getItem('skazy-outils:theme'));
  if (themeChoisi === 'light' || themeChoisi === 'dark') document.documentElement.dataset.theme = themeChoisi;
} catch (e) { /* pas de choix : thème du système */ }

// Écran de lancement (spec 040) : pas au rechargement qui suit une mise à jour voulue (src/components/Pwa.tsx).
try {
  if (sessionStorage.getItem('acro:maj')) {
    sessionStorage.removeItem('acro:maj');
    document.documentElement.dataset.lancement = 'non';
  }
} catch (e) { /* stockage bloqué : l'écran de lancement s'affiche, sans gravité */ }
