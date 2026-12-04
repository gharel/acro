// Thème commun aux outils de gharel.github.io : choix explicite posé avant l'affichage.
try {
  var themeChoisi = JSON.parse(localStorage.getItem('skazy-outils:theme'));
  if (themeChoisi === 'light' || themeChoisi === 'dark') document.documentElement.dataset.theme = themeChoisi;
} catch (e) { /* pas de choix : thème du système */ }
