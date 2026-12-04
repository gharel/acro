// Acro : navigation par ancre, écrans, lecteur d'enchaînements, thème.

import { POSTURES, FAMILLES, NIVEAUX, ROLES, ENCHAINEMENTS, posture, transition, suivantes, precedentes } from './postures.js';
import { schema } from './figures.js';
import { t, typo, normaliser } from './typo.js';
import * as S from './stockage.js';
import { niveauDe, estValide, tirer } from './enchainements.js';

const $ = (sel, racine = document) => racine.querySelector(sel);
const $$ = (sel, racine = document) => [...racine.querySelectorAll(sel)];
const main = $('#contenu');
const lecteurEl = $('#lecteur');
const icone = (id) => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;
const annoncer = (texte) => { $('#annonce').textContent = ''; setTimeout(() => { $('#annonce').textContent = typo(texte); }, 30); };

const nomNiveau = (n) => `Niveau ${n} · ${NIVEAUX[n].nom}`;
const dessin = (p, decrit = false, serre = false) => schema(p.figure, { titre: decrit ? t(`Schéma de la posture ${p.nom}`) : '', serre });
const legende = (p) => p.roles.includes('duo')
  ? '<p class="legende"><span><i class="l-base"></i>Partenaire 1</span><span><i class="l-voltige"></i>Partenaire 2</span></p>'
  : '<p class="legende"><span><i class="l-base"></i>Base</span><span><i class="l-voltige"></i>Voltige</span></p>';

function badgesStatut(p) {
  return p.roles.map((r) => {
    const n = S.statut(p.id, r);
    if (!n) return '';
    const role = p.roles.length > 1 ? `${ROLES[r].nom} : ` : '';
    return n === 2
      ? `<span class="ui-badge ui-badge--success">${t(role + 'acquise')}</span>`
      : `<span class="ui-badge badge-cours">${t(role + 'en cours')}</span>`;
  }).join('');
}

function lienFigure(p, sousTitre) {
  return `<li><a class="lien-figure" href="#posture/${p.id}">${dessin(p, false, true)}<span><strong>${t(p.nom)}</strong><small>${t(sousTitre)}</small></span>${icone('chevron')}</a></li>`;
}

// ---------- Postures ----------
const filtres = { q: '', famille: '', niveau: '' };

function ecranPostures() {
  main.innerHTML = `
  <div class="ecran">
    <div class="ecran__tete">
      <h1>Postures</h1>
      <p>${t(`${POSTURES.length} figures, des premiers appuis aux équilibres hauts. Ouvrez-en une pour ses points de contact et les consignes de chaque rôle.`)}</p>
    </div>
    <div class="filtres" role="search">
      <div class="recherche">
        <label class="sr-only" for="f-q">Chercher une posture</label>
        ${icone('recherche')}
        <input id="f-q" class="ui-input" type="search" autocomplete="off" placeholder="${t('Chercher une posture')}" aria-describedby="f-aide">
      </div>
      <div>
        <label class="sr-only" for="f-famille">Filtrer par famille</label>
        <select id="f-famille" class="ui-select">
          <option value="">Famille</option>
          ${Object.entries(FAMILLES).map(([id, f]) => `<option value="${id}">${t(f.nom)}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="sr-only" for="f-niveau">Filtrer par niveau</label>
        <select id="f-niveau" class="ui-select">
          <option value="">Niveau</option>
          ${Object.keys(NIVEAUX).map((n) => `<option value="${n}">${t(nomNiveau(n))}</option>`).join('')}
        </select>
      </div>
    </div>
    <p id="f-aide" class="sr-only">Par son nom français ou anglais.</p>
    <p id="f-compte" class="petit muet" aria-live="polite"></p>
    <ul id="grille" class="grille"></ul>
  </div>`;
  $('#f-q').value = filtres.q;
  $('#f-famille').value = filtres.famille;
  $('#f-niveau').value = filtres.niveau;
  const maj = () => {
    filtres.q = $('#f-q').value;
    filtres.famille = $('#f-famille').value;
    filtres.niveau = $('#f-niveau').value;
    remplirGrille();
  };
  $('#f-q').addEventListener('input', maj);
  $('#f-famille').addEventListener('change', maj);
  $('#f-niveau').addEventListener('change', maj);
  remplirGrille();
}

function remplirGrille() {
  const q = normaliser(filtres.q.trim());
  const liste = POSTURES.filter((p) =>
    (!q || normaliser(p.nom + ' ' + p.anglais).includes(q)) &&
    (!filtres.famille || p.famille === filtres.famille) &&
    (!filtres.niveau || p.niveau === Number(filtres.niveau)));
  $('#f-compte').textContent = typo(liste.length === POSTURES.length ? `${liste.length} figures` : liste.length > 1 ? `${liste.length} figures sur ${POSTURES.length}` : liste.length === 1 ? `1 figure sur ${POSTURES.length}` : 'Aucune figure');
  $('#grille').innerHTML = liste.length
    ? liste.map((p) => `
      <li><a class="carte-posture" href="#posture/${p.id}">
        ${dessin(p)}
        <h2>${t(p.nom)}</h2>
        <p class="anglais" lang="en">${t(p.anglais)}</p>
        <div class="badges"><span class="ui-badge ui-badge--secondary">${t(`Niveau ${p.niveau}`)}</span><span class="ui-badge ui-badge--outline">${t(FAMILLES[p.famille].nom)}</span>${badgesStatut(p)}</div>
      </a></li>`).join('')
    : `<li class="vide">${t('Aucune figure ne correspond. Essayez un autre mot ou retirez un filtre.')}</li>`;
}

// ---------- Détail d'une posture ----------
function ecranPosture(id) {
  const p = posture(id);
  if (!p) return ecranIntrouvable();
  const roles = [...p.roles, ...(p.consignes.parade ? ['parade'] : [])];
  const nomRole = (r) => (r === 'parade' ? 'Parade' : ROLES[r].nom);
  const vers = suivantes(id), depuis = precedentes(id);
  main.innerHTML = `
  <div class="ecran">
    <a class="ui-btn ui-btn--ghost ui-btn--sm lien-retour" href="#postures">${icone('retour')}Postures</a>
    <div class="ecran__tete">
      <h1 tabindex="-1">${t(p.nom)}</h1>
      <p lang="en">${t(p.anglais)}</p>
      <div class="badges"><span class="ui-badge ui-badge--secondary">${t(nomNiveau(p.niveau))}</span><span class="ui-badge ui-badge--outline">${t(FAMILLES[p.famille].nom)}</span></div>
    </div>
    <div class="detail">
      <div class="detail__visuel">
        ${dessin(p, true)}
        ${legende(p)}
        <section class="ui-card">
          <h2>Points de contact</h2>
          <ul class="contacts">${p.contacts.map((c) => `<li>${t(c)}</li>`).join('')}</ul>
        </section>
      </div>
      <div class="detail__texte">
        <p class="resume">${t(p.resume)}</p>
        <section class="section">
          <h2>Entrée</h2>
          <ol>${p.entree.map((e) => `<li>${t(e)}</li>`).join('')}</ol>
        </section>
        <section class="section">
          <h2 id="titre-consignes">Consignes</h2>
          ${roles.length > 1 ? `<div class="ui-tabs" role="tablist" aria-labelledby="titre-consignes">
            ${roles.map((r, i) => `<button class="ui-tabs__trigger" type="button" role="tab" id="tab-${r}" aria-controls="pan-${r}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${t(nomRole(r))}</button>`).join('')}
          </div>` : ''}
          ${roles.map((r, i) => `<div class="panneau" role="${roles.length > 1 ? 'tabpanel' : 'region'}" id="pan-${r}" aria-labelledby="${roles.length > 1 ? 'tab-' + r : 'titre-consignes'}" ${i ? 'hidden' : ''}><ul>${p.consignes[r].map((c) => `<li>${t(c)}</li>`).join('')}</ul></div>`).join('')}
        </section>
        ${p.attention.map((a) => `<div class="ui-alert" role="note">${icone('attention')}<p class="ui-alert__title">Attention</p><p class="ui-alert__description">${t(a)}</p></div>`).join('')}
        ${p.prerequis.length ? `<section class="section"><h2>À maîtriser avant</h2><ul class="liens-figures">${p.prerequis.map((r) => lienFigure(posture(r), nomNiveau(posture(r).niveau))).join('')}</ul></section>` : ''}
        <section class="section">
          <h2>Transitions</h2>
          ${vers.length || depuis.length ? `
            ${vers.length ? `<h3>Vers</h3><ul class="liens-figures">${vers.map((tr) => lienFigure(posture(tr.vers), tr.consigne)).join('')}</ul>` : ''}
            ${depuis.length ? `<h3>Depuis</h3><ul class="liens-figures">${depuis.map((tr) => lienFigure(posture(tr.de), tr.consigne)).join('')}</ul>` : ''}`
            : `<p class="muet">${t('Pas de transition dans la bibliothèque : on entre dans cette figure et on en sort depuis le sol.')}</p>`}
        </section>
        <section class="ui-card">
          <h2>Où j’en suis</h2>
          <div class="statuts">
            ${p.roles.map((r) => `
              <div class="statut">
                <span id="st-${r}">${t(ROLES[r].nom)}</span>
                <div class="ui-tabs" role="radiogroup" aria-labelledby="st-${r}">
                  ${S.STATUTS.map((nom, n) => `<label class="ui-tabs__trigger"><input class="sr-only" type="radio" name="st-${r}" value="${n}" data-role="${r}" ${S.statut(id, r) === n ? 'checked' : ''}>${t(nom)}</label>`).join('')}
                </div>
              </div>`).join('')}
          </div>
          <div class="ui-field">
            <label class="ui-label" for="note">Mes notes</label>
            <textarea id="note" class="ui-textarea" rows="3" placeholder="${t('Réglages, sensations, partenaires…')}"></textarea>
          </div>
        </section>
      </div>
    </div>
  </div>`;
  $('#note').value = S.note(id);
  $('#note').addEventListener('input', (e) => S.poserNote(id, e.target.value));
  $$('input[data-role]').forEach((radio) => radio.addEventListener('change', () => {
    S.poserStatut(id, radio.dataset.role, Number(radio.value));
    annoncer(`${ROLES[radio.dataset.role].nom} : ${S.STATUTS[radio.value].toLowerCase()}`);
  }));
  // Onglets des consignes : clic et flèches du clavier
  const onglets = $$('[role="tab"]');
  const choisir = (tab) => {
    onglets.forEach((o) => { const actif = o === tab; o.setAttribute('aria-selected', actif); o.tabIndex = actif ? 0 : -1; $('#' + o.getAttribute('aria-controls')).hidden = !actif; });
  };
  onglets.forEach((o, i) => {
    o.addEventListener('click', () => choisir(o));
    o.addEventListener('keydown', (e) => {
      const pas = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!pas) return;
      const cible = onglets[(i + pas + onglets.length) % onglets.length];
      cible.focus();
      choisir(cible);
    });
  });
}

// ---------- Enchaînements ----------
function carteEnchainement(e, perso = false) {
  return `
  <article class="ui-card">
    <div class="section__tete"><h3>${t(e.nom)}</h3><span class="ui-badge ui-badge--secondary">${t(`Niveau ${niveauDe(e.etapes)}`)}</span></div>
    ${e.description ? `<p class="petit muet">${t(e.description)}</p>` : ''}
    <ol class="chaine">${e.etapes.map((id) => `<li>${t(posture(id).nom)}</li>`).join('')}</ol>
    <div class="ligne-actions">
      <a class="ui-btn ui-btn--sm" href="#lecture/${e.id}">${icone('lecture')}Lancer</a>
      ${perso ? `<button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" data-supprimer="${e.id}">${icone('supprimer')}Supprimer</button>` : ''}
    </div>
  </article>`;
}

function ecranEnchainements() {
  const miens = S.mesEnchainements().filter((e) => estValide(e.etapes));
  main.innerHTML = `
  <div class="ecran">
    <div class="ecran__tete">
      <h1>Enchaînements</h1>
      <p>${t('Des figures reliées par des transitions connues. Lancez-en un et suivez-le pas à pas, téléphone posé à côté du tapis.')}</p>
    </div>
    <section class="section">
      <h2>Proposés</h2>
      <div class="liste-cartes">${ENCHAINEMENTS.map((e) => carteEnchainement(e)).join('')}</div>
    </section>
    <section class="section">
      <h2>Les vôtres</h2>
      ${miens.length ? `<div class="liste-cartes">${miens.map((e) => carteEnchainement(e, true)).join('')}</div>` : `<p class="muet">${t('Composez un enchaînement ci-dessous, puis enregistrez-le : il apparaîtra ici.')}</p>`}
    </section>
    <section class="ui-card" id="atelier" aria-labelledby="titre-atelier">
      <h2 id="titre-atelier">Composer</h2>
      <p class="petit muet">${t('Après chaque figure, seules les transitions connues sont proposées.')}</p>
      <div id="compo"></div>
      <hr class="ui-separator">
      <h3>Tirer au sort</h3>
      <div class="champ-ligne">
        <div class="ui-field"><label class="ui-label" for="t-niveau">Niveau maximum</label>
          <select id="t-niveau" class="ui-select">${Object.keys(NIVEAUX).map((n) => `<option value="${n}" ${n === '2' ? 'selected' : ''}>${t(nomNiveau(n))}</option>`).join('')}</select></div>
        <div class="ui-field"><label class="ui-label" for="t-longueur">Nombre de figures</label>
          <select id="t-longueur" class="ui-select">${[3, 4, 5, 6, 8].map((n) => `<option value="${n}" ${n === 5 ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <button id="t-tirer" class="ui-btn ui-btn--outline" type="button">${icone('hasard')}Tirer</button>
      </div>
      <label class="ligne-actions petit"><input id="t-miennes" class="ui-switch" type="checkbox" role="switch">${t('Seulement les figures que je travaille ou que j’ai acquises')}</label>
      <p id="t-message" class="petit muet" aria-live="polite"></p>
    </section>
  </div>`;
  remplirAtelier();
  $('#t-tirer').addEventListener('click', () => {
    const miennes = $('#t-miennes').checked;
    const etapes = tirer({
      niveauMax: Number($('#t-niveau').value),
      longueur: Number($('#t-longueur').value),
      permise: miennes ? (id) => S.meilleurStatut(posture(id)) > 0 : undefined,
    });
    $('#t-message').textContent = typo(etapes.length < 2
      ? 'Pas assez de figures reliées entre elles. Notez d’abord des figures en cours ou acquises, ou retirez ce filtre.'
      : etapes.length < Number($('#t-longueur').value) ? `Seulement ${etapes.length} figures reliées à ce niveau.` : '');
    if (etapes.length >= 2) { S.poserComposition(etapes); remplirAtelier(); annoncer(`Enchaînement tiré : ${etapes.map((id) => posture(id).nom).join(', ')}`); }
  });
  $$('[data-supprimer]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.confirme) { S.supprimerEnchainement(b.dataset.supprimer); ecranEnchainements(); annoncer('Enchaînement supprimé'); return; }
    b.dataset.confirme = '1';
    b.innerHTML = `${icone('supprimer')}Confirmer`;
    b.classList.replace('ui-btn--ghost', 'ui-btn--destructive');
    setTimeout(() => { if (b.isConnected) { delete b.dataset.confirme; b.innerHTML = `${icone('supprimer')}Supprimer`; b.classList.replace('ui-btn--destructive', 'ui-btn--ghost'); } }, 4000);
  }));
}

function remplirAtelier() {
  const etapes = S.composition().filter((id) => posture(id));
  const derniere = etapes[etapes.length - 1];
  const reliees = [...new Set(POSTURES.filter((p) => suivantes(p.id).length).map((p) => p.id))];
  const options = derniere ? suivantes(derniere).map((tr) => tr.vers) : reliees;
  const zone = $('#compo');
  zone.innerHTML = `
    ${etapes.length ? `<ol class="chaine" aria-label="Enchaînement en cours">${etapes.map((id) => `<li>${t(posture(id).nom)}</li>`).join('')}</ol>` : ''}
    <div class="section">
      <h3>${etapes.length ? 'Figure suivante' : 'Figure de départ'}</h3>
      ${options.length ? `<div class="choix">${options.map((id) => `<button class="ui-btn ui-btn--outline ui-btn--sm" type="button" data-ajouter="${id}">${icone('ajouter')}${t(posture(id).nom)}<span class="sr-only">${t(`, niveau ${posture(id).niveau}`)}</span></button>`).join('')}</div>`
        : `<p class="petit muet">${t('Aucune transition connue depuis cette figure.')}</p>`}
    </div>
    ${etapes.length ? `
    <div class="ligne-actions">
      <button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" data-compo="retirer">${icone('annuler')}Retirer la dernière</button>
      <button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" data-compo="vider">${icone('supprimer')}Tout effacer</button>
    </div>
    <div class="champ-ligne">
      <div class="ui-field"><label class="ui-label" for="c-nom">Nom</label><input id="c-nom" class="ui-input" type="text" maxlength="60" placeholder="Mon enchaînement"></div>
      <button class="ui-btn ui-btn--outline" type="button" data-compo="enregistrer" ${etapes.length < 2 ? 'disabled' : ''}>${icone('enregistrer')}Enregistrer</button>
      <a class="ui-btn" href="#lecture/composition">${icone('lecture')}Lancer</a>
    </div>` : ''}`;
  $$('[data-ajouter]', zone).forEach((b) => b.addEventListener('click', () => {
    S.poserComposition([...etapes, b.dataset.ajouter]);
    remplirAtelier();
    annoncer(`${posture(b.dataset.ajouter).nom} ajoutée`);
    $('#compo [data-ajouter]')?.focus();
  }));
  $$('[data-compo]', zone).forEach((b) => b.addEventListener('click', () => {
    const action = b.dataset.compo;
    if (action === 'retirer') { S.poserComposition(etapes.slice(0, -1)); remplirAtelier(); $('#compo button')?.focus(); }
    if (action === 'vider') { S.poserComposition([]); remplirAtelier(); $('#compo button')?.focus(); }
    if (action === 'enregistrer') {
      const nom = $('#c-nom').value.trim() || `Mon enchaînement ${S.mesEnchainements().length + 1}`;
      S.enregistrerEnchainement(nom, etapes);
      ecranEnchainements();
      annoncer(`« ${nom} » enregistré`);
    }
  }));
}

// ---------- Lecteur ----------
const lecteur = { etapes: [], nom: '', index: 0, enCours: false, debut: 0, ecoule: 0, minuteur: 0, verrou: null, retour: null };

function trouverEnchainement(id) {
  if (id === 'composition') return { nom: 'Votre composition', etapes: S.composition() };
  return ENCHAINEMENTS.find((e) => e.id === id) || S.mesEnchainements().find((e) => e.id === id);
}

function ouvrirLecteur(id) {
  const e = trouverEnchainement(id);
  if (!e || !estValide(e.etapes)) { location.replace('#enchainements'); return; }
  const dejaOuvert = !lecteurEl.hidden;
  Object.assign(lecteur, { etapes: e.etapes, nom: e.nom, index: 0, enCours: false, ecoule: 0, fini: false });
  if (!dejaOuvert) lecteur.retour = document.activeElement;
  lecteurEl.hidden = false;
  $$('body > header, .coque, .pied, .onglets').forEach((el) => { el.inert = true; });
  document.documentElement.style.overflow = 'hidden';
  garderEcran(true);
  afficherEtape(true);
}

function fermerLecteur(naviguer = true) {
  if (lecteurEl.hidden) return;
  arreterMinuteur();
  window.speechSynthesis?.cancel();
  lecteurEl.hidden = true;
  lecteurEl.innerHTML = '';
  $$('body > header, .coque, .pied, .onglets').forEach((el) => { el.inert = false; });
  document.documentElement.style.overflow = '';
  garderEcran(false);
  if (naviguer) location.hash = '#enchainements';
  lecteur.retour?.focus?.();
}

async function garderEcran(oui) {
  try {
    if (oui && 'wakeLock' in navigator && !lecteur.verrou) lecteur.verrou = await navigator.wakeLock.request('screen');
    if (!oui && lecteur.verrou) { await lecteur.verrou.release(); lecteur.verrou = null; }
  } catch { /* écran gardé allumé indisponible : sans conséquence */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !lecteurEl.hidden) { lecteur.verrou = null; garderEcran(true); }
});

function parler(texte) {
  if (!S.reglagesLecture().voix || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(texte);
  u.lang = 'fr-FR';
  const voix = speechSynthesis.getVoices().filter((v) => v.lang?.startsWith('fr'));
  u.voice = voix.find((v) => v.localService) || voix[0] || null;
  speechSynthesis.speak(u);
}

function afficherEtape(focusTitre = false) {
  const { etapes, index } = lecteur;
  const r = S.reglagesLecture();
  if (lecteur.fini) {
    lecteurEl.innerHTML = `
    <div class="lecteur__boite">
      <div class="lecteur__tete"><button class="ui-btn ui-btn--ghost ui-btn--icon" type="button" data-l="fermer" aria-label="Fermer la lecture">${icone('fermer')}</button><p>${t(lecteur.nom)}</p></div>
      <div class="fin">
        <h2 id="lecteur-titre" tabindex="-1">${t('Enchaînement terminé')}</h2>
        <p class="muet">${t(`${etapes.length} figures. Redescendez en douceur et dites-vous ce qui a marché.`)}</p>
        <div class="ligne-actions"><button class="ui-btn" type="button" data-l="recommencer">${icone('annuler')}Recommencer</button><button class="ui-btn ui-btn--outline" type="button" data-l="fermer">Fermer</button></div>
      </div>
    </div>`;
    brancherLecteur();
    $('#lecteur-titre').focus();
    parler('Enchaînement terminé');
    return;
  }
  const p = posture(etapes[index]);
  const tr = index > 0 ? transition(etapes[index - 1], p.id) : null;
  const conseils = p.roles.includes('duo') ? [p.consignes.duo[0]] : [p.consignes.base[0], p.consignes.voltige[0]];
  lecteurEl.innerHTML = `
  <div class="lecteur__boite">
    <div class="lecteur__tete">
      <button class="ui-btn ui-btn--ghost ui-btn--icon" type="button" data-l="fermer" aria-label="Fermer la lecture">${icone('fermer')}</button>
      <p>${t(`${lecteur.nom} · étape ${index + 1} sur ${etapes.length}`)}</p>
    </div>
    <div class="temps" ${r.duree ? '' : 'hidden'}><i></i></div>
    ${dessin(p, true)}
    <div class="lecteur__nom"><h2 id="lecteur-titre" tabindex="-1">${t(p.nom)}</h2><p class="muet" lang="en">${t(p.anglais)}</p></div>
    <p class="lecteur__transition"><strong>${tr ? t('Pour y aller :') : t('Entrée :')}</strong> ${t(tr ? tr.consigne : p.entree[0])}</p>
    <ul class="petit">${conseils.map((c, i) => `<li>${p.roles.includes('duo') ? '' : `<strong>${i ? 'Voltige' : 'Base'}${typo(' :')}</strong> `}${t(c)}</li>`).join('')}</ul>
    <div class="lecteur__commandes${r.duree ? '' : ' sans-minuteur'}">
      <button class="ui-btn ui-btn--outline" type="button" data-l="precedent" ${index === 0 ? 'disabled' : ''}>${icone('precedent')}Précédente</button>
      <button class="ui-btn principal" type="button" data-l="minuteur" ${r.duree ? '' : 'hidden'} aria-label="${lecteur.enCours ? 'Mettre en pause' : `Lancer le minuteur de ${r.duree} secondes`}">${icone(lecteur.enCours ? 'pause' : 'lecture')}</button>
      <button class="ui-btn ui-btn--outline" type="button" data-l="suivant">${index === etapes.length - 1 ? 'Terminer' : 'Suivante'}${icone('suivant')}</button>
    </div>
    <div class="lecteur__reglages">
      <span id="l-duree-titre">Temps par figure</span>
      <div class="ui-tabs" role="radiogroup" aria-labelledby="l-duree-titre">
        ${[[0, 'Libre'], [20, '20 s'], [40, '40 s'], [60, '60 s']].map(([v, nom]) => `<label class="ui-tabs__trigger"><input class="sr-only" type="radio" name="l-duree" value="${v}" ${r.duree === v ? 'checked' : ''}>${t(nom)}</label>`).join('')}
      </div>
      ${'speechSynthesis' in window ? `<label><input class="ui-switch" type="checkbox" role="switch" data-l="voix" ${r.voix ? 'checked' : ''}>${t('Annoncer à voix haute')}</label>` : ''}
    </div>
  </div>`;
  brancherLecteur();
  majTemps();
  if (focusTitre) $('#lecteur-titre').focus();
}

function brancherLecteur() {
  $$('[data-l]', lecteurEl).forEach((b) => {
    const action = b.dataset.l;
    b.addEventListener(action === 'voix' ? 'change' : 'click', () => {
      if (action === 'fermer') fermerLecteur();
      if (action === 'precedent') aller(-1);
      if (action === 'suivant') aller(1);
      if (action === 'recommencer') { Object.assign(lecteur, { index: 0, fini: false, ecoule: 0 }); afficherEtape(true); parler(posture(lecteur.etapes[0]).nom); }
      if (action === 'minuteur') { lecteur.enCours ? arreterMinuteur() : lancerMinuteur(); afficherEtape(); $('[data-l="minuteur"]', lecteurEl)?.focus(); }
      if (action === 'voix') { S.poserReglagesLecture({ voix: b.checked }); if (b.checked) parler(posture(lecteur.etapes[lecteur.index]).nom); }
    });
  });
  $$('input[name="l-duree"]', lecteurEl).forEach((radio) => radio.addEventListener('change', () => {
    arreterMinuteur();
    lecteur.ecoule = 0;
    S.poserReglagesLecture({ duree: Number(radio.value) });
    afficherEtape();
    $('input[name="l-duree"]:checked', lecteurEl)?.focus();
  }));
}

function aller(pas) {
  const { etapes } = lecteur;
  lecteur.ecoule = 0;
  lecteur.debut = performance.now();
  if (pas > 0 && lecteur.index === etapes.length - 1) { arreterMinuteur(); lecteur.fini = true; afficherEtape(); return; }
  lecteur.index = Math.max(0, Math.min(etapes.length - 1, lecteur.index + pas));
  afficherEtape(true);
  parler(posture(etapes[lecteur.index]).nom);
}

function lancerMinuteur() {
  lecteur.enCours = true;
  lecteur.debut = performance.now() - lecteur.ecoule;
  clearInterval(lecteur.minuteur);
  lecteur.minuteur = setInterval(() => {
    lecteur.ecoule = performance.now() - lecteur.debut;
    if (lecteur.ecoule >= S.reglagesLecture().duree * 1000) {
      const derniere = lecteur.index === lecteur.etapes.length - 1;
      aller(1);
      if (derniere) arreterMinuteur();
    }
    majTemps();
  }, 100);
}
function arreterMinuteur() {
  lecteur.enCours = false;
  clearInterval(lecteur.minuteur);
}
function majTemps() {
  const barre = $('.temps i', lecteurEl);
  const duree = S.reglagesLecture().duree;
  if (barre && duree) barre.style.setProperty('--avance', Math.min(1, lecteur.ecoule / (duree * 1000)).toFixed(3));
}

document.addEventListener('keydown', (e) => {
  if (lecteurEl.hidden) return;
  if (e.key === 'Escape') { e.preventDefault(); fermerLecteur(); }
  if (e.target.closest('input, textarea, select')) return;
  if (e.key === 'ArrowRight') aller(1);
  if (e.key === 'ArrowLeft' && !lecteur.fini) aller(-1);
});

// ---------- Progrès ----------
function ecranProgres() {
  const compter = (role) => {
    const concernees = POSTURES.filter((p) => p.roles.includes(role));
    const acquises = concernees.filter((p) => S.statut(p.id, role) === 2).length;
    const cours = concernees.filter((p) => S.statut(p.id, role) === 1).length;
    return { total: concernees.length, acquises, cours };
  };
  const enCours = POSTURES.filter((p) => p.roles.some((r) => S.statut(p.id, r) === 1));
  // Prochaines : prérequis acquis, et pas plus d'un niveau au-dessus des figures déjà acquises.
  const niveauAtteint = Math.max(0, ...POSTURES.filter((p) => S.meilleurStatut(p) === 2).map((p) => p.niveau));
  const prochaines = POSTURES.filter((p) =>
    S.meilleurStatut(p) === 0 && p.niveau <= niveauAtteint + 1 &&
    p.prerequis.every((r) => S.meilleurStatut(posture(r)) === 2));
  const rolesEnCours = (p) => p.roles.filter((r) => S.statut(p.id, r) === 1).map((r) => ROLES[r].nom).join(' et ');
  main.innerHTML = `
  <div class="ecran">
    <div class="ecran__tete">
      <h1>Progrès</h1>
      <p>${t('Notez sur chaque posture où vous en êtes, en base et en voltige : Acro en déduit les figures à aborder ensuite.')}</p>
    </div>
    <div class="compteurs">
      ${['base', 'voltige'].map((role) => {
        const c = compter(role);
        return `<section class="ui-card compteur" aria-labelledby="c-${role}">
          <h2 id="c-${role}">${t(ROLES[role].nom)}</h2>
          <p><strong>${c.acquises}</strong> <span class="muet">${t(`acquise${c.acquises > 1 ? 's' : ''} sur ${c.total}`)}</span></p>
          <div class="barre" aria-hidden="true"><i class="b-acquise" style="width:${(100 * c.acquises) / c.total}%"></i><i class="b-cours" style="width:${(100 * c.cours) / c.total}%"></i></div>
          <p class="petit muet">${t(`${c.cours} en cours`)}</p>
        </section>`;
      }).join('')}
    </div>
    <section class="section">
      <h2>En cours</h2>
      ${enCours.length ? `<ul class="liens-figures">${enCours.map((p) => lienFigure(p, `${rolesEnCours(p)} · ${nomNiveau(p.niveau)}`)).join('')}</ul>`
        : `<p class="muet">${t('Aucune figure en cours. Ouvrez une posture et choisissez « En cours » dans « Où j’en suis ».')}</p>`}
    </section>
    <section class="section">
      <div class="section__tete"><h2>Prochaines figures</h2></div>
      <p class="petit muet">${t('Leurs prérequis sont acquis, dans un rôle au moins, et elles ne dépassent pas d’un niveau vos figures acquises.')}</p>
      ${prochaines.length ? `<ul class="liens-figures">${prochaines.map((p) => lienFigure(p, nomNiveau(p.niveau))).join('')}</ul>` : `<p class="muet">${t('Rien de nouveau pour l’instant : consolidez les figures en cours.')}</p>`}
    </section>
    <section class="section">
      <h2>Vos données</h2>
      <p class="petit muet">${t('Elles restent dans ce navigateur. Exportez-les pour les garder ou les passer sur un autre appareil.')}</p>
      <div class="ligne-actions">
        <button class="ui-btn ui-btn--outline ui-btn--sm" type="button" id="d-exporter">Exporter</button>
        <button class="ui-btn ui-btn--outline ui-btn--sm" type="button" id="d-importer">Importer</button>
        <input id="d-fichier" type="file" accept="application/json,.json" hidden>
        <button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" id="d-effacer">${icone('supprimer')}Effacer ma progression</button>
      </div>
      <p id="d-message" class="petit" role="status"></p>
    </section>
  </div>`;
  $('#d-exporter').addEventListener('click', () => {
    const lien = document.createElement('a');
    lien.href = URL.createObjectURL(new Blob([JSON.stringify(S.exporter(), null, 2)], { type: 'application/json' }));
    lien.download = `envol-${new Date().toISOString().slice(0, 10)}.json`;
    lien.click();
    URL.revokeObjectURL(lien.href);
  });
  $('#d-importer').addEventListener('click', () => $('#d-fichier').click());
  $('#d-fichier').addEventListener('change', async (e) => {
    const fichier = e.target.files[0];
    if (!fichier) return;
    try {
      S.importer(JSON.parse(await fichier.text()), new Set(POSTURES.map((p) => p.id)));
      ecranProgres();
      $('#d-message').textContent = typo('Données importées.');
    } catch (erreur) {
      $('#d-message').textContent = typo(`Import refusé, rien n’a changé : ${erreur instanceof SyntaxError ? 'le fichier n’est pas lisible.' : erreur.message}`);
    }
  });
  $('#d-effacer').addEventListener('click', (e) => {
    const b = e.currentTarget;
    if (b.dataset.confirme) { S.effacerProgres(); ecranProgres(); $('#d-message').textContent = typo('Progression et notes effacées.'); return; }
    b.dataset.confirme = '1';
    b.innerHTML = `${icone('supprimer')}${t('Confirmer : tout effacer')}`;
    b.classList.replace('ui-btn--ghost', 'ui-btn--destructive');
  });
}

// ---------- Avant de voler ----------
function ecranSecurite() {
  const regles = [
    ['Apprenez avec quelqu’un d’expérimenté', 'Acro aide à se souvenir et à préparer une séance. Il ne remplace pas un enseignant : les figures et les transitions s’apprennent en personne.'],
    ['Trois rôles, pas deux', 'Pour toute figure nouvelle, une parade se tient prête. Son seul travail est la sécurité de la voltige : elle ne participe pas à la figure.'],
    ['Convenez des mots avant de monter', 'Un mot pour descendre tout de suite (« stop » ou « descends ») que tout le monde entend et respecte. La base dit quand elle force, la voltige quand elle vacille.'],
    ['Chacun peut dire non', 'Toute personne peut refuser de baser, de voler ou de parer une figure, sans se justifier.'],
    ['Échauffez-vous', 'Poignets, épaules, hanches et gainage, quelques minutes avant de voler.'],
    ['Progressez par paliers', 'Une figure après ses prérequis. Une inversion seulement si la voltige tient une chandelle ou un poirier contre un mur.'],
    ['Préparez la place', 'Un sol souple et dégagé, des ongles courts, pas de bijoux, des vêtements près du corps.'],
    ['Redescendez au moindre doute', 'Une douleur, un vertige ou une prise qui glisse : on redescend, on en parle, on recommence plus tard.'],
  ];
  const glossaire = [
    ['Base', 'La personne qui porte, allongée ou debout. Elle a le plus de points d’appui au sol.'],
    ['Voltige', 'La personne portée. En anglais : flyer.'],
    ['Parade', 'La personne qui veille à la sécurité de la voltige. En anglais : spotter.'],
    ['Base allongée', 'La base est sur le dos et porte avec les jambes et les bras. En anglais : L-basing.'],
    ['Vol thérapeutique', 'Des vols lents et relâchés, où la voltige se laisse porter.'],
    ['Inversion', 'Une figure tête en bas.'],
    ['Machine à laver', 'Un enchaînement qui revient à son point de départ et peut tourner en boucle. En anglais : washing machine.'],
  ];
  main.innerHTML = `
  <div class="ecran">
    <div class="ecran__tete">
      <h1>Avant de voler</h1>
      <p>${t('Les règles que partagent la plupart des pratiquants et des enseignants. À relire avant chaque séance.')}</p>
    </div>
    <div class="regles">${regles.map(([titre, texte]) => `<section class="ui-card"><h2>${t(titre)}</h2><p class="muet">${t(texte)}</p></section>`).join('')}</div>
    <section class="section">
      <h2>Vocabulaire</h2>
      <dl class="glossaire">${glossaire.map(([mot, def]) => `<dt>${t(mot)}</dt><dd>${t(def)}</dd>`).join('')}</dl>
    </section>
    <section class="section">
      <h2>Niveaux</h2>
      <dl class="glossaire">${Object.entries(NIVEAUX).map(([n, v]) => `<dt>${t(nomNiveau(n))}</dt><dd>${t(v.aide)}</dd>`).join('')}</dl>
      <p class="petit muet">${t('Il n’existe pas d’échelle officielle : ces niveaux sont indicatifs.')}</p>
    </section>
    <section class="section">
      <h2>Sources</h2>
      <ul class="petit">
        <li><a href="https://yogaslackers.com/explore/acro/safety" rel="noopener">YogaSlackers, Safety in Acro</a></li>
        <li><a href="https://slackrobats.com/cultivating-a-safe-acroyoga-practice/" rel="noopener">Slackrobats, Cultivating a safe AcroYoga practice</a></li>
        <li><a href="https://en.wikipedia.org/wiki/Acroyoga" rel="noopener">Wikipédia (en anglais), Acroyoga</a></li>
      </ul>
    </section>
  </div>`;
}

function ecranIntrouvable() {
  main.innerHTML = `<div class="ecran"><div class="ecran__tete"><h1>Page introuvable</h1><p>${t('Cette adresse ne mène à aucun écran d’Acro.')}</p></div><a class="ui-btn" href="#postures">Voir les postures</a></div>`;
}

// ---------- Navigation ----------
const TITRES = { postures: 'Postures', enchainements: 'Enchaînements', progres: 'Progrès', securite: 'Avant de voler' };
let premierAffichage = true;

function naviguer() {
  const [ecran, arg] = (location.hash.slice(1) || 'postures').split('/');
  if (ecran === 'lecture') {
    if (main.dataset.ecran !== 'enchainements') { ecranEnchainements(); main.dataset.ecran = 'enchainements'; marquer('enchainements'); }
    ouvrirLecteur(arg);
    document.title = typo(`Lecture · Acro`);
    return;
  }
  fermerLecteur(false);
  const vues = { postures: ecranPostures, enchainements: ecranEnchainements, progres: ecranProgres, securite: ecranSecurite };
  if (ecran === 'posture') ecranPosture(arg);
  else (vues[ecran] || ecranIntrouvable)();
  main.dataset.ecran = ecran;
  const onglet = ecran === 'posture' ? 'postures' : ecran;
  marquer(onglet);
  document.title = typo(`${ecran === 'posture' ? posture(arg)?.nom ?? 'Posture' : TITRES[ecran] ?? 'Page introuvable'} · Acro`);
  if (!premierAffichage) {
    window.scrollTo(0, 0);
    const titre = $('h1', main);
    titre?.setAttribute('tabindex', '-1');
    titre?.focus({ preventScroll: true });
  }
  premierAffichage = false;
}
function marquer(onglet) {
  $$('[data-ecran]').forEach((a) => (a.dataset.ecran === onglet ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
}
addEventListener('hashchange', naviguer);
naviguer();

// ---------- Thème commun aux outils : système, clair, sombre ----------
const CLE_THEME = 'skazy-outils:theme';
const boutonTheme = $('#bouton-theme');
const NOMS_THEME = { systeme: 'Thème : celui du système. Changer de thème', light: 'Thème : clair. Changer de thème', dark: 'Thème : sombre. Changer de thème' };
const ICONES_THEME = { systeme: '#i-systeme', light: '#i-soleil', dark: '#i-lune' };
const lireTheme = () => { try { const v = JSON.parse(localStorage.getItem(CLE_THEME)); return v === 'light' || v === 'dark' ? v : null; } catch { return null; } };
let theme = lireTheme();
function appliquerTheme(choix) {
  theme = choix;
  if (choix) document.documentElement.dataset.theme = choix;
  else delete document.documentElement.dataset.theme;
  const etat = choix || 'systeme';
  boutonTheme.setAttribute('aria-label', typo(NOMS_THEME[etat]));
  boutonTheme.title = typo(NOMS_THEME[etat]);
  $('use', boutonTheme).setAttribute('href', ICONES_THEME[etat]);
  $$('meta[name="theme-color"]').forEach((m, i) => { m.content = choix === 'dark' ? '#0a0a0a' : choix === 'light' ? '#ffffff' : i === 0 ? '#ffffff' : '#0a0a0a'; });
}
boutonTheme.addEventListener('click', () => {
  const suivant = theme === null ? 'light' : theme === 'light' ? 'dark' : null;
  try { suivant ? localStorage.setItem(CLE_THEME, JSON.stringify(suivant)) : localStorage.removeItem(CLE_THEME); } catch { /* vaut pour cette visite */ }
  appliquerTheme(suivant);
});
addEventListener('storage', (e) => { if (e.key === CLE_THEME || e.key === null) appliquerTheme(lireTheme()); });
addEventListener('pageshow', (e) => { if (e.persisted) appliquerTheme(lireTheme()); });
appliquerTheme(theme);

// ---------- Installation et hors ligne ----------
let invite = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invite = e; $('#bouton-installer').hidden = false; });
$('#bouton-installer').addEventListener('click', async () => { if (!invite) return; invite.prompt(); await invite.userChoice; invite = null; $('#bouton-installer').hidden = true; });
addEventListener('appinstalled', () => { $('#bouton-installer').hidden = true; });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
